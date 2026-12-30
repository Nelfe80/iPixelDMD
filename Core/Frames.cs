using System;
using System.Buffers.Binary;
using System.Collections.Generic;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.Drawing.Text;
using System.IO;
using System.IO.Compression;
using System.Linq;
using System.Runtime.InteropServices;

namespace IPixelDmd;

internal sealed record Frame(Matrix Size, byte[] Rgb, int Delay = 100)
{
    public Frame Resize(Matrix size, bool sharp = true)
    {
        if (Size == size) return this;
        int w = Size.Width, h = Size.Height, tw = size.Width, th = size.Height;
        byte[] output = new byte[size.Pixels*3];
        // Integrate all source dots in a cell. Bias towards the brightest dot for tiny score glyphs.
        for (int y=0;y<th;y++)
        for (int x=0;x<tw;x++)
        {
            int left = x*w/tw, top = y*h/th;
            int right = Math.Max(left+1,(x+1)*w/tw), bottom = Math.Max(top+1,(y+1)*h/th);
            int count = (right-left)*(bottom-top);
            int r=0, g=0, b=0, maxR=0, maxG=0, maxB=0;
            for (int sy=top;sy<bottom;sy++)
            for (int sx=left;sx<right;sx++)
            {
                int i = (sy*w+sx)*3;
                r+=Rgb[i]; g+=Rgb[i+1]; b+=Rgb[i+2];
                maxR=Math.Max(maxR,Rgb[i]); maxG=Math.Max(maxG,Rgb[i+1]); maxB=Math.Max(maxB,Rgb[i+2]);
            }
            int target = (y*tw+x)*3;
            byte Mix(int sum,int peak) => (byte)(sharp ? (sum/count + peak)/2 : sum/count);
            output[target]=Mix(r,maxR); output[target+1]=Mix(g,maxG); output[target+2]=Mix(b,maxB);
        }
        return new(size,output,Delay);
    }

    public byte[] Png()
    {
        // Minimal RGB888 PNG. Some iPixel firmwares reject alpha or colour profiles.
        using var buffer = new MemoryStream();
        buffer.Write(new byte[] {137,80,78,71,13,10,26,10});
        void WriteChunk(ReadOnlySpan<byte> tag, ReadOnlySpan<byte> bytes)
        {
            Span<byte> value = stackalloc byte[4];
            BinaryPrimitives.WriteInt32BigEndian(value,bytes.Length);
            buffer.Write(value);
            int start = (int)buffer.Position;
            buffer.Write(tag); buffer.Write(bytes);
            BinaryPrimitives.WriteUInt32BigEndian(value,Protocol.Crc32(buffer.GetBuffer().AsSpan(start,4+bytes.Length)));
            buffer.Write(value);
        }
        byte[] header = new byte[13];
        BinaryPrimitives.WriteInt32BigEndian(header,Size.Width);
        BinaryPrimitives.WriteInt32BigEndian(header.AsSpan(4),Size.Height);
        header[8]=8; header[9]=2;
        WriteChunk("IHDR"u8,header);
        using var data = new MemoryStream();
        using (var z = new ZLibStream(data, CompressionLevel.Optimal, true))
        {
            for (int y=0;y<Size.Height;y++)
            {
                z.WriteByte(0);
                z.Write(Rgb,y*Size.Width*3,Size.Width*3);
            }
        }
        WriteChunk("IDAT"u8,data.ToArray());
        WriteChunk("IEND"u8,ReadOnlySpan<byte>.Empty);
        return buffer.ToArray();
    }
}

internal enum Fit { Contain, Cover, Stretch }

internal static class Visuals
{
    internal static Frame FromBitmap(Bitmap bitmap,int delay=100)
    {
        int w=bitmap.Width,h=bitmap.Height;
        byte[] rgb=new byte[w*h*3];
        var bits=bitmap.LockBits(new Rectangle(0,0,w,h),ImageLockMode.ReadOnly,PixelFormat.Format24bppRgb);
        try
        {
            for (int y=0;y<h;y++) Marshal.Copy(bits.Scan0+y*bits.Stride,rgb,y*w*3,w*3);
        }
        finally { bitmap.UnlockBits(bits); }
        for(int i=0;i<rgb.Length;i+=3) (rgb[i],rgb[i+2])=(rgb[i+2],rgb[i]);
        return new(new(w,h),rgb,delay);
    }

    internal static Frame Render(Image source, Matrix size, Fit mode, int delay=100)
    {
        int w=size.Width,h=size.Height;
        using var canvas = new Bitmap(w,h,PixelFormat.Format24bppRgb);
        using (Graphics g=Graphics.FromImage(canvas))
        {
            g.Clear(Color.Black);
            float sx=(float)w/source.Width,sy=(float)h/source.Height;
            float scale=mode==Fit.Cover?Math.Max(sx,sy):Math.Min(sx,sy);
            int dw=mode==Fit.Stretch?w:Math.Max(1,(int)Math.Round(source.Width*scale));
            int dh=mode==Fit.Stretch?h:Math.Max(1,(int)Math.Round(source.Height*scale));
            g.InterpolationMode=source.Width<=dw && source.Height<=dh?InterpolationMode.NearestNeighbor:InterpolationMode.HighQualityBicubic;
            g.PixelOffsetMode=PixelOffsetMode.Half;
            using var attrs=new ImageAttributes();
            attrs.SetWrapMode(WrapMode.TileFlipXY);
            g.DrawImage(source,new Rectangle((w-dw)/2,(h-dh)/2,dw,dh),0,0,source.Width,source.Height,GraphicsUnit.Pixel,attrs);
        }
        return FromBitmap(canvas,delay);
    }

    public static Frame[] Read(string path, Matrix size, Fit fit)
    {
        using var stream=File.OpenRead(path);
        if (stream.Length>64L*1024*1024) throw new InvalidDataException(Lang.T("File exceeds 64 MB."));
        using var image=Image.FromStream(stream,true,true);
        if ((long)image.Width*image.Height>40000000) throw new InvalidDataException(Lang.T("Image too large."));
        bool gif=image.RawFormat.Guid==ImageFormat.Gif.Guid;
        int count=gif ? image.GetFrameCount(FrameDimension.Time):1;
        if (count>1500 || (long)size.Pixels*count>6000000)
            throw new InvalidDataException(Lang.T("Animation too long. Choose a shorter GIF."));
        var frames=new Frame[count];
        var delays=gif && image.PropertyIdList.Contains(0x5100)?image.GetPropertyItem(0x5100)?.Value:null;
        for(int n=0;n<count;n++)
        {
            if(gif) image.SelectActiveFrame(FrameDimension.Time,n);
            int ms=delays!=null && delays.Length>=4*n+4 ? BitConverter.ToInt32(delays,n*4)*10 : 100;
            frames[n]=Render(image,size,fit,ms<=10?100:Math.Clamp(ms,20,60000));
        }
        return frames;
    }

    public static Frame Text(string message, Matrix size, int color)
    {
        if(message.Length>120) throw new InvalidDataException(Lang.T("Use up to 120 characters."));
        using var canvas=new Bitmap(size.Width,size.Height,PixelFormat.Format24bppRgb);
        using (var g=Graphics.FromImage(canvas))
        {
            g.Clear(Color.Black);
            g.TextRenderingHint=TextRenderingHint.AntiAliasGridFit;
            using var format=new StringFormat(StringFormat.GenericTypographic)
            {
                Alignment=StringAlignment.Center,LineAlignment=StringAlignment.Center,FormatFlags=StringFormatFlags.NoWrap
            };
            using var brush=new SolidBrush(Color.FromArgb(255,Color.FromArgb(color)));
            using var path = new GraphicsPath();
            using var family = new FontFamily("Segoe UI");
            if (!string.IsNullOrWhiteSpace(message))
            {
                path.AddString(message,family,(int)FontStyle.Bold,64,Point.Empty,format);
                var rect=path.GetBounds();
                float scale=Math.Min((size.Width-2)/rect.Width,(size.Height-2)/rect.Height);
                if (!float.IsFinite(scale) || scale<=0) throw new InvalidDataException(Lang.T("Invalid text."));
                using var transform=new System.Drawing.Drawing2D.Matrix(scale,0,0,scale,
                    (size.Width-rect.Width*scale)/2-rect.X*scale, (size.Height-rect.Height*scale)/2-rect.Y*scale);
                path.Transform(transform);
                g.SmoothingMode=SmoothingMode.AntiAlias;
                g.FillPath(brush,path);
            }
        }
        return FromBitmap(canvas);
    }

    public static Frame[] Scroll(string message, Matrix size, int color, int speed=12, bool right=false)
    {
        if (string.IsNullOrWhiteSpace(message)) return [new(size,new byte[size.Pixels*3])];
        using var font=new FontFamily("Segoe UI");
        using var outline=new GraphicsPath();
        outline.AddString(message,font,(int)FontStyle.Bold,64,Point.Empty,StringFormat.GenericTypographic);
        var bounds=outline.GetBounds();
        int width=Math.Clamp((int)Math.Ceiling((size.Height-3)*bounds.Width/Math.Max(1,bounds.Height))+2,3,30000);
        var strip=Text(message,new(width,size.Height),color).Rgb;
        int cycle=Math.Max(size.Width,width)+Math.Max(5,size.Width/6);
        int step=Math.Max(1,(int)Math.Ceiling((double)cycle/Math.Max(1,Math.Min(1500,6000000/size.Pixels))));
        int delay=Math.Clamp(1000*step/Math.Clamp(speed,2,40),25,3000);
        var result=new List<Frame>();
        for(int p=0;p<cycle;p+=step)
        {
            byte[] data=new byte[size.Pixels*3];
            for(int x=0;x<size.Width;x++)
            {
                int sx=(cycle+x+(right?-p:p))%cycle;
                if(sx>=width)continue;
                for(int y=0;y<size.Height;y++) Buffer.BlockCopy(strip,(y*width+sx)*3,data,(y*size.Width+x)*3,3);
            }
            result.Add(new(size,data,delay));
        }
        return result.ToArray();
    }

    public static Frame Test(Matrix size)
    {
        // Original 5x7 dot lettering with RGB alignment marks.
        int[][] letters = [
            [31,4,4,4,4,4,31], [30,17,17,30,16,16,16], [31,4,4,4,4,4,31],
            [17,17,10,4,10,17,17], [31,16,16,30,16,16,31], [16,16,16,16,16,16,31]
        ];
        byte[] dots=new byte[64*16*3];
        void Put(int x,int y,int c)
        {
            int i=(y*64+x)*3;
            dots[i]=(byte)(c>>16); dots[i+1]=(byte)(c>>8); dots[i+2]=(byte)c;
        }
        int[] inks=[0x3ce6ff,0x52fec4,0xbeff65,0xffd25c,0xff8a59,0xff5d92];
        for (int n=0;n<6;n++)
        for (int y=0;y<7;y++)
        for (int x=0;x<5;x++)
            if((letters[n][y]&(16>>x))!=0) Put(12+n*7+x,4+y,inks[n]);
        for(int j=0;j<3;j++)
        for(int k=0;k<6;k++)
        {
            int x=1+(2-j)*2+k/3;
            Put(x,5+k,inks[j]); Put(63-x,5+k,inks[5-j]);
        }
        return new Frame(new(64,16),dots).Resize(size);
    }
}
