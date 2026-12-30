using System;
using System.IO;
using System.Linq;
using System.Runtime.InteropServices;
using System.Text;
using System.Text.Json;
using System.Windows;

namespace IPixelDmd;

internal static class Maker
{
    [DllImport("kernel32.dll")]private static extern bool FreeConsole();
    private static readonly string Help=Lang.French?"""
        iPixelMaker                  Éditeur de GIF et de jeux
        iPixelMaker schema
        iPixelMaker new game|gif|demo [projet.json]
        iPixelMaker check projet.json
        iPixelMaker simulate projet.json right,right,up,tick
        iPixelMaker add-block projet.json tick down
        iPixelMaker import image.gif projet.json
        iPixelMaker export projet.json sortie.gif
        iPixelMaker render projet.json rendu.png [right,tick]
        iPixelMaker send projet.json
        iPixelMaker edit projet.json
        Le chemin - en entrée lit du JSON sur stdin. Les résultats CLI sont au format JSON.
        """:"""
        iPixelMaker                  Game and GIF editor
        iPixelMaker schema
        iPixelMaker new game|gif|demo [project.json]
        iPixelMaker check project.json
        iPixelMaker simulate project.json right,right,up,tick
        iPixelMaker add-block project.json tick down
        iPixelMaker import image.gif project.json
        iPixelMaker export project.json output.gif
        iPixelMaker render project.json preview.png [right,tick]
        iPixelMaker send project.json
        iPixelMaker edit project.json
        Le path - en entrée lit du JSON sur stdin. Les résultats CLI sont au format JSON.
        """;
    [STAThread]
    public static int Main(string[] args)
    {
        try
        {
            if(args.Length==0 || args[0] is "edit" or "--preview")
            {
                bool preview=args.FirstOrDefault()=="--preview";
                if(!preview)FreeConsole();
                var app=new Application();
                app.Resources.MergedDictionaries.Add(new ResourceDictionary{Source=new Uri("/iPixelMaker;component/Theme.xaml",UriKind.Relative)});
                var window=new MakerWindow(args.Length>1 && !preview ? Project.Read(args[1]) : Project.New("game"));
                if(preview){window.Snapshot(args[1]);return 0;}
                return app.Run(window);
            }
            Console.OutputEncoding=Encoding.UTF8;
            string Arg(int i)=>i<args.Length?args[i]:throw new ArgumentException(Lang.T("Missing argument. See iPixelMaker help."));
            static void Result(object data)=>Console.WriteLine(JsonSerializer.Serialize(data,Project.Json));
            if(args[0]=="schema")
            {
                Result(new{width=64,height=16,mode=new[]{"animation","game"},palette=Project.Symbols.Select((c,i)=>new{symbol=c.ToString(),color=Project.Inks[i].ToString("X6")}),player="@",wall="#",star="*",danger="!",events=Project.Events,actions=Project.Actions,tickMs=new[]{50,5000},frameMs=new[]{20,60000},maxBlocks=64,maxFrames=600});
                return 0;
            }
            if(args[0] is "help" or "--help" or "-h"){Console.WriteLine(Help);return 0;}
            if(args[0] is "new" or "import")
            {
                var built=args[0]=="new"?Project.New(Arg(1)):Project.Import(Arg(1));
                if(args.Length>2 && Arg(2)!="-"){built.Save(Arg(2));Result(new{ok=true,path=Arg(2)});}
                else Result(built);
                return 0;
            }
            var p=Project.Read(Arg(1));
            switch(args[0])
            {
                case "check": Result(new{ok=true,p.Name,p.Mode,frames=p.Frames.Count,blocks=p.Blocks.Count});break;
                case "simulate":case "render":
                    Game? game=p.Mode=="game"?new(p):null;
                    string steps=args.ElementAtOrDefault(args[0]=="simulate"?2:3)??"";
                    if(game!=null)foreach(var step in steps.Split(',',StringSplitOptions.RemoveEmptyEntries|StringSplitOptions.TrimEntries)) game.Step(step);
                    var board=game?.View()??p.Frames[0];
                    if(args[0]=="render"){File.WriteAllBytes(Arg(2),board.Draw().Png()); Result(new{ok=true,path=Arg(2)});}
                    else Result(new{state=game?.State??"animation",game?.X,game?.Y,game?.Score,board.Rows});
                    break;
                case "add-block":
                    p.Blocks.Add(new(Arg(2),Arg(3)));p.Validate();
                    if(Arg(1)=="-")Result(p);else{p.Save(Arg(1));Result(new{ok=true,blocks=p.Blocks.Count});}break;
                case "export":File.WriteAllBytes(Arg(2),Gif.Encode(p));Result(new{ok=true,path=Arg(2),frames=p.Frames.Count});break;
                case "send":Result(MakerWindow.SendAsync(p).GetAwaiter().GetResult());break;
                default:throw new ArgumentException(Lang.T("Unknown command. See iPixelMaker help."));
            }
            return 0;
        }
        catch(Exception ex)
        {
            if(args.Length==0 || args[0]=="edit")MessageBox.Show(ex.Message,"iPixel Maker");
            else Console.Error.WriteLine(JsonSerializer.Serialize(new{ok=false,error=ex.Message}));
            return 1;
        }
    }
}
