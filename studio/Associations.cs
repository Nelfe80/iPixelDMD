using System;
using System.Collections.Generic;
using System.Linq;
using System.Windows;
using System.Windows.Controls;
using static IPixelDmd.Ui;
using Device=IPixelDmd.Panel;

namespace IPixelDmd;

internal sealed class Associations:Window
{
    private readonly Device[] _scanned;
    private readonly ComboBox _devices=new(){Width=345,Height=32,VerticalContentAlignment=VerticalAlignment.Center};
    private readonly TextBox _alias=Entry("",145),_x=Entry("0",56),_y=Entry("0",56),_name=Entry(Lang.T("My wall"),150);
    private readonly ComboBox _rotation=new(){Width=72,Height=32,ItemsSource=new[]{0,90,180,270},SelectedIndex=0,VerticalContentAlignment=VerticalAlignment.Center};
    private readonly List<Tile> _tiles=[];
    private readonly ListBox _placed=new(){Height=105,Margin=new(5)};
    private readonly TextBlock _note=Label(""),_summary=Label("");
    public Device? Selection {get;private set;}
    public Associations(Device[] scanned,Device? chosen)
    {
        _scanned=scanned;
        Init(this,Lang.T("Panels and walls"),764,522);
        ResizeMode=ResizeMode.NoResize;
        WindowStartupLocation=WindowStartupLocation.CenterOwner;
        Content=new StackPanel{Margin=new(14),Children={
            Label("Panels and walls",20,0xF5F7FF,true),
            Card(Col(Row(_devices,_alias,Btn("Name",()=>Run(Save)),Btn("Forget",()=>Run(Forget))),
                Label("Select a panel by address and give it a local name.",12,0xB5C4D5))),
            Card(Col(Label("Build a wall",16,0xF5F7FF,true),
                Row(Label("X"),_x,Label("Y"),_y,Label("Rotation"),_rotation,Btn("＋ Place panel",()=>Run(Add)),Btn("Remove",Remove)),
                _placed,_summary,
                Row(_name,Btn("Create wall",()=>Run(Create),0x255E52),Btn("Use selection",Use,0x63F0C0)))),
            _note
        }};
        _devices.SelectionChanged+=(_,_)=>{if(_devices.SelectedItem is Device d)_alias.Text=d.Name;};
        Refresh(chosen);Render();
    }
    private Device Current=>_devices.SelectedItem as Device??throw new InvalidOperationException(Lang.T("Select a panel."));
    private void Run(Action a){try{a();}catch(Exception e){_note.Text=e.Message;}}
    private void Refresh(Device? chosen)
    {
        var list=Profiles.All().Concat(_scanned).DistinctBy(p=>p.Address).ToArray();
        _devices.ItemsSource=list;
        _devices.SelectedItem=list.FirstOrDefault(p=>p.Address==chosen?.Address)??list.FirstOrDefault();
    }
    private void Use()=>Run(()=>{Selection=Current;DialogResult=true;});
    private void Save(){var saved=Profiles.Save(_alias.Text,Current);Refresh(saved);_note.Text=Lang.T("Name saved.");}
    private void Forget(){Profiles.Forget(Current.Name);Refresh(null);_note.Text=Lang.T("Panel or wall forgotten.");}
    private void Add()
    {
        if(Current.Tiles!=null || _tiles.Any(t=>t.Panel.Address==Current.Address))throw new InvalidOperationException(Lang.T("Select a different individual panel."));
        int x=int.Parse(_x.Text),y=int.Parse(_y.Text);
        var tile=new Tile(Current,x,y,(int)_rotation.SelectedItem);
        _tiles.Add(tile);
        _x.Text=(x+tile.Footprint(new(64,16)).Width).ToString();Render();
    }
    private void Remove(){if(_placed.SelectedIndex>=0){_tiles.RemoveAt(_placed.SelectedIndex);Render();}}
    private void Create()
    {
        var wall=Profiles.Wall(_name.Text,_tiles.ToArray());
        Refresh(wall);_note.Text=Lang.T("Wall saved. Select the wall, then click Connect.");
    }
    private void Render()
    {
        _placed.ItemsSource=_tiles.Select(t=>$"{t.Panel.Name}    ·    {t.Panel.Mac}    ·    X {t.X}    Y {t.Y}    ·    {t.Rotation}°").ToArray();
        _summary.Text=Lang.T("Coordinates start at the top left. Stack two 64 × 16 panels at (0,0) and (0,16).");
        if(_tiles.Count>0)
        {
            try{_summary.Text=Lang.T("Estimate for 64 × 16 panels   ·   ")+Tile.Layout(_tiles.ToArray(),_tiles.Select(t=>new Matrix(64,16)).ToArray())+Lang.T("   ·   Verified on connection");}
            catch(Exception e){_summary.Text=e.Message;}
        }
    }
}
