using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Input;
using System.Windows.Media;
using System.Windows.Threading;
using static IPixelDmd.Ui;

namespace IPixelDmd;

internal sealed partial class ArcadeWindow:Window
{
    private readonly ArcadeRuntime _engine;
    private readonly DispatcherTimer _timer=new();
    private readonly Image _leds=new(){Stretch=Stretch.Uniform};
    private readonly StackPanel _pad=Row();
    private readonly Dictionary<string,Button> _games=new();
    private readonly TextBlock _title=Label("",19,0xF5F7FF,true),_info=Label("",13,0xA7B3C9),
        _score=Label("",16,0x63F0C0,true),_goal=Label(""),_state=Label("",13,0xB7C7DA);
    private readonly ComboBox _targets=new(){MinWidth=185,MaxWidth=260,Height=31,VerticalContentAlignment=VerticalAlignment.Center,Margin=new Thickness(5)};
    private readonly Button _pause,_connect;
    private Title _game=null!;
    private Playfield _view=null!;
    private long _best,_saved;
    private int _held,_taps,_valid;
    private bool _ready=true,_busy,_closed;
    private Reply? _target;
    private Frame? _waiting;
    private int _epoch;
    private static readonly (string Name,int Key,string Label)[] Controls=[
        ("left",1,"←"),("up",4,"↑"),("down",8,"↓"),("right",2,"→"),("action",16,"Space"),("bomb",Gamepad.Bomb,"Bomb   X"),
        ("aimLeft",32,"←"),("aimUp",128,"↑"),("aimDown",256,"↓"),("aimRight",64,"→")];
    public ArcadeWindow(ArcadeRuntime engine,string id)
    {
        _engine=engine;
        Init(this,"iPixel Arcade  ·  PixelH",1000,724);
        var root=new DockPanel{Margin=new Thickness(18,10,18,10),Background=Background};
        Content=root;
        var banner=new DockPanel();
        _targets.Items.Add("Current Studio display");
        foreach(var p in Profiles.All())_targets.Items.Add(p.Name);
        _targets.SelectedIndex=0;
        _connect=Btn("Play on panel",Output,0x63F0C0,154);
        _phoneButton=Btn("Phone",OpenPhone,0x425076,105);
        Ui.Dock(banner,Row(_phoneButton,_targets,_connect),System.Windows.Controls.Dock.Right);
        banner.Children.Add(Row(Label("iPixel Arcade",23,0xF4F7FF,true),Label("PixelH",18,0x63F0C0,true),_padLabel));
        Ui.Dock(root,banner);
        var shelf=new System.Windows.Controls.Primitives.UniformGrid{Rows=2,Margin=new Thickness(0,7,0,6)};
        foreach(var title in _engine.Titles)
        {
            _engine.Select(title.Id);
            var shot=_engine.Snapshot().Draw(title);
            var b=Btn("",()=>Choose(title.Id));b.Height=60;b.Padding=new Thickness(3);
            var mini=new Image{Source=Leds.Draw(shot,4),Width=90,Height=23};
            var caption=Label(title.Name,13,0xE2ECFA,true);
            caption.Margin=new Thickness(2,3,2,3);
            var legend=new Viewbox{Child=caption,Stretch=Stretch.Uniform,StretchDirection=StretchDirection.DownOnly,
                HorizontalAlignment=HorizontalAlignment.Left};
            b.Content=Col(mini,legend);b.ToolTip=title.Goal;
            _games[title.Id]=b;shelf.Children.Add(b);
        }
        Ui.Dock(root,shelf);
        var head=new DockPanel();
        Ui.Dock(head,_score,System.Windows.Controls.Dock.Right);head.Children.Add(Row(_title,_info));
        Ui.Dock(root,head);
        _goal.TextWrapping=TextWrapping.Wrap;
        var bottom=Col(Card(_goal,8));
        _pause=Btn("Start",Toggle,0x63F0C0,112);
        var controls=new DockPanel();
        Ui.Dock(controls,Row(_pause,Btn("Restart   R",()=>Choose(_game.Id))),System.Windows.Controls.Dock.Right);
        controls.Children.Add(_pad);bottom.Children.Add(controls);
        var status=new DockPanel();
        var level=Label("20%",13);level.Width=35;
        _light.ValueChanged+=(_,_)=>level.Text=((int)_light.Value)+"%";
        Ui.Dock(status,Row(_light,level,Btn("Set brightness",Brightness)),System.Windows.Controls.Dock.Right);
        status.Children.Add(_state);bottom.Children.Add(status);Ui.Dock(root,bottom,System.Windows.Controls.Dock.Bottom);
        root.Children.Add(Card(_leds,9));
        _timer.Tick+=(_,_)=>Tick();
        PreviewKeyDown+=(_,e)=>{
            int bit=Bit(e.Key);
            if(_targets.IsDropDownOpen)return;
            if(bit!=0){if(!e.IsRepeat)Press(bit);e.Handled=true;}
            else if(e.Key is Key.P or Key.Escape or Key.R){
                if(!e.IsRepeat){if(e.Key==Key.R)Choose(_game.Id);else Toggle();}
                e.Handled=true;
            }
        };
        PreviewKeyUp+=(_,e)=>_held&=~Bit(e.Key);
        Gamepad.Watch(this,(mask,pressed,on)=>Controller(mask,pressed,on));
        Deactivated+=(_,_)=>{_gamepad=0;_held=0;if(_timer.IsEnabled&&_phone?.Paired!=true)Toggle();};
        Closed+=async(_,_)=>{_closed=true;_timer.Stop();_waiting=null;_epoch++;Save();await PhoneOff();};
        Choose(id);
    }
    private static int Bit(Key key)=>key switch{Key.Left=>1,Key.Right=>2,Key.Up=>4,Key.Down=>8,Key.Space=>16,Key.X=>Gamepad.Bomb,
        Key.Q or Key.A=>32,Key.D=>64,Key.Z or Key.W=>128,Key.S=>256,_=>0};
    private string RecordFile=>Path.Combine(Path.GetDirectoryName(Control.SettingsFile)!,"scores",_game.Id+".txt");
    private void Save()
    {
        if(_best<=_saved)return;
        try{
            Directory.CreateDirectory(Path.GetDirectoryName(RecordFile)!);
            if(!long.TryParse(File.Exists(RecordFile)?File.ReadAllText(RecordFile):"",out long existing)||existing<_best)
                File.WriteAllText(RecordFile,_best.ToString());
            _saved=_best;
        }catch(Exception e)when(e is IOException or UnauthorizedAccessException){_state.Text="High score saved in memory only.";}
    }
    private void Choose(string id)
    {
        _timer.Stop();_ready=true;_held=_taps=_valid=0;_waiting=null;
        if(_game!=null)Save();
        _game=_engine.Select(id);_best=0;
        try{if(File.Exists(RecordFile))long.TryParse(File.ReadAllText(RecordFile),out _best);}
        catch(Exception e)when(e is IOException or UnauthorizedAccessException){}
        _saved=_best;
        foreach(var pair in _games)pair.Value.Background=Paint(pair.Key==id?0x185D51:0x232B3A);
        _pad.Children.Clear();
        foreach(var c in Controls.Where(c=>_game.Controls.Contains(c.Name))){
            if(c.Key==32)_pad.Children.Add(Label("Aim",13));
            _valid|=c.Key;
            var b=Btn(c.Key==16?_game.Action+"   Space":c.Label,()=>{},c.Key>16?0x804176:0x344259,c.Key==16?128:c.Key==Gamepad.Bomb?105:60);
            b.Height=42;b.FontSize=c.Key is 16 or Gamepad.Bomb?14:22;b.Focusable=false;
            b.PreviewMouseLeftButtonDown+=(_,e)=>{b.CaptureMouse();Press(c.Key);e.Handled=true;};
            b.PreviewMouseLeftButtonUp+=(_,e)=>{b.ReleaseMouseCapture();_held&=~c.Key;e.Handled=true;};
            b.LostMouseCapture+=(_,_)=>_held&=~c.Key;
            _pad.Children.Add(b);
        }
        _timer.Interval=TimeSpan.FromMilliseconds(_game.Ms);
        _goal.Text=_game.Goal;_title.Text=_game.Name;
        Refresh();
    }
    private void Press(int bit)
    {
        if((_valid&bit)==0||_view.State!="playing"||(!_ready&&!_timer.IsEnabled))return;
        _held|=bit;_taps|=bit;
        if(_ready){_ready=false;_timer.Start();Tick();}
    }
    private void Toggle()
    {
        _held=_taps=0;
        if(_timer.IsEnabled){_timer.Stop();Save();}
        else{_ready=false;_timer.Start();}
        Refresh();
    }
    private void Tick()
    {
        _engine.Step((_held|_taps|_gamepad|_mobile)&_valid);_taps=0;Refresh();
    }
    private void Refresh()
    {
        _view=_engine.Snapshot();
        var frame=_view.Draw(_game);
        _leds.Source=Leds.Draw(frame,12);
        _best=Math.Max(_best,_view.Score);
        bool over=_view.State=="lost";
        if(over)Save();
        _score.Text=$"Score  {_view.Score}     Best  {_best}      Lives  {_view.Lives}     Level  {_view.Stage}";
        _info.Text=_view.Detail;
        _pause.Content=_ready?"Start":_timer.IsEnabled?"Pause   P":"Resume";
        string output=_target==null?"Local preview":_target.Device!.Name+"   "+_target.Size;
        _state.Text=output+"     ·     "+(_ready?"Press a control to start.":!_timer.IsEnabled?"Paused. Press P to resume.":over?"Game over. Restarting automatically.":"P to pause. R to restart.");
        FeedPhone();
        if(_target!=null){_waiting=frame;if(!_busy)Flush();}
    }
    private void Local()
    {
        _epoch++;_waiting=null;_target=null;_connect.Content="Play on panel";_targets.IsEnabled=true;
    }
    private async void Output()
    {
        if(_timer.IsEnabled)Toggle();
        if(_target!=null){Local();Refresh();return;}
        _connect.IsEnabled=_targets.IsEnabled=false;
        try
        {
            _state.Text="Connecting…";
            var chosen=_targets.SelectedIndex==0?null:Profiles.Get((string)_targets.SelectedItem)??throw new IOException("Display not found.");
            var response=await Control.AskAsync(new("connect",chosen));
            if(_closed)return;
            _target=response;_epoch++;
            _connect.Content="Local preview";Refresh();
        }
        catch(Exception){Local();_state.Text="Could not connect. Check the display in iPixel Studio.";}
        finally{_connect.IsEnabled=true;}
    }
    // Never queue a backlog during a slow BLE transmission. Pin the device
    // selected on connection so a Studio switch cannot redirect the game.
    private async void Flush()
    {
        _busy=true;
        try{
            while(!_closed&&_target is { } target&&_waiting is { } next){
                _waiting=null;
                int epoch=_epoch;
                try{
                    await Control.AskAsync(new("display",Frames:[next.Resize(target.Size)],Label:"Arcade",Expected:target.Device!.Address));
                }catch(Exception){
                    if(epoch!=_epoch)continue;
                    Local();if(_timer.IsEnabled)Toggle();_state.Text="Panel disconnected or changed. Check the target in iPixel Studio.";
                }
            }
        }finally{_busy=false;}
    }
    internal void Snapshot(string path)=>Leds.Snapshot((FrameworkElement)Content,path,952,662);
}
