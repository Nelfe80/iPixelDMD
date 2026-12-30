using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Text.Json;

namespace IPixelDmd;

internal sealed record Tile(Panel Panel,int X,int Y,int Rotation=0)
{
    internal Matrix Footprint(Matrix physical)=>Rotation is 90 or 270?new(physical.Height,physical.Width):physical;
    internal Frame Cut(Frame f,Matrix size)
    {
        byte[] rgb=new byte[size.Pixels*3];
        for(int y=0;y<size.Height;y++)
        for(int x=0;x<size.Width;x++)
        {
            var (sx,sy)=Rotation switch
            {
                90=>(size.Height-1-y,x),180=>(size.Width-1-x,size.Height-1-y),
                270=>(y,size.Width-1-x),_=>(x,y)
            };
            Buffer.BlockCopy(f.Rgb,((Y+sy)*f.Size.Width+X+sx)*3,rgb,(y*size.Width+x)*3,3);
        }
        return new(size,rgb);
    }
    internal static Matrix Layout(Tile[] tiles,Matrix[] sizes)
    {
        if(tiles.Length==0 || tiles.Length>16 || sizes.Length!=tiles.Length || tiles.Select(t=>t.Panel.Address).Distinct().Count()!=tiles.Length)
            throw new InvalidDataException(Lang.T("Place between 1 and 16 distinct panels."));
        int w=0,h=0;
        var areas=new List<System.Drawing.Rectangle>();
        for(int i=0;i<tiles.Length;i++)
        {
            var t=tiles[i];
            if(t.Panel.Tiles!=null || t.X is <0 or >1023 || t.Y is <0 or >255 || t.Rotation is not (0 or 90 or 180 or 270))
                throw new InvalidDataException(Lang.T("Invalid position or rotation."));
            var d=t.Footprint(sizes[i]);var rect=new System.Drawing.Rectangle(t.X,t.Y,d.Width,d.Height);
            if(areas.Any(a=>a.IntersectsWith(rect)))throw new InvalidDataException(Lang.T("Two panels overlap."));
            areas.Add(rect);w=Math.Max(w,rect.Right);h=Math.Max(h,rect.Bottom);
        }
        if(w>1024 || h>256)throw new InvalidDataException(Lang.T("The wall exceeds 1024 × 256."));
        return new(w,h);
    }
}

internal static class Profiles
{
    internal static string FileName=>Path.Combine(Path.GetDirectoryName(Control.SettingsFile)!,"profiles.json");
    internal static List<Panel> All()=>File.Exists(FileName)?JsonSerializer.Deserialize<List<Panel>>(File.ReadAllText(FileName))??[]:[];
    internal static Panel? Get(string name)=>All().FirstOrDefault(p=>string.Equals(p.Name,name,StringComparison.OrdinalIgnoreCase));
    private static void Write(List<Panel> list)
    {
        Directory.CreateDirectory(Path.GetDirectoryName(FileName)!);
        string temp=FileName+"."+Guid.NewGuid().ToString("N");
        File.WriteAllText(temp,JsonSerializer.Serialize(list,new JsonSerializerOptions{WriteIndented=true}));
        File.Move(temp,FileName,true);
    }
    public static Panel Save(string name,Panel panel)
    {
        name=name.Trim();
        if(name.Length is 0 or >32 || name.IndexOfAny([';',',','@','\n','\r'])>=0)throw new InvalidDataException(Lang.T("Use 1 to 32 characters without @, commas or semicolons."));
        var list=All();
        if(list.Any(p=>p.Name.Equals(name,StringComparison.OrdinalIgnoreCase)&&p.Address!=panel.Address))
            throw new InvalidDataException(Lang.T("That name is taken. Choose another."));
        list.RemoveAll(p=>p.Address==panel.Address);
        var saved=panel with{Name=name};list.Add(saved);Write(list);return saved;
    }
    public static Panel Wall(string name,Tile[] tiles)
    {
        Tile.Layout(tiles,tiles.Select(t=>new Matrix(1,1)).ToArray());
        return Save(name,new((ulong)Random.Shared.NextInt64(1L<<49,1L<<62),0,name,0,tiles));
    }
    public static void Forget(string name)
    {
        var list=All();
        var p=list.SingleOrDefault(p=>p.Name.Equals(name,StringComparison.OrdinalIgnoreCase))??throw new IOException(Lang.T("Unknown panel or wall."));
        if(FrameBus.Running)throw new IOException(Lang.T("Disconnect the engine before forgetting a panel or wall."));
        if(list.Any(w=>w.Tiles?.Any(t=>t.Panel.Address==p.Address)==true))throw new IOException(Lang.T("Remove the wall before forgetting this panel."));
        list.Remove(p);Write(list);
        if(Control.LastPanel()?.Address==p.Address)File.WriteAllText(Control.SettingsFile,"null");
    }
}
