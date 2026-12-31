using System;
using System.IO;
using System.IO.Pipes;
using System.Linq;
using System.Text.Json;
using System.Threading;
using System.Threading.Channels;
using System.Threading.Tasks;

namespace IPixelDmd;

/// A single consumer serializes commands, native frames and reconnection. No file paths cross the pipe.
internal sealed class Engine : IDisposable
{
    private readonly FrameBus _bus=new();
    private sealed record Work(Request Request, TaskCompletionSource<Reply> Result);
    private readonly Channel<Work> _commands=Channel.CreateBounded<Work>(8);
    private IDisplay? _display;
    private readonly bool _trace;
    private readonly bool _simulate;
    private Panel? _target;
    private bool _armed;
    private long _retry;
    private string _message=Lang.T("Waiting for a connection.");
    private string _source="";
    private long _count;
    private Frame[]? _clip;
    private int _index;
    private long _next;
    private bool _sharp=true;
    private byte[]? _lastRgb;
    private byte[]? _gif;
    private bool _stopping;
    private bool Ready => _display?.Connected==true;
    private Matrix Size => _display?.Size ?? default;
    private PinballReceiver? _pinball;
    private string? _pinballError;
    private Reply Status(bool ok=true) => new(ok,_message,_target,Size,Ready,_source,_count,
        _pinball?.Port??0,_pinball?.Received??0,_pinball?.Clients??0,_pinballError);

    private async Task SetPinballAsync(int port,CancellationToken token)
    {
        if(port!=0 && (port is <1024 or >65535))throw new InvalidDataException("Invalid pinball port.");
        if(port!=(_pinball?.Port??0))
        {
            // Bind the new port before retiring a working receiver.
            var old=_pinball;
            _pinball=port==0?null:await PinballReceiver.StartAsync(port,_trace,token);
            if(old!=null)await old.DisposeAsync();
        }
        _pinballError=null;
    }

    public Engine(bool trace, bool simulated=false)
    {
        _trace=trace;
        _simulate=simulated;
        _target=simulated ? null : Control.LastPanel();
    }

    private async Task EnsureAsync(Panel? panel, CancellationToken token)
    {
        _armed=true;
        if (Ready && (panel==null || panel.Address==_target?.Address)) return;
        _display?.Dispose();
        _display=null;
        if(panel!=null)
        {
            if(panel.Address!=_target?.Address)Select(null,"");
            _target=panel;
        }
        if(_simulate)
        {
            _target=new(0,0,"SIMULATION",0);
            _display=new VirtualDisplay();
        }
        else
        {
            if (_target==null)
            {
                _armed=false;
                throw new IOException(Lang.T("Choose a panel in Studio or use connect --device after a scan."));
            }
            _display=_target.Tiles==null?await PanelLink.ConnectAsync(_target,token,_trace ? Console.WriteLine:null)
                :await WallDisplay.OpenAsync(_target.Tiles,token,_trace?Console.WriteLine:null);
            try
            {
                Directory.CreateDirectory(Path.GetDirectoryName(Control.SettingsFile)!);
                File.WriteAllBytes(Control.SettingsFile,JsonSerializer.SerializeToUtf8Bytes(_target));
            }
            catch(Exception e) when (e is IOException or UnauthorizedAccessException) { Console.Error.WriteLine(e.Message); }
        }
        _lastRgb=null;
        _next=0;
        _message=$"{_target.Name}  ·  {Size}";
        Console.WriteLine(_message);
    }

    private void Select(Frame[]? clip,string source, byte[]? gif=null)
    {
        _clip=clip;
        _gif=gif;
        _source=source;
        _next=0;
        _index=0;
    }

    private async Task DrawAsync(CancellationToken token)
    {
        if (!Ready || _clip==null || Environment.TickCount64<_next) return;
        var current=_clip[_index].Resize(Size,_sharp);
        if (_gif!=null)
        {
            await _display!.ShowAsync(_gif,token,true);
            _lastRgb=null;
            _count++;
            _next=long.MaxValue;
            return;
        }
        long start=Environment.TickCount64;
        if (_lastRgb==null || !current.Rgb.AsSpan().SequenceEqual(_lastRgb))
        {
            await _display!.DrawAsync(current,token);
            _lastRgb=current.Rgb;
            _count++;
        }
        if(_clip.Length==1) { _next=long.MaxValue; return; }
        _next=start;
        do
        {
            _next+=Math.Clamp(_clip[_index].Delay,20,60000);
            _index=(_index+1)%_clip.Length;
        } while (_next<Environment.TickCount64-25);
    }

    private async Task HandleAsync(Request req,CancellationToken token)
    {
        if(req.Action=="status") return;
        if(req.Action=="stop") { _stopping=true; _message=Lang.T("Engine stopped. Bluetooth released."); return; }
        if(req.Action=="pinball")
        {
            bool off=req.Label=="disable";
            int port=off?0:req.Value==0?_pinball?.Port??PinballReceiver.DefaultPort:req.Value;
            await SetPinballAsync(port,token);
            if(!_simulate && (req.Label is "enable" or "disable"))PinballSetup.Remember(port);
            _message=off?Lang.T("Pinball input disabled."):Lang.T("Pinball input enabled.");
            return;
        }
        if(req.Action=="mode")
        {
            _sharp=req.Value!=0;
            if(_clip!=null) _next=0;
            _message=_sharp?Lang.T("High contrast enabled."):Lang.T("Smooth scaling enabled.");
            return;
        }
        if(req.Expected!=0 && req.Expected!=_target?.Address)throw new InvalidDataException(Lang.T("Target changed. Select the panel again."));
        await EnsureAsync(req.Device,token);
        if(req.Action=="connect") { _message=$"{_target!.Name}  ·  {Size}"; return; }
        if(req.Action=="display")
        {
            if(req.Frames is not {Length:>0 and <=1500} frames || frames.Any(f=>f.Size!=Size || f.Rgb.Length!=Size.Pixels*3))
                throw new InvalidDataException(Lang.T("The image no longer matches the panel size."));
            if(req.Gif!=null && !NativeGif.Valid(req.Gif,Size)) throw new InvalidDataException(Lang.T("Unsupported native GIF."));
            Select(frames,req.Label??"Studio",_target?.Tiles==null?req.Gif:null);
            _lastRgb=null;
            await DrawAsync(token);
            _message=_gif!=null ? Lang.T("Panel received the GIF.") : frames.Length>1 ? Lang.T("Animation playing on the panel.") : Lang.T("Panel received the image.");
            return;
        }
        byte[] cmd=req.Action switch
        {
            "on" => Protocol.Power(true),
            "off" => Protocol.Power(false),
            "brightness" when req.Value is >=0 and <=100 => Protocol.Brightness(req.Value),
            "clock" => Protocol.Clock(DateTime.Now),
            _=>throw new InvalidDataException(Lang.T("Unknown command or value outside the allowed range."))
        };
        if (req.Action=="clock") await _display!.CommandAsync(Protocol.Identify(DateTime.Now),token);
        await _display!.CommandAsync(cmd,token);
        if (req.Action is "clock" or "off") { Select(null,req.Action=="clock"?Lang.T("Clock"):Lang.T("Off")); _lastRgb=null; }
        _message=req.Action switch
        {
            "on"=>Lang.T("Panel on."), "off"=>Lang.T("Panel off."), "clock"=>Lang.T("Clock displayed."),
            _=>Lang.French?$"Luminosité réglée à {req.Value} %.":$"Brightness set to {req.Value}%."
        };
    }

    private async Task ListenAsync(CancellationToken token)
    {
        while(!token.IsCancellationRequested)
        {
            await using var pipe = new NamedPipeServerStream(Control.Pipe,PipeDirection.InOut,1,
                PipeTransmissionMode.Byte,PipeOptions.Asynchronous | PipeOptions.CurrentUserOnly);
            await pipe.WaitForConnectionAsync(token);
            try
            {
                using var timeout=CancellationTokenSource.CreateLinkedTokenSource(token);
                timeout.CancelAfter(TimeSpan.FromSeconds(45));
                var request=await Control.ReadAsync<Request>(pipe,timeout.Token);
                var work=new Work(request,new(TaskCreationOptions.RunContinuationsAsynchronously));
                await _commands.Writer.WriteAsync(work,timeout.Token);
                var response=await work.Result.Task.WaitAsync(timeout.Token);
                await Control.WriteAsync(pipe,response,timeout.Token);
                if(request.Action=="stop") return;
            }
            catch(Exception e) when(e is IOException or JsonException or OperationCanceledException)
            { if (!token.IsCancellationRequested) Console.Error.WriteLine(e.Message); }
        }
    }

    private void Fault(Exception e)
    {
        _message=e is OperationCanceledException?Lang.T("Connection timed out."):e.Message;
        Console.Error.WriteLine(_message);
        _retry=Environment.TickCount64+5000;
        if (e is not InvalidDataException) { _display?.Dispose(); _display=null; }
    }

    public async Task RunAsync(bool autoConnect,CancellationToken token,int pinballPort=0)
    {
        using var alive=new EventWaitHandle(false,EventResetMode.ManualReset,FrameBus.Alive,out bool first);
        if(!first) { Console.WriteLine(Lang.T("The engine is already running.")); return; }
        using var lifetime=CancellationTokenSource.CreateLinkedTokenSource(token);
        var listen=ListenAsync(lifetime.Token);
        _armed=autoConnect;
        try
        {
            if(pinballPort!=0)await SetPinballAsync(pinballPort,token);
            else if(!_simulate)
            {
                try{await SetPinballAsync(PinballSetup.PreferredPort(),token);}
                catch(Exception e) when(e is IOException or UnauthorizedAccessException or InvalidDataException or ArgumentException)
                {
                    _pinballError=e.Message;
                    Console.Error.WriteLine("Pinball · "+e.Message);
                }
            }
            while(!token.IsCancellationRequested && !_stopping)
            {
                if(listen.IsFaulted) await listen;
                if(_commands.Reader.TryRead(out var work))
                {
                    try { await HandleAsync(work.Request,token); work.Result.TrySetResult(Status()); }
                    catch(Exception ex) when(work.Request.Action=="pinball")
                    {
                        // A busy local port must never tear down a working panel.
                        work.Result.TrySetResult(Status(false) with {Message=ex.Message});
                    }
                    catch(Exception ex) { Fault(ex); work.Result.TrySetResult(Status(false)); }
                    continue;
                }
                try
                {
                    var frame=_bus.Latest(out int source);
                    if(_pinball?.Take() is Frame score)
                    {
                        Select([score],"Pinball");
                        _armed=true;
                    }
                    else if(frame!=null)
                    {
                        Select([frame],source switch {1=>"Marquee Manager",2=>Lang.T("Video"),3=>"RGB24",5=>"Maker",_=>"DMD"});
                        _armed=true;
                    }
                    if(_armed && !Ready && Environment.TickCount64>=_retry)
                    {
                        await EnsureAsync(null,token);
                        continue; // read the latest frame after the handshake
                    }
                    await DrawAsync(token);
                }
                catch(Exception e) { Fault(e); }
                await Task.Delay(_clip is {Length:>1}?8:16,token);
            }
            if (_stopping) await listen.WaitAsync(TimeSpan.FromSeconds(2));
        }
        finally
        {
            lifetime.Cancel();
            if(_pinball!=null)await _pinball.DisposeAsync();
            try { await listen; } catch(OperationCanceledException) { }
        }
    }
    public void Dispose() { _display?.Dispose(); _bus.Dispose(); }
}

internal sealed class VirtualDisplay : IDisplay
{
    public Matrix Size=>new(64,16);
    public bool Connected=>true;
    public void Dispose() { }
    public Task<byte[]> CommandAsync(byte[] cmd,CancellationToken ct=default)=>Task.FromResult(new byte[]{5,0,cmd[2],cmd[3],1});
    public Task ShowAsync(byte[] png,CancellationToken ct=default,bool gif=false)
    {
        using var buffer = new MemoryStream(png);
        using var bitmap=System.Drawing.Image.FromStream(buffer,true,true);
        if(bitmap.Width!=Size.Width || bitmap.Height!=Size.Height) throw new InvalidDataException(Lang.T("Incorrect simulated resolution."));
        return Task.CompletedTask;
    }
}
