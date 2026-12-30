using System;
using System.Collections.Generic;
using System.IO;
using System.Reflection;
using NAudio.Wave;
using NAudio.Wave.SampleProviders;

namespace IPixelDmd;

// Local, mono mixer. Engine speed is continuous, separate from one-shot
// effects. Neither the system mixer nor the LED brightness is modified.
internal sealed class ArcadeAudio : ISampleProvider, IDisposable
{
    private sealed class Voice(float[] clip)
    {
        public readonly float[] Clip=clip;
        public int Position;
    }

    private readonly Dictionary<string,float[]> _samples=new();
    private readonly List<Voice> _voices=new();
    private readonly object _gate=new();
    private WaveOutEvent? _device;
    private double _motor,_speed,_position;
    private int _volume;
    public WaveFormat WaveFormat {get;}=WaveFormat.CreateIeeeFloatWaveFormat(24000,1);
    public bool Unavailable {get;private set;}
    public int Volume {
        get=>_volume;
        set{lock(_gate){_volume=Math.Clamp(value,0,100);if(_volume==0)Stop();}}
    }

    public ArcadeAudio(Dictionary<string,int[]> slices)
    {
        using var stream=Assembly.GetExecutingAssembly().GetManifestResourceStream("arcade.wav")!;
        using var wav=new WaveFileReader(stream);
        if(wav.WaveFormat.SampleRate!=24000||wav.WaveFormat.Channels!=1||wav.WaveFormat.BitsPerSample!=16)
            throw new InvalidDataException("Expected 24 kHz mono PCM16.");
        using var reader=new BinaryReader(wav);
        foreach(var (name,range) in slices){
            wav.Position=range[0]*48;
            float[] samples=new float[range[1]*24];
            for(int i=0;i<samples.Length;i++)samples[i]=reader.ReadInt16()/32768f;
            _samples[name]=samples;
        }
    }

    private void Mix(Playfield frame)
    {
        lock(_gate){
            if(frame.Music=="over")Stop();
            foreach(string? name in new[]{frame.Cue,frame.Music})
                if(name!=null&&_samples.TryGetValue(name,out var clip)){
                    if(_voices.Count>=10)_voices.RemoveAt(0);
                    _voices.Add(new Voice(clip));
                }
            if(Math.Sign(_motor)!=Math.Sign(frame.Motor)){_position=0;_speed=Math.Abs(frame.Motor);}
            _motor=frame.Motor;
        }
    }
    public void Play(Playfield frame)
    {
        if(Volume==0||Unavailable)return;
        if(_device==null){
            if(string.IsNullOrEmpty(frame.Cue)&&string.IsNullOrEmpty(frame.Music)&&frame.Motor==0)return;
            try{
                _device=new WaveOutEvent{DesiredLatency=75,NumberOfBuffers=3};
                _device.Init(new SampleToWaveProvider16(this));
                _device.Play();
            }catch(Exception){
                Unavailable=true;_device?.Dispose();_device=null;return;
            }
        }
        Mix(frame);
    }
    public int Read(float[] buffer,int offset,int count)
    {
        lock(_gate){
            Array.Clear(buffer,offset,count);
            if(_motor!=0){
                float[] clip=_samples[_motor>0?"engine":"turbine"];
                for(int i=0;i<count;i++){
                    int p=(int)_position;
                    float a=clip[p],b=clip[(p+1)%clip.Length];
                    buffer[offset+i]=a+(b-a)*(float)(_position-p);
                    _speed+=(Math.Abs(_motor)-_speed)/1800;
                    _position=(_position+_speed)%clip.Length;
                }
            }
            foreach(var v in _voices){
                int n=Math.Min(count,v.Clip.Length-v.Position);
                for(int i=0;i<n;i++)buffer[offset+i]+=v.Clip[v.Position++];
            }
            _voices.RemoveAll(v=>v.Position>=v.Clip.Length);
            for(int i=offset;i<offset+count;i++)buffer[i]=Math.Clamp(buffer[i]*_volume/100f,-1,1);
        }
        return count;
    }
    public void Stop(){lock(_gate){_voices.Clear();_motor=_speed=_position=0;}}
    public void Dispose(){Stop();_device?.Dispose();}
    internal void Test()
    {
        Volume=32;
        var samples=new float[48000];
        foreach(var name in _samples.Keys){
            var frame=new Playfield([],0,"playing","",1,3,1,1);
            Mix(name switch {
                "engine"=>frame with{Motor=1.5},
                "turbine"=>frame with{Motor=-1.24},
                "intro" or "over"=>frame with{Music=name},
                _=>frame with{Cue=name}
            });
            Read(samples,0,samples.Length);
            if(!Array.Exists(samples,s=>Math.Abs(s)>.001))throw new InvalidDataException(name);
            Stop();
        }
        Read(samples,0,samples.Length);
        if(Array.Exists(samples,s=>s!=0))throw new InvalidDataException("Stop sound");
    }
}
