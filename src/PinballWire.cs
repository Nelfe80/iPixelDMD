using System;
using System.Buffers.Binary;
using System.IO;
using System.Text;

namespace IPixelDmd;

/// One decoder per WebSocket. Freezy and VPX DMDUtil use the same binary
/// messages. Dimensions and colors are stateful, timestamps are relative to
/// the publisher and have no bearing on the panel refresh rate.
internal sealed class PinballWire
{
    internal const int Limit=1024*256*3+128;
    private const int Amber=0xff4500;
    private Matrix _size=new(128,32);
    private int _color=Amber;
    private int[]? _palette;

    private static void Require(bool valid)
    {
        if(!valid) throw new InvalidDataException("Invalid DMD frame.");
    }

    private static int Int(ref ReadOnlySpan<byte> data)
    {
        Require(data.Length>=4);
        int n=BinaryPrimitives.ReadInt32LittleEndian(data);
        data=data[4..];
        return n;
    }

    private static int[] Colors(ref ReadOnlySpan<byte> data)
    {
        int n=Int(ref data);
        Require(n is >=0 and <=256 && data.Length>=4*n);
        var colors=new int[n];
        for(int i=0;i<n;i++)colors[i]=Int(ref data)&0xffffff;
        return colors;
    }

    internal Frame? Decode(ReadOnlySpan<byte> data)
    {
        int end=data.IndexOf((byte)0);
        Require(end is >0 and <=32 && data.Length<=Limit);
        string kind=Encoding.ASCII.GetString(data[..end]);
        data=data[(end+1)..];
        switch(kind)
        {
            case "dimensions":
                int w=Int(ref data),h=Int(ref data);
                Require(w is >=1 and <=1024 && h is >=1 and <=256 && data.IsEmpty);
                _size=new(w,h);return null;
            case "color":
                Require(data.Length==4);_color=Int(ref data)&0xffffff;return null;
            case "palette":
                var colors=Colors(ref data);
                Require(data.IsEmpty);_palette=colors.Length==0?null:colors;return null;
            case "clearColor": _color=Amber;return null;
            case "clearPalette": _palette=null;return null;
            case "rgb24":
                Int(ref data);
                Require(data.Length==_size.Pixels*3);
                return new(_size,data.ToArray());
            case "gray2Planes": return Unpack(data,2,false);
            case "gray4Planes": return Unpack(data,4,false);
            case "coloredGray2": return Unpack(data,2,true);
            case "coloredGray4": return Unpack(data,4,true);
            case "coloredGray6": return Unpack(data,6,true);
            default: return null; // gameName and optional extension metadata
        }
    }

    private Frame Unpack(ReadOnlySpan<byte> data,int bits,bool colored)
    {
        Int(ref data); // sender timestamp
        var palette=colored?Colors(ref data):_palette;
        int planeSize=_size.Pixels/8,levels=1<<bits;
        Require(_size.Width%8==0);
        // Some senders include 24 reserved rotation bytes before the six planes.
        if(bits==6 && data.Length==planeSize*bits+24)data=data[24..];
        Require(data.Length==planeSize*bits);
        if(colored)Require(palette!.Length>=levels);
        if(palette is not {Length:>1})palette=[0,_color];
        Span<byte> lookup=stackalloc byte[64*3];
        for(int level=0;level<levels;level++)
        {
            // PinMAME's four brightness steps use indices 0,1,4,15 of a
            // 16-color ROM palette. Interpolate shorter ramps (e.g. amber).
            int pos=palette.Length>=levels?level*(levels-1):level*(palette.Length-1);
            if(!colored && levels==4 && (palette.Length is 16 or 64))
                pos=(level switch {2=>4,3=>15,_=>level})*(levels-1);
            int index=pos/(levels-1),fraction=pos%(levels-1);
            for(int c=0;c<3;c++)
            {
                int shift=16-8*c;
                int a=(palette[index]>>shift)&255;
                int b=(palette[Math.Min(index+1,palette.Length-1)]>>shift)&255;
                lookup[3*level+c]=(byte)((a*(levels-1-fraction)+b*fraction+(levels-1)/2)/(levels-1));
            }
        }
        byte[] rgb=new byte[_size.Pixels*3];
        for(int pixel=0;pixel<_size.Pixels;pixel++)
        {
            int level=0;
            for(int plane=0;plane<bits;plane++)
                level|=((data[plane*planeSize+(pixel>>3)]>>(pixel&7))&1)<<plane;
            lookup.Slice(3*level,3).CopyTo(rgb.AsSpan(3*pixel));
        }
        return new(_size,rgb);
    }
}
