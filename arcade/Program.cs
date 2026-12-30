using System;
using System.IO;
using System.Collections.Generic;
using System.Linq;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Text;
using System.Text.Json;
using System.Windows;
using Jint;

namespace IPixelDmd;

internal sealed record Title(string Id,int Year,string Name,string Goal,int Ms,string Action,string[] Controls,Dictionary<string,string> Colors);
internal sealed record Playfield(string[] Rows,long Score,string State,string Detail,long Ticks,int Lives,int Stage,int Run)
{
    public int[]? Tail {get;init;}
    public string? Cue {get;init;}
    public string? Music {get;init;}
    public double Motor {get;init;}
    internal Frame Draw(Title title)
    {
        var ink=(int[])Project.Inks.Clone();
        foreach(var pair in title.Colors)ink[Project.Symbols.IndexOf(pair.Key[0])]=Convert.ToInt32(pair.Value,16);
        var frame=new Cel{Rows=Rows}.Draw(ink);
        if(Tail!=null)for(int n=0;n<Tail.Length;n+=3){
            int offset=Tail[n]*3,colour=ink[Project.Symbols.IndexOf((char)Tail[n+1])];
            for(int c=0;c<3;c++)
                frame.Rgb[offset+c]=(byte)((((colour>>(16-c*8))&255)*Tail[n+2]+127)/255);
        }
        return frame;
    }
}

// Only the first-party game module embedded at build time runs in this
// interpreter. Inputs are passed by value, with no CLR or file bindings.
internal sealed class ArcadeRuntime:IDisposable
{
    private readonly Jint.Engine _js=new();
    private static readonly JsonSerializerOptions Json=new(JsonSerializerDefaults.Web);
    public Title[] Titles {get;}
    public Dictionary<string,int[]> Samples {get;}
    public string[] Looks {get;}
    public ArcadeRuntime()
    {
        using var stream=Assembly.GetExecutingAssembly().GetManifestResourceStream("arcade.js")!;
        using var reader=new StreamReader(stream);
        _js.Execute(reader.ReadToEnd());
        _js.Execute("""
            let active,deck;
            function selectGame(id){active=Arcade.create(id);deck=Arcade.cabinet(active);}
            function advance(mask){active.step(mask);}
            function advancePilot(){active.step(active.demoInput());}
            function advanceDemo(){return deck.stepDemo();}
            function picture(mode,sound){return JSON.stringify(mode<0?active.snapshot():deck.capture(mode,sound));}
            """);
        Titles=JsonSerializer.Deserialize<Title[]>(_js.Evaluate("JSON.stringify(Arcade.entries)").AsString(),Json)!;
        Looks=JsonSerializer.Deserialize<string[]>(_js.Evaluate("JSON.stringify(Arcade.looks)").AsString())!;
        Samples=JsonSerializer.Deserialize<Dictionary<string,int[]>>(_js.Evaluate("JSON.stringify(Arcade.samples)").AsString())!;
    }
    public Title Select(string id)
    {
        var title=Titles.SingleOrDefault(t=>t.Id==id)??throw new ArgumentException("Unknown game. Use iPixelArcade list.");
        _js.Invoke("selectGame",id);
        return title;
    }
    public void Step(int mask)=>_js.Invoke("advance",mask);
    public void PilotStep()=>_js.Invoke("advancePilot");
    public bool DemoStep()=>_js.Invoke("advanceDemo").AsBoolean();
    public Playfield Snapshot(int mode=-1,bool demoSound=false)=>JsonSerializer.Deserialize<Playfield>(_js.Invoke("picture",mode,demoSound).AsString(),Json)!;
    public void Dispose()=>_js.Dispose();
}

internal static class ArcadeApp
{
    [DllImport("kernel32.dll")]private static extern bool FreeConsole();
    private static void Result(object data)=>Console.WriteLine(JsonSerializer.Serialize(data,new JsonSerializerOptions(JsonSerializerDefaults.Web)));
    private static int Mask(string item)
    {
        int mask=0;
        foreach(var part in item.Split('+',StringSplitOptions.TrimEntries))mask|=part switch {
            "left"=>1,"right"=>2,"up"=>4,"down"=>8,"action"=>16,"bomb"=>Gamepad.Bomb,"tick"=>0,
            "aimLeft"=>32,"aimRight"=>64,"aimUp"=>128,"aimDown"=>256,
            _=>throw new ArgumentException("Unknown input. Use iPixelArcade help.")
        };
        return mask;
    }
    [STAThread]
    public static int Main(string[] args)
    {
        bool desktop=args.Length==0 || args[0]=="play";
        try
        {
            if(desktop)FreeConsole();else Console.OutputEncoding=Encoding.UTF8;
            using var engine=new ArcadeRuntime();
            string Arg(int i)=>i<args.Length?args[i]:throw new ArgumentException("Missing argument. Use iPixelArcade help.");
            if(desktop||args[0]=="--preview")
            {
                var app=new Application();
                app.Resources.MergedDictionaries.Add(new ResourceDictionary{Source=new Uri("/iPixelArcade;component/Theme.xaml",UriKind.Relative)});
                var window=new ArcadeWindow(engine,args.ElementAtOrDefault(desktop?1:2)??"speed",!desktop);
                if(!desktop){window.Snapshot(Arg(1),args.Length>3?int.Parse(args[3]):0,args.ElementAtOrDefault(4)=="--pilot");return 0;}
                return app.Run(window);
            }
            switch(args[0])
            {
                case "list":Result(engine.Titles);break;
                case "test-phone":
                    PhonePad.Test().GetAwaiter().GetResult();
                    Result(new{ok=true,phone="loopback"});break;
                case "selftest":
                    using(var audio=new ArcadeAudio(engine.Samples))audio.Test();
                    if(Gamepad.Decode(new Gamepad.State{X=-20000,RightY=18000,Buttons=0x1001})!=(1|4|16|128) ||
                        Gamepad.Decode(new Gamepad.State{Buttons=0x0020})!=Gamepad.Attract ||
                        Gamepad.Decode(new Gamepad.State{Buttons=0x5000})!=(16|Gamepad.Bomb) ||
                        Gamepad.Decode(new Gamepad.State{LeftTrigger=100})!=Gamepad.Bomb ||
                        Gamepad.Decode(new Gamepad.State{X=400,Y=500})!=0)throw new IOException("Gamepad mapping");
                    foreach(var title in engine.Titles)
                    {
                        engine.Select(title.Id);
                        var first=engine.Snapshot();
                        // A random flip on every landing in Pixcus can end the run before tick 60.
                        for(int i=0;i<60;i++)engine.Step(title.Id switch {
                            "pixcus"=>0,
                            "pixfight"=>16,
                            "pixtris"=>i%6==0?2:i%3==0?16:0,
                            "pixramble"=>16|Gamepad.Bomb,
                            _=>(i*3)%32
                        });
                        var last=engine.Snapshot();
                        if((title.Id is "pixcus" or "pixfight" or "pixramble")&&last.Score==0)
                            throw new InvalidDataException(title.Name+" score");
                        if(first.Rows.Length!=16||last.Rows.Any(r=>r.Length!=64||r.Any(c=>!Project.Symbols.Contains(c)))||
                            last.Ticks!=60||last.Draw(title).Rgb.Length!=3072||first.Rows.SequenceEqual(last.Rows))
                            throw new InvalidDataException(title.Name);
                        if(title.Id is "speed" or "night" or "seapix" or "pixtris" or "pixtcha" or "pixtrack")
                        {
                            engine.Select(title.Id);
                            int frames=0;
                            while(engine.DemoStep())
                                if(++frames>200)throw new InvalidDataException(title.Name+" tour");
                            var demo=engine.Snapshot();
                            if(demo.Score<=0||demo.Lives<=0||demo.Rows.Length!=16)
                                throw new InvalidDataException(title.Name+" demo");
                        }
                    }
                    engine.Select("pixong");
                    engine.Snapshot(2);engine.Step(0);
                    if(engine.Snapshot(2).Tail?.Length is null or 0)throw new InvalidDataException("Trails");
                    Result(new{ok=true,games=engine.Titles.Length,sounds=engine.Samples.Count});break;
                case "simulate":case "send":
                    var selected=engine.Select(Arg(1));
                    int look=args.Length<=3?-1:Array.FindIndex(engine.Looks,v=>v.Equals(args[3],StringComparison.OrdinalIgnoreCase));
                    if(args.Length>3&&look<0)throw new ArgumentException("Expected LED, Glow, Trails or Trails+.");
                    Playfield? visual=look<0?null:engine.Snapshot(look);
                    if(args.Length>2)
                    foreach(string item in args[2].Split(',',StringSplitOptions.RemoveEmptyEntries|StringSplitOptions.TrimEntries))
                    {
                        var words=item.Split('*');int count=words.Length==1?1:int.Parse(words[1]);
                        if(words.Length>2||count<1||count>10000)throw new ArgumentException("Use 1 to 10000 ticks.");
                        int mask=Mask(words[0]);for(int i=0;i<count;i++){
                            engine.Step(mask);
                            if(look>=0)visual=engine.Snapshot(look);
                        }
                    }
                    var result=visual??engine.Snapshot();
                    if(args[0]=="send")
                    {
                        var target=Control.AskAsync(new("connect")).GetAwaiter().GetResult();
                        var sent=Control.AskAsync(new("display",Frames:[result.Draw(selected).Resize(target.Size)],Label:"Arcade",
                            Expected:target.Device!.Address)).GetAwaiter().GetResult();
                        Result(new{ok=sent.Ok,sent.Source,result.Score,result.Lives,result.Stage});
                    }
                    else if(visual!=null)Result(visual);
                    else Result(new{result.Rows,result.Score,result.State,result.Detail,result.Ticks,result.Lives,result.Stage,result.Run});
                    break;
                case "help":case "--help":case "-h":
                    Console.WriteLine("""
                        iPixelArcade list
                        iPixelArcade play [game|attract]
                        iPixelArcade simulate game [left,right,up,down,action,bomb,tick] [LED|Glow|Trails|Trails+]
                        iPixelArcade send game [up+action*5,tick*10]
                        Pixramble accepts bomb or action+bomb for both weapons.
                        Pixotron also accepts aimLeft, aimRight, aimUp and aimDown.
                        send shows a single frame on the active panel. play opens the console.
                        """);break;
                default:throw new ArgumentException("Unknown command. Use iPixelArcade help.");
            }
            return 0;
        }
        catch(Exception ex)
        {
            if(desktop)MessageBox.Show(ex.Message,"iPixel Arcade");
            else Console.Error.WriteLine(JsonSerializer.Serialize(new{ok=false,error=ex.Message}));
            return 1;
        }
    }
}
