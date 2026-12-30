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
    private readonly Button _pause,_connect,_attract,_sound;
    private readonly ArcadeAudio _audio;
    private readonly Slider _volume=new(){Minimum=0,Maximum=100,Width=82,VerticalAlignment=VerticalAlignment.Center,ToolTip=Lang.T("Game volume")};
    private int _look=2,_previousVolume=32;
    private bool _demo,_demoSound;
    private static string OptionsFile=>Path.Combine(Path.GetDirectoryName(Control.SettingsFile)!,"arcade-display.txt");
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
    public ArcadeWindow(ArcadeRuntime engine,string id,bool preview=false)
    {
        _engine=engine;
        _audio=new ArcadeAudio(engine.Samples);
        _volume.Value=32;
        if(!preview)try{
            var options=File.ReadAllLines(OptionsFile);
            if(options.Length==2&&int.TryParse(options[0],out int look)&&int.TryParse(options[1],out int volume)){
                _look=Math.Clamp(look,0,engine.Looks.Length-1);
                _volume.Value=Math.Clamp(volume,0,100);
            }
        }catch(Exception e)when(e is IOException or UnauthorizedAccessException){}
        _audio.Volume=(int)_volume.Value;
        Init(this,"iPixel Arcade  ·  PixelH",1000,724);
        var root=new DockPanel{Margin=new Thickness(18,10,18,10),Background=Background};
        Content=root;
        var banner=new DockPanel();
        _targets.Items.Add(Lang.T("Current Studio display"));
        foreach(var p in Profiles.All())_targets.Items.Add(p.Name);
        _targets.SelectedIndex=0;
        _connect=Btn("Play on panel",Output,0x63F0C0,155);
        _phoneButton=Btn("Phone",OpenPhone,0x425076,98);
        _attract=Btn("Attract",()=>Choose(_game.Id,!_demo),0x215C58,87);
        var language=Lang.Picker(()=>{
            int index=_targets.SelectedIndex;
            _targets.Items[0]=Lang.T("Current Studio display");
            _targets.SelectedIndex=index;
            _connect.Content=Lang.T(_target==null?"Play on panel":"Local preview");
            _phoneButton.Content=Lang.T(_phone==null?"Phone":"Stop phone");
            _attract.Content=Lang.T(_demo?"Exit demo":"Attract");
            if(_padLabel.Text.Length>0)_padLabel.Text=Lang.T("Gamepad");
            if(_demo)_goal.Text=Lang.T("Automatic tour · Start or press a control to play this game.");
            UpdateAudioLabel();Refresh();
        });
        Ui.Dock(banner,Row(language,_attract,_phoneButton,_targets,_connect),System.Windows.Controls.Dock.Right);
        banner.Children.Add(Row(Label("iPixel Arcade",23,0xF4F7FF,true),Label("PixelH",16,0x63F0C0,true),_padLabel));
        Ui.Dock(root,banner);
        var shelf=new System.Windows.Controls.Primitives.UniformGrid{Rows=3,Margin=new Thickness(0,7,0,6)};
        foreach(var title in _engine.Titles)
        {
            _engine.Select(title.Id);
            var shot=_engine.Snapshot().Draw(title);
            var b=Btn("",()=>Choose(title.Id));b.Height=53;b.Padding=new Thickness(3);
            var mini=new Image{Source=Leds.Draw(shot,4),Width=84,Height=21};
            var caption=Label(title.Name,13,0xE2ECFA,true);
            caption.Margin=new Thickness(2,2,2,1);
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
        var lookChoice=new ComboBox{ItemsSource=engine.Looks,SelectedIndex=_look,Width=95,Height=30,
            Margin=new Thickness(4),VerticalContentAlignment=VerticalAlignment.Center,ToolTip=Lang.T("Display effect")};
        lookChoice.SelectionChanged+=(_,_)=>{_look=lookChoice.SelectedIndex;SaveOptions();Refresh();};
        _sound=Btn("Sound",ToggleAudio,0x334966,82);
        _volume.ValueChanged+=(_,_)=>{
            if(_audio.Volume>0)_previousVolume=_audio.Volume;
            _audio.Volume=(int)_volume.Value;
            if(_demo)_demoSound=_audio.Volume>0;
            UpdateAudioLabel();
            if(_audio.Volume>0&&_timer.IsEnabled&&(!_demo||_demoSound))_audio.Play(_view with{Cue=null,Music=null});
        };
        _light.Margin=new Thickness(18,0,0,0);
        Ui.Dock(status,Row(lookChoice,_sound,_volume,_light,level,Btn("Set brightness",Brightness)),System.Windows.Controls.Dock.Right);
        status.Children.Add(_state);bottom.Children.Add(status);Ui.Dock(root,bottom,System.Windows.Controls.Dock.Bottom);
        root.Children.Add(Card(_leds,9));
        _timer.Tick+=(_,_)=>Tick();
        PreviewKeyDown+=(_,e)=>{
            int bit=Bit(e.Key);
            if(_targets.IsDropDownOpen||lookChoice.IsDropDownOpen)return;
            if(_demo&&(bit!=0||e.Key==Key.Enter)){if(!e.IsRepeat)StartDemoGame();e.Handled=true;return;}
            if(bit!=0){if(!e.IsRepeat)Press(bit);e.Handled=true;}
            else if(e.Key is Key.P or Key.Escape or Key.R){
                if(!e.IsRepeat){if(e.Key==Key.R)Choose(_game.Id);else Toggle();}
                e.Handled=true;
            }
        };
        PreviewKeyUp+=(_,e)=>_held&=~Bit(e.Key);
        Gamepad.Watch(this,(mask,pressed,on)=>Controller(mask,pressed,on));
        Deactivated+=(_,_)=>{_gamepad=0;_held=0;if(_timer.IsEnabled&&_phone?.Paired!=true){if(!_demo)Toggle();else if(_demoSound)ToggleAudio();}};
        Closed+=async(_,_)=>{_closed=true;_timer.Stop();_audio.Dispose();_waiting=null;_epoch++;Save();SaveOptions();await PhoneOff();};
        Choose(id=="attract"?"speed":id,id=="attract");
    }
    private void UpdateAudioLabel()=>_sound.Content=_audio.Volume>0&&(!_demo||_demoSound)?Lang.T("Sound"):Lang.T("Muted");
    private void ToggleAudio()
    {
        if(_demo){
            _demoSound=!_demoSound;
            if(!_demoSound)_audio.Stop();
            else if(_audio.Volume==0)_volume.Value=_previousVolume;
            UpdateAudioLabel();
        }else _volume.Value=_volume.Value>0?0:_previousVolume;
    }
    private void SaveOptions()
    {
        try{
            Directory.CreateDirectory(Path.GetDirectoryName(OptionsFile)!);
            File.WriteAllLines(OptionsFile,[_look.ToString(),_audio.Volume.ToString()]);
        }catch(Exception e)when(e is IOException or UnauthorizedAccessException){}
    }
    private static int Bit(Key key)=>key switch{Key.Left=>1,Key.Right=>2,Key.Up=>4,Key.Down=>8,Key.Space=>16,Key.X=>Gamepad.Bomb,
        Key.Q or Key.A=>32,Key.D=>64,Key.Z or Key.W=>128,Key.S=>256,_=>0};
    private string RecordFile=>Path.Combine(Path.GetDirectoryName(Control.SettingsFile)!,"scores",_game.Id+".txt");
    private void Save()
    {
        if(_demo||_best<=_saved)return;
        try{
            Directory.CreateDirectory(Path.GetDirectoryName(RecordFile)!);
            if(!long.TryParse(File.Exists(RecordFile)?File.ReadAllText(RecordFile):"",out long existing)||existing<_best)
                File.WriteAllText(RecordFile,_best.ToString());
            _saved=_best;
        }catch(Exception e)when(e is IOException or UnauthorizedAccessException){_state.Text=Lang.T("High score saved in memory only.");}
    }
    private void Choose(string id,bool demo=false)
    {
        _timer.Stop();_audio.Stop();_ready=!demo;_held=_taps=_valid=0;_waiting=null;
        if(_game!=null)Save();
        if(!demo)_demoSound=false;
        _demo=demo;UpdateAudioLabel();_attract.Content=demo?Lang.T("Exit demo"):"Attract";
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
        _goal.Text=demo?Lang.T("Automatic tour · Start or press a control to play this game."):_game.Goal;
        _title.Text=_game.Name;
        if(demo){_engine.DemoStep();_timer.Start();}
        Refresh();
    }
    private void StartDemoGame(){Choose(_game.Id);Toggle();}
    private void Press(int bit)
    {
        if(_demo){StartDemoGame();return;}
        if((_valid&bit)==0||_view.State!="playing"||(!_ready&&!_timer.IsEnabled))return;
        _held|=bit;_taps|=bit;
        if(_ready){_ready=false;_timer.Start();Tick();}
    }
    private void Toggle()
    {
        if(_demo){StartDemoGame();return;}
        _held=_taps=0;
        if(_timer.IsEnabled){_timer.Stop();_audio.Stop();Save();}
        else{_ready=false;_timer.Start();}
        Refresh();
    }
    private void Tick()
    {
        if(_demo){
            if(!_engine.DemoStep()){
                int next=(Array.IndexOf(_engine.Titles,_game)+1)%_engine.Titles.Length;
                Choose(_engine.Titles[next].Id,true);return;
            }
        }else _engine.Step((_held|_taps|_gamepad|_mobile)&_valid);
        _taps=0;Refresh();
    }
    private void Refresh()
    {
        _view=_engine.Snapshot(_look,_demoSound);
        var frame=_view.Draw(_game);
        _leds.Source=Leds.Draw(frame,12,_look>0);
        if((!_demo||_demoSound)&&_timer.IsEnabled)_audio.Play(_view);
        if(!_demo)_best=Math.Max(_best,_view.Score);
        bool over=_view.State=="lost";
        if(over)Save();
        _score.Text=$"Score  {_view.Score}     Best  {_best}      Lives  {_view.Lives}     Level  {_view.Stage}";
        _info.Text=_view.Detail;
        _pause.Content=_ready||_demo?"Start":_timer.IsEnabled?"Pause   P":"Resume";
        string output=_target==null?Lang.T("Local preview"):_target.Device!.Name+"   "+_target.Size;
        _state.Text=output+"     ·     "+(_ready?"Press a control to start.":!_timer.IsEnabled?"Paused. Press P to resume.":over?"Game over. Restarting automatically.":"P to pause. R to restart.");
        if(_demo){_state.Text=output+" · Attract";_score.Text="Attract · Press Start";}
        if(_audio.Unavailable)_sound.Content=Lang.T("No audio");
        FeedPhone();
        if(_target!=null){_waiting=frame;if(!_busy)Flush();}
    }
    private void Local()
    {
        _epoch++;_waiting=null;_target=null;_connect.Content=Lang.T("Play on panel");_targets.IsEnabled=true;
    }
    private async void Output()
    {
        if(_timer.IsEnabled&&!_demo)Toggle();
        if(_target!=null){Local();Refresh();return;}
        _connect.IsEnabled=_targets.IsEnabled=false;
        try
        {
            _state.Text=Lang.T("Connecting…");
            var chosen=_targets.SelectedIndex==0?null:Profiles.Get((string)_targets.SelectedItem)??throw new IOException(Lang.T("Display not found."));
            var response=await Control.AskAsync(new("connect",chosen));
            if(_closed)return;
            _target=response;_epoch++;
            _connect.Content=Lang.T("Local preview");Refresh();
        }
        catch(Exception){Local();_state.Text=Lang.T("Could not connect. Check the display in iPixel Studio.");}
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
                    Local();if(_timer.IsEnabled&&!_demo)Toggle();_state.Text=Lang.T("Panel disconnected or changed. Check the target in iPixel Studio.");
                }
            }
        }finally{_busy=false;}
    }
    internal void Snapshot(string path,int ticks,bool pilot)
    {
        if(ticks<0||ticks>500)throw new ArgumentOutOfRangeException(nameof(ticks));
        for(int i=0;i<ticks;i++){
            if(pilot)_engine.PilotStep();else _engine.Step(0);
            _view=_engine.Snapshot(_look);
        }
        if(ticks>0){
            _leds.Source=Leds.Draw(_view.Draw(_game),12,_look>0);
            _state.Text=Lang.T("Local preview     ·     Paused.");_pause.Content="Resume";_info.Text=_view.Detail;
            _score.Text=$"Score  {_view.Score}     Best  {_best}      Lives  {_view.Lives}     Level  {_view.Stage}";
        }
        Leds.Snapshot((FrameworkElement)Content,path,952,662);
    }
}
