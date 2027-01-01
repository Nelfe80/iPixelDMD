// Optional, hardware-free end-to-end checks for the same engine used by Safari.
// Run from the repository root with Playwright and WebKit (see docs/build.md).
"use strict";
const {webkit}=require("playwright"),assert=require("node:assert/strict");
const fs=require("node:fs"),zlib=require("node:zlib"),Pixel=require("../docs/pixel.js");
const out="artifacts/webkit";
fs.mkdirSync(out,{recursive:true});
// Simulate the write and notification characteristics of one panel. This test
// never calls a browser's real Bluetooth API.
async function installPanel(page){
  await page.evaluate(()=>{
    let notify,disconnect,bytes=[];
    window.panelLog=[];
    const tx={properties:{write:true},async writeValueWithResponse(chunk){
      if(chunk.length>180)throw Error("Oversized write");
      bytes.push(...chunk);
      if(bytes.length!==bytes[0]+256*bytes[1])return;
      const packet=bytes;bytes=[];
      const type=packet[2];
      if(type!==1)window.panelLog.push(packet);
      if(window.holdNext){
        window.holdNext=false;
        await new Promise(resolve=>window.resumeWrite=resolve);
      }
      const ack=Uint8Array.of(5,0,type,packet[3],type===1?0x83:3);
      notify({target:{value:new DataView(ack.buffer)}});
    }};
    const rx={addEventListener(_,fn){notify=fn;},async startNotifications(){}};
    const service={async getCharacteristic(id){return id===0xfa02?tx:rx;}};
    const gatt={connected:false,async connect(){this.connected=true;return this;},
      async getPrimaryService(){return service;},disconnect(){this.connected=false;disconnect();}};
    Object.defineProperty(navigator,"bluetooth",{configurable:true,value:{async requestDevice(){
      if(window.holdChooser)await new Promise(resolve=>window.choosePanel=resolve);
      return {id:"mock",name:"LED_BLE_mock",gatt,addEventListener(_,fn){disconnect=fn;}};
    }}});
  });
}
function pixels(bytes){
  const png=Buffer.from(bytes.slice(15));
  assert.equal(png.readUInt32BE(16),64);assert.equal(png.readUInt32BE(20),16);
  const raw=zlib.inflateSync(png.subarray(41,41+png.readUInt32BE(33)));
  return (x,y)=>Array.from(raw.subarray(1+y*193+x*3,4+y*193+x*3));
}
function patches(){
  // Tiny offset patches exercise transparency, restore-previous and clear.
  const bytes=[...Buffer.from("GIF89a"),64,0,16,0,129,0,0,0,0,0,255,0,0,0,255,0,0,0,255];
  for(const [x,color,disposal] of [[0,1,1],[0,2,3],[1,3,2],[0,0,1]]){
    bytes.push(33,249,4,disposal*4+1,12,0,0,0,44,x,0,0,0,1,0,1,0,0,2,2,68+color*8,1,0);
  }
  return Buffer.from([...bytes,59]);
}
async function check(browser){
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,acceptDownloads:true});
  page.setDefaultTimeout(5000);
  const errors=[];
  page.on("pageerror",e=>{errors.push(e.message);console.error(e.message);});
  // Serve the checked-out page locally. Blob URLs are handled by WebKit itself.
  await page.route("https://ipixel.test/**",route=>{
    const f=new URL(route.request().url()).pathname.slice(1)||"index.html";
    return /^[a-z.-]+$/.test(f)&&fs.existsSync("docs/"+f)?route.fulfill({path:"docs/"+f}):route.abort();
  });
  const click=id=>page.locator("#"+id).click(),select=(id,v)=>page.selectOption("#"+id,v);
  const shot=async name=>{
    await page.screenshot({path:out+"/"+name+".png",fullPage:true});
    const overflow=await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
    assert.ok(overflow<=1,name+" overflows by "+overflow);
  };
  async function save(id){
    const waiting=page.waitForEvent("download");
    await click(id);const d=await waiting,file=out+"/"+d.suggestedFilename();
    await d.saveAs(file);
    return fs.readFileSync(file);
  }
  await page.addInitScript(()=>Object.defineProperty(window,"ImageDecoder",{configurable:true,value:undefined}));
  await page.goto("https://ipixel.test/#draw");
  await select("language","fr");
  const count=()=>page.locator("#frameCount").innerText();
  const grid=page.locator("#grid");
  const pixel=(x,y)=>grid.evaluate((c,[x,y])=>Array.from(c.getContext("2d").getImageData(x,y,1,1).data),[x,y]);
  const dot=async(x,y)=>{
    const r=await grid.boundingBox();
    const [w,h]=await grid.evaluate(c=>[c.width,c.height]);
    await grid.tap({position:{x:(x+.5)*r.width/w,y:(y+.5)*r.height/h}});
  };
  assert.equal(await count(),"1 / 1");
  await dot(2,3);
  assert.deepEqual(await pixel(2,3),[99,240,192,255]);
  await click("duplicate");await click("eraser");await dot(2,3);
  assert.deepEqual(await pixel(2,3),[0,0,0,255]);
  await click("undo");assert.deepEqual(await pixel(2,3),[99,240,192,255]);
  await click("redo");await click("pen");await dot(9,8);
  await page.fill("#duration","370");await page.locator("#duration").press("Enter");
  await click("earlier");assert.equal(await count(),"1 / 2");
  await click("later");await click("previous");
  assert.deepEqual(await pixel(2,3),[99,240,192,255]);
  await click("next");assert.deepEqual(await pixel(2,3),[0,0,0,255]);
  await shot("mobile-draw");
  const gif=await save("exportGif");
  assert.deepEqual(Pixel.gifParts(gif).frames.map(f=>f.ms),[150,370]);
  const png=await save("savePng");assert.equal(png.readUInt32BE(16),64);assert.equal(png.readUInt32BE(20),16);
  await click("addFrame");await click("fill");await dot(5,3);
  assert.deepEqual(await pixel(63,15),[99,240,192,255]);
  await click("clearFrame");assert.equal((await pixel(63,15))[1],0);
  await click("deleteFrame");await click("preview");await click("stop");
  await select("orientation","cw");
  assert.deepEqual(await grid.evaluate(c=>[c.width,c.height]),[16,64]);
  assert.deepEqual(await pixel(7,9),[99,240,192,255]);
  await click("pen");await dot(6,4);await shot("mobile-portrait");
  await select("zoom","2");assert.ok(await page.locator("#pan").isVisible());await select("zoom","1");
  const vertical=Pixel.gifParts(await save("exportGif"));
  assert.deepEqual([vertical.width,vertical.height,vertical.frames.length],[16,64,2]);
  const upright=await save("savePng");assert.equal(upright.readUInt32BE(16),16);assert.equal(upright.readUInt32BE(20),64);
  await page.setInputFiles("#artFile",{name:"portrait.gif",mimeType:"image/gif",buffer:fs.readFileSync(out+"/ipixel-16x64.gif")});
  await page.waitForFunction(()=>document.querySelector("#frameCount").textContent==="1 / 2");
  await click("next");assert.deepEqual(await pixel(6,4),[99,240,192,255]);
  await click("send");
  assert.match(await page.locator("#state").innerText(),/Web Bluetooth/);
  await installPanel(page);await click("connect");
  await page.locator("#connect.on").waitFor();
  const packet=async index=>{
    await page.waitForFunction(i=>window.panelLog.length>i,index);
    return page.evaluate(i=>window.panelLog[i],index);
  };
  const reset=async()=>{await click("stop");await page.waitForFunction(()=>!transmitting);await page.evaluate(()=>window.panelLog.length=0);};
  await click("send");
  const direct=await packet(0);assert.equal(direct[2],3);
  const native=Pixel.gifParts(Buffer.from(direct.slice(15)));
  assert.deepEqual([native.width,native.height],[64,16]);
  assert.deepEqual(native.frames.map(f=>f.ms),[150,370]);
  await reset();await select("artMode","frames");
  for(const [mount,x,y] of [["ccw",61,12],["cw",2,3]]){
    await select("orientation",mount);await click("send");
    const first=pixels(await packet(0));
    assert.deepEqual(first(x,y),[99,240,192]);
    assert.deepEqual(first(63-x,15-y),[0,0,0]);
    await reset();
  }
  await page.setViewportSize({width:820,height:1180});
  await click("counter");
  assert.equal(await page.inputValue("#signLanguage"),"fr");await click("signClosed");
  assert.equal(await page.locator("#caption").innerText(),"FERMÉ");await shot("tablet-counter");
  assert.equal(await page.evaluate(()=>window.panelLog.length),0);
  await click("send");const closed=pixels(await packet(0));
  await click("signOpen");const open=pixels(await packet(1));
  assert.deepEqual(closed(9,11),[255,16,16]);assert.deepEqual(open(4,9),[0,255,64]);
  await reset();await click("signClosed");
  assert.equal(await page.evaluate(()=>window.panelLog.length),0);
  await click("ticker");await page.fill("#tickerText","SALUT");
  await select("tickerDir","right");await shot("tablet-ticker");
  await click("send");const a=await packet(0),b=await packet(1);
  assert.notDeepEqual(a,b);await reset();await click("connect");
  await select("orientation","landscape");await click("pick");
  await page.setInputFiles("#file","docs/img/comet.gif");
  await page.locator("#editImage").waitFor();await click("editImage");
  assert.equal(await count(),"1 / 12");
  assert.equal(Pixel.gifParts(await save("exportGif")).frames.length,12);
  await page.setViewportSize({width:1280,height:900});
  await shot("desktop-draw");
  await select("orientation","ccw");await shot("desktop-portrait");
  await click("games");assert.equal(await page.locator("#matrix").getAttribute("width"),"1024");
  await click("draw");assert.equal(await count(),"1 / 12");
  await click("counter");await click("signOpen");await select("orientation","landscape");
  await shot("desktop-counter");
  await click("ticker");await shot("desktop-ticker");
  await click("pick");await page.setInputFiles("#file","docs/img/counter.gif");
  await page.waitForFunction(()=>document.querySelector("#caption").textContent==="counter.gif");
  assert.equal(Pixel.gifParts(await save("saveGif")).frames.length,2);
  await page.evaluate(()=>Object.defineProperty(window,"ImageDecoder",{configurable:true,value:class{
    constructor(){this.tracks={ready:Promise.resolve(),selectedTrack:{frameCount:4}};}
    async decode(){throw Error("GIF unsupported");}
    close(){}
  }}));
  await click("draw");
  await page.setInputFiles("#artFile",{name:"patches.gif",mimeType:"image/gif",buffer:patches()});
  await page.waitForFunction(()=>document.querySelector("#frameCount").textContent==="1 / 4");
  assert.deepEqual(await pixel(0,0),[255,0,0,255]);
  await click("next");assert.deepEqual(await pixel(0,0),[0,255,0,255]);
  await click("next");assert.deepEqual(await pixel(0,0),[255,0,0,255]);
  assert.deepEqual(await pixel(1,0),[0,0,255,255]);
  await click("next");assert.deepEqual(await pixel(0,0),[255,0,0,255]);
  assert.deepEqual(await pixel(1,0),[0,0,0,255]);
  await page.goto("https://ipixel.test/?test=1#counter=closed&lang=en&portrait=ccw");
  assert.equal(await page.locator("#caption").innerText(),"CLOSED");
  assert.equal(await page.inputValue("#orientation"),"ccw");
  await page.goto("https://ipixel.test/?test=2#ticker=HELLO&speed=16&color=cc0000&portrait=cw&dir=down");
  assert.equal(await page.inputValue("#tickerText"),"HELLO");
  assert.equal(await page.inputValue("#tickerRate"),"16");
  assert.equal(await page.inputValue("#tickerDir"),"right");
  assert.equal(await page.inputValue("#tickerInk"),"#cc0000");
  // Start disconnected. Choosing Live drawing must request the panel and send
  // the *selected* frame. Hold a reply while the pen is moving to model a busy
  // Bluetooth link. The last update must include the complete stroke.
  await page.goto("https://ipixel.test/?test=3#draw");
  await select("language","fr");
  const isLive=()=>page.getAttribute("#liveDraw","aria-pressed");
  const mint=[99,240,192],black=[0,0,0];
  await click("liveDraw");assert.equal(await isLive(),"false");
  assert.match(await page.innerText("#liveHint"),/Web Bluetooth/);
  await installPanel(page);
  await click("duplicate");await dot(2,3);
  assert.equal(await page.evaluate(()=>window.panelLog.length),0);
  await click("liveDraw");
  assert.deepEqual(pixels(await packet(0))(2,3),mint);
  assert.equal(await isLive(),"true");
  await page.evaluate(()=>window.holdNext=true);
  await grid.scrollIntoViewIfNeeded();
  const r=await grid.boundingBox();
  const drag=(x,steps=1)=>page.mouse.move(r.x+(x+.5)*r.width/64,r.y+8.5*r.height/16,{steps});
  await drag(7);await page.mouse.down();
  assert.deepEqual(pixels(await packet(1))(7,8),mint);
  await drag(43,18);
  assert.deepEqual(await pixel(43,8),[...mint,255]);
  assert.equal(await page.evaluate(()=>window.panelLog.length),2);
  await page.evaluate(()=>window.resumeWrite());
  const stroke=pixels(await packet(2));
  for(let x=7;x<=43;x++)assert.deepEqual(stroke(x,8),mint);
  assert.deepEqual(stroke(44,8),black);
  await page.mouse.up();
  await click("undo");assert.deepEqual(pixels(await packet(3))(7,8),black);
  await click("redo");assert.deepEqual(pixels(await packet(4))(43,8),mint);
  await click("eraser");await dot(2,3);
  assert.deepEqual(pixels(await packet(5))(2,3),black);
  await click("previous");assert.deepEqual(pixels(await packet(6))(43,8),black);
  await click("fill");await dot(5,3);
  assert.deepEqual(pixels(await packet(7))(63,15),mint);
  await click("clearFrame");assert.deepEqual(pixels(await packet(8))(63,15),black);
  await click("pen");await select("orientation","cw");
  await packet(9);assert.equal(await isLive(),"true");
  await dot(4,6);assert.deepEqual(pixels(await packet(10))(6,11),mint);
  await select("orientation","ccw");assert.deepEqual(pixels(await packet(11))(57,4),mint);
  await select("language","en");assert.match(await page.innerText("#liveHint"),/LED_BLE_mock/);
  await page.setViewportSize({width:820,height:1180});
  await shot("live-tablet");
  await click("liveDraw");assert.equal(await isLive(),"false");
  await dot(3,3);
  assert.equal(await page.evaluate(()=>window.panelLog.length),12);
  await click("liveDraw");assert.deepEqual(pixels(await packet(12))(60,3),mint);
  await click("stop");assert.equal(await isLive(),"false");
  await click("liveDraw");await packet(13);
  await click("preview");assert.equal(await isLive(),"false");
  await click("liveDraw");await packet(14);
  await click("ticker");assert.equal(await isLive(),"false");
  await click("draw");await click("liveDraw");await packet(15);
  await click("connect");assert.equal(await isLive(),"false");
  await click("connect");await page.locator("#connect.on").waitFor();
  await dot(5,5);assert.equal(await page.evaluate(()=>window.panelLog.length),16);
  await click("connect");
  // An old chooser must not start transmitting if the user left Draw.
  await page.evaluate(()=>window.holdChooser=true);
  await click("liveDraw");
  await page.waitForFunction(()=>!!window.choosePanel);
  await click("counter");await page.evaluate(()=>window.choosePanel());
  await page.locator("#connect.on").waitFor();
  await click("draw");assert.equal(await isLive(),"false");
  assert.equal(await page.evaluate(()=>window.panelLog.length),16);
  await click("connect");
  assert.deepEqual(errors,[]);
  console.log("OK WebKit",browser.version(),"touch, editing, import, full GIF / PNG, compact GIF, portrait, scrolling text, counter, GIF disposal, live strokes and delayed Bluetooth replies");
}
(async()=>{
  const browser=await webkit.launch({headless:true});
  try{await check(browser);}finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
