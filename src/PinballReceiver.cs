using System;
using System.Buffers;
using System.IO;
using System.Linq;
using System.Net;
using System.Net.WebSockets;
using System.Threading;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.Logging;

namespace IPixelDmd;

/// A local DmdExt destination. Bluetooth work always stays on the engine
/// thread. While a write is pending, only the most recent full image matters.
internal sealed class PinballReceiver : IAsyncDisposable
{
    internal const int DefaultPort=17891;
    internal static string Url(int port)=>$"ws://127.0.0.1:{port}/dmd";
    private readonly WebApplication _app;
    private readonly CancellationTokenSource _stop=new();
    private readonly bool _trace;
    private Frame? _waiting;
    private long _received;
    private int _clients;
    internal int Port {get;private set;}
    internal long Received=>Interlocked.Read(ref _received);
    internal int Clients=>Volatile.Read(ref _clients);
    internal Frame? Take()=>Interlocked.Exchange(ref _waiting,null);
    internal string Status=>Describe(Port,Clients,Received);
    internal static string Describe(int port,int clients,long frames)=>
        $"Pinball  {Url(port)}  ·  {clients} client(s)  ·  {frames} "+(Lang.French?"trame(s) reçue(s)":"received frame(s)");

    private PinballReceiver(int port,bool trace)
    {
        _trace=trace;
        var builder=WebApplication.CreateSlimBuilder(new WebApplicationOptions{ContentRootPath=AppContext.BaseDirectory,Args=[]});
        builder.Logging.ClearProviders();
        builder.Configuration.Sources.Clear();
        builder.WebHost.UseKestrel(server=>{
            server.AddServerHeader=false;
            server.Listen(IPAddress.Loopback,port);
            server.Limits.MaxConcurrentConnections=8;
            server.Limits.MaxConcurrentUpgradedConnections=4;
            server.Limits.MaxRequestBodySize=0;
            server.Limits.RequestHeadersTimeout=TimeSpan.FromSeconds(5);
        });
        _app=builder.Build();
        _app.UseWebSockets();
        _app.Run(HandleAsync);
    }

    internal static async Task<PinballReceiver> StartAsync(int port,bool trace,CancellationToken ct)
    {
        var input=new PinballReceiver(port,trace);
        try
        {
            await input._app.StartAsync(ct);
            input.Port=new Uri(input._app.Urls.Single()).Port;
            if(trace)Console.WriteLine(input.Status);
            return input;
        }
        catch { await input.DisposeAsync();throw; }
    }

    private async Task HandleAsync(HttpContext context)
    {
        var req=context.Request;
        // Only native publishers on this PC. Never accept a website's socket.
        if(req.Path!="/dmd" || req.Headers.ContainsKey("Origin") ||
           req.Host.Host is not ("127.0.0.1" or "localhost") || !context.WebSockets.IsWebSocketRequest)
        {
            context.Response.StatusCode=StatusCodes.Status403Forbidden;
            return;
        }
        using var cancel=CancellationTokenSource.CreateLinkedTokenSource(_stop.Token,context.RequestAborted);
        using var ws=await context.WebSockets.AcceptWebSocketAsync();
        byte[] buffer=ArrayPool<byte>.Shared.Rent(PinballWire.Limit);
        var decoder=new PinballWire();
        Interlocked.Increment(ref _clients);
        try
        {
            while(ws.State==WebSocketState.Open && !cancel.IsCancellationRequested)
            {
                int used=0;
                ValueWebSocketReceiveResult part;
                do
                {
                    if(used==PinballWire.Limit)throw new InvalidDataException("DMD packet too large.");
                    part=await ws.ReceiveAsync(buffer.AsMemory(used,PinballWire.Limit-used),cancel.Token);
                    if(part.MessageType==WebSocketMessageType.Close)
                    {
                        await ws.CloseOutputAsync(WebSocketCloseStatus.NormalClosure,"",cancel.Token);
                        return;
                    }
                    if(part.MessageType!=WebSocketMessageType.Binary)throw new InvalidDataException("Binary messages only.");
                    used+=part.Count;
                }while(!part.EndOfMessage);
                var frame=decoder.Decode(buffer.AsSpan(0,used));
                if(frame==null)continue;
                Interlocked.Exchange(ref _waiting,frame);
                long n=Interlocked.Increment(ref _received);
                if(_trace&&(n==1||n%120==0))Console.WriteLine($"Pinball  {frame.Size}  #{n}");
            }
        }
        catch(InvalidDataException e)
        {
            if(_trace)Console.Error.WriteLine(e.Message);
            ws.Abort();
        }
        catch(Exception e) when(e is IOException or OperationCanceledException or WebSocketException)
        {
            if(_trace && !cancel.IsCancellationRequested)Console.Error.WriteLine(e.Message);
        }
        finally
        {
            Interlocked.Decrement(ref _clients);
            ArrayPool<byte>.Shared.Return(buffer);
        }
    }

    public async ValueTask DisposeAsync()
    {
        _stop.Cancel();
        using var timeout=new CancellationTokenSource(TimeSpan.FromSeconds(3));
        try{await _app.StopAsync(timeout.Token);}
        catch(OperationCanceledException){}
        finally{await _app.DisposeAsync();_stop.Dispose();}
    }
}
