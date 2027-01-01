// Real page + two simulated Web Bluetooth peripherals. Use the same
// Playwright directory as tests/webkit.cjs. Use --chrome for desktop Chrome
// or --extension <directory> for the unpacked release in a clean Chromium profile.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),zlib=require("node:zlib");
const {webkit,chromium}=require("playwright"),Pixel=require("../docs/pixel.js");
const extIndex=process.argv.indexOf("--extension");
const extension=extIndex<0?null:require("node:path").resolve(process.argv[extIndex+1]);
const chrome=process.argv.includes("--chrome"),engine=extension?"extension":chrome?"chrome":"webkit";
const viewport={width:390,height:844};
const out="artifacts/duo-"+engine;
fs.mkdirSync(out,{recursive:true});
function fakeRadio(){
  window.next="A";
  window.units={};
  for(const id of ["A","B","C"]){
    let ack,bye,bytes=[];
    const unit=window.units[id]={log:[]};
    const tx={properties:{write:true},async writeValueWithResponse(chunk){
      if(chunk.length>180)throw Error("Large BLE chunk");
      bytes.push(...chunk);
      if(bytes.length!==bytes[0]+256*bytes[1])return;
      const packet=bytes;bytes=[];
      if(packet[2]!==1)unit.log.push(packet);
      const reply=Uint8Array.of(5,0,packet[2],packet[3],packet[2]===1?(id==="C"?0x85:0x83):3);
      if(unit.hold){
        unit.hold=false;
        await new Promise(resolve=>unit.resume=resolve);
      }
      ack({target:{value:new DataView(reply.buffer)}});
    }};
    const rx={addEventListener(_,fn){ack=fn;},async startNotifications(){}};
    const service={async getCharacteristic(n){return n===0xfa02?tx:rx;}};
    const gatt={connected:false,async connect(){this.connected=true;return this;},
      async getPrimaryService(){return service;},disconnect(){if(this.connected){this.connected=false;bye?.();}}};
    unit.device={gatt,id,name:"LED_BLE_"+id,addEventListener(_,fn){bye=fn;}};
  }
  Object.defineProperty(navigator,"bluetooth",{value:{async requestDevice(){
    if(!window.next)throw new DOMException("cancelled","NotFoundError");
    return window.units[window.next].device;
  }}});
}
function png(packet){
  assert.equal(packet[2],2);
  const bytes=Buffer.from(packet.slice(15));
  assert.equal(bytes.readUInt32BE(16),64);assert.equal(bytes.readUInt32BE(20),16);
  const rgb=zlib.inflateSync(bytes.subarray(41,41+bytes.readUInt32BE(33)));
  return (x,y)=>Array.from(rgb.subarray(y*193+1+x*3,y*193+4+x*3));
}
async function check(browser){
  const page=extension?await browser.newPage():await browser.newPage({viewport,hasTouch:true,isMobile:true});
  page.setDefaultTimeout(12000);
  const errors=[];
  page.on("pageerror",e=>{errors.push(e.message);console.error(e.message);});
  await page.route("https://ipixel.test/**",route=>{
    const f=new URL(route.request().url()).pathname.slice(1)||"index.html";
    return /^[a-z.-]+$/.test(f)&&fs.existsSync("docs/"+f)?route.fulfill({path:"docs/"+f}):route.abort();
  });
  let worker;
  if(extension){
    worker=browser.serviceWorkers()[0]||await browser.waitForEvent("serviceworker",{timeout:12000});
    await page.goto("chrome-extension://"+new URL(worker.url()).hostname+"/index.html#draw");
  }else await page.goto("https://ipixel.test/#draw");
  await page.evaluate(fakeRadio);
  const click=id=>page.locator("#"+id).click();
  const select=(id,v)=>page.selectOption("#"+id,v);
  const mode=v=>select("panelLayout",v);
  const next=v=>page.evaluate(v=>window.next=v,v);
  const log=(id,n=0)=>page.evaluate(([id,n])=>units[id].log[n],[id,n]);
  const counts=()=>page.evaluate(()=>["A","B"].map(key=>units[key].log.length));
  const clear=async()=>{
    await page.waitForFunction(()=>!transmitting);
    await page.evaluate(()=>{units.A.log=[];units.B.log=[];});
  };
  const waitBoth=()=>page.waitForFunction(()=>units.A.log.length&&units.B.log.length);
  const shot=async label=>{
    await page.screenshot({path:out+"/"+label+".png"});
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth<=1),label+" overflow");
  };
  const grid=page.locator("#grid");
  const dim=()=>grid.evaluate(c=>[c.width,c.height]);
  async function dot(x,y){
    const r=await grid.boundingBox(),[w,h]=await dim();
    await grid.tap({position:{x:(x+.5)*r.width/w,y:(y+.5)*r.height/h}});
  }
  const mint=[99,240,192],black=[0,0,0];
  await select("language","fr");await click("connect");
  await page.waitForSelector("#addPanel");await shot("add");
  for(const choice of ["A","","C"]){
    await next(choice);await click("addPanel");
    await page.waitForFunction(()=>!document.getElementById("addPanel").disabled);
    assert.equal(await page.evaluate(()=>units.A.device.gatt.connected),true);
    assert.ok(await page.locator("#addPanel").isVisible());
    assert.equal(await page.evaluate(()=>units.C.device.gatt.connected),false);
  }
  await next("B");await click("addPanel");await page.waitForSelector("#panelLayout");
  assert.equal(await page.inputValue("#panelLayout"),"mirror");
  await dot(4,4);await click("send");await waitBoth();
  assert.deepEqual(await log("A"),await log("B"));
  assert.deepEqual(png(await log("B"))(4,4),mint);
  await clear();await click("applyLevel");await waitBoth();
  assert.deepEqual(await log("B"),[5,0,4,128,20]);
  await clear();await mode("wide");await shot("wide");
  assert.deepEqual(await dim(),[128,16]);
  await click("clearFrame");await dot(63,5);await dot(64,6);await click("send");await waitBoth();
  assert.deepEqual(png(await log("A"))(63,5),mint);
  assert.deepEqual(png(await log("B"))(0,6),mint);
  assert.deepEqual(png(await log("B"))(63,5),black);
  await clear();await click("swapPanels");await click("send");await waitBoth();
  assert.deepEqual(png(await log("A"))(0,6),mint);
  await clear();await click("swapPanels");await click("duplicate");
  const exported=page.waitForEvent("download");
  await click("exportGif");await (await exported).saveAs(out+"/wide.gif");
  const gif=Pixel.gifParts(fs.readFileSync(out+"/wide.gif"));
  assert.deepEqual([gif.width,gif.height,gif.frames.length],[128,16,2]);
  await page.evaluate(()=>units.B.hold=true);await click("send");await waitBoth();
  await page.waitForTimeout(300);
  assert.deepEqual(await counts(),[1,1]);
  await page.evaluate(()=>units.B.resume());
  await page.waitForFunction(()=>units.B.log.length>=2);
  await click("stop");await clear();
  await mode("stack");assert.deepEqual(await dim(),[64,32]);
  await click("clearFrame");await dot(8,15);await dot(12,16);await click("liveDraw");await waitBoth();
  assert.deepEqual(png(await log("A"))(8,15),mint);
  assert.deepEqual(png(await log("B"))(12,0),mint);
  await click("liveDraw");await clear();await select("orientation","cw");
  assert.deepEqual(await dim(),[32,64]);await click("send");await waitBoth();
  assert.deepEqual(png(await log("A"))(8,15),mint);
  assert.deepEqual(png(await log("B"))(12,0),mint);
  await click("stop");await clear();await select("orientation","landscape");
  await page.setViewportSize({width:980,height:850});await shot("stack");
  await click("attract");await waitBoth();await shot("tour");await click("stop");await clear();
  await click("counter");await mode("independent");
  await page.waitForFunction(()=>!document.getElementById("editB").disabled);
  await click("ticker");await page.fill("#tickerText","TEST DMD A");await click("send");
  await page.waitForFunction(()=>units.A.log.length>1);
  assert.equal((await counts())[1],0);
  await click("editB");
  const other=page.frameLocator("#dmdConsoleB");
  await other.locator("#counter").click();await other.locator("#signClosed").click();await other.locator("#send").click();
  await page.waitForFunction(()=>units.B.log.length===1);
  const first=(await counts())[0];
  await page.waitForFunction(n=>units.A.log.length>n,first);
  assert.equal((await counts())[1],1);
  await shot("independent");
  if(extension){
    await worker.evaluate(()=>chrome.runtime.sendMessage({target:"receiver",raw:JSON.stringify({ipixel:1,type:"text",text:"TO B"}),auto:true}));
    await page.waitForFunction(()=>units.B.log.length>=2);
    assert.match(await other.locator("#data").inputValue(),/TO B/);
    assert.doesNotMatch(await page.inputValue("#data"),/TO B/);
  }
  const b0=(await counts())[1];
  await other.locator("#ticker").click();await other.locator("#tickerText").fill("SECOND");
  await other.locator("#send").click();
  await page.waitForFunction(n=>units.B.log.length>=n+2,b0);await click("editA");
  const [a,b]=await counts();
  await page.waitForFunction(([a,b])=>units.A.log.length>a&&units.B.log.length>b,[a,b]);
  await click("editB");await other.locator("#stop").click();
  await page.evaluate(()=>units.B.device.gatt.disconnect());await page.waitForSelector("#addPanel");
  const a0=(await counts())[0];
  await page.waitForFunction(n=>units.A.log.length>n,a0);
  await click("stop");await next("B");await click("addPanel");await page.waitForSelector("#pairTools");
  assert.equal(await page.inputValue("#panelLayout"),"independent");
  await mode("stack");await click("swapPanels");
  await click("connect");assert.deepEqual(await page.evaluate(()=>Object.values(units).map(u=>u.device.gatt.connected)),[false,false,false]);
  await next("A");await click("connect");await page.waitForSelector("#addPanel");
  await next("B");await click("addPanel");await page.waitForSelector("#pairTools");
  assert.equal(await page.inputValue("#panelLayout"),"stack");assert.match(await page.innerText("#panelA"),/LED_BLE_B/);
  await page.evaluate(()=>units.B.device.gatt.disconnect());await page.waitForSelector("#addPanel");
  assert.equal(await page.evaluate(()=>units.A.device.gatt.connected),true);
  await click("connect");assert.deepEqual(errors,[]);
  console.log("OK",engine,"mirror, seams, live edits, export, portrait, delayed replies, tour, two independent tickers, saved order, disconnect");
}
(async()=>{
  const browser=extension?await chromium.launchPersistentContext("",{
    channel:"chromium",headless:true,viewport,hasTouch:true,
    args:["--disable-extensions-except="+extension,"--load-extension="+extension]
  }):await (chrome?chromium:webkit).launch(chrome?{channel:"chrome",headless:true}:{headless:true});
  try{await check(browser);}finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
