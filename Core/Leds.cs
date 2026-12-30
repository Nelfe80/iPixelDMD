using System;
using System.IO;
using System.Windows;
using System.Windows.Media;
using System.Windows.Media.Imaging;

namespace IPixelDmd;

internal static class Leds
{
    internal static BitmapSource Draw(Frame f, int pitch=12)
    {
        int w=f.Size.Width*pitch, h=f.Size.Height*pitch;
        byte[] image=new byte[w*h*4];
        for(int y=0;y<h;y++)
        for(int x=0;x<w;x++)
        {
            int p=(y*w+x)*4, k=(y/pitch*f.Size.Width+x/pitch)*3;
            double dx=(x%pitch+.5)/pitch-.5, dy=(y%pitch+.5)/pitch-.5;
            double a=Math.Clamp((.425-Math.Sqrt(dx*dx+dy*dy))*pitch,0,1);
            for(int channel=0;channel<3;channel++)
            {
                int ink=f.Rgb[k+2-channel];
                int off=channel==0?35:channel==1?28:23;
                image[p+channel]=(byte)(9+(Math.Max(off,(int)ink)-9)*a);
            }
            image[p+3]=255;
        }
        var result=BitmapSource.Create(w,h,96,96,PixelFormats.Bgra32,null,image,w*4);
        result.Freeze();
        return result;
    }

    internal static void Snapshot(FrameworkElement element,string path,int width,int height)
    {
        var size=new Size(width,height);
        element.Measure(size); element.Arrange(new Rect(size)); element.UpdateLayout();
        var output=new RenderTargetBitmap(width,height,96,96,PixelFormats.Pbgra32);
        output.Render(element);
        var encoder=new PngBitmapEncoder();
        encoder.Frames.Add(BitmapFrame.Create(output));
        using var stream=File.Create(path);
        encoder.Save(stream);
    }
}
