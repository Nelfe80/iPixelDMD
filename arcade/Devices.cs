using System;
using System.IO;
using System.Linq;
using System.Net;
using System.Text.Json;
using System.Threading.Tasks;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Media.Imaging;
using QRCoder;
using static IPixelDmd.Ui;

namespace IPixelDmd;

internal sealed partial class ArcadeWindow
{
    private readonly Button _phoneButton;
    private readonly TextBlock _padLabel=Label("",13,0x63F0C0);
    private PhonePad? _phone;
    private Window? _pair;
    private int _gamepad,_mobile;
    private readonly Slider _light=new(){Minimum=1,Maximum=100,Value=20,Width=132,VerticalAlignment=VerticalAlignment.Center,IsSnapToTickEnabled=true,TickFrequency=1};

    private void Controller(int mask,int pressed,bool connected,bool phone=false)
    {
        if(!phone)_padLabel.Text=connected?Lang.T("Gamepad"):"";
        if(phone)_mobile=mask;else _gamepad=mask;
        if(!connected)return;
        if((pressed&Gamepad.Attract)!=0){Choose(_game.Id,!_demo);return;}
        if(_demo&&(pressed&(_valid|16|Gamepad.Menu))!=0){StartDemoGame();return;}
        if((pressed&Gamepad.Next)!=0){
            int i=Array.IndexOf(_engine.Titles,_game);
            Choose(_engine.Titles[(i+1)%_engine.Titles.Length].Id);return;
        }
        if((pressed&Gamepad.Restart)!=0){Choose(_game.Id);return;}
        if((pressed&Gamepad.Menu)!=0){Toggle();return;}
        if(_view.State!="playing"||(!_ready&&!_timer.IsEnabled))return;
        _taps|=pressed&_valid;
        if(_ready&&(pressed&(_valid|16))!=0){_ready=false;_timer.Start();Tick();}
    }
    private async void Brightness()
    {
        if(_target==null){_state.Text=Lang.T("Select Play on panel first.");return;}
        int level=(int)_light.Value;
        try{
            await Control.AskAsync(new("brightness",Value:level,Expected:_target.Device!.Address));
            _state.Text=Lang.French?$"Luminosité réglée à {level} %.":$"Panel brightness set to {level}%.";
        }catch(Exception){_state.Text=Lang.T("Could not set brightness. Check the selected panel.");}
    }
    private void FeedPhone()
    {
        if(_phone==null)return;
        var colors=Project.Symbols.Select((c,i)=>(c,i)).ToDictionary(t=>t.c.ToString(),t=>Project.Inks[t.i].ToString("X6"));
        foreach(var c in _game.Colors)colors[c.Key]=c.Value;
        _phone.Display=JsonSerializer.Serialize(new{
            name=_game.Name,goal=_game.Goal,score=_view.Score,lives=_view.Lives,detail=_view.Detail,
            aim=_game.Id=="pixotron",bomb=_game.Controls.Contains("bomb"),action=_game.Action,
            palette=colors,rows=_view.Rows,tail=_view.Tail,glow=_look>0,demo=_demo,menu=_ready||_demo?"Start":_timer.IsEnabled?"Pause":"Resume"
        });
    }
    private async Task PhoneOff()
    {
        var phone=_phone;_phone=null;_mobile=0;
        var dialog=_pair;_pair=null;dialog?.Close();
        _phoneButton.Content=Lang.T("Phone");
        if(phone!=null)await phone.DisposeAsync();
    }
    private async void OpenPhone()
    {
        if(_phone!=null||_pair!=null){await PhoneOff();return;}
        var addresses=PhonePad.Addresses();
        if(addresses.Length==0){_state.Text=Lang.T("Join a private Wi-Fi or Ethernet network to use Phone.");return;}
        if(_timer.IsEnabled)Toggle();
        var dialog=new Window{Owner=this};_pair=dialog;
        Init(dialog,Lang.T("Phone controller"),470,490);dialog.WindowStartupLocation=WindowStartupLocation.CenterOwner;
        var list=new ComboBox{ItemsSource=addresses,SelectedIndex=0,Width=180,Height=32,VerticalContentAlignment=VerticalAlignment.Center};
        var qr=new Image{Width=215,Height=215,Margin=new Thickness(10)};
        var pin=Label("",20,0x63F0C0,true);var url=Entry("");url.IsReadOnly=true;
        var note=Label("Use trusted Wi-Fi only. Local HTTP is not encrypted.",13,0xBDCADC);
        var apply=Btn("Use network",()=>{});
        dialog.Content=Card(Col(Label("Scan on the same Wi-Fi",19,0xFFFFFF,true),
            note,Row(list,apply),qr,url,pin,Label("One phone · 2 min to pair · Close to cancel",13)));
        async Task Listen()
        {
            if(list.SelectedItem is not IPAddress ip)return;
            apply.IsEnabled=false;
            try{
                var old=_phone;_phone=null;if(old!=null)await old.DisposeAsync();
                if(_pair!=dialog)return;
                var pad=new PhonePad(ip);_phone=pad;FeedPhone();
                void Handle(Action fn)=>Dispatcher.BeginInvoke(new Action(()=>{if(!_closed&&_phone==pad)fn();}));
                pad.Input+=m=>Handle(()=>Controller(m,m&~_mobile,true,true));
                pad.Connected+=()=>Handle(()=>{
                    _pair=null;dialog.Close();_phoneButton.Content=Lang.T("Stop phone");FeedPhone();
                    _state.Text=Lang.T("Phone connected. Press Start on your phone.");
                });
                pad.Ended+=()=>Handle(async ()=>{
                    if(_timer.IsEnabled)Toggle();
                    await PhoneOff();_state.Text=Lang.T("Phone disconnected. Select Phone to pair again.");
                });
                await pad.StartAsync();
                if(_phone!=pad)return;
                var png=PngByteQRCodeHelper.GetQRCode(pad.Url+"/#"+pad.Code,QRCodeGenerator.ECCLevel.M,7);
                var image=new BitmapImage();
                using(var stream=new MemoryStream(png)){
                    image.BeginInit();image.CacheOption=BitmapCacheOption.OnLoad;image.StreamSource=stream;image.EndInit();
                }
                image.Freeze();qr.Source=image;url.Text=pad.Url;pin.Text="PIN   "+pad.Code;
            }catch(Exception){
                if(_pair==dialog){await PhoneOff();_state.Text=Lang.T("Cannot start the phone controller on this network.");}
            }finally{apply.IsEnabled=true;}
        }
        apply.Click+=async(_,_)=>await Listen();
        dialog.Closed+=async(_,_)=>{if(_pair==dialog){_pair=null;await PhoneOff();}};
        dialog.Show();await Listen();
    }
}
