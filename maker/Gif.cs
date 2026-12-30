using System;
using System.IO;
using System.Text;

namespace IPixelDmd;

/// GIF89a with one global palette, full frames, infinite loop. Reset before LZW grows past 5 bits.
internal static class Gif
{
    internal static byte[] Encode(Project p)
    {
        p.Validate();
        using var buffer=new MemoryStream();
        using var w=new BinaryWriter(buffer,Encoding.ASCII,true);
        void Bytes(params byte[] b)=>w.Write(b);
        w.Write("GIF89a"u8); Bytes(64,0,16,0,0xF3,0,0);
        foreach(int c in Project.Inks) Bytes((byte)(c>>16),(byte)(c>>8),(byte)c);
        Bytes(0x21,0xff,11);w.Write("NETSCAPE2.0"u8);Bytes(3,1,0,0,0);
        foreach(var f in p.Frames)
        {
            Bytes(0x21,0xF9,4,4);w.Write((ushort)((f.Ms+5)/10)); Bytes(0,0);
            Bytes(0x2C,0,0,0,0,64,0,16,0,0,4);
            using var raster=new MemoryStream();
            int left=0,bits=0,n=0;
            void Emit(int code)
            {
                bits|=code<<left;left+=5;
                if(left>=8){raster.WriteByte((byte)bits);bits>>=8;left-=8;}
            }
            foreach(string line in f.Rows)
            foreach(char symbol in line)
            {
                if(n++%13==0)Emit(16);
                Emit(Project.Symbols.IndexOf(symbol));
            }
            Emit(17);
            if(left>0)raster.WriteByte((byte)bits);
            var pixels=raster.ToArray();
            for(int i=0;i<pixels.Length;i+=255)
            {
                int count=Math.Min(pixels.Length-i,255);
                w.Write((byte)count);w.Write(pixels,i,count);
            }
            Bytes(0);
        }
        Bytes(0x3B);
        return buffer.ToArray();
    }
}
