using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;

namespace IPixelDmd;

internal sealed class WallDisplay:IDisplay
{
    private readonly List<PanelLink> _links=[];
    private readonly Tile[] _tiles;
    private WallDisplay(Tile[] tiles)=>_tiles=tiles;
    public Matrix Size{get;private set;}
    public bool Connected=>_links.Count==_tiles.Length && _links.All(l=>l.Connected);
    public static async Task<WallDisplay> OpenAsync(Tile[] tiles,CancellationToken ct,Action<string>? trace)
    {
        var display=new WallDisplay(tiles);
        using var limit=CancellationTokenSource.CreateLinkedTokenSource(ct);
        limit.CancelAfter(TimeSpan.FromSeconds(35));
        try
        {
            foreach(var tile in tiles)
                display._links.Add(await PanelLink.ConnectAsync(tile.Panel,limit.Token,trace));
            display.Size=Tile.Layout(tiles,display._links.Select(l=>l.Size).ToArray());
            return display;
        }
        catch{display.Dispose();throw;}
    }
    public async Task<byte[]> CommandAsync(byte[] cmd,CancellationToken ct=default)
    {
        var results=await Task.WhenAll(_links.Select(link=>link.CommandAsync(cmd,ct)));
        return results[0];
    }
    public Task DrawAsync(Frame f,CancellationToken ct)=>Task.WhenAll(_links.Select((link,i)=>link.ShowAsync(_tiles[i].Cut(f,link.Size).Png(),ct)));
    public Task ShowAsync(byte[] png,CancellationToken ct=default,bool gif=false)=>throw new NotSupportedException("Les murs reçoivent uniquement des images décomposées.");
    public void Dispose(){foreach(var link in _links)link.Dispose();_links.Clear();}
}
