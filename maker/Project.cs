using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Text;
using System.Text.Json;
using System.Text.Json.Serialization;

namespace IPixelDmd;

internal sealed record Block(string When,string Do);
internal sealed record GameControl(string Dir,string? Label=null,string? Key=null,string? Color=null);
internal sealed class Cel
{
    public int Ms {get;set;}=150;
    public string[] Rows {get;set;}=Enumerable.Repeat(new string('.',64),16).ToArray();
    public void Put(int x,int y,char c)
    {
        if(x<0 || x>=64 || y<0 || y>=16)return;
        var line=Rows[y].ToCharArray(); line[x]=c; Rows[y]=new string(line);
    }
    public Cel Clone()=>new(){Ms=Ms,Rows=(string[])Rows.Clone()};
    public Frame Draw()
    {
        byte[] rgb=new byte[64*16*3];
        int i=0;
        foreach(var line in Rows)
        foreach(char c in line)
        {
            int v=Project.Inks[Math.Max(0,Project.Symbols.IndexOf(c))];
            rgb[i++]=(byte)(v>>16);rgb[i++]=(byte)(v>>8);rgb[i++]=(byte)v;
        }
        return new(Project.Size,rgb,Ms);
    }
    public static Cel From(Frame frame)
    {
        var cel=new Cel{Ms=Math.Clamp(frame.Delay,20,60000)};
        for(int y=0;y<16;y++)
        {
            var line=new char[64];
            for(int x=0;x<64;x++)
            {
                int i=(y*64+x)*3,best=int.MaxValue,index=0;
                for(int n=0;n<16;n++)
                {
                    int ink=Project.Inks[n],r=frame.Rgb[i]-(ink>>16),g=frame.Rgb[i+1]-((ink>>8)&255),b=frame.Rgb[i+2]-(ink&255);
                    int distance=r*r+g*g+b*b;
                    if(distance<best) {best=distance;index=n;}
                }
                line[x]=Project.Symbols[index];
            }
            cel.Rows[y]=new(line);
        }
        return cel;
    }
}

internal sealed class Project
{
    public const string Symbols=".@#*!abcdefghijk";
    public static readonly int[] Inks=[0,0x52FFD4,0x356BF1,0xFFCE38,0xFE3854,0xFFFFFF,0xFF852C,0xB45AFF,0x53D8FF,0x82ED58,0xFF83BC,0x995433,0x153471,0x248568,0x686D80,0xC5C6D8];
    public static readonly Matrix Size=new(64,16);
    public static readonly JsonSerializerOptions Json=new(JsonSerializerDefaults.Web){WriteIndented=true,UnmappedMemberHandling=JsonUnmappedMemberHandling.Disallow};
    public static readonly Dictionary<string,string> Events=new()
    {
        ["left"]="Flèche gauche",["right"]="Flèche droite",["up"]="Flèche haut",["down"]="Flèche bas",
        ["tick"]="À chaque pas",["star"]="Sur une étoile",["danger"]="Sur un piège",["empty"]="Plus d’étoiles"
    };
    public static readonly Dictionary<string,string> Actions=new()
    {
        ["left"]="Aller à gauche",["right"]="Aller à droite",["up"]="Monter",["down"]="Descendre",
        ["fall"]="Faire tomber les objets",["collect"]="Prendre et marquer +1",["lose"]="Perdre",["win"]="Gagner",["score"]="Ajouter 1 point",["reset"]="Retour au départ"
    };
    public int Ipixel {get;set;}=1;
    public List<GameControl>? Controls {get;set;}
    public string Name {get;set;}="Mon projet";
    public string Mode {get;set;}="animation";
    public int TickMs {get;set;}=300;
    public List<Cel> Frames {get;set;}=[new()];
    public List<Block> Blocks {get;set;}=[];
    public Project Validate()
    {
        void Require(bool ok,string why){ if(!ok) throw new InvalidDataException(why); }
        Require(Mode is "animation" or "game","mode = animation ou game");
        Require(Ipixel==1 && (Controls==null || (Controls.Count<=6 && Controls.All(c=>c.Dir is "left" or "right" or "up" or "down"))),"Version de projet ou contrôles invalides.");
        Require(Name is {Length:>0 and <=100},"Nom de 1 à 100 caractères.");
        Require(TickMs is >=50 and <=5000,"tickMs doit être compris entre 50 et 5000.");
        Require(Frames is {Count:>=1 and <=600},"1 à 600 images.");
        foreach(var f in Frames)
        {
            Require(f is {Ms:>=20 and <=60000} && f.Rows is {Length:16},"Chaque image doit avoir 16 lignes et une durée de 20 à 60000 ms.");
            Require(f.Rows.All(l=>l is {Length:64} && l.All(c=>Symbols.Contains(c))),"Chaque ligne exige 64 caractères de la palette "+Symbols);
        }
        Require(Blocks is {Count:<=64} && Blocks.All(b=>b!=null && Events.ContainsKey(b.When) && Actions.ContainsKey(b.Do)),"Bloc inconnu. Consulte iPixelMaker schema.");
        if(Mode=="game")
        {
            Require(Frames.Count==1,"Un jeu contient un plateau.");
            Require(Frames[0].Rows.Sum(line=>line.Count(c=>c=='@'))==1,"Place exactement un joueur vert @.");
        }
        return this;
    }
    public void Save(string path)=>File.WriteAllText(path,JsonSerializer.Serialize(Validate(),Json),new UTF8Encoding(false));
    public static Project Read(string path)
    {
        if(path!="-" && new FileInfo(path).Length>8*1024*1024)throw new InvalidDataException("Projet trop grand.");
        var json=path=="-"?Console.In.ReadToEnd():File.ReadAllText(path);
        return (JsonSerializer.Deserialize<Project>(json,Json)??throw new InvalidDataException("Projet vide.")).Validate();
    }
    public static Project Import(string path)
    {
        var frames=Visuals.Read(path,Size,Fit.Contain);
        if(frames.Length>600)throw new InvalidDataException("600 images maximum pour l’éditeur.");
        return new Project{Name=Path.GetFileNameWithoutExtension(path),Frames=frames.Select(Cel.From).ToList()}.Validate();
    }
    public static Project New(string kind)
    {
        var p=new Project();
        if(kind=="gif")return p;
        if(kind=="demo")
        {
            p.Name="Comète"; p.Frames.Clear();
            for(int n=0;n<12;n++)
            {
                Cel f=new(){Ms=140};
                int x=5+n*5,y=(int)(7+4*Math.Sin(n*.6));
                for(int k=0;k<12;k++)f.Put((x-k+64)%64,y,"aa@hhhhcciii"[k]);
                f.Put(x,y-1,'*');f.Put(x,y+1,'*');
                p.Frames.Add(f);
            }
            return p;
        }
        if(kind is not ("maze" or "rain")) throw new ArgumentException("Choisis gif, demo, maze ou rain.");
        p.Mode="game";p.Name=kind=="maze"?"Chasse aux étoiles":"Pluie de pixels";
        p.Blocks=[new("left","left"),new("right","right")];
        var board=p.Frames[0];
        if(kind=="maze")
        {
            p.Blocks.AddRange([new("up","up"),new("down","down")]);
            for(int x=0;x<64;x++){board.Put(x,0,'#');board.Put(x,15,'#');}
            for(int y=1;y<15;y++){board.Put(0,y,'#');board.Put(63,y,'#');}
            for(int n=1;n<6;n++)
            {
                for(int y=0;y<10;y++) board.Put(n*10,y+(n%2==1?1:5),'#');
                board.Put(n*10-3,n%2==1?12:3,'*');
                board.Put(n*10+4,7,'!');
            }
            board.Put(3,7,'@');board.Put(4,7,'*');board.Put(60,8,'*');
        }
        else
        {
            p.TickMs=360; p.Blocks.Add(new("tick","fall")); board.Put(32,15,'@');
            for(int i=0;i<10;i++) board.Put(20+(i*7)%23,i%13,i%3==0?'!':'*');
            board.Put(32,12,'*');
        }
        p.Blocks.AddRange([new("star","collect"),new("danger","lose"),new("empty","win")]);
        return p;
    }
}

internal sealed class Game
{
    private readonly Project _project;
    private readonly Cel _map;
    private readonly int _sx,_sy;
    public int X{get;private set;}
    public int Y{get;private set;}
    public int Score{get;private set;}
    public string State{get;private set;}="playing";
    public Game(Project project)
    {
        _project=project.Validate();
        if(project.Mode!="game")throw new InvalidDataException("Sélectionne un jeu.");
        _map=project.Frames[0].Clone();
        Y=_sy=Array.FindIndex(_map.Rows,line=>line.Contains('@'));
        X=_sx=_map.Rows[Y].IndexOf('@');
        _map.Put(X,Y,'.');
    }
    public Cel View()
    {
        var result=_map.Clone();
        result.Put(X,Y,State=="lost"?'!':'@');
        return result;
    }
    private void Move(int dx,int dy)
    {
        int x=X+dx,y=Y+dy;
        if(x is >=0 and <64 && y is >=0 and <16 && _map.Rows[y][x]!='#') {X=x;Y=y;}
    }
    public void Step(string trigger)
    {
        if(trigger is not ("left" or "right" or "up" or "down" or "tick")) throw new InvalidDataException("Entrée de jeu invalide.");
        foreach(var block in _project.Blocks)
        {
            if(State!="playing")return;
            bool matches=block.When switch
            {
                "star"=>_map.Rows[Y][X]=='*', "danger"=>_map.Rows[Y][X]=='!',
                "empty"=>!_map.Rows.Any(l=>l.Contains('*')), _=>block.When==trigger
            };
            if(!matches)continue;
            switch(block.Do)
            {
                case "left":Move(-1,0);break; case "right":Move(1,0);break;
                case "up":Move(0,-1);break; case "down":Move(0,1);break;
                case "collect":if(_map.Rows[Y][X]=='*'){_map.Put(X,Y,'.');Score++;}break;
                case "score":Score++;break;
                case "reset":X=_sx;Y=_sy;break;
                case "win":State="won";break;case "lose":State="lost";break;
                case "fall":
                    var old=_map.Clone();
                    for(int y=0;y<16;y++)for(int x=0;x<64;x++)
                        if(old.Rows[y][x] is '*' or '!') _map.Put(x,y,'.');
                    for(int y=0;y<16;y++)for(int x=0;x<64;x++)
                        if(old.Rows[y][x] is '*' or '!' && _map.Rows[(y+1)%16][x]!='#') _map.Put(x,(y+1)%16,old.Rows[y][x]);
                    break;
            }
        }
    }
}
