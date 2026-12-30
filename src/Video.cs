using System;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Threading;
using System.Threading.Tasks;
using Windows.Media.Editing;
using Windows.Storage;

namespace IPixelDmd;

// Marquee Manager owns this short-lived player process. Its termination must not kill the BLE host.
internal static class Video
{
    internal static bool Supports(string file) => Path.GetExtension(file).ToLowerInvariant() is ".mp4" or ".avi" or ".mov" or ".mkv" or ".webm";
    public static async Task PlayAsync(string file,FrameBus bus,CancellationToken ct)
    {
        var clip=await MediaClip.CreateFromFileAsync(await StorageFile.GetFileFromPathAsync(file));
        var video=new MediaComposition();
        video.Clips.Add(clip);
        long duration=video.Duration.Ticks;
        if(duration<=0) throw new InvalidDataException(Lang.T("Empty video or unsupported codec."));
        var clock=Stopwatch.StartNew();
        while(!ct.IsCancellationRequested)
        {
            long t=clock.Elapsed.Ticks;
            using var thumbnail=await video.GetThumbnailAsync(TimeSpan.FromTicks(t%duration),128,32,VideoFramePrecision.NearestFrame).AsTask(ct);
            using var input=thumbnail.AsStreamForRead();
            using var source=Image.FromStream(input);
            bus.Publish(Visuals.Render(source,new(128,32),Fit.Stretch));
            int remaining=67-(int)TimeSpan.FromTicks(clock.Elapsed.Ticks-t).TotalMilliseconds;
            if(remaining>0) await Task.Delay(remaining,ct);
        }
    }
}
