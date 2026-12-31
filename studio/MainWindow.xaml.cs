using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Threading.Tasks;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Media;
using System.Windows.Threading;
using Microsoft.Win32;

namespace IPixelDmd;

public partial class MainWindow:Window
{
    private Matrix _size=new(64,16);
    private Frame[] _frames=[];
    private string? _file;
    private bool _ready,_busy,_connected,_paused,_polling;
    private int _index,_ink=0xFFB338,_revision;
    private readonly DispatcherTimer _anim=new(),_poll=new(){Interval=TimeSpan.FromSeconds(2)};
    private Panel[] _panels=[];
    private Panel[] _found=[];
    private Panel? _selected;
    private byte[]? _gif;
    private readonly DispatcherTimer _watch=new();
    private string? _current;
    private bool _open=true;

    public MainWindow()
    {
        InitializeComponent();
        LanguageMenu.Content=Lang.Picker(()=>{
            if(_selected==null)DeviceName.Text=Lang.T("Choose a panel");
            Connect.Content=Lang.T(_connected||FrameBus.Running?"Disconnect":"Connect");
            if(!_watch.IsEnabled&&!TextTab.IsChecked.GetValueOrDefault())
                Description.Text=Lang.Reword(Description.Text);
            Send.Content=Lang.T(_watch.IsEnabled?"Stop watching":WatchTab.IsChecked==true?"Watch file":"Send to panel");
            Pause.Content=_paused?Lang.T("Play"):"Pause";
            Notice.Text=Lang.Reword(Notice.Text);
            Notice.ToolTip=Notice.Text;
        });
        Lang.Template(this);
        English.IsChecked=!Lang.French;
        Level.ValueChanged+=(_,_)=>Percent.Text=$"{Level.Value:0} %";
        Fixed.IsChecked=FitTab.IsChecked=Sharp.IsChecked=DemoTab.IsChecked=true;
        Speed.ValueChanged+=(_,_)=>RefreshContent();
        for(int i=0;i<16;i++) Brand.Children.Add(new Border{Margin=new Thickness(1),CornerRadius=new CornerRadius(1),
            Background=Brush(i is 0 or 3 or 10 or 12?0x31665A:0x63F0C0)});
        foreach(int color in new[]{0xFFB338,0xF04D65,0xEB83FF,0x759BFF,0x39DEFF,0x47F1AA,0xFFFFFF})
        {
            var b=new Button{Background=Brush(color),Width=26,Height=26,Padding=new Thickness(0),Margin=new Thickness(0,0,6,0),ToolTip=$"#{color:X6}"};
            b.Click+=(_,_)=>{_ink=color;RefreshContent();};
            Inks.Children.Add(b);
        }
        _anim.Tick+=(_,_)=>{if(_frames.Length>1){_index=(_index+1)%_frames.Length;Draw();}};
        _poll.Tick+=async (_,_)=>await UpdateStatus();
        Loaded+=async (_,_)=>{
            await UpdateStatus();
            if(!_connected) await Run(Scan);
            _poll.Start();
        };
        _watch.Tick+=async (_,_)=>{if(!_busy)await Run(ReadSource);};
        Closed+=(_,_)=>{_anim.Stop();_poll.Stop();_watch.Stop();};
        _ready=true;
        RefreshContent();
        Note(Lang.T("Connect a Bluetooth panel to show the test pattern."));
    }

    internal void Snapshot(string path)
    {
        var root=(Grid)Content;
        root.Background=Background;
        root.Margin=new Thickness(0);
        var wrapper=new Border{Background=Background,Padding=new Thickness(24,16,24,12)};
        System.Windows.Documents.TextElement.SetForeground(wrapper,Foreground);
        Content=null;wrapper.Child=root;
        Leds.Snapshot(wrapper,path,940,666);
    }

    static SolidColorBrush Brush(int rgb)=>new(Color.FromRgb((byte)(rgb>>16),(byte)(rgb>>8),(byte)rgb));
    private void Note(string message,bool error=false)
    {
        Notice.Text=Lang.Reword(message);
        Notice.ToolTip=Notice.Text;
        Notice.Foreground=Brush(error?0xFF9B88:0xBBC6D7);
    }

    private async Task Run(Func<Task> work)
    {
        if(_busy) return;
        _busy=true; Connect.IsEnabled=ScanButton.IsEnabled=Send.IsEnabled=false;
        try {await work();}
        catch(Exception ex) {Note(ex.Message,true);}
        finally {_busy=false;Connect.IsEnabled=true;ScanButton.IsEnabled=!_connected;Send.IsEnabled=_frames.Length>0;}
    }

    private void RetroBatClick(object sender,RoutedEventArgs e)
    {
        try
        {
            using var setup=System.Diagnostics.Process.Start(new System.Diagnostics.ProcessStartInfo(
                Path.Combine(AppContext.BaseDirectory,"iPixelDMD.exe"),"pinball --retrobat")
                {UseShellExecute=false,CreateNoWindow=true,WorkingDirectory=AppContext.BaseDirectory});
        }
        catch(Exception ex){Note(ex.Message,true);}
    }

    private async Task Scan()
    {
        Note(Lang.T("Scanning for Bluetooth panels…"));
        _found=await Discovery.ScanAsync(5);
        _panels=Profiles.All().Concat(_found).DistinctBy(p=>p.Address).ToArray();
        var last=Control.LastPanel();
        _selected=_panels.FirstOrDefault(x=>x.Address==last?.Address)??(last==null && _panels.Length==1?_panels[0]:null);
        DeviceName.Text=_selected?.Name??Lang.T("Choose a panel");
        Note(_panels.Length switch{0=>Lang.T("No panels found. Close the mobile app and scan again."),1=>Lang.T("Panel found. Click Connect."),_=>Lang.T("Choose your panel from the list.")});
    }

    private async void Manage(object sender,RoutedEventArgs e)=>await Run(async ()=>{
        var known=_selected!=null && _selected.Tiles==null?_found.Append(_selected).DistinctBy(p=>p.Address).ToArray():_found;
        var dialog=new Associations(known,_selected){Owner=this};
        bool apply=dialog.ShowDialog()==true;
        _panels=Profiles.All().Concat(_found).DistinctBy(p=>p.Address).ToArray();
        if(apply && dialog.Selection is Panel selected)
        {
            if(FrameBus.Running && _selected?.Address!=selected.Address)
            {
                StopWatch();await Control.AskAsync(new("stop"));await Task.Delay(250);
                SetState(new(true,""));
            }
            _selected=selected;DeviceName.Text=selected.Name;
            Note(Lang.T("Selected panel · ")+selected.Name);
        }
    });

    private async void PickDevice(object sender,RoutedEventArgs e)
    {
        if(_connected) { Note(Lang.T("Disconnect before selecting another panel."));return; }
        if(_panels.Length==0) await Run(Scan);
        if(_panels.Length==0)return;
        var list=new ContextMenu{PlacementTarget=Devices,Placement=System.Windows.Controls.Primitives.PlacementMode.Bottom};
        foreach(var p in _panels)
        {
            var item=new MenuItem{Header=p.ToString()};
            item.Click+=(_,_)=>{_selected=p; DeviceName.Text=p.Name;};
            list.Items.Add(item);
        }
        list.IsOpen=true;
    }

    private void SetState(Reply r)
    {
        _connected=r.Connected;
        Signal.Fill=Brush(_connected?0x60F0B7:0x738098);
        if(_connected) _selected=r.Device;
        DeviceName.Text=_selected?.Name??Lang.T("Choose a panel");
        Connect.Content=_connected||FrameBus.Running?Lang.T("Disconnect"):Lang.T("Connect");
        ScanButton.IsEnabled=!_busy&&!_connected;
        EngineState.Text=_connected?Lang.T("Bluetooth connected"):FrameBus.Running?Lang.T("Waiting for the panel"):Lang.T("Offline");
        Source.Text=r.Count>0?$"{r.Source}  ·  {r.Count} {Lang.T("frames sent")}":Lang.T("No frames");
        if(_connected && _size!=r.Size)
        {
            _size=r.Size; Resolution.Text=_size.ToString(); RefreshContent();
        }
    }

    async Task UpdateStatus()
    {
        if(_busy || _polling)return;
        _polling=true;
        try { var r=await Control.AskAsync(new("status"));if(!_busy) SetState(r); }
        catch(Exception ex) { Note(ex.Message,true); }
        finally {_polling=false;}
    }

    private async Task<bool> Ensure()
    {
        if(_connected)return true;
        if(_selected==null) { Note(Lang.T("Choose a panel from the Bluetooth list."),true);return false; }
        Note(Lang.T("Connecting to ")+_selected.Name+"…");
        Matrix before=_size;
        var reply=await Control.AskAsync(new("connect",_selected));SetState(reply);Note(reply.Message);
        if(Soft.IsChecked==true) await Control.AskAsync(new("mode",Value:0));
        if(before!=_size){Note(Lang.T("Preview resized for this panel. Check the framing before sending."));return false;}
        return true;
    }

    private async void ToggleConnection(object sender,RoutedEventArgs e)=>await Run(async ()=>{
        if(_connected || FrameBus.Running)
        {
            StopWatch();
            var r=await Control.AskAsync(new("stop"));
            await Task.Delay(180); SetState(new(true,""));Note(r.Message);
        }
        else await Ensure();
    });
    private async void ScanClick(object sender,RoutedEventArgs e)=>await Run(Scan);
    private async void ModeChanged(object sender,RoutedEventArgs e)
    {
        if(_ready && FrameBus.Running)await Run(async ()=>Note((await Control.AskAsync(new("mode",Value:Sharp.IsChecked==true?1:0))).Message));
    }

    private async void PanelClick(object sender,RoutedEventArgs e)=>await Run(async ()=>{
        if(!await Ensure())return;
        var op=(string)((Button)sender).Tag;
        var req=op=="black"?new Request("display",Frames:[new(_size,new byte[_size.Pixels*3])],Label:Lang.T("Black")):new Request(op,Value:(int)Level.Value);
        var r=await Control.AskAsync(req); SetState(r);Note(r.Message);
    });
    private async void SendClick(object sender,RoutedEventArgs e)=>await Run(async ()=>{
        if(WatchTab.IsChecked==true)
        {
            if(_watch.IsEnabled){StopWatch();Note(Lang.T("File monitoring stopped."));return;}
            if(string.IsNullOrEmpty(LocalPath.Text)) { Note(Lang.T("Choose a file."),true);return; }
            if(!int.TryParse(Interval.Text,out int secs) || secs is <1 or >86400) throw new InvalidDataException(Lang.T("Enter an interval of 1 to 86400 seconds."));
            if(!await Ensure())return;
            _watch.Interval=TimeSpan.FromSeconds(secs);_current=null;
            _watch.Start();Send.Content=Lang.T("Stop watching");WatchPane.IsEnabled=false;
            await ReadSource();return;
        }
        if(!await Ensure() || _frames.Length==0)return;
        Note(Lang.T("Sending to panel…"));
        var r=await Control.AskAsync(new("display",Frames:_frames,Gif:_gif,Label:"Studio"));SetState(r);Note(r.Message);
    });
    private void StopWatch()
    {
        _watch.Stop();WatchPane.IsEnabled=true;Send.Content=Lang.T("Send to panel");_current=null;
    }
    private void BrowseSource(object sender,RoutedEventArgs e)
    {
        var dlg=new OpenFileDialog{Filter=Lang.French?"Données|*.txt;*.json;*.xml":"Data|*.txt;*.json;*.xml"};
        if(dlg.ShowDialog()!=true)return;
        LocalPath.Text=dlg.FileName;RefreshContent();
    }
    private async Task ReadSource()
    {
        string value=await TextSource.ReadAsync(LocalPath.Text,Field.Text);
        if(!_watch.IsEnabled || value==_current)return;
        _frames=Visuals.Scroll(value,_size,_ink,(int)Speed.Value,Rightward.IsChecked==true);
        _index=0;Draw();_anim.Start();Description.Text=value;
        var result=await Control.AskAsync(new("display",Frames:_frames,Label:Lang.T("Linked file")));
        _current=value;Note(result.Message+"  ·  "+DateTime.Now.ToString("HH:mm:ss"));
    }
    private void CounterClick(object sender,RoutedEventArgs e)
    {
        _open=(string)((Button)sender).Tag=="open";
        RefreshContent();SendClick(sender,e);
    }

    private void FileClick(object sender,RoutedEventArgs e)
    {
        var dialog=new OpenFileDialog{Filter=(Lang.French?"Images et animations":"Images and animations")+"|*.gif;*.png;*.jpg;*.jpeg;*.bmp"};
        if(dialog.ShowDialog()==true)LoadFile(dialog.FileName);
    }
    private void DropFile(object sender,DragEventArgs e)
    {
        if(e.Data.GetData(DataFormats.FileDrop) is string[] files && files.Length>0)LoadFile(files[0]);
    }
    private void LoadFile(string file)
    {
        _file=file;
        if(FileTab.IsChecked!=true) FileTab.IsChecked=true;
        else RefreshContent();
    }
    private void PauseClick(object sender,RoutedEventArgs e)
    {
        _paused=!_paused; _anim.IsEnabled=!_paused; Pause.Content=_paused?Lang.T("Play"):"Pause";
    }
    private void TabChanged(object sender,RoutedEventArgs e)=>RefreshContent();
    private void FitChanged(object sender,RoutedEventArgs e)=>RefreshContent();
    private void TextChanged(object sender,TextChangedEventArgs e)=>RefreshContent();
    private void ChooseInk(object sender,RoutedEventArgs e)
    {
        using var picker=new System.Windows.Forms.ColorDialog{FullOpen=true,Color=System.Drawing.Color.FromArgb(255,System.Drawing.Color.FromArgb(_ink))};
        if(picker.ShowDialog()==System.Windows.Forms.DialogResult.OK) {_ink=picker.Color.ToArgb()&0xffffff;RefreshContent();}
    }

    private async void RefreshContent()
    {
        if(!_ready)return;
        StopWatch();
        WatchPane.Visibility=WatchTab.IsChecked==true?Visibility.Visible:Visibility.Collapsed;
        CounterPane.Visibility=CounterTab.IsChecked==true?Visibility.Visible:Visibility.Collapsed;
        int revision=++_revision;
        _anim.Stop(); _index=0; _paused=false; Pause.Content="Pause";
        _frames=[]; _gif=null; Send.IsEnabled=false; Pause.Visibility=Visibility.Collapsed;
        DemoPane.Visibility=DemoTab.IsChecked==true?Visibility.Visible:Visibility.Collapsed;
        TextPane.Visibility=TextTab.IsChecked==true?Visibility.Visible:Visibility.Collapsed;
        FilePane.Visibility=FileTab.IsChecked==true?Visibility.Visible:Visibility.Collapsed;
        try
        {
            if(WatchTab.IsChecked==true)
            {
                _frames=[new(_size,new byte[_size.Pixels*3])];Send.Content=Lang.T("Watch file");
                Description.Text=Lang.T("Switching tabs stops file monitoring.");
            }
            else if(CounterTab.IsChecked==true)
            {
                _frames=[TextSource.Counter(_size,_open,English.IsChecked==true)];
                Description.Text=Lang.T("Counter   ·   Click a status to send it immediately.");
            }
            else if(DemoTab.IsChecked==true){ _frames=[Visuals.Test(_size)]; Description.Text=Lang.T("Color test   ·   RGB"); }
            else if(TextTab.IsChecked==true)
            {
                _frames=Fixed.IsChecked==true?[Visuals.Text(Message.Text,_size,_ink)]:Visuals.Scroll(Message.Text,_size,_ink,(int)Speed.Value,Rightward.IsChecked==true);
                Description.Text=$"{Lang.T("Text")}   ·   #{_ink:X6}"+(_frames.Length>1?$"   ·   {Speed.Value:0} px/s":"");
            }
            else if(_file is string path)
            {
                FileLabel.Text=Path.GetFileName(path);
                Fit fit=CropTab.IsChecked==true?Fit.Cover:StretchTab.IsChecked==true?Fit.Stretch:Fit.Contain;
                var size=_size;
                var loaded=await Task.Run(()=>Visuals.Read(path,size,fit));
                if(revision!=_revision)return;
                _frames=loaded; _gif=NativeGif.Load(path,size);
                FileHint.Text=Lang.T("Click to choose another file");
                Description.Text=loaded.Length==1?Lang.T("Still image"):$"{loaded.Length} {(Lang.French?"images":"frames")}   ·   {loaded.Sum(x=>x.Delay)/1000d:0.0} s   ·   "+(_gif==null?Lang.T("Streaming from PC"):Lang.T("Direct GIF transfer"));
            }
            else {Description.Text=Lang.T("Choose an image to preview"); Preview.Source=Leds.Draw(new(_size,new byte[_size.Pixels*3]));return;}
            Draw(); Send.IsEnabled=!_busy;
            if(_frames.Length>1){Pause.Visibility=Visibility.Visible; _anim.Start();}
        }
        catch(Exception ex) { if(revision==_revision){Note(Lang.T("Could not open file. ")+ex.Message,true); Preview.Source=null; _frames=[];} }
    }

    private void Draw()
    {
        var frame=_frames[_index];
        Preview.Source=Leds.Draw(frame,Math.Clamp(800/frame.Size.Width,2,14));
        _anim.Interval=TimeSpan.FromMilliseconds(frame.Delay);
    }
}
