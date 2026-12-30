using System;
using System.IO;

namespace IPixelDmd;

internal static class NativeGif
{
    // One 12 KiB transfer. Larger files and resized GIFs use the PC timeline.
    public static bool Valid(byte[] data,Matrix size)
    {
        if (data.Length is <14 or >12288 || data[^1]!=0x3B ||
            !(data.AsSpan(0,6).SequenceEqual("GIF89a"u8) || data.AsSpan(0,6).SequenceEqual("GIF87a"u8)) ||
            BitConverter.ToUInt16(data,6)!=size.Width || BitConverter.ToUInt16(data,8)!=size.Height)
            return false;
        int n=13;
        int TableSize(int packed) => (packed & 128)==0 ? 0 : 6 << (packed&7);
        n+=TableSize(data[10]);
        int frames=0;
        while(n<data.Length)
        {
            int type=data[n++];
            if(type==0x3b) return frames>0 && n==data.Length;
            if(type==0x21) n++;
            else if(type==0x2c)
            {
                if(n+9>=data.Length) return false;
                int w=BitConverter.ToUInt16(data,n+4), h=BitConverter.ToUInt16(data,n+6);
                if(w==0 || h==0 || w+BitConverter.ToUInt16(data,n)>size.Width || h+BitConverter.ToUInt16(data,n+2)>size.Height)
                    return false;
                n+=9+TableSize(data[n+8]);
                if(n>=data.Length || data[n++] is <2 or >8) return false;
                frames++;
            }
            else return false;
            while(n<data.Length && data[n]!=0) n+=data[n]+1;
            n++;
        }
        return false;
    }

    public static byte[]? Load(string? path,Matrix size)
    {
        if(path==null || !Path.GetExtension(path).Equals(".gif",StringComparison.OrdinalIgnoreCase) || new FileInfo(path).Length>12288) return null;
        byte[] bytes=File.ReadAllBytes(path);
        return Valid(bytes,size)?bytes:null;
    }
}
