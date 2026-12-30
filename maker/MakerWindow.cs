using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Threading.Tasks;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Input;
using System.Windows.Media;
using System.Windows.Threading;
using Microsoft.Win32;
using static IPixelDmd.Ui;

namespace IPixelDmd;

internal sealed class MakerWindow:Window
{
    private Project _p;
    private readonly Image _leds=new(){Stretch=Stretch.Fill,Cursor=Cursors.Cross};
    private readonly TextBlock _note=Label(""),_counter=Label(""),_brush=Label(""),_mode=Label("");
    private readonly TextBox _name=Entry("",180),_ms=Entry("150",68);
    private readonly StackPanel _list=Col(),_tools=Col(),_timeline=Row();
    private readonly DispatcherTimer _timer=new();
    private readonly CheckBox _panel=new(){Content=Lang.T("On panel"),Foreground=Brushes.White,VerticalAlignment=VerticalAlignment.Center,Margin=new Thickness(10)};
    private readonly Stack<(int,Cel)> _undo=new();
    private readonly Button _play;
    private Game? _game;
    private FrameBus? _bus;
    private int _index;
    private int _ink=1;
    private bool _dirty;
    private (int X,int Y)? _last;
    private Cel Active=>_p.Frames[_index];
    private bool Playing=>_timer.IsEnabled;
    private bool IsGame=>_p.Mode=="game";
    public MakerWindow(Project p)
    {
        _p=p;
        Init(this,"iPixel Maker",1050,770);
        var root=new DockPanel{Background=Background,Margin=new Thickness(15,9,15,8)};
        Content=root;
        _play=Btn("▶  Play",Play,0x63F0C0,106);
        var top=Row(Label("iPixel Maker",21,0xF5F7FF,true),_name,
            Btn("New GIF",()=>New("gif")),Btn("New game",()=>New("game")),
            Btn("Open",Open),Btn("Save",Save),Btn("Export GIF",Export),
            Lang.Picker(()=>{
                _panel.Content=Lang.T("On panel");
                _mode.Text=IsGame?Lang.T("GAME"):"GIF";
                _note.Text=Lang.Reword(_note.Text);_play.Content=Lang.T(Playing?"■  Stop":"▶  Play");
                Choose(_ink);BuildTools();ShowPosition();
            }));
        Ui.Dock(root,top);
        Ui.Dock(root,_note,System.Windows.Controls.Dock.Bottom);
        var bar=Row(_mode,_play,_panel,Btn("Send",Send),Label("Step (ms)",12),_ms,_counter,Btn("Undo stroke",Undo));
        Ui.Dock(root,bar);
        var view=new Viewbox{Stretch=Stretch.Uniform,StretchDirection=StretchDirection.Both,Child=new Border{Width=960,Height=240,Background=Brushes.Black,Child=_leds}};
        Ui.Dock(root,Card(view,7));
        _leds.MouseLeftButtonDown+=(_,e)=>BeginStroke(e);
        _leds.MouseRightButtonDown+=(_,e)=>BeginStroke(e);
        _leds.MouseUp+=(_,_)=>{_leds.ReleaseMouseCapture();_last=null;if(!IsGame)BuildTools();};
        _leds.MouseMove+=(_,e)=>{if(_leds.IsMouseCaptured)PaintAt(e);};
        var swatches=Row(Label("Palette",13,0xA6B1C4));
        for(int i=0;i<16;i++)
        {
            int k=i;
            var b=Btn("",()=>Choose(k),Project.Inks[i],28);b.Height=26;b.ToolTip=Tool(i);swatches.Children.Add(b);
        }
        swatches.Children.Add(_brush);swatches.Children.Add(Btn("Clear",()=>{if(!Playing){Mark();_p.Frames[_index]=new(){Ms=Active.Ms};Draw();}}));
        Ui.Dock(root,swatches);
        Ui.Dock(root,_timeline);
        var lower=new DockPanel();
        var palette=Card(_tools);palette.Width=257;Ui.Dock(lower,palette,System.Windows.Controls.Dock.Left);
        lower.Children.Add(Card(new ScrollViewer{Content=_list,VerticalScrollBarVisibility=ScrollBarVisibility.Auto}));
        root.Children.Add(lower);
        _timer.Tick+=(_,_)=>{if(_game!=null)Step("tick");else{_index=(_index+1)%_p.Frames.Count;Draw();}};
        PreviewKeyDown+=(_,e)=>{
            if(Playing && e.Key==Key.Escape){Stop();e.Handled=true;}
            else if(_game!=null && e.Key is Key.Left or Key.Up or Key.Down or Key.Right){Step(e.Key.ToString().ToLowerInvariant());e.Handled=true;}
        };
        Closing+=(_,e)=>{if(!Discard())e.Cancel=true;else Stop();};
        _name.TextChanged+=(_,_)=>{if(_name.Text!=_p.Name)_dirty=true;};
        _ms.LostFocus+=(_,_)=>Commit();
        long repeat=0;
        Gamepad.Watch(this,(mask,pressed,on)=>{
            if(!on||!IsGame)return;
            if((pressed&Gamepad.Menu)!=0){Play();return;}
            if(_game==null||(mask&15)==0||((pressed&15)==0&&Environment.TickCount64<repeat))return;
            repeat=Environment.TickCount64+120;
            Step((mask&1)!=0?"left":(mask&2)!=0?"right":(mask&4)!=0?"up":"down");
        });
        SetProject(p);
    }
    private void Error(Exception e)=>_note.Text=e.Message;
    private bool Discard()=>!_dirty || MessageBox.Show(this,Lang.T("Discard unsaved changes?"),"iPixel Maker",MessageBoxButton.YesNo)==MessageBoxResult.Yes;
    private void New(string kind){if(Discard())SetProject(Project.New(kind));}
    private void SetProject(Project p)
    {
        Stop();_p=p;_index=0;_name.Text=p.Name;_undo.Clear();_dirty=false;_mode.Text=IsGame?Lang.T("GAME"):"GIF";
        _note.Text=IsGame?Lang.T("Paint the board. Drag blocks to reorder them. Use the arrow keys to play and Esc to stop."):Lang.T("Left-click to draw, right-click to erase. Step sets the frame duration.");
        Choose(IsGame?2:1);BuildTools();Draw();
    }
    private string Tool(int n)=>!IsGame?$"#{Project.Inks[n]:X6}":n switch{0=>Lang.T("Eraser"),1=>Lang.T("Player"),2=>Lang.T("Wall"),3=>Lang.T("Star"),4=>Lang.T("Trap"),_=>Lang.T("Scenery")};
    private void Choose(int n){_ink=n;_brush.Text=Tool(n);_brush.Foreground=Paint(n==0?0xF0F0F0:Project.Inks[n]);}
    private void Mark(){_dirty=true;_undo.Push((_index,Active.Clone()));}
    private void BeginStroke(MouseButtonEventArgs e)
    {
        if(Playing)return;
        Mark();_leds.CaptureMouse();_last=null;PaintAt(e);
    }
    private void PaintAt(MouseEventArgs e)
    {
        var pos=e.GetPosition(_leds);
        int x=Math.Clamp((int)(pos.X*64/_leds.ActualWidth),0,63),y=Math.Clamp((int)(pos.Y*16/_leds.ActualHeight),0,15);
        char c=e.RightButton==MouseButtonState.Pressed?'.':Project.Symbols[_ink];
        if(IsGame && c=='@')
        {
            for(int j=0;j<16;j++)Active.Rows[j]=Active.Rows[j].Replace('@','.');
            _last=null;
        }
        var a=_last??(X:x,Y:y);
        int steps=Math.Max(1,Math.Max(Math.Abs(a.X-x),Math.Abs(a.Y-y)));
        for(int n=0;n<=steps;n++)Active.Put(a.X+(x-a.X)*n/steps,a.Y+(y-a.Y)*n/steps,c);
        _last=(x,y);DrawImage(Active);
    }
    private void Undo()
    {
        if(!Playing && _undo.TryPop(out var u)){_index=u.Item1;_p.Frames[_index]=u.Item2;_dirty=true;Draw();}
    }
    private void Commit()
    {
        _p.Name=_name.Text;
        if(!int.TryParse(_ms.Text,out int ms))return;
        int value=Math.Clamp(ms,IsGame?50:20,IsGame?5000:60000);
        if(value!=(IsGame?_p.TickMs:Active.Ms))_dirty=true;
        if(IsGame)_p.TickMs=value;else Active.Ms=value;
        _ms.Text=value.ToString();
    }
    private void DrawImage(Cel cel)
    {
        Frame f=cel.Draw();_leds.Source=Leds.Draw(f,15);
        _bus?.Publish(f,5);
    }
    private void Draw()
    {
        _timer.Interval=TimeSpan.FromMilliseconds(IsGame?_p.TickMs:Active.Ms);
        _ms.Text=(IsGame?_p.TickMs:Active.Ms).ToString();
        ShowPosition();
        DrawImage(_game?.View()??Active);
    }
    private void ShowPosition()
    {
        _counter.Text=IsGame?$"Score   {_game?.Score??0}":$"{Lang.T("Frame")}   {_index+1} / {_p.Frames.Count}";
    }
    private void Step(string key)
    {
        if(_game==null)return;
        if(_game.State!="playing")
        {
            if(key=="tick"){_game=new Game(_p);_note.Text="Arrow keys to move. Esc to stop.";Draw();}
            return;
        }
        _game.Step(key);Draw();
        if(_game.State!="playing")
        {
            bool won=_game.State=="won";
            _note.Text=(won?"You win!":"Game over")+"   Score "+_game.Score+"   ·   Restarting…";
            _bus?.Publish(Visuals.Text(won?"YOU WIN":"GAME OVER",Project.Size,won?0x47FFB6:0xFF384A),5);
            _timer.Interval=TimeSpan.FromMilliseconds(2500);
        }
    }
    private async void Play()
    {
        if(Playing){Stop();Draw();return;}
        try
        {
            Commit();_p.Validate();
            if(_panel.IsChecked==true){await Control.AskAsync(new("connect"));_bus=new();}
            if(IsGame){_game=new Game(_p);_note.Text="Arrow keys to move. Esc to stop.";}
            _play.Content=Lang.T("■  Stop");_ms.IsEnabled=false;_tools.IsEnabled=_list.IsEnabled=_timeline.IsEnabled=false;
            _timer.Start();Draw();
        }
        catch(Exception ex){Stop();Error(ex);}
    }
    private void Stop()
    {
        _timer.Stop();_bus?.Dispose();_bus=null;_game=null;
        _play.Content=Lang.T("▶  Play");_ms.IsEnabled=_tools.IsEnabled=_list.IsEnabled=_timeline.IsEnabled=true;
    }
    private static Button Option(string value,Dictionary<string,string> choices,Action<string> select,int color,double width)
    {
        Button? b=null;
        b=Btn(Lang.T(choices[value])+"   ▾",()=>{
            var menu=new ContextMenu{PlacementTarget=b,Placement=System.Windows.Controls.Primitives.PlacementMode.Bottom};
            foreach(var pair in choices){var item=new MenuItem{Header=Lang.T(pair.Value)};item.Click+=(_,_)=>select(pair.Key);menu.Items.Add(item);}
            menu.IsOpen=true;
        },color,width);
        return b;
    }
    private void BuildTools()
    {
        _timeline.Children.Clear();_tools.Children.Clear();_list.Children.Clear();
        if(!IsGame)
        {
            _tools.Children.Add(Label("Animation",16,0xE9EEF6,true));
            _tools.Children.Add(Btn("＋   New frame",()=>Insert(false)));
            _tools.Children.Add(Btn("Duplicate",()=>Insert(true)));
            _tools.Children.Add(Btn("Delete frame",()=>{if(_p.Frames.Count>1){_p.Frames.RemoveAt(_index);_index=Math.Max(0,_index-1);RefreshStrip();}}));
            _tools.Children.Add(Row(Btn("← Previous",()=>Go(_index-1)),Btn("Next →",()=>Go(_index+1))));
            var strip=new WrapPanel();
            _list.Children.Add(strip);
            for(int i=0;i<_p.Frames.Count;i++)
            {
                int k=i;
                var b=Btn("",()=>Go(k));b.Height=64;b.Width=144;b.Padding=new Thickness(4);
                b.Content=Col(new Image{Source=Leds.Draw(_p.Frames[i].Draw(),2),Width=128,Height=32},Label($"N° {i+1}    {_p.Frames[i].Ms} ms",11));
                strip.Children.Add(b);
            }
            return;
        }
        _tools.Children.Add(Label("Game blocks",16,0xEBEFF9,true));
        foreach(var b in new[]{new Block("left","left"),new Block("tick","fall"),new Block("star","collect"),new Block("danger","lose"),new Block("empty","win")})
        {
            var button=Btn("＋  "+Lang.T(Project.Events[b.When]),()=>InsertBlock(b,_p.Blocks.Count),0x6C45B4);
            button.PreviewMouseMove+=(_,e)=>{if(e.LeftButton==MouseButtonState.Pressed)DragDrop.DoDragDrop(button,new DataObject("add",b.When+"|"+b.Do),DragDropEffects.Copy);};
            _tools.Children.Add(button);
        }
        _list.Children.Add(Label("When…                                           Do…",13,0xB4C0D2,true));
        for(int i=0;i<_p.Blocks.Count;i++)
        {
            int k=i;
            var b=_p.Blocks[k];
            var grab=Btn("⠿",()=>{},0x374051,38);
            grab.Cursor=Cursors.SizeAll;grab.ToolTip=Lang.T("Drag this rule");
            grab.PreviewMouseMove+=(_,e)=>{if(e.LeftButton==MouseButtonState.Pressed)DragDrop.DoDragDrop(grab,new DataObject("move",k),DragDropEffects.Move);};
            var row=Row(grab,Option(b.When,Project.Events,val=>Edit(k,b with{When=val}),0x88591F,177),
                Option(b.Do,Project.Actions,val=>Edit(k,b with{Do=val}),0x295FAF,218),
                Btn("↑",()=>Move(k,k-1)),Btn("↓",()=>Move(k,k+1)),Btn("×",()=>{_p.Blocks.RemoveAt(k);_dirty=true;BuildTools();}));
            row.AllowDrop=true;
            row.Drop+=(_,e)=>{
                if(e.Data.GetData("move") is int old)Move(old,k);
                else if(e.Data.GetData("add") is string pair)InsertBlock(new(pair.Split('|')[0],pair.Split('|')[1]),k);
                e.Handled=true;
            };
            _list.Children.Add(row);
        }
    }
    private void InsertBlock(Block b,int pos){if(_p.Blocks.Count<64){_p.Blocks.Insert(pos,b);_dirty=true;BuildTools();}}
    private void Move(int from,int to)
    {
        if(to<0 || to>=_p.Blocks.Count)return;
        var b=_p.Blocks[from];_p.Blocks.RemoveAt(from);InsertBlock(b,to);
    }
    private void Edit(int i,Block b){_p.Blocks[i]=b;_dirty=true;BuildTools();}
    private void RefreshStrip(){_dirty=true;_undo.Clear();BuildTools();Draw();}
    private void Go(int index){Commit();_index=Math.Clamp(index,0,_p.Frames.Count-1);Draw();}
    private void Insert(bool copy)
    {
        if(_p.Frames.Count>=600)return;
        Commit(); var f=copy?Active.Clone():new Cel{Ms=Active.Ms};
        _p.Frames.Insert(++_index,f);RefreshStrip();
    }
    private void Open()
    {
        var dlg=new OpenFileDialog{Filter=(Lang.French?"Projet, image ou GIF":"Project, image or GIF")+"|*.json;*.gif;*.png;*.jpg;*.jpeg;*.bmp"};
        if(dlg.ShowDialog()!=true || !Discard())return;
        try{SetProject(dlg.FileName.EndsWith(".json",StringComparison.OrdinalIgnoreCase)?Project.Read(dlg.FileName):Project.Import(dlg.FileName));}
        catch(Exception ex){Error(ex);}
    }
    private void Save()
    {
        try
        {
            Commit();_p.Validate();
            var dlg=new SaveFileDialog{Filter=(Lang.French?"Projet iPixel":"iPixel project")+"|*.json",FileName=_p.Name};
            if(dlg.ShowDialog()==true){_p.Save(dlg.FileName);_dirty=false;_note.Text=Lang.T("Project saved.");}
        }
        catch(Exception ex){Error(ex);}
    }
    private void Export()
    {
        try
        {
            Commit();var bytes=Gif.Encode(_p);
            var dlg=new SaveFileDialog{Filter="GIF|*.gif",FileName=_p.Name};
            if(dlg.ShowDialog()==true){File.WriteAllBytes(dlg.FileName,bytes);_note.Text=Lang.T("GIF exported at 64 × 16.");}
        }
        catch(Exception ex){Error(ex);}
    }
    internal static async Task<Reply> SendAsync(Project p)
    {
        p.Validate();
        var state=await Control.AskAsync(new("connect"));
        var frames=p.Frames.Select(c=>c.Draw().Resize(state.Size)).ToArray();
        byte[]? gif=p.Frames.Count>1 && p.Frames.Count<=16 && state.Size==Project.Size?Gif.Encode(p):null;
        return await Control.AskAsync(new("display",Frames:frames,Gif:gif,Label:"Maker",Expected:state.Device!.Address));
    }
    private async void Send(){try{Commit();_note.Text=(await SendAsync(_p)).Message;}catch(Exception ex){Error(ex);}}
    internal void Snapshot(string path)=>Leds.Snapshot((FrameworkElement)Content,path,1020,714);
}
