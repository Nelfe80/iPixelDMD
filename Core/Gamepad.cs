using System;
using System.Runtime.InteropServices;
using System.Windows;
using System.Windows.Threading;

namespace IPixelDmd;

internal sealed class Gamepad
{
    [StructLayout(LayoutKind.Sequential)]
    internal struct State
    {
        public uint Packet;
        public ushort Buttons;
        public byte LeftTrigger,RightTrigger;
        public short X,Y,RightX,RightY;
    }
    [DllImport("xinput1_4.dll",EntryPoint="XInputGetState")]
    private static extern uint Read(uint index,out State state);
    public const int Menu=512,Restart=1024,Next=2048,Bomb=4096,Attract=8192;
    private const int Dead=14500;
    internal static int Decode(State s)
    {
        int b=s.Buttons;
        return ((b&4)!=0||s.X < -Dead?1:0)|((b&8)!=0||s.X>Dead?2:0)|
            ((b&1)!=0||s.Y>Dead?4:0)|((b&2)!=0||s.Y < -Dead?8:0)|
            ((b&0x1000)!=0||s.RightTrigger>75?16:0)|
            (s.RightX < -Dead?32:0)|(s.RightX>Dead?64:0)|(s.RightY>Dead?128:0)|(s.RightY < -Dead?256:0)|
            ((b&0x10)!=0?Menu:0)|((b&0x2000)!=0?Restart:0)|((b&0x8000)!=0?Next:0)|
            ((b&0x4000)!=0||s.LeftTrigger>75?Bomb:0)|((b&0x0020)!=0?Attract:0);
    }
    // Scan empty slots at a low rate. Once paired, poll only the chosen pad.
    internal static void Watch(Window host,Action<int,int,bool> update)
    {
        var timer=new DispatcherTimer{Interval=TimeSpan.FromMilliseconds(20)};
        uint slot=4;
        long retry=0;
        int previous=0;
        timer.Tick+=(_,_)=>{
            if(!host.IsActive){previous=0;return;}
            try{
                if(slot==4){
                    if(Environment.TickCount64<retry)return;
                    retry=Environment.TickCount64+1000;
                    for(uint i=0;i<4;i++)if(Read(i,out _)==0){slot=i;break;}
                    if(slot==4)return;
                }
                if(Read(slot,out var state)!=0){
                    slot=4;update(0,0,false);previous=0;return;
                }
                int mask=Decode(state);
                update(mask,mask&~previous,true);previous=mask;
            }catch(DllNotFoundException){timer.Stop();}
        };
        host.Loaded+=(_,_)=>timer.Start();
        host.Closed+=(_,_)=>timer.Stop();
    }
}
