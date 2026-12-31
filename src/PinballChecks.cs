using System;
using System.IO;
using System.Linq;
using System.Net.WebSockets;
using System.Text;
using System.Threading;
using System.Threading.Tasks;

namespace IPixelDmd;

internal static class PinballChecks
{
    internal static async Task RunAsync(Action<bool,string> check)
    {
        var wire=new PinballWire();
        wire.Decode([.."dimensions\0"u8,8,0,0,0,1,0,0,0]);
        wire.Decode([.."color\0"u8,0,30,240,0]);
        var rgb=wire.Decode([.."gray2Planes\0"u8,0,0,0,0,0x82,0x84])!;
        check(rgb.Size==new Matrix(8,1) && rgb.Rgb.Take(9).SequenceEqual(new byte[]{0,0,0,80,10,0,160,20,0}) &&
            rgb.Rgb[21]==240 && rgb.Rgb[22]==30,"Pinball · gray2Planes");
        wire.Decode([.."palette\0"u8,2,0,0,0,0,0,0,0,240,0,0,0]);
        rgb=wire.Decode([.."gray4Planes\0"u8,0,0,0,0,0x11,0x12,0x14,0x18])!;
        check(rgb.Rgb[2]==16 && rgb.Rgb[5]==32 && rgb.Rgb[8]==64 && rgb.Rgb[11]==128 &&
            rgb.Rgb[14]==240,"Pinball · gray4Planes + palette");
        wire.Decode("clearPalette\0"u8);
        wire.Decode("clearColor\0"u8);
        foreach(int depth in new[]{2,4,6})
        {
            int levels=1<<depth;
            foreach(int padding in depth==6?new[]{0,24}:new[]{0})
            {
                byte[] colors=new byte[levels*4];
                colors[^4]=2;colors[^3]=31;colors[^2]=231;
                byte[] msg=[..Encoding.ASCII.GetBytes("coloredGray"+depth+"\0"),5,0,0,0,(byte)levels,0,0,0,
                    ..colors,..new byte[padding],..Enumerable.Repeat((byte)1,depth)];
                rgb=wire.Decode(msg)!;
                check(rgb.Rgb.Take(3).SequenceEqual(new byte[]{231,31,2})&&rgb.Rgb.Skip(3).All(v=>v==0),
                    $"Pinball · coloredGray{depth} + {padding}");
            }
        }
        foreach(byte[] invalid in new byte[][] {
            [.."dimensions\0"u8,1,4,0,0,16,0,0,0],
            [.."palette\0"u8,255,255,255,127],
            [.."rgb24\0"u8,1,2,3,4,5],
            [.."gray2Planes\0"u8,0,0,0,0,1],
            [.."coloredGray4\0"u8,0,0,0,0,1,0,0,0,1,1,1,1,1,2,3,4]})
        {
            try{wire.Decode(invalid);throw new Exception("Invalid DMD data accepted");}
            catch(InvalidDataException){}
        }
        check(true,"Pinball · dimensions, palettes, truncated frames");
        CheckSetup(check);
        RetroBatChecks.Run(check);
        using var limit=new CancellationTokenSource(TimeSpan.FromSeconds(15));
        var ct=limit.Token;
        await using var target=await PinballReceiver.StartAsync(0,false,ct);
        var uri=new Uri(PinballReceiver.Url(target.Port));
        using(var page=new ClientWebSocket())
        {
            page.Options.Proxy=null;
            page.Options.SetRequestHeader("Origin","https://example.invalid");
            try{await page.ConnectAsync(uri,ct);throw new Exception("Website accepted");}
            catch(WebSocketException){}
        }
        using(var client=new ClientWebSocket())
        {
            client.Options.Proxy=null;
            await client.ConnectAsync(uri,ct);
            async Task Send(byte[] packet,bool final=true)=>
                await client.SendAsync(packet.AsMemory(),WebSocketMessageType.Binary,final,ct);
            await Send("gameName\0test"u8.ToArray());
            await Send([.."dimensions\0"u8,128,0,0,0,32,0,0,0]);
            await Send([.."gray2Planes\0"u8,0,0,0,0,..new byte[1024]]);
            for(int i=1;i<=30;i++)
            {
                await Send([.."rgb24\0"u8,0,0,0,0],false);
                var pixels=new byte[128*32*3];
                foreach(int offset in new[]{0,1,128,129})pixels[offset*3]=(byte)i;
                await Send(pixels);
            }
            await client.CloseAsync(WebSocketCloseStatus.NormalClosure,"",ct);
        }
        var latest=target.Take()!.Resize(new(64,16));
        check(target.Received==31 && latest.Rgb[0]==30 && latest.Rgb.Skip(1).All(b=>b==0) &&
            target.Take()==null,"Pinball · WebSocket 128 × 32 → 64 × 16, RGB24, latest frame");
        using var next=new ClientWebSocket();
        next.Options.Proxy=null;
        await next.ConnectAsync(uri,ct);
        byte[] score=[.."gray4Planes\0"u8,0,0,0,0,..new byte[2048]];
        await next.SendAsync(score.AsMemory(),WebSocketMessageType.Binary,true,ct);
        await next.CloseAsync(WebSocketCloseStatus.NormalClosure,"",ct);
        check(target.Received==32 && target.Take()?.Size==new Matrix(128,32),"Pinball · reconnect");
    }

    private static void CheckSetup(Action<bool,string> check)
    {
        string dir=Directory.CreateTempSubdirectory("iPixelDMD-test-").FullName;
        try
        {
            foreach(bool vpx in new[]{false,true})
            {
                string path=Path.Combine(dir,vpx?"VPinballX.ini":"DmdDevice.ini");
                string original=vpx?"[Plugin.PinMAME]\nEnable=1\n":"[virtualdmd]\r\nenabled=true\r\n[networkstream]\r\nenabled = false\r\nurl=ws://localhost/dmd\r\n";
                original+="; café\r\n[Other]\r\nBright=2\r\n";
                File.WriteAllText(path,original,new UTF8Encoding(true));
                byte[] bytes=File.ReadAllBytes(path);
                PinballIni.Change(path,17891,false);
                var configured=File.ReadAllText(path);
                PinballIni.Change(path,17891,false);
                check(File.ReadAllText(path)==configured && configured.Contains(PinballReceiver.Url(17891)) &&
                    configured.Contains(vpx?"DMDExtStream = 1":"enabled = true") &&
                    File.ReadAllBytes(path+PinballIni.BackupSuffix).SequenceEqual(bytes),"Pinball · "+Path.GetFileName(path));
                try{PinballIni.Change(path,17892,false);throw new Exception("Overwrote active stream");}
                catch(IOException){}
                File.WriteAllText(path,configured.Replace("Bright=2","Bright=9"),new UTF8Encoding(true));
                PinballIni.Change(path,17891,true);
                check(File.ReadAllText(path)==original.Replace("Bright=2","Bright=9"),"Pinball · restore");
            }
        }
        finally
        {
            foreach(string name in new[]{"VPinballX.ini","DmdDevice.ini"})
            {
                string path=Path.Combine(dir,name);
                File.Delete(path);File.Delete(path+PinballIni.BackupSuffix);
            }
            Directory.Delete(dir);
        }
    }
}
