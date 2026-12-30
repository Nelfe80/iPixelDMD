"use strict";
const assert=require("node:assert/strict");
const fs=require("node:fs"),vm=require("node:vm"),path=require("node:path");
const Pixel=require("../docs/pixel.js");
global.Arcade=require("../docs/arcade.js");
const fake={buttons:Array.from({length:16},(_,i)=>({pressed:[0,9,12].includes(i)})),axes:[-1,0,0,1]};
assert.equal(Pixel.controller(fake),1|4|16|256|512);
assert.equal(Pixel.controller({buttons:[],axes:[0,.05,.1,-.12]}),0);
assert.equal(Pixel.controller(null),0);
assert.equal(Pixel.controller({buttons:Array.from({length:9},(_,i)=>({pressed:i===8})),axes:[]}),8192);
assert.equal(Pixel.parse('{"ipixel":1,"type":"arcade","name":"attract"}',true).name,"attract");
for(const buttons of [[0,2],[6,7]]){
  const pair={buttons:fake.buttons.map((_,i)=>({pressed:buttons.includes(i)})),axes:[0,0,0,0]};
  assert.equal(Pixel.controller(pair),Arcade.buttons.action|Arcade.buttons.bomb);
}
const demo=require("../docs/samples/demo.json");
const rows=Array(16).fill(".".repeat(64));
rows[7]="...@*".padEnd(64,".");
const project={ipixel:1,mode:"game",name:"Test",tickMs:100,frames:[{ms:100,rows}],blocks:[
  {when:"right",do:"right"},{when:"left",do:"left"},{when:"star",do:"collect"}
]};
for(const item of [project,demo])assert.equal(Pixel.parse(JSON.stringify(item),true).type,"project");
const game=Pixel.game(project);
game.step("right");assert.equal(game.score,1);assert.equal(game.rows()[7][4],"@");
game.step("left");game.step("right");assert.equal(game.score,1);
for(const entry of Arcade.entries){
  const cmd=JSON.stringify({ipixel:1,type:"arcade",name:entry.id});
  assert.equal(Pixel.parse(cmd,true).name,entry.id);
}
assert.throws(()=>Pixel.parse('{"ipixel":1,"type":"arcade","name":"unknown"}',true));
assert.throws(()=>Pixel.parse('{"type":"text","text":"ignored"}',true));
assert.throws(()=>Pixel.validate({...project,blocks:[{when:"tick",do:"eval"}]}));
assert.throws(()=>Pixel.validate({...project,frames:[{ms:30,rows:["short"]}]}));
const packet=Pixel.packet(Buffer.from("123456789"));
assert.equal(Buffer.from(packet).toString("hex"),"1800020000090000002639f4cb0000313233343536373839");
const handlers={},received=[],data={},nodes=[{innerText:'{"ipixel":1,"type":"arcade","name":"speed"}',getAttribute:()=>"old"}];
let tick,now=100000;
const event=id=>({addListener:f=>handlers[id]=f});
const chrome={
  runtime:{id:"test",getURL:f=>"chrome-extension://test/"+f,onInstalled:event("install"),onMessage:event("message"),
    sendMessage:async msg=>{if(msg.target==="receiver")received.push(msg);else await new Promise(resolve=>handlers.message(msg,{tab:{id:5},id:"test",url:"https://chatgpt.com/c/abc"},resolve));}},
  tabs:{get:async()=>({url:"chrome-extension://test/index.html"}),create:async()=>({id:9}),update:async()=>{},onRemoved:event("removed"),onUpdated:event("updated")},
  storage:{session:{get:async()=>({...data}),set:async o=>Object.assign(data,o),remove:async k=>[k].flat().forEach(n=>delete data[n])}},
  action:{setBadgeText:async()=>{},setBadgeBackgroundColor:async()=>{},onClicked:event("action")},
  contextMenus:{onClicked:event("menu")},
  scripting:{executeScript:async({func,args})=>func(...(args||[]))}
};
const env={chrome,Pixel,importScripts:()=>{},location:{pathname:"/c/abc"},document:{querySelectorAll:()=>nodes},
  Date:class extends Date {static now(){return now;}},setInterval:f=>{tick=f;return 1;},clearInterval:()=>{}};
vm.runInNewContext(fs.readFileSync(path.join(__dirname,"../chrome/worker.js"),"utf8"),env);
(async()=>{
  await handlers.menu({menuItemId:"auto"},{id:5,url:"https://chatgpt.com/c/abc"});
  tick();now+=2000;tick();
  function reply(raw,id){nodes.push({innerText:raw,getAttribute:()=>id,querySelectorAll:()=>[]});tick();now+=1800;tick();}
  reply("Un message ordinaire","first");
  reply('{"ipixel":1,"type":"arcade","name":"pixong"}',"second");
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(received.filter(r=>r.auto).length,1);
  await handlers.menu({menuItemId:"off"},{});
  reply('{"ipixel":1,"type":"arcade","name":"speed"}',"third");
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(received.filter(r=>r.auto).length,1);
  console.log("OK · jeux, JSON, paquets Bluetooth et cycle Auto de l’extension en simulation");
})().catch(err=>{console.error(err);process.exitCode=1;});
