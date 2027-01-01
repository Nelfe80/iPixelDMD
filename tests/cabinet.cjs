"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const Arcade=require("../docs/arcade.js"),Pixel=require("../docs/pixel.js");
const bank=fs.readFileSync(require.resolve("../docs/arcade.wav"));
assert.equal(bank.toString("ascii",0,4),"RIFF");
assert.equal(bank.toString("ascii",8,12),"WAVE");
assert.equal(bank.readUInt16LE(22),1);assert.equal(bank.readUInt32LE(24),24000);
assert.equal(bank.readUInt16LE(34),16);
let end=0;
for(const [id,[start,ms]] of Object.entries(Arcade.samples)){
  assert.ok(start>=end);end=start+ms;
  assert.ok(44+end*48<=bank.length);
  let peak=0;
  for(let i=start*48;i<end*48;i+=2)peak=Math.max(peak,Math.abs(bank.readInt16LE(44+i)));
  assert.ok(peak>400&&peak<32000,id);
}
function play(id,look=2){
  const game=Arcade.create(id),deck=Arcade.cabinet(game);
  deck.capture(look);
  return {game,deck,step(mask=0){game.step(mask);return deck.capture(look);}};
}
for(const info of Arcade.entries){
  const a=play(info.id),b=Arcade.create(info.id);
  for(let i=0;i<80;i++){
    const mask=i*17%32,f=a.step(mask);b.step(mask);
    assert.deepEqual(a.game.snapshot(),b.snapshot());
    for(const cue of [f.cue,f.music])if(cue)assert.ok(Arcade.samples[cue],cue);
    for(let n=0;n<f.tail.length;n+=3){
      const p=f.tail[n];
      assert.equal(f.rows[p>>6][p%64],".");
      assert.ok(Pixel.symbols.includes(String.fromCharCode(f.tail[n+1])));
      assert.ok(f.tail[n+2]>0&&f.tail[n+2]<255);
      if(info.id==="pixwar")assert.ok(p%64>16);
    }
    const second=a.deck.capture(2);
    assert.deepEqual(second.tail,f.tail);assert.equal(second.music+second.cue,"");
  }
  const game=Arcade.create(info.id),demo=Arcade.cabinet(game);
  let ticks=0,trails=0;
  while(demo.stepDemo()){
    const s=demo.capture();
    if(!ticks)assert.ok(s.detail.startsWith("Demo "));
    assert.ok(++ticks<200);assert.equal(s.cue+s.music,"");assert.equal(s.motor,0);
    if(s.tail.length)trails++;
    if(info.id==="pixtris"&&["pop","brick","tick"].includes(game.cue))
      assert.equal(s.tail.length,0,"Stale Pixtris silhouette after a turn or drop");
    assert.ok(s.rows.length===16&&s.rows.every(line=>line.length===64));
  }
  assert.ok(ticks>40&&game.score>0&&trails>0,info.id);
}
assert.equal(play("pixong",0).step().tail.length,0);
assert.equal(play("pixong",1).step().tail.length,0);
const short=play("pixong"),long=play("pixong",3);
const opening=short.step();
assert.equal(opening.music,"intro");assert.ok(opening.tail.length>0);
assert.ok(long.step().tail[2]>opening.tail[2]);
assert.deepEqual(short.deck.capture(0).tail,[]);
// The red-orange elbow moves up a row. Its old position fades in the same color.
for(const mode of [2,3]){
  const moved=play("pixtris",mode).step(4);
  assert.ok(moved.tail.length>0);
  for(let n=0;n<moved.tail.length;n+=3){
    assert.equal(String.fromCharCode(moved.tail[n+1]),"b");
    assert.ok(moved.tail[n+2]<100);
  }
}
const first=play("pixout");let gameOvers=0;
for(let t=0;t<5000&&first.game.run===1;t++){
  const f=first.step();if(f.music==="over")gameOvers++;
  if(f.state==="lost"||f.run>1)assert.equal(f.tail.length,0);
}
assert.equal(gameOvers,1);assert.equal(first.game.run,2);
assert.equal(play("seapix").step().cue,"sonar");
assert.equal(play("seapix").step(16).cue,"torpedo");
// Keep the posts and periscope readable without turning off vehicle or shot trails.
for(const mode of [2,3])for(const id of ["night","seapix"]){
  const {game,step}=play(id,mode);
  let visible=false;
  for(let i=0;i<120;i++){
    const {tail}=step(game.demoInput());
    for(let j=0;j<tail.length;j+=3){
      const ink=String.fromCharCode(tail[j+1]);
      if(id==="night")assert.ok(!"*j".includes(ink));
      else {assert.notEqual(ink,"!");assert.ok(tail[j]<11*64);}
      if(ink==="a")visible=true;
    }
  }
  assert.ok(visible,id);
}
assert.equal(play("pixwar").step().cue,"radar");
assert.equal(play("pixwar").step(16).cue,"boom");
assert.ok(play("lunar").step(4).motor<0);assert.equal(play("lunar").step().motor,0);
const car=play("speed"),idle=car.step().motor;assert.ok(car.step(4).motor>idle);
assert.ok(play("night").step(4).motor>play("night").step(8).motor);
console.log("OK · "+Arcade.entries.length+" demos, unchanged game states, fading trails, 16 samples, motor and event cues");

// Exercise the real Web controller with a clock and without BLE or speakers.
const noop=()=>{},elements=new Map(),values=new Map(),tasks=new Map(),listeners={};
const ctx={fillRect:noop,fill:noop,arc:noop,beginPath:noop,save:noop,restore:noop,drawImage:noop,
  getImageData:()=>({data:new Uint8ClampedArray(4096)})};
const element=()=>({dataset:{},children:[],classList:{add:noop,toggle:noop,remove:noop},getContext:()=>ctx,
  setAttribute:noop,blur:noop,replaceChildren(){this.children=[];},append(...nodes){this.children.push(...nodes);}});
function get(id){if(!elements.has(id))elements.set(id,element());return elements.get(id);}
let seq=0;
const env={Arcade,Pixel,URLSearchParams,navigator:{},window:{addEventListener:noop},location:{hash:"#game=attract"},
  document:{createElement:element,querySelector:get,getElementById:get,addEventListener(k,f){(listeners[k]??=[]).push(f);}},
  localStorage:{getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,v)},
  setTimeout(f){tasks.set(++seq,f);return seq;},clearTimeout(i){tasks.delete(i);}};
vm.runInNewContext(fs.readFileSync(require.resolve("../docs/app.js"),"utf8")+"\nglobalThis.state=()=>arcade;",env);
const tick=()=>{assert.equal(tasks.size,1);const [id,f]=[...tasks][0];tasks.delete(id);f();};
for(const entry of Arcade.entries){
  const previous=env.state();
  assert.ok(previous.demo);assert.equal(previous.run.info.id,entry.id);
  for(let i=0;i<201&&previous===env.state();i++)tick();
}
assert.equal(env.state().run.info.id,Arcade.entries[0].id);
assert.equal(values.size,0);
get("pause").onclick();assert.equal(env.state().demo,false);
assert.equal(env.state().run.ticks,1);assert.equal(env.state().run.lives,3);
get("pause").onclick();assert.equal(tasks.size,0);
get("attract").onclick();assert.ok(env.state().demo);
get("attract").onclick();assert.ok(!env.state().demo&&env.state().ready);assert.equal(tasks.size,0);
console.log("OK · full Web tour, no demo records, fresh start and no orphan timer");

// Start without entering Arcade. Exercise a hidden tab using the real clock
// script, a controllable monotonic clock and a simulated connected output.
let now=0,clock,painted=0;
ctx.getImageData=()=>{painted++;return {data:new Uint8ClampedArray(4096)};};
env.Worker=class {
  constructor(url){
    assert.equal(url.split("?")[0],"attract-clock.js");
    clock=this;
    this.ctx={performance:{now:()=>now},onmessage:null,
      setTimeout:fn=>{this.pulse=fn;},postMessage:data=>this.onmessage({data})};
    vm.runInNewContext(fs.readFileSync(require.resolve("../docs/attract-clock.js"),"utf8"),this.ctx);
  }
  postMessage(data){this.ctx.onmessage({data});}
  terminate(){this.ended=true;}
};
get("stop").onclick();
assert.equal(env.state(),null);
get("attract").onclick();
assert.equal(env.state().demo,true);
assert.equal(env.state().output,false);
const tour=env.state(),firstClock=clock;
now=1800;clock.pulse();
assert.ok(tour.run.ticks>0);
const before=tour.run.ticks;
get("language").value="fr";get("language").onchange();
assert.equal(get("attract").textContent,"Quitter la démo");
assert.equal(get("device").textContent,"Connecter");
assert.equal(env.state(),tour);
get("language").value="en";get("language").onchange();
assert.equal(get("device").textContent,"Connect");
env.document.hidden=true;
const visiblePaints=painted;
vm.runInContext('links.push(makeLink({name:"Test"},{}));transmitting=true;$("brightness").hidden=false;attractButtons();buf.toDataURL=()=>"test";',env);
assert.equal(get("castDemo").hidden,false);
get("castDemo").onclick();
assert.equal(tour.output,true);
assert.equal(tour.run.ticks,before);
assert.equal(get("castDemo").hidden,true);
now+=1000;clock.pulse();
assert.ok(tour.run.ticks>=before+7);
assert.equal(painted,visiblePaints);
assert.equal(vm.runInContext("queued.url",env),"test");
get("stop").onclick();
assert.ok(firstClock.ended);
get("attract").onclick();
assert.ok(env.state().demo&&env.state().output);
const another=env.state();
firstClock.onmessage({data:5});
assert.equal(another.run.ticks,0);
while(another===env.state()&&now<23000){now+=500;clock.pulse();}
assert.notEqual(another,env.state());
assert.ok(env.state().demo&&env.state().output);
get("stop").onclick();
assert.ok(clock.ended);
console.log("OK · Attract from idle, live casting, hidden clock, stale callbacks and EN/FR");

// Simulate reaching the bottom of the mobile catalogue. Selecting a game
// must bring the playfield back, even if it is the very last entry.
env.document.hidden=false;env.window.scrollY=950;
let scrolled=0;
get(".screen").scrollIntoView=options=>{assert.equal(options.block,"start");scrolled++;};
get("catalog").children.find(b=>b.dataset.id==="pixtrack").onclick();
assert.equal(env.state().run.info.id,"pixtrack");
assert.equal(scrolled,1);
get("stop").onclick();
console.log("OK · selecting Pixtrack below the fold reveals the playfield");
