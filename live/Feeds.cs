using System;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using System.Linq;
using System.Net.Http;
using System.Text.Json;
using System.Text.RegularExpressions;
using System.Threading;
using System.Threading.Tasks;

namespace IPixelDmd;

internal sealed record Feed(string Type,string Title,string Address="",string Field="",string Suffix="",int Seconds=300,int Duration=10,string Ink="63F0C0",bool Enabled=true)
{
    internal static readonly Dictionary<string,string> Types=new(){
        ["clock"]="Time",["weather"]="Weather · Open-Meteo",["crypto"]="Crypto · Coinbase",["stock"]="Stocks · Yahoo Finance",
        ["text"]="Message",["json"]="JSON URL",["xml"]="XML URL",["txt"]="Text URL",["file"]="TXT / JSON / XML file"
    };
    public static List<Feed> Defaults()=>[
        new("clock",Lang.T("Time"),"HH:mm",Seconds:1,Duration:6,Ink:"7CDEFF"),
        new("weather","Paris","Paris",Suffix:"°C",Seconds:900,Ink:"FFE062"),
        new("crypto","BTC","BTC-EUR",Suffix:" €",Seconds:120,Ink:"FF9746"),
        new("stock","MSFT","MSFT",Seconds:300,Duration:16)
    ];
    public override string ToString()=>(Enabled?"●  ":"○  ")+Title;
    internal void Validate()
    {
        if(!Types.ContainsKey(Type) || string.IsNullOrWhiteSpace(Title) || Title.Length>30)throw new InvalidDataException(Lang.T("Choose a type and a label of 1 to 30 characters."));
        if(Seconds is <1 or >86400 || Duration is <2 or >600)throw new InvalidDataException(Lang.T("Set refresh to 1–86400 seconds and display to 2–600 seconds."));
        if(!Regex.IsMatch(Ink,"^[0-9A-Fa-f]{6}$")) throw new InvalidDataException(Lang.T("Use a six-digit RGB color such as 00FF80."));
        if(Type!="clock" && string.IsNullOrWhiteSpace(Address))throw new InvalidDataException(Lang.T("Enter a source."));
    }

    private static readonly HttpClient Http=Create();
    private static HttpClient Create()
    {
        var c=new HttpClient{Timeout=TimeSpan.FromSeconds(8),MaxResponseContentBufferSize=2_000_000};
        c.DefaultRequestHeaders.UserAgent.ParseAdd("Mozilla/5.0 (Windows NT 10.0; Win64; x64) iPixelLive/0.1");
        return c;
    }
    private static async Task<string> Get(string path,CancellationToken ct)
    {
        if(!Uri.TryCreate(path,UriKind.Absolute,out var uri) || uri.Scheme is not ("http" or "https") || !string.IsNullOrEmpty(uri.UserInfo))
            throw new InvalidDataException(Lang.T("Enter an HTTP or HTTPS address."));
        return await Http.GetStringAsync(uri,ct);
    }
    internal async Task<string> ReadAsync(CancellationToken ct=default)
    {
        Validate();
        string value;
        switch(Type)
        {
            case "clock":return DateTime.Now.ToString(string.IsNullOrWhiteSpace(Address)?"HH:mm":Address);
            case "text":return Address;
            case "file":value=await TextSource.ReadAsync(Address,Field,ct);break;
            case "weather":
                string info=await Get("https://geocoding-api.open-meteo.com/v1/search?count=1&language=fr&name="+Uri.EscapeDataString(Address),ct);
                string lat=TextSource.Select(info,"json","results.0.latitude"),lon=TextSource.Select(info,"json","results.0.longitude");
                var weather=await Get($"https://api.open-meteo.com/v1/forecast?latitude={lat}&longitude={lon}&current=temperature_2m,weather_code,wind_speed_10m,relative_humidity_2m",ct);
                value=TextSource.Select(weather,"json",Field==""?"current.temperature_2m":Field);
                break;
            case "crypto":
                string pair=Address.ToUpperInvariant();
                if(!Regex.IsMatch(pair,"^[A-Z0-9]{2,12}-[A-Z]{3}$"))throw new InvalidDataException(Lang.T("Enter a pair such as BTC-EUR."));
                value=TextSource.Select(await Get("https://api.coinbase.com/v2/prices/"+pair+"/spot",ct),"json","data.amount");
                if(decimal.TryParse(value,NumberStyles.Float,CultureInfo.InvariantCulture,out var amount))
                    value=amount.ToString(amount>=1000?"0.##":"0.######",CultureInfo.InvariantCulture);
                break;
            case "stock":
                using(var quote=JsonDocument.Parse(await Get("https://query1.finance.yahoo.com/v8/finance/chart/"+Uri.EscapeDataString(Address)+"?interval=1d&range=5d",ct)))
                {
                    var meta=quote.RootElement.GetProperty("chart").GetProperty("result")[0].GetProperty("meta");
                    decimal price=meta.GetProperty("regularMarketPrice").GetDecimal();
                    var time=DateTimeOffset.FromUnixTimeSeconds(meta.GetProperty("regularMarketTime").GetInt64()).ToLocalTime();
                    value=$"~{price:0.##} {meta.GetProperty("currency").GetString()} {time:dd/MM HH:mm}";
                }
                break;
            default:value=TextSource.Select(await Get(Address,ct),Type,Field);break;
        }
        var result=$"{Title}  {value}{Suffix}";
        return result.Length<=120?result:result[..119]+"…";
    }
}
