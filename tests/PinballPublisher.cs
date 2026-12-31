using System;
using System.Runtime.InteropServices;
using System.Threading;
// Test-only publisher for the public DmdDevice API. Run in separate
// processes for the Marquee Manager adapter and Freezy's library.
internal static class PinballPublisher {
  [DllImport("DmdDevice64.dll",CallingConvention=CallingConvention.Cdecl)] static extern int Open();
  [DllImport("DmdDevice64.dll",CallingConvention=CallingConvention.Cdecl)] static extern int Close();
  [DllImport("DmdDevice64.dll",CallingConvention=CallingConvention.Cdecl,CharSet=CharSet.Ansi)] static extern void PM_GameSettings(string name,ulong generation,int[] values);
  [DllImport("DmdDevice64.dll",CallingConvention=CallingConvention.Cdecl)] static extern void Render_4_Shades(ushort w,ushort h,byte[] pixels);
  [DllImport("DmdDevice64.dll",CallingConvention=CallingConvention.Cdecl)] static extern void Render_16_Shades(ushort w,ushort h,byte[] pixels);
  [DllImport("DmdDevice64.dll",CallingConvention=CallingConvention.Cdecl)] static extern void Render_RGB24(ushort w,ushort h,byte[] pixels);
  [STAThread] public static int Main(string[] args) {
    if(Open()<=0)return 5;
    try{
      if(args.Length==1 && args[0]=="menu"){
        var logo=new byte[128*32*3];
        for(int p=0;p<128*32;p++)logo[3*p+1]=160;
        Render_RGB24(128,32,logo);
        return 0;
      }
      int[] config=new int[19];config[0]=255;config[1]=100;config[2]=10;config[3]=66;config[4]=33;
      PM_GameSettings("ipixel_test",0,config);
      foreach(int depth in new[]{2,4,24}){
        for(int i=0;i<30;i++){
          byte[] f=new byte[128*32*(depth==24?3:1)];
          for(int y=4;y<28;y++){
            for(int x=i*4;x<i*4+8;x++){
              if(depth==24){int pos=3*(y*128+x);f[pos]=255;f[pos+1]=100;f[pos+2]=(byte)y;}
              else f[y*128+x]=(byte)(y%(1<<depth));
            }
          }
          if(depth==2)Render_4_Shades(128,32,f);
          else if(depth==4)Render_16_Shades(128,32,f);
          else Render_RGB24(128,32,f);
          Thread.Sleep(35);
        }
        Console.WriteLine("OK sent 30 frames, depth="+depth);
      }
      Thread.Sleep(500);
    } finally {Close();}
    return 0;
  }
}
