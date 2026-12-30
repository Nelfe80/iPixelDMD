using System;
using System.IO;
using System.Linq;
using System.Net;
using System.Net.NetworkInformation;
using System.Net.Sockets;
using System.Net.WebSockets;
using System.Reflection;
using System.Security.Cryptography;
using System.Text;
using System.Threading;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.Logging;

namespace IPixelDmd;

// An opt-in local controller. One private IPv4 address, one temporary code,
// one WebSocket. The only post-pairing input is a bounded button mask.
internal sealed class PhonePad:IAsyncDisposable
{
    internal static IPAddress[] Addresses()=>NetworkInterface.GetAllNetworkInterfaces()
        .Where(n=>n.OperationalStatus==OperationalStatus.Up&&n.NetworkInterfaceType is NetworkInterfaceType.Ethernet or NetworkInterfaceType.Wireless80211)
        .OrderByDescending(n=>n.GetIPProperties().GatewayAddresses.Count>0)
        .SelectMany(n=>n.GetIPProperties().UnicastAddresses).Select(i=>i.Address)
        .Where(ip=>ip.AddressFamily==AddressFamily.InterNetwork&&Private(ip)).Distinct().ToArray();
    private static bool Private(IPAddress ip)
    {
        var b=ip.GetAddressBytes();
        return b.Length==4&&(b[0]==10||(b[0]==192&&b[1]==168)||(b[0]==172&&b[1] is >=16 and <=31));
    }
    private readonly WebApplication _app;
    private readonly CancellationTokenSource _stop=new();
    private readonly byte[] _html;
    private int _attempts,_used;
    private long _until;
    internal string Code {get;}=RandomNumberGenerator.GetInt32(1_000_000).ToString("D6");
    internal string Url {get;private set;}="";
    internal volatile string Display="{}";
    internal bool Paired=>Volatile.Read(ref _used)!=0;
    internal event Action? Connected,Ended;
    internal event Action<int>? Input;

    internal PhonePad(IPAddress address)
    {
        if(!Private(address)&&!IPAddress.IsLoopback(address))throw new IOException(Lang.T("Choose a private LAN address."));
        using var stream=Assembly.GetExecutingAssembly().GetManifestResourceStream("phone.html")!;
        using var memory=new MemoryStream();stream.CopyTo(memory);_html=memory.ToArray();
        var builder=WebApplication.CreateSlimBuilder(new WebApplicationOptions{ContentRootPath=AppContext.BaseDirectory,Args=[]});
        builder.Logging.ClearProviders();
        builder.WebHost.UseKestrel(o=>{
            o.AddServerHeader=false;
            o.Limits.MaxConcurrentConnections=10;
            o.Limits.MaxConcurrentUpgradedConnections=4;
            o.Limits.MaxRequestBodySize=0;
            o.Limits.RequestHeadersTimeout=TimeSpan.FromSeconds(5);
            o.Listen(address,0);
        });
        _app=builder.Build();
        _app.UseWebSockets();
        _app.Run(Handle);
    }
    internal async Task StartAsync()
    {
        await _app.StartAsync();
        Url=_app.Urls.Single().TrimEnd('/');
        _until=Environment.TickCount64+120000;
        _=Expire();
    }
    private async Task Expire()
    {
        try{await Task.Delay(120000,_stop.Token);if(!Paired)Ended?.Invoke();}
        catch(OperationCanceledException){}
    }
    private static async Task<string?> Receive(WebSocket ws,CancellationToken cancel,int seconds)
    {
        var data=new byte[32];
        using var timeout=CancellationTokenSource.CreateLinkedTokenSource(cancel);
        timeout.CancelAfter(TimeSpan.FromSeconds(seconds));
        var packet=await ws.ReceiveAsync(new ArraySegment<byte>(data),timeout.Token);
        if(packet.MessageType!=WebSocketMessageType.Text||!packet.EndOfMessage)return null;
        return Encoding.ASCII.GetString(data,0,packet.Count);
    }
    private async Task Handle(HttpContext context)
    {
        var req=context.Request;
        var res=context.Response;
        var remote=context.Connection.RemoteIpAddress;
        if(remote==null||(!Private(remote)&&!IPAddress.IsLoopback(remote))||req.Method!="GET"||"http://"+req.Host!=Url)
        {res.StatusCode=403;return;}
        res.Headers.CacheControl="no-store";
        res.Headers["Referrer-Policy"]="no-referrer";
        res.Headers["Content-Security-Policy"]="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src ws://"+req.Host+"; frame-ancestors 'none'; base-uri 'none'";
        if(req.Path=="/"){
            res.ContentType="text/html; charset=utf-8";
            await res.Body.WriteAsync(_html,context.RequestAborted);return;
        }
        if(req.Path!="/pad"||!context.WebSockets.IsWebSocketRequest||req.Headers.Origin.ToString()!=Url||
           Paired||_attempts>=5||Environment.TickCount64>=_until){res.StatusCode=403;return;}
        using var ws=await context.WebSockets.AcceptWebSocketAsync();
        using var cancel=CancellationTokenSource.CreateLinkedTokenSource(_stop.Token,context.RequestAborted);
        bool paired=false;
        try{
            if(await Receive(ws,cancel.Token,8)!=Code){
                if(Interlocked.Increment(ref _attempts)>=5&&!Paired)Ended?.Invoke();
                return;
            }
            if(Environment.TickCount64>=_until||_attempts>=5||Interlocked.CompareExchange(ref _used,1,0)!=0)return;
            paired=true;
            Connected?.Invoke();
            int last=0;
            while(!cancel.IsCancellationRequested&&ws.State==WebSocketState.Open){
                string? value=await Receive(ws,cancel.Token,3);
                if(!int.TryParse(value,out int mask)||mask is <0 or >16383)break;
                if(mask!=last){Input?.Invoke(mask);last=mask;}
                await ws.SendAsync(new ArraySegment<byte>(Encoding.UTF8.GetBytes(Display)),WebSocketMessageType.Text,true,cancel.Token);
                await Task.Delay(12,cancel.Token);
            }
        }
        catch(Exception e)when(e is OperationCanceledException or WebSocketException or IOException){}
        finally{
            if(paired){Input?.Invoke(0);Ended?.Invoke();}
        }
    }
    public async ValueTask DisposeAsync()
    {
        _stop.Cancel();
        using var end=new CancellationTokenSource(1500);
        try{await _app.StopAsync(end.Token);}catch(OperationCanceledException){}
        await _app.DisposeAsync();_stop.Dispose();
    }
    internal static async Task Test()
    {
        using var timeout=new CancellationTokenSource(10000);
        await using var pad=new PhonePad(IPAddress.Loopback);
        await pad.StartAsync();
        var token=timeout.Token;
        using var http=new System.Net.Http.HttpClient(new System.Net.Http.HttpClientHandler{UseProxy=false});
        var html=await http.GetStringAsync(pad.Url,token);
        if(!html.Contains("WebSocket")||html.Contains(pad.Code))throw new IOException("Unexpected remote page.");
        using var peer=new ClientWebSocket();
        peer.Options.Proxy=null;peer.Options.SetRequestHeader("Origin",pad.Url);
        int keys=0;pad.Input+=m=>keys=m;pad.Display="{\"test\":1}";
        await peer.ConnectAsync(new Uri(pad.Url.Replace("http:","ws:")+"/pad"),token);
        async Task Send(string s)=>await peer.SendAsync(new ArraySegment<byte>(Encoding.ASCII.GetBytes(s)),WebSocketMessageType.Text,true,token);
        await Send(pad.Code);await Send("18");
        if(await Receive(peer,token,2)!=pad.Display||keys!=18)throw new IOException("Remote input failed.");
        await Send("8192");
        if(await Receive(peer,token,2)!=pad.Display||keys!=8192)throw new IOException("Attract input failed.");
        await Send("4112");
        if(await Receive(peer,token,2)!=pad.Display||keys!=(16|Gamepad.Bomb))throw new IOException("Combined input failed.");
        await Send("0");
        if(await Receive(peer,token,2)!=pad.Display||keys!=0)throw new IOException("Remote release failed.");
        await peer.CloseOutputAsync(WebSocketCloseStatus.NormalClosure,"",token);
    }
}
