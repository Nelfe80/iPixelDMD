using System;
using System.Globalization;
using System.IO;
using System.Linq;
using System.Text;
using System.Threading;
using System.Threading.Tasks;

namespace IPixelDmd;

internal static class Program
{
    private static readonly string Help=Lang.French?"""
        iPixelDMD 0.1  |  Windows x64  |  iPixel Color
        iPixelDMD scan
        iPixelDMD pair "Salon" --device AA:BB:CC:DD:EE:FF
        iPixelDMD panels | forget "Salon"
        iPixelDMD wall "Duo" --layout "Gauche@0,0,0;Droite@64,0,0"
        iPixelDMD connect [--device LED_BLE_…]
        iPixelDMD info | status | stop
        iPixelDMD test | on | off | clock | black
        iPixelDMD brightness 35
        iPixelDMD text "SCORE 12" [--color FF9900] [--scroll left|right] [--speed 12]
        iPixelDMD watch -f score.json --field match.score --every 5 [--scroll left|right]
        iPixelDMD counter open|closed [--en]
        iPixelDMD play -f "image.png" [-d ipixel] [--fit contain|cover|stretch]
        iPixelDMD play -f "anim.gif" [--stream]
        iPixelDMD play -f "video.mp4" -d ipixel
        iPixelDMD rgb24 --width 128 --height 32   (entrée standard binaire)
        iPixelDMD mode sharp|smooth
        iPixelDMD marquee [--config "chemin\\config.ini"] [--restore]
        iPixelDMD pinball [--enable | --disable | --test] [--port 17891]
        iPixelDMD pinball --retrobat [--root "D:\RetroBat"] [--detect | --apply | --restore] [--port 17891]
        iPixelDMD pinball --setup | --restore
        iPixelDMD pinball --config "DmdDevice.ini" [--enable | --restore] [--port 17891]
        iPixelDMD pinball --config "VPinballX.ini" [--enable | --restore] [--port 17891]
        iPixelDMD serve [--trace] [--simulate] [--pinball] [--port 17891]
        iPixelDMD selftest
        Le moteur démarre au premier envoi. Utilise stop pour libérer le Bluetooth.
        """:"""
        iPixelDMD 0.1  |  Windows x64  |  iPixel Color
        iPixelDMD scan
        iPixelDMD pair "Desk" --device AA:BB:CC:DD:EE:FF
        iPixelDMD panels | forget "Desk"
        iPixelDMD wall "Duo" --layout "Left@0,0,0;Right@64,0,0"
        iPixelDMD connect [--device LED_BLE_…]
        iPixelDMD info | status | stop
        iPixelDMD test | on | off | clock | black
        iPixelDMD brightness 35
        iPixelDMD text "SCORE 12" [--color FF9900] [--scroll left|right] [--speed 12]
        iPixelDMD watch -f score.json --field match.score --every 5 [--scroll left|right]
        iPixelDMD counter open|closed [--en]
        iPixelDMD play -f "image.png" [-d ipixel] [--fit contain|cover|stretch]
        iPixelDMD play -f "anim.gif" [--stream]
        iPixelDMD play -f "video.mp4" -d ipixel
        iPixelDMD rgb24 --width 128 --height 32   (binary standard input)
        iPixelDMD mode sharp|smooth
        iPixelDMD marquee [--config "path\\config.ini"] [--restore]
        iPixelDMD pinball [--enable | --disable | --test] [--port 17891]
        iPixelDMD pinball --retrobat [--root "D:\RetroBat"] [--detect | --apply | --restore] [--port 17891]
        iPixelDMD pinball --setup | --restore
        iPixelDMD pinball --config "DmdDevice.ini" [--enable | --restore] [--port 17891]
        iPixelDMD pinball --config "VPinballX.ini" [--enable | --restore] [--port 17891]
        iPixelDMD serve [--trace] [--simulate] [--pinball] [--port 17891]
        iPixelDMD selftest
        The engine starts on first use. Run stop to release Bluetooth.
        """;
    [STAThread]
    private static int Main(string[] args)
    {
        Console.OutputEncoding=Encoding.UTF8;
        using var lifetime=new CancellationTokenSource();
        Console.CancelKeyPress+=(_,e)=>{e.Cancel=true;lifetime.Cancel();};
        try
        {
            RunAsync(args,lifetime.Token).GetAwaiter().GetResult();
            return 0;
        }
        catch(OperationCanceledException) when(lifetime.IsCancellationRequested) { return 0; }
        catch(Exception ex)
        {
            Console.Error.WriteLine(args.Contains("--trace")?ex.ToString():ex.Message);
            return 1;
        }
    }

    private static async Task RunAsync(string[] args,CancellationToken ct)
    {
        string action=args.FirstOrDefault()?.TrimStart('-').ToLowerInvariant()??"help";
        string? Opt(string key)
        {
            int i=Array.IndexOf(args,key);
            return i<0?null:i+1<args.Length?args[i+1]:throw new ArgumentException(Lang.French?$"Valeur manquante pour {key}":$"Missing value for {key}");
        }
        string Arg(int i)=>i<args.Length ? args[i] : throw new ArgumentException(Lang.T("Missing argument. See iPixelDMD help."));
        if(action is "help" or "h" or "?") { Console.WriteLine(Help); return; }
        if(action=="selftest") { await Checks.RunAsync(); return; }
        if(action=="panels"||action==Lang.T("panels")) {foreach(var p in Profiles.All())Console.WriteLine(p);return;}
        if(action=="forget"){Profiles.Forget(Arg(1));Console.WriteLine(Lang.T("Panel or wall forgotten."));return;}
        if(action=="wall")
        {
            var layout=Opt("--layout")??throw new ArgumentException(Lang.T("Use --layout with Name@x,y,rotation."));
            var tiles=layout.Split(';',StringSplitOptions.RemoveEmptyEntries).Select(part=>{
                var tokens=part.Split('@',2);
                var panel=Profiles.Get(tokens[0].Trim())??throw new IOException(Lang.T("Unknown alias · ")+tokens[0]);
                if(tokens.Length!=2)throw new FormatException(Lang.T("Expected Name@x,y,rotation"));
                var key=tokens[1].Split(',').Select(int.Parse).ToArray();
                if(key.Length is <2 or >3)throw new FormatException(Lang.T("Expected Name@x,y,rotation"));
                return new Tile(panel,key[0],key[1],key.ElementAtOrDefault(2));
            }).ToArray();
            Console.WriteLine(Profiles.Wall(Arg(1),tiles));return;
        }
        if(action=="marquee"){Marquee.Setup(Opt("--config"),args.Contains("--restore"));return;}
        if(action=="pinball")
        {
            if(args.Contains("--retrobat"))await RetroBatSetup.RunAsync(args,Opt("--root"),Opt("--port"),ct);
            else if(args.Any(a=>a is "--detect" or "--root" or "--apply"))throw new ArgumentException("pinball --retrobat");
            else await PinballSetup.RunAsync(args,Opt("--config"),Opt("--port"),ct);
            return;
        }
        if(action=="serve")
        {
            using var engine=new Engine(args.Contains("--trace"),args.Contains("--simulate"));
            int port=args.Contains("--pinball")?PinballSetup.Port(Opt("--port")):0;
            await engine.RunAsync(!args.Contains("--wait"),ct,port);
            return;
        }
        if(action=="scan")
        {
            var status=await Control.AskAsync(new("status"));
            if(status.Connected) Console.WriteLine($"{(Lang.French?"Connecté":"Connected")}  {status.Device}  {status.Size}");
            var found=await Discovery.ScanAsync(6,ct);
            foreach(var p in found) Console.WriteLine(p);
            if(found.Length==0 && !status.Connected) Console.WriteLine(Lang.T("No panel detected. Check Bluetooth and close the mobile app."));
            return;
        }
        if(action is "stop" or "status")
        {
            var status=await Control.AskAsync(new(action));
            Console.WriteLine(status.Message);
            if(action=="status")PinballSetup.PrintStatus(status);
            if(status.Connected)
                Console.WriteLine($"{status.Device?.Name}  {status.Size}  {status.Source}  ·  {status.Count} {(Lang.French?"envoi(s) confirmé(s)":"confirmed frames")}");
            return;
        }
        if(action=="mode")
        {
            int level=Arg(1) switch {"sharp"=>1,"smooth"=>0,_=>throw new ArgumentException(Lang.T("Choose sharp or smooth."))};
            Console.WriteLine((await Control.AskAsync(new("mode",Value:level))).Message);
            return;
        }
        if(action is not ("info" or "connect" or "on" or "off" or "clock" or "test" or "black" or "play" or "text" or "brightness" or "rgb24" or "counter" or "watch" or "pair"))
            throw new ArgumentException(Lang.T("Unknown command. See iPixelDMD help."));
        if ((Opt("-d")??Opt("--destination")) is { } dest && !dest.Equals("ipixel",StringComparison.OrdinalIgnoreCase) && dest!="auto")
            throw new ArgumentException(Lang.T("Expected destination ipixel."));
        string? file=action=="play" ? Opt("-f")??Opt("--file")??Arg(1):null;
        if(file!=null && !File.Exists(file)) throw new FileNotFoundException(Lang.T("Missing file · ")+file);
        Panel? target=null;
        if(Opt("--device") is string wanted)
        {
            bool Match(Panel p)=>p.Name.Equals(wanted,StringComparison.OrdinalIgnoreCase) || p.Mac.Equals(wanted,StringComparison.OrdinalIgnoreCase);
            var active=(await Control.AskAsync(new("status"))).Device;
            target=Profiles.Get(wanted);
            if(target==null)
            {
                var matches=(await Discovery.ScanAsync(5,ct)).Where(Match).ToList();
                if(active!=null && active.Tiles==null && Match(active) && matches.All(p=>p.Address!=active.Address))matches.Add(active);
                if(matches.Count!=1)throw new IOException(matches.Count==0?Lang.T("Panel not found · ")+wanted:Lang.T("Multiple panels have the same name. Use the address."));
                target=matches[0];
            }
        }
        if(action=="pair")
        {
            if(target==null || target.Tiles!=null)throw new ArgumentException(Lang.T("Use pair Name --device address."));
            Console.WriteLine(Profiles.Save(Arg(1),target));return;
        }
        var state=await Control.AskAsync(new("connect",target));
        var size=state.Size;
        if(action is "info" or "connect") { Console.WriteLine(state.Message); return; }
        if(action is "on" or "off" or "clock" or "brightness")
        {
            int val=action=="brightness"?int.Parse(Arg(1)):0;
            Console.WriteLine((await Control.AskAsync(new(action,Value:val,Expected:state.Device!.Address))).Message);
            return;
        }
        if(action=="rgb24")
        {
            int w=int.Parse(Opt("--width")??"128"),h=int.Parse(Opt("--height")??"32");
            if(w is <1 or >1024 || h is <1 or >256) throw new ArgumentException(Lang.T("Invalid resolution."));
            using var reader=Console.OpenStandardInput();
            using var bus=new FrameBus();
            byte[] data=new byte[w*h*3];
            while(await reader.ReadAsync(data.AsMemory(0,1),ct)!=0)
            {
                await reader.ReadExactlyAsync(data.AsMemory(1),ct);
                bus.Publish(new(new(w,h),data),3);
            }
            return;
        }
        Fit fit=Opt("--fit") switch {null or "contain"=>Fit.Contain,"cover"=>Fit.Cover,"stretch"=>Fit.Stretch,
            _=>throw new ArgumentException(Lang.T("Choose contain, cover or stretch."))};
        if(file!=null && Video.Supports(file))
        {
            using var bus=new FrameBus();
            await Video.PlayAsync(Path.GetFullPath(file),bus,ct);
            return;
        }
        int ink=int.Parse((Opt("--color")??"FFB130").TrimStart('#'),NumberStyles.HexNumber);
        if(action=="watch")
        {
            string path=Opt("-f")??Opt("--file")??throw new ArgumentException(Lang.T("Use -f file.txt"));
            string? last=null;
            int every=Math.Clamp(int.Parse(Opt("--every")??"5"),1,86400);
            int speed=Math.Clamp(int.Parse(Opt("--speed")??"12"),2,40);
            while(!ct.IsCancellationRequested)
            {
                try
                {
                    var value=await TextSource.ReadAsync(path,Opt("--field")??"",ct);
                    if(value!=last || !FrameBus.Running)
                    {
                        var current=await Control.AskAsync(new("connect",Expected:state.Device!.Address));
                        var clip=Visuals.Scroll(value,current.Size,ink,speed,Opt("--scroll")=="right");
                        Console.WriteLine((await Control.AskAsync(new("display",Frames:clip,Label:Lang.T("File"),Expected:state.Device!.Address))).Message);
                        last=value;
                    }
                }
                catch(Exception e) when(!ct.IsCancellationRequested){ Console.Error.WriteLine(e.Message); }
                await Task.Delay(TimeSpan.FromSeconds(every),ct);
            }
            return;
        }
        Frame[] frames=action switch
        {
            "test"=>[Visuals.Test(size)],
            "counter"=>[TextSource.Counter(size,Arg(1) switch {"open"=>true,"closed"=>false,_=>throw new ArgumentException(Lang.T("Choose open or closed."))},args.Contains("--en"))],
            "black"=>[new(size,new byte[size.Pixels*3])],
            "text" when Opt("--scroll") is string dir=>Visuals.Scroll(Arg(1),size,ink,int.Parse(Opt("--speed")??"12"),dir switch {"left"=>false,"right"=>true,_=>throw new ArgumentException(Lang.T("Choose left or right."))}),
            "text"=>[Visuals.Text(Arg(1),size,ink)],
            _=>Visuals.Read(file!,size,fit)
        };
        byte[]? gif=args.Contains("--stream")?null:NativeGif.Load(file,size);
        string label=action switch {"text"=>Lang.T("Text"),"test"=>Lang.T("Test"),"black"=>Lang.T("Black"),_=>Path.GetFileName(file)!};
        var sent=await Control.AskAsync(new("display",Frames:frames,Gif:gif,Label:label,Expected:state.Device!.Address));
        Console.WriteLine($"{sent.Message}  {size}  ·  {frames.Length} {(Lang.French?"image(s)":"frames")}");
    }
}
