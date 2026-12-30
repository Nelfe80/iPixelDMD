using System;
using System.IO.MemoryMappedFiles;
using System.Threading;

namespace IPixelDmd;

/// One RGB24 frame shared within this Windows session. Keep the header in sync with native/DmdDevice.cpp.
internal sealed class FrameBus : IDisposable
{
    internal const string Alive = @"Local\iPixelDMD.Engine.1";
    private const int Capacity=1024*256*3+16;
    private readonly MemoryMappedFile _map = MemoryMappedFile.CreateOrOpen(@"Local\iPixelDMD.Rgb.1", Capacity);
    private readonly Mutex _gate = new(false,@"Local\iPixelDMD.Write.1");
    private readonly MemoryMappedViewAccessor _data;
    private int _last;

    public FrameBus() => _data = _map.CreateViewAccessor(0,Capacity);
    public static bool Running
    {
        get
        {
            if (!EventWaitHandle.TryOpenExisting(Alive,out var handle)) return false;
            handle.Dispose();
            return true;
        }
    }
    private bool Acquire(int ms)
    {
        try { return _gate.WaitOne(ms); }
        catch(AbandonedMutexException) { _data.Write(0,0); return true; }
    }
    public void Publish(Frame frame,int source=2)
    {
        int w=frame.Size.Width,h=frame.Size.Height;
        if(w is <1 or >1024 || h is <1 or >256 || frame.Rgb.Length!=w*h*3)
            throw new ArgumentOutOfRangeException(nameof(frame));
        if(!Acquire(5)) return;
        try
        {
            _data.Write(4,w); _data.Write(8,h); _data.Write(12,source);
            _data.WriteArray(16,frame.Rgb,0,frame.Rgb.Length);
            int next=unchecked(_data.ReadInt32(0)+1);
            _data.Write(0,next==0?1:next);
        }
        finally { _gate.ReleaseMutex(); }
    }
    public Frame? Latest(out int source)
    {
        source=0;
        if (_last==_data.ReadInt32(0) || !Acquire(1)) return null;
        try
        {
            int seq=_data.ReadInt32(0), w=_data.ReadInt32(4), h=_data.ReadInt32(8);
            if(seq==0 || seq==_last || w is <1 or >1024 || h is <1 or >256) return null;
            byte[] data=new byte[w*h*3];
            _data.ReadArray(16,data,0,data.Length);
            source=_data.ReadInt32(12);
            _last=seq;
            return new(new(w,h),data);
        }
        finally { _gate.ReleaseMutex(); }
    }
    public void Dispose() { _data.Dispose(); _map.Dispose(); _gate.Dispose(); }
}
