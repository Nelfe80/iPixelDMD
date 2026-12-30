using System;
using System.IO;
using System.Windows;
using System.Windows.Media;
using System.Windows.Media.Imaging;

namespace IPixelDmd;

internal static class Leds
{
    internal static BitmapSource Draw(Frame f, int pitch=12,bool glow=false)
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
        if(glow)Bloom(f,image,pitch);
        var result=BitmapSource.Create(w,h,96,96,PixelFormats.Bgra32,null,image,w*4);
        result.Freeze();
        return result;
    }

    // Radial light around each lit LED in the enlarged preview only.
    private static void Bloom(Frame frame,byte[] pixels,int pitch)
    {
        int w=frame.Size.Width*pitch,h=frame.Size.Height*pitch,r=(int)(pitch*1.75);
        var kernel=new byte[4*r*r];
        for(int y=-r;y<r;y++)
        for(int x=-r;x<r;x++){
            double d=((x+.5)*(x+.5)+(y+.5)*(y+.5))/(pitch*pitch);
            kernel[(y+r)*2*r+x+r]=(byte)(80*Math.Exp(-3*d)+26*Math.Exp(-d));
        }
        for(int i=0;i<frame.Rgb.Length;i+=3){
            int red=frame.Rgb[i],green=frame.Rgb[i+1],blue=frame.Rgb[i+2];
            if(Math.Max(red,Math.Max(green,blue))<40)continue;
            int cx=i/3%frame.Size.Width*pitch+pitch/2,cy=i/3/frame.Size.Width*pitch+pitch/2;
            for(int y=Math.Max(0,cy-r);y<Math.Min(h,cy+r);y++){
                int start=Math.Max(0,cx-r),p=(y*w+start)*4,k=(y-cy+r)*2*r+start-cx+r;
                for(int x=start;x<Math.Min(w,cx+r);x++,p+=4){
                    int weight=kernel[k++];
                    pixels[p]=(byte)Math.Min(255,pixels[p]+((blue*weight)>>8));
                    pixels[p+1]=(byte)Math.Min(255,pixels[p+1]+((green*weight)>>8));
                    pixels[p+2]=(byte)Math.Min(255,pixels[p+2]+((red*weight)>>8));
                }
            }
        }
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
