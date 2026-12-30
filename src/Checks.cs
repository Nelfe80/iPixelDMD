using System;
using System.Buffers.Binary;
using System.Drawing;
using System.IO;
using System.Linq;
using System.Runtime.InteropServices;
using System.Threading;
using System.Threading.Tasks;

namespace IPixelDmd;

internal static class Checks
{
    [UnmanagedFunctionPointer(CallingConvention.Cdecl)] private delegate int OpenFn();
    [UnmanagedFunctionPointer(CallingConvention.Cdecl)] private delegate bool CloseFn();
    [UnmanagedFunctionPointer(CallingConvention.Cdecl)] private delegate void RenderFn(ushort w,ushort h,IntPtr rgb);
    static void Check(bool test,string message)
    {
        if(!test) throw new Exception("Échec du test : "+message);
        Console.WriteLine("OK  "+message);
    }

    public static async Task RunAsync()
    {
        var size=Matrix.FromCode(0x83);
        Check(size==new Matrix(64,16) && Matrix.FromCode(0x86)==new Matrix(128,32),"Résolutions iPixel");
        Check(Protocol.Crc32("123456789"u8)==0xcbf43926,"CRC32");
        var test=Visuals.Test(size);
        var png=test.Png();
        using var buffer=new MemoryStream(png);
        using var bitmap=new Bitmap(buffer);
        Check(Visuals.FromBitmap(bitmap).Rgb.SequenceEqual(test.Rgb),"PNG RVB sans perte");
        var data=Protocol.Picture(png).Single();
        Check(data.Length==png.Length+15 && BitConverter.ToUInt16(data)==data.Length && data[2]==2 && data[14]==0 &&
              BitConverter.ToUInt32(data,9)==Protocol.Crc32(png),"En-tête iPixel et emplacement 0");
        var split=Protocol.Picture(new byte[12500]).ToArray();
        Check(split.Length==2 && split[0][4]==0 && split[1][4]==2 && split[1].Length==227,"Découpage des grandes images");
        var text=Visuals.Text("12 345",size,0xFF8811);
        Check(text.Rgb.Any(v=>v>100),"Texte");
        var left=Visuals.Scroll("Défilement",size,0x33AACC,12);
        var right=Visuals.Scroll("Défilement",size,0x33AACC,12,true);
        Check(left.Length>40 && left[1].Rgb.SequenceEqual(right[^1].Rgb),"Défilement dans les deux sens");
        Check(TextSource.Select("{\"items\":[{\"v\":17}]}","json","items[0].v")=="17" &&
            TextSource.Select("<s><a>valeur</a></s>","xml","/s/a")=="valeur" &&
            TextSource.Select("Texte\\n simple","txt","").Contains("simple"),"Sources TXT, JSON et XML");
        foreach(bool openState in new[]{true,false})
        {
            var sign=TextSource.Counter(size,openState,false);
            Check(sign.Rgb.Where((v,i)=>i%3==(openState?1:0)).Max()>180,"Guichet "+(openState?"ouvert":"fermé"));
        }
        var scaled=test.Resize(new(128,32));
        Check(scaled.Resize(size).Rgb.SequenceEqual(test.Rgb),"Réduction 128 × 32 → 64 × 16");
        using var gifStream=new MemoryStream();
        bitmap.Save(gifStream,System.Drawing.Imaging.ImageFormat.Gif);
        var gif=gifStream.ToArray();
        Check(NativeGif.Valid(gif,size) && !NativeGif.Valid(gif[..^1],size) && Protocol.Picture(gif,true).Single()[13]==2,"GIF natif et fichier tronqué");
        if(FrameBus.Running) throw new InvalidOperationException("Arrête le moteur avec iPixelDMD stop avant le test de la DLL.");
        using var alive=new EventWaitHandle(false,EventResetMode.ManualReset,FrameBus.Alive,out bool first);
        if(!first) throw new InvalidOperationException("Un moteur est actif.");
        using var bus=new FrameBus();
        string dll=Path.Combine(AppContext.BaseDirectory,Environment.Is64BitProcess?"DmdDevice64.dll":"DmdDevice.dll");
        IntPtr handle=NativeLibrary.Load(dll);
        T Export<T>(string name) where T:Delegate=>Marshal.GetDelegateForFunctionPointer<T>(NativeLibrary.GetExport(handle,name));
        try
        {
            var open=Export<OpenFn>("Open");
            var close=Export<CloseFn>("Close");
            var render=Export<RenderFn>("Render_RGB24");
            Check(open()>=0,"Open (cdecl)");
            var pin=GCHandle.Alloc(scaled.Rgb,GCHandleType.Pinned);
            try
            {
                for(int i=0;i<200;i++) render(128,32,pin.AddrOfPinnedObject());
                var received=bus.Latest(out var source);
                Check(received?.Size==scaled.Size && source==1 && received.Rgb.SequenceEqual(scaled.Rgb) &&
                    bus.Latest(out _)==null,"Marquee Manager · 200 appels Render_RGB24, dernière trame intacte");
            }
            finally {pin.Free();close();}
            Check(open()>=0 && close(),"Close et réouverture");
        }
        finally { NativeLibrary.Free(handle); }
        var cmd=new Request("display",Frames:[test,text]);
        using var ms=new MemoryStream();
        await Control.WriteAsync(ms,cmd,default);
        ms.Position=0;
        var copy=await Control.ReadAsync<Request>(ms,default);
        Check(copy.Frames![1].Rgb.SequenceEqual(text.Rgb),"Messages Studio ↔ moteur");
        Console.WriteLine("Tous les tests locaux ont réussi. Aucun envoi Bluetooth.");
    }
}
