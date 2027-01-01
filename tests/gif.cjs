"use strict";
const assert=require("node:assert/strict");
const fs=require("node:fs"),vm=require("node:vm"),zlib=require("node:zlib");
const Pixel=require("../docs/pixel.js"),Arcade=require("../docs/arcade.js");
const delays=[650,180,180,180,260,350,450,650];
const frames=delays.map((ms,n)=>{
  const data=new Uint8ClampedArray(4096);
  for(let i=0;i<1024;i++)data.set([(n*17+i)%256,i>>2,(i*7)%256,255],i*4);
  return {ms,image:{data}};
});
const compact=Pixel.compactGif(frames);
assert.ok(compact.length<=12288);
assert.equal(Buffer.from(compact.subarray(0,6)).toString(),"GIF89a");
assert.equal(compact.at(-1),59);
assert.equal(Pixel.compactGif([...frames,...frames]),null);
let offset=800;
for(const delay of delays){
  assert.deepEqual([...compact.slice(offset,offset+4)],[33,249,4,4]);
  assert.equal(10*(compact[offset+4]+256*compact[offset+5]),delay);
  offset+=19;
  while(compact[offset])offset+=1+compact[offset];
  offset++;
}
assert.equal(offset,compact.length-1);
const packet=Pixel.packet(compact,true);
assert.deepEqual([packet[2],packet[13],packet[14]],[3,2,0]);
assert.deepEqual(packet.slice(15),compact);

// Run the actual browser controller against a mock panel that reassembles
// 180-byte writes. A refused GIF must fall back to acknowledged RGB frames.
const elements=new Map(),noop=()=>{};
const ctx={fillRect:noop,beginPath:noop,arc:noop,fill:noop,fillText:noop,putImageData:noop,
  createLinearGradient:()=>({addColorStop:noop}),getImageData:()=>frames[0].image};
const element=()=>({dataset:{},children:[],classList:{add:noop,toggle:noop,remove:noop,contains:()=>false},
  getContext:()=>ctx,setAttribute:noop,append(...children){this.children.push(...children);}});
const document={createElement:element,addEventListener:noop,getElementById(id){
  if(!elements.has(id))elements.set(id,element());
  return elements.get(id);
}};
const env={Arcade,Pixel,localStorage:{getItem:()=>null},window:{addEventListener:noop},document,
  navigator:{},location:{hash:""},URLSearchParams,performance,setTimeout,clearTimeout,console};
vm.runInNewContext(fs.readFileSync(require.resolve("../docs/app.js"),"utf8")+
  "\nglobalThis.testWeb={start(w,f){links.splice(0,links.length,makeLink({name:'Test'},w));return play({type:'image',frames:f,compact:Pixel.compactGif(f)},true);},stop,ack(type,status){links[0].waiter.accept([5,0,type,0,status]);}};",env);
const web=env.testWeb;
async function send(refuse){
  const received=[];let pending=[],complete;
  const done=new Promise(resolve=>complete=resolve);
  const writer={properties:{write:true,writeWithoutResponse:true},async writeValueWithResponse(chunk){
    assert.ok(chunk.length<=180);pending.push(...chunk);
    if(pending.length===pending[0]+256*pending[1]){
      const type=pending[2];
      received.push(Buffer.from(pending));pending=[];
      web.ack(type,refuse&&type===3?0:3);
      if(received.length===(refuse?9:1))setImmediate(complete);
    }
  }};
  document.getElementById("gifMode").value="direct";
  const timeout=setTimeout(()=>{web.stop();throw Error("Panel timeout");},6000);
  try{
    await web.start(writer,frames);
    await done;
    assert.deepEqual(received[0],Buffer.from(packet));
    if(!refuse)assert.match(document.getElementById("state").textContent,/GIF confirmed/);
    else{
      assert.equal(document.getElementById("gifMode").value,"frames");
      for(const [j,message] of received.slice(1).entries()){
        assert.equal(message[2],2);
        const png=message.subarray(15);
        assert.equal(png[25],2);
        const raw=zlib.inflateSync(png.subarray(41,41+png.readUInt32BE(33)));
        assert.equal(raw.length,193*16);
        const data=frames[j].image.data;
        for(let i=0;i<1024;i++){
          const start=i*3+1+Math.floor(i/64);
          assert.deepEqual([...raw.subarray(start,start+3)],[...data.slice(i*4,i*4+3)]);
        }
      }
    }
  }finally{web.stop();clearTimeout(timeout);}
}
(async()=>{
  await send(false);await send(true);
  console.log("OK · GIF compact, durées variables, accusés de réception et repli RVB");
})().catch(err=>{console.error(err);process.exitCode=1;});
