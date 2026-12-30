using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Text.Json;
using System.Threading;
using System.Threading.Tasks;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Media;
using System.Windows.Threading;
using Microsoft.Win32;
using static IPixelDmd.Ui;

namespace IPixelDmd;

internal sealed class Live : Window
{
    private static readonly string Config=Path.Combine(Path.GetDirectoryName(Control.SettingsFile)!,"live.json");
    private readonly List<Feed> _feeds;
    private readonly Dictionary<Feed,(DateTime At,string Text)> _cache=new();
    private readonly ListBox _list=new(){DisplayMemberPath="Title",Background=Paint(0x121722),Foreground=Brushes.White,BorderThickness=new(0),FontSize=15};
    private readonly ComboBox _type=new(){Height=32,Width=232,Margin=new(3),VerticalContentAlignment=VerticalAlignment.Center};
    private readonly TextBox _title=Entry("",188),_address=Entry(""),_field=Entry(""),_suffix=Entry("",97),_refresh=Entry("",86),_duration=Entry("",76),_ink=Entry("",86);
    private readonly TextBlock _label=Label(""),_note=Label("",13,0xFBD589),_state=Label("Local preview",12,0x9AB1CD);
    private readonly CheckBox _enabled=new(){Content=Lang.T("Enabled"),Foreground=Brushes.White,Margin=new(6),VerticalAlignment=VerticalAlignment.Center};
    private readonly Image _preview=new(){Height=119,Width=510};
    private readonly DispatcherTimer _timer=new();
    private readonly Button _play;
    private CancellationTokenSource? _running;
    private Frame[] _frames=[];
    private int _frame;
    private bool _canSave=true;
    private static List<Feed> Read()
    {
        if(!File.Exists(Config))return Feed.Defaults();
        var feeds=JsonSerializer.Deserialize<List<Feed>>(File.ReadAllText(Config))??throw new InvalidDataException(Lang.T("Empty live.json file."));
        foreach(var f in feeds)f.Validate();
        return feeds;
    }
    private Live()
    {
        Init(this,"iPixel Live",951,721);
        try{_feeds=Read();}catch(Exception e){_feeds=Feed.Defaults();_note.Text=e.Message+Lang.T(" · Check live.json");_canSave=false;}
        _play=Btn("▶   Start on panel",Run,0x63F0C0,198);
        var root=new DockPanel{Margin=new(16),Background=Background};
        Content=root;
        var top=new DockPanel();
        Ui.Dock(top,Lang.Picker(()=>{
            int i=_type.SelectedIndex;
            _type.ItemsSource=Feed.Types.Values.Select(Lang.T).ToArray();
            _type.SelectedIndex=i;Hint();
            _enabled.Content=Lang.T("Enabled");
            _state.Text=Lang.Reword(_state.Text);_note.Text=Lang.Reword(_note.Text);
            _play.Content=Lang.T(_running==null?"▶   Start on panel":"■   Stop rotation");
        }),System.Windows.Controls.Dock.Right);
        Ui.Dock(top,_play,System.Windows.Controls.Dock.Right);
        top.Children.Add(Row(Label("iPixel Live",23,0xF9FCFF,true),Label("   /   Source rotation",14,0x9CAAC2)));
        Ui.Dock(root,top);
        Ui.Dock(root,_note,System.Windows.Controls.Dock.Bottom);
        var left=new DockPanel{Width=242};
        Ui.Dock(left,Row(Btn("＋ Add",Add),Btn("↑",()=>Move(-1)),Btn("↓",()=>Move(1))));
        Ui.Dock(left,Btn("Remove source",Delete),System.Windows.Controls.Dock.Bottom);
        var credit=Label("Weather · Open-Meteo.com\nCrypto · Coinbase\nStocks · Yahoo Finance\n~ Quotes may be delayed",12,0xA3AEC1);

        Ui.Dock(left,credit,System.Windows.Controls.Dock.Bottom);
        _list.DisplayMemberPath="";
        left.Children.Add(_list);
        Ui.Dock(root,Card(left),System.Windows.Controls.Dock.Left);
        var right=new DockPanel();
        Ui.Dock(right,Card(Col(_preview,_state),9));
        _type.ItemsSource=Feed.Types.Values.Select(Lang.T).ToArray();
        _type.SelectionChanged+=(_,_)=>Hint();
        var addressLine=new DockPanel();
        Ui.Dock(addressLine,Btn("File…",Browse),System.Windows.Controls.Dock.Right);
        addressLine.Children.Add(_address);
        var controls=Col(Label("Source type                                            Label",13,0xA1B3CC),
            Row(_type,_title,_enabled),_label,addressLine,Label("JSON field or XML XPath    ·    e.g. data.amount or /match/score",13,0xA1B3CC),_field,
            Row(Col(Label("Suffix",12),_suffix),Col(Label("RGB color",12),_ink),Col(Label("Refresh (s)",12),_refresh),Col(Label("Display (s)",12),_duration)),
            Row(Btn("Test source",Test),Btn("Save",Save,0x245E55)));
        right.Children.Add(Card(controls,14));root.Children.Add(right);
        _list.SelectionChanged+=(_,_)=>{if(_list.SelectedItem is Feed f)Edit(f);};
        _timer.Tick+=(_,_)=>{if(_frames.Length>1){_frame=(_frame+1)%_frames.Length;Draw();}};
        Refresh(0);
        PreviewText("12:34",0x7CDEFF,new(64,16));
        _state.Text=Lang.T("Sample preview   ·   Test a source to see its value");
        Closed+=(_,_)=>{_running?.Cancel();_timer.Stop();};
    }

    private string Type=>Feed.Types.Keys.ElementAt(Math.Max(0,_type.SelectedIndex));
    private void Hint()=>_label.Text=Type switch
    {
        "clock"=>Lang.T("Time format   ·   HH:mm or HH:mm:ss"),"weather"=>Lang.T("City   ·   e.g. Lyon"),
        "stock"=>Lang.T("Ticker   ·   e.g. MSFT, AIR.PA, ^FCHI"),"crypto"=>Lang.T("Pair    ·    e.g. BTC-EUR"),
        "file"=>Lang.T("Local file path"),"text"=>Lang.T("Text to display"),_=>Lang.T("HTTP or HTTPS URL")
    };
    private void Browse()
    {
        var dlg=new OpenFileDialog{Filter=Lang.French?"Données|*.txt;*.json;*.xml":"Data|*.txt;*.json;*.xml"};
        if(dlg.ShowDialog()==true){_address.Text=dlg.FileName;_type.SelectedItem=Lang.T(Feed.Types["file"]);}
    }
    private void Edit(Feed f)
    {
        _type.SelectedItem=Lang.T(Feed.Types[f.Type]);_title.Text=f.Title;_address.Text=f.Address;_field.Text=f.Field;
        _ink.Text=f.Ink;_suffix.Text=f.Suffix;_refresh.Text=f.Seconds.ToString();_duration.Text=f.Duration.ToString();_enabled.IsChecked=f.Enabled;
        Hint();
    }
    private Feed Draft()
    {
        var f=new Feed(Type,_title.Text.Trim(),_address.Text.Trim(),_field.Text.Trim(),_suffix.Text,
            int.Parse(_refresh.Text),int.Parse(_duration.Text),_ink.Text.Trim().TrimStart('#'),_enabled.IsChecked==true);
        f.Validate();return f;
    }
    private void Refresh(int i)
    {
        _list.ItemsSource=null;_list.ItemsSource=_feeds;
        if(_feeds.Count>0)_list.SelectedIndex=Math.Clamp(i,0,_feeds.Count-1);else Add();
    }
    private void Add(){_list.SelectedIndex=-1;Edit(new("json",Lang.T("My source"),Seconds:60));_note.Text=Lang.T("Complete the fields and click Save.");}
    private void Write(int i)
    {
        if(!_canSave)throw new IOException(Lang.T("Fix or rename the invalid configuration file first."));
        Directory.CreateDirectory(Path.GetDirectoryName(Config)!);
        File.WriteAllText(Config+".tmp",JsonSerializer.Serialize(_feeds,new JsonSerializerOptions{WriteIndented=true}));
        File.Move(Config+".tmp",Config,true);
        Refresh(i);_note.Text=Lang.T("Sources saved.");_cache.Clear();
    }
    private void Save()
    {
        try{var f=Draft();int i=_list.SelectedIndex;if(i<0){i=_feeds.Count;_feeds.Add(f);}else _feeds[i]=f;Write(i);}
        catch(Exception ex){_note.Text=ex.Message;}
    }
    private void Move(int delta)
    {
        int i=_list.SelectedIndex,j=i+delta;
        if(i<0 || j<0 || j>=_feeds.Count)return;
        try{(_feeds[i],_feeds[j])=(_feeds[j],_feeds[i]);Write(j);}catch(Exception ex){_note.Text=ex.Message;}
    }
    private void Delete()
    {
        int i=_list.SelectedIndex;
        if(i>=0 && MessageBox.Show(this,Lang.T("Remove this source?"),"iPixel Live",MessageBoxButton.YesNo)==MessageBoxResult.Yes)
            try{_feeds.RemoveAt(i);Write(i);}catch(Exception ex){_note.Text=ex.Message;}
    }
    private async void Test()
    {
        try
        {
            var f=Draft();_note.Text=Lang.T("Reading source…");
            var text=await f.ReadAsync();
            PreviewText(text,Convert.ToInt32(f.Ink,16),new(64,16));_note.Text=Lang.T("Source read successfully. Local preview only.");
        }catch(Exception e){_note.Text=e.Message;}
    }
    private void Draw(){_preview.Source=Leds.Draw(_frames[_frame],Math.Clamp(720/_frames[_frame].Size.Width,2,12));_timer.Interval=TimeSpan.FromMilliseconds(_frames[_frame].Delay);}
    private Frame[] PreviewText(string value,int color,Matrix size)
    {
        if(value.Length>120)value=value[..119]+"…";
        _state.Text=value;
        _frames=value.Length>7?Visuals.Scroll(value,size,color,13):[Visuals.Text(value,size,color)];
        _frame=0;Draw();_timer.IsEnabled=_frames.Length>1;
        return _frames;
    }
    private async void Run()
    {
        if(_running!=null){_running.Cancel();return;}
        using var cts=_running=new CancellationTokenSource();
        var token=cts.Token;
        _play.Content=Lang.T("■   Stop rotation");
        try
        {
            var state=await Control.AskAsync(new("connect"));
            while(!token.IsCancellationRequested)
            {
                var feeds=_feeds.Where(f=>f.Enabled).ToArray();
                if(feeds.Length==0)throw new InvalidOperationException(Lang.T("Enable at least one source."));
                foreach(var f in feeds)
                {
                    token.ThrowIfCancellationRequested();
                    string text;
                    try
                    {
                        int minimum=f.Type switch{"weather"=>600,"stock" or "crypto"=>60,"json" or "xml" or "txt"=>10,_=>1};
                        if(!_cache.TryGetValue(f,out var saved) || (DateTime.UtcNow-saved.At).TotalSeconds>=Math.Max(minimum,f.Seconds))
                        {
                            text=await f.ReadAsync(token);_cache[f]=(DateTime.UtcNow,text);
                        }
                        else text=saved.Text;
                    }
                    catch(Exception ex) when(!token.IsCancellationRequested){text=f.Title+Lang.T(" N/A");_note.Text=ex.Message;}
                    token.ThrowIfCancellationRequested();
                    var frames=PreviewText(text,Convert.ToInt32(f.Ink,16),state.Size);
                    await Control.AskAsync(new("display",Frames:frames,Label:"Live",Expected:state.Device!.Address));
                    await Task.Delay(TimeSpan.FromSeconds(f.Duration),token);
                }
            }
        }
        catch(OperationCanceledException){_note.Text=Lang.T("Rotation stopped.");}
        catch(Exception e){_note.Text=e.Message;}
        finally{_play.Content=Lang.T("▶   Start on panel");_running=null;}
    }

    [STAThread]
    public static int Main(string[] args)
    {
        if(args is ["--probe",var output])
        {
            var results=Feed.Defaults().Select(f=>{try{f.ReadAsync().GetAwaiter().GetResult();return f.Type+" OK";}catch(Exception e){return f.Type+" "+e.Message;}}).ToArray();
            File.WriteAllLines(output,results);
            return results.All(l=>l.EndsWith(" OK"))?0:1;
        }
        var app=new Application();
        app.Resources.MergedDictionaries.Add(new ResourceDictionary{Source=new Uri("/iPixelLive;component/Theme.xaml",UriKind.Relative)});
        var window=new Live();
        if(args is ["--preview",var path]){Leds.Snapshot((FrameworkElement)window.Content,path,933,675);return 0;}
        return app.Run(window);
    }
}
