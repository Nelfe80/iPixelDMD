// Run from the repository root with tools/showcase.ps1. This records the actual
// Attract controller, including its inputs, title screens and decaying trails.
"use strict";
const fs=require("node:fs");
const {GIFEncoder,quantize,applyPalette}=require("../artifacts/showcase/node_modules/gifenc");
const Arcade=require("../docs/arcade.js"),Pixel=require("../docs/pixel.js");
const samples=require("../artifacts/samples17.json"),comet=require("../docs/samples/demo.json");
const rgb=n=>[n>>16,(n>>8)&255,n&255];
function dots({rows,tail=[]},colors={}){
  const palette=Pixel.inks.map((hex,i)=>rgb(parseInt(colors[Pixel.symbols[i]]||hex,16)));
  const ink=c=>palette[Pixel.symbols.indexOf(c)],p=[...rows.join("")].map(ink);
  for(let i=0;i<tail.length;i+=3)
    p[tail[i]]=ink(String.fromCharCode(tail[i+1])).map(v=>Math.round(v*tail[i+2]/255));
  return p.flat();
}
function render(name,step,frames){
  const wide=step===12,px=step*2,py=wide?18:step,W=68*step,H=16*step+2*py+(wide?12:0);
  const out=GIFEncoder(),cache=new Map();
  // Cache a circular LED and its halo for each distinct colour.
  function stamp(r,g,b){
    const key=r*65536+g*256+b;
    if(cache.has(key))return cache.get(key);
    const pixels=[];
    const d=step/2;
    for(let y=-step;y<step*2;y++)for(let x=-step;x<step*2;x++){
      const radius=Math.hypot(x+.5-d,y+.5-d)/step;
      if(radius>1.45)continue;
      const core=Math.max(0,Math.min(1,(.414-radius)*step+.5));
      const a=.27*Math.exp(-3.6*radius*radius);
      const c=[r,g,b].map((v,i)=>Math.round(v*a+core*Math.max(0,v-[7,10,16][i])));
      if(c[0]+c[1]+c[2])pixels.push([4*(W*y+x),...c]);
    }
    cache.set(key,pixels);return pixels;
  }
  const base=new Uint8ClampedArray(W*H*4);
  function rect(arr,x,y,w,h,hex){
    const [r,g,b]=rgb(hex);
    for(let i=y;i<y+h;i++)for(let j=x;j<x+w;j++){
      const p=4*(W*i+j);arr[p]=r;arr[p+1]=g;arr[p+2]=b;arr[p+3]=255;
    }
  }
  rect(base,0,0,W,H,0x0d111a);
  rect(base,px-step,py-step,66*step,18*step,0x070a10);
  for(let y=0;y<16*step;y++)for(let x=0;x<64*step;x++){
    const d=Math.hypot(x%step+.5-step/2,y%step+.5-step/2);
    const a=Math.max(0,Math.min(1,.414*step+.5-d));
    const i=4*((y+py)*W+x+px);
    base[i]+=a*11;base[i+1]+=a*15;base[i+2]+=a*20;
  }
  let prev=null,time=0;
  for(const f of frames){
    const a=base.slice(),data=f.pixels;
    if(wide)for(let k=0;k<titles.length;k++){
      const left=Math.round(k*64*step/titles.length),right=Math.round((k+1)*64*step/titles.length);
      rect(a,px+left+2,H-12,right-left-4,4,k===f.game?0x63f0c0:0x2a3446);
    }
    for(let i=0;i<1024;i++){
      const r=data[3*i],g=data[3*i+1],b=data[3*i+2];
      if(!(r||g||b))continue;
      const origin=4*((py+(i>>6)*step)*W+px+(i%64)*step);
      for(const [delta,R,G,B] of stamp(r,g,b)){
        const n=origin+delta;a[n]+=R;a[n+1]+=G;a[n+2]+=B;
      }
    }
    // Preserve the last frame for unchanged pixels, especially still scenery.
    const pixels=new Uint32Array(a.buffer);
    if(prev)for(let i=0;i<pixels.length;i++)if(prev[i]===pixels[i])pixels[i]=0;
    const palette=quantize(a,127,{format:"rgb565"});
    const idx=applyPalette(a,palette,"rgb565");
    const clear=palette.length;palette.push([0,0,0]);
    if(prev){
      for(let i=0;i<idx.length;i++){
        if(!pixels[i])idx[i]=clear;
        else prev[i]=pixels[i];
      }
    }else prev=pixels;
    const delay=Math.round((time+f.ms)/10)*10-Math.round(time/10)*10;
    time+=f.ms;
    out.writeFrame(idx,W,H,{palette,delay,dispose:1,transparent:!!(time-f.ms),transparentIndex:clear,repeat:0});
  }
  out.finish();
  fs.writeFileSync("docs/img/"+name+".gif",out.bytes());
  console.log(name,W,H,frames.length,time,out.bytesView().length);
}
const reel=[],titles=Arcade.entries;
const offset=titles.findIndex(t=>t.id==="pixout");
const cuts={seapix:69,pixtris:102,pixtcha:68,pixtrack:26,pixwar:12,pixman:20,pixotron:37,lunar:30,pixcus:6,pixout:8,pixix:3,pixile:38,night:17,speed:4,invaders:20};
let firstTitle;
for(let i=0;i<titles.length;i++){
  const info=titles[(offset+i)%titles.length],run=Arcade.create(info.id),demo=Arcade.cabinet(run);
  let title=null,clip=[];
  while(demo.stepDemo()){
    const s=demo.capture(2);
    if(!title)title={pixels:dots(s,info.colors),ms:850,game:i};
    if(s.ticks<(cuts[info.id]||10))continue;
    clip.push({pixels:dots(s,info.colors),ms:info.ms,game:i});
    if(clip.length*info.ms>=1940)break;
  }
  if(clip.length<8)throw Error(info.id);
  if(i)reel.push(title);else firstTitle=title;
  reel.push(...clip);
}
render("attract",12,[...reel,firstTitle]);
for(const [id,frames] of Object.entries(samples))
  render(id,6,frames.filter((_,i)=>id!=="ticker"||i%2===0).map(f=>({pixels:Buffer.from(f.rgb,"base64"),ms:f.ms*(id==="ticker"?2:1)})));
render("comet",6,Pixel.validate(comet).frames.map(f=>({pixels:dots(f),ms:f.ms})));
