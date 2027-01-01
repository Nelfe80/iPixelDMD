"use strict";
const tr=Pixel.tr;
const $=id=>document.getElementById(id);
const led=$("matrix").getContext("2d"),buf=document.createElement("canvas");
buf.width=64;buf.height=16;
const ctx=buf.getContext("2d",{alpha:false,willReadFrequently:true});
const guest=window.frameElement?.id==="dmdConsoleB";
const extension=!guest&&!!globalThis.chrome?.runtime?.id;
let known=[];
try{const a=JSON.parse(localStorage.getItem("panels")||"[]");if(Array.isArray(a))known=a;}catch{}
function profiles(selected){
  $("targets").length=1;
  for(const p of known)$("targets").add(new Option(p.alias+" · "+p.name,p.id));
  $("targets").value=selected||"";
}
try{profiles(localStorage.getItem("target"));}catch{}
$("targets").onchange=safe(()=>localStorage.setItem("target",$("targets").value));
$("remember").onclick=safe(()=>{
  const alias=$("alias").value.trim();
  const device=links[Number($("namePanel").value)||0]?.device;
  if(!hasPanel() || !device?.gatt.connected || !alias)throw Error(tr("Connect a panel and enter a name.","Connecte un panneau puis donne-lui un nom."));
  if(known.some(p=>p.alias===alias&&p.id!==device.id))throw Error(tr("That name is already in use.","Ce nom est déjà pris."));
  known=known.filter(p=>p.id!==device.id).concat({id:device.id,name:device.name,alias});
  localStorage.setItem("panels",JSON.stringify(known));localStorage.setItem("target",links[0].device.id);
  profiles(links[0].device.id);panelUI();note(tr("Saved panel · ","Association mémorisée : ")+alias);
});
$("forget").onclick=safe(()=>{
  if(hasPanel())throw Error(tr("Disconnect the panel before forgetting it.","Déconnecte le panneau avant d’oublier l’association."));
  const id=$("targets").value;
  known=known.filter(p=>p.id!==id);
  for(const key of Object.keys(localStorage))if(key.startsWith("dmd-pair:")){
    try{if(JSON.parse(key.slice(9)).includes(id))localStorage.removeItem(key);}catch{}
  }
  localStorage.setItem("panels",JSON.stringify(known));localStorage.removeItem("target");profiles("");
});
let transmitting=false,queued=null,connection=0,pendingLight=null;
let directPlayback=false,activeTab="clip",generation=0,game=null,timer=0,current=null,controls=[];
const modes={clip:"inputPanel",pick:"files",draw:"editor",ticker:"tickerPanel",counter:"counterPanel",games:"choices"};
let orientation="landscape",editor=null,lastFile=null,imported=null,signOpen=true,signLive=false,signCustom=false;
const transferMode=() => $(activeTab==="draw"?"artMode":"gifMode");
const links=[];
let mode="single",editingB=false,second=null;
const paired=()=>links.length===2;
const hasPanel=()=>links.length>0;
const wall=()=>mode==="wide"||mode==="stack";
const destinations=()=>mode==="independent"?links.slice(0,1):links.slice();
const displayName=link=>known.find(p=>p.id===link.device.id)?.alias||link.device.name||"DMD";
const pairKey=()=> "dmd-pair:"+JSON.stringify(links.map(l=>l.device.id).sort());
function rememberPair(){
  if(!paired())return;
  try{localStorage.setItem(pairKey(),JSON.stringify({first:links[0].device.id,mode}));}catch{}
}
function recallPair(){
  let saved;
  try{saved=JSON.parse(localStorage.getItem(pairKey()));}catch{}
  if(saved?.first===links[1].device.id)links.reverse();
  return ["mirror","wide","stack","independent"].includes(saved?.mode)?saved.mode:"mirror";
}
function panelUI(){
  const both=paired(),active=hasPanel();
  $("outputs").hidden=guest||!active;
  const positions=mode==="wide"?[tr("A · Left","A · Gauche"),tr("B · Right","B · Droite")]:
    mode==="stack"?[tr("A · Top","A · Haut"),tr("B · Bottom","B · Bas")]:["A","B"];
  $("panelA").textContent=active?(both?positions[0]:"DMD")+"  ·  "+displayName(links[0]):"";
  $("panelB").textContent=both?positions[1]+"  ·  "+displayName(links[1]):"";
  $("addPanel").hidden=both;
  $("panelB").hidden=$("pairTools").hidden=$("namePanel").hidden=!both;
  $("swapPanels").hidden=!wall();$("editDisplay").hidden=mode!=="independent";
  $("panelLayout").value=mode;
  $("device").textContent=active?tr("Disconnect","Déconnecter"):tr("Connect","Connecter");
  $("connect").classList.toggle("on",active);
  $("brightness").hidden=!active;$("targets").disabled=active;
  if(!both)$("namePanel").value="0";
  if(active)$("percent").textContent=$("level").value+"%";
  if(!guest){
    $("editA").setAttribute("aria-pressed",String(!editingB));
    $("editB").setAttribute("aria-pressed",String(editingB));
    $("editB").disabled=!second?.contentWindow?.secondDmd;
  }
}
function editOutput(b){
  editingB=b;
  $("console").classList.toggle("editingB",b);
  if(second)second.hidden=!b;
  panelUI();
  if(b){
    second.contentWindow.secondDmd.refresh();
    second.contentWindow.focus();
  }else if(activeTab==="draw"&&editor)editor.thumbnails();
}
// B has a separate timeline, timers, controls and preview. Only this parent
// owns the Bluetooth links. No cross-origin messages or automatic pairing.
function startIndependent(){
  if(second){
    second.contentWindow.secondDmd?.attach(links[1],$("language").value);
    panelUI();return;
  }
  const frame=document.createElement("iframe");
  second=frame;frame.id="dmdConsoleB";frame.title="DMD B";frame.hidden=true;
  frame.onload=()=>{
    if(second!==frame||mode!=="independent")return;
    if(!frame.contentWindow.secondDmd){
      frame.remove();second=null;
      note(tr("Could not load the controls for DMD B.","Commandes du DMD B indisponibles."),true);
      return;
    }
    frame.contentWindow.secondDmd.attach(links[1],$("language").value);
    panelUI();
  };
  frame.src="index.html?display=B&v=0.1.16";
  document.body.append(frame);
}
function stopIndependent(){
  if(!second)return;
  second.contentWindow.secondDmd?.release();
  // Retain B's local drawing and timeline if the connection drops.
  second.hidden=true;editingB=false;
  $("console").classList.remove("editingB");
}
function setMode(next){
  const before=mode;
  if(before==="independent"&&next!=="independent")stopIndependent();
  connection++;pendingLight=queued=null;
  stop();mode=next;
  if(mode==="independent")startIndependent();
  panelUI();rememberPair();liveControls();
  // Recompose the preview, but never start sending existing content to
  // a newly connected panel before an explicit Send or Play.
  if(before!==mode||wall())safe(()=>openMode(activeTab))();
}
$("panelLayout").onchange=safe(()=>{if(paired())setMode($("panelLayout").value);});
$("swapPanels").onclick=safe(()=>{if(paired()&&wall()){links.reverse();setMode(mode);}});
$("editA").onclick=()=>editOutput(false);
$("editB").onclick=()=>editOutput(true);
$("removePanel").onclick=()=>{if(paired())drop(links[1]);};
$("addPanel").onclick=safe(()=>connectPanel(true));
function orientationLabels(size){
  if($("orientation").options){
    const labels=[tr("Landscape","Paysage")+" "+size.width+" × "+size.height,
      ...[" ↻"," ↺"].map(arrow=>"Portrait "+size.height+" × "+size.width+arrow)];
    labels.forEach((s,i)=>$("orientation").options[i].textContent=s);
  }
}
function layout(fixed=false){
  const portrait=!fixed&&orientation!=="landscape",size=Pixel.wallSize(mode);
  const w=fixed?64:portrait?size.height:size.width,h=fixed?16:portrait?size.width:size.height;
  $("size").hidden=!fixed;$("orientation").hidden=fixed;
  $("size").textContent=size.width+" × "+size.height;
  orientationLabels(size);
  $("console").classList.toggle("portrait",portrait);
  // Set the backing dimensions independently of the logical game grid.
  const mw=fixed?size.width:w,mh=fixed?size.height:h;
  if($("matrix").style)$("matrix").style.aspectRatio=mw+" / "+mh;
  if($("matrix").width!==mw*16||$("matrix").height!==mh*16){
    $("matrix").width=mw*16;$("matrix").height=mh*16;
  }
  if(buf.width===w&&buf.height===h)return;
  buf.width=w;buf.height=h;
}
// Files and editing use the orientation the person sees. Only the transport
// rotates the finished image into the panel's native landscape coordinates.
const panelImage=image=>image.width<image.height?Pixel.rotateImage(image,orientation==="ccw"):image;
const panelFrame=f=>({image:panelImage(f.image),ms:f.ms});
function compactForPanel(frames){
  return !wall()&&frames.length>=2&&frames.length<=9?Pixel.compactGif(frames.map(panelFrame)):null;
}
const note=(s,err=false)=>{$("state").textContent=s;$("state").classList.toggle("error",err)};
function safe(fn){return async(...args)=>{try{await fn(...args);}catch(e){note(e.message||tr("Could not complete the action.","Action impossible."),true)}}}
function tab(id){
  activeTab=id;
  for(const [b,p] of Object.entries(modes)){
    $(p).hidden=id!==b;$(b).classList.toggle("active",b===id);$(b).setAttribute("aria-pressed",String(b===id));
  }
  $("send").textContent=id==="games"||game?tr("Play on panel →","Jouer sur le panneau →"):tr("Send to panel →","Envoyer au panneau →");
  $("preview").textContent=id==="draw"&&editor?.frames.length>1?tr("Play animation","Lire l’animation"):tr("Preview","Aperçu");
  $("stop").textContent=tr("Stop","Arrêter");
  $("lightLabel").textContent=tr("Brightness","Luminosité");
  $("applyLevel").textContent=tr("Apply","Appliquer");
}
let demoClock=null;
function cancelTick(){
  clearTimeout(timer);timer=0;
  if(demoClock){demoClock.terminate();demoClock=null;}
}
function stop(){
  cabinetAudio.stop();demoSound=false;$("cabinet").hidden=true;
  endLiveDrawing();generation++;cancelTick();game=null;arcade=null;queued=null;directPlayback=signLive=false;
  attractButtons();
  $("pad").hidden=$("goal").hidden=$("arcadeActions").hidden=true;$("detail").textContent="";
  for(const b of $("catalog").children)b.setAttribute("aria-pressed","false");
}
function paint(){
  const raw=ctx.getImageData(0,0,buf.width,buf.height);
  const w=$("matrix").width/16,h=$("matrix").height/16;
  const data=wall()?Pixel.scalePixels(raw,w,h).data:raw.data;
  led.fillStyle="#070a10";led.fillRect(0,0,w*16,h*16);
  for(let i=0;i<w*h;i++){
    const n=i*4;
    led.fillStyle="rgb("+Math.max(22,data[n])+","+Math.max(28,data[n+1])+","+Math.max(39,data[n+2])+")";
    led.beginPath();led.arc(i%w*16+8,Math.floor(i/w)*16+8,6.6,0,Math.PI*2);led.fill();
  }
  if(arcade&&look)bloom(data,w);
}
function drawRows(rows,colors={},tail=[]){
  rows.forEach((s,y)=>[...s].forEach((v,x)=>{ctx.fillStyle="#"+(colors[v]||Pixel.inks[Pixel.symbols.indexOf(v)]);ctx.fillRect(x,y,1,1)}));
  for(let n=0;n<tail.length;n+=3){
    const p=tail[n],v=String.fromCharCode(tail[n+1]);
    ctx.globalAlpha=tail[n+2]/255;
    ctx.fillStyle="#"+(colors[v]||Pixel.inks[Pixel.symbols.indexOf(v)]);
    ctx.fillRect(p%64,p>>6,1,1);
  }
  ctx.globalAlpha=1;
}
function text(s,color){
  ctx.fillStyle="black";ctx.fillRect(0,0,buf.width,buf.height);
  ctx.fillStyle=color;ctx.font="bold 14px sans-serif";ctx.textAlign="center";ctx.textBaseline="middle";
  ctx.fillText(s,buf.width/2,buf.height/2,buf.width-1);
}
function show(toPanel){
  if(!arcade?.demo||!document.hidden)paint();
  if(toPanel && hasPanel()){
    const data=wall()||buf.width<buf.height?{frame:panelFrame({image:ctx.getImageData(0,0,buf.width,buf.height)})}:{url:buf.toDataURL("image/png")};
    queued={...data,epoch:connection,id:generation};
    if(!transmitting)void drain();
  }
}
async function broadcast(packets,reliable,valid){
  const targets=destinations();
  const results=await Promise.allSettled(targets.map((link,n)=>link.send(packets[n]||packets[0],reliable,valid)));
  const errors=results.filter(r=>r.status==="rejected").map(r=>r.reason);
  if(errors.length)throw errors.find(error=>!error.refused)||errors[0];
}
async function drain(){
  transmitting=true;
  try{
    while((queued||pendingLight)&&hasPanel()){
      const job=pendingLight||queued;
      const light=job===pendingLight;
      if(light)pendingLight=null;else queued=null;
      const valid=()=>job.epoch===connection&&(light||job.id===generation);
      if(!valid())continue;
      try{
        if(light){
          await broadcast([new Uint8Array([5,0,4,128,job.value])],false,valid);
          if(valid())$("percent").textContent=job.value+"% ✓";
          continue;
        }
        const image=job.drawing?panelImage(job.drawing):job.frame?.image;
        let packets;
        if(wall()){
          const parts=Pixel.wallParts(image,mode);
          packets=await Promise.all(parts.map(async data=>Pixel.packet(await Pixel.rgbPng(data))));
        }else{
          const bytes=job.gif||(image?await Pixel.rgbPng(image.data):
            Uint8Array.from(atob(job.url.split(",")[1]),c=>c.charCodeAt(0)));
          packets=[Pixel.packet(bytes,!!job.gif)];
        }
        if(!valid())continue;
        await broadcast(packets,!!(job.gif||image),valid);
        if(valid())job.done?.();
      }catch(e){
        if(!valid())continue;
        if(job.refused&&e.refused){job.refused();continue;}
        stop();
        if(job.gif)transferMode().value="frames";
        if(e.link)e.link.close();
        note(e.message+(job.gif?tr(" Try frame streaming."," Réessaie en mode image par image."):
          e.link?tr(" Reconnect the panel."," Reconnecte le panneau."):""),true);
      }
    }
  }finally{transmitting=false;}
}
// Acknowledgements have no transaction IDs. Serialize each physical link,
// including across a switch between independent and shared playback.
function makeLink(device,writer){
  const link={device,writer,closed:false,waiter:null};
  let tail=Promise.resolve();
  link.send=(data,reliable,valid=()=>true)=>{
    const task=tail.then(()=>valid()?exchange(link,data,reliable):undefined);
    tail=task.catch(()=>{});
    return task;
  };
  link.close=()=>drop(link);
  return link;
}
function exchange(link,data,reliable=false){
  return new Promise((ok,fail)=>{
    if(link.waiter||link.closed){fail(Error(tr("Bluetooth unavailable.","Connexion Bluetooth indisponible.")));return;}
    const write=link.writer;
    const timeout=setTimeout(()=>abort(tr("The panel did not respond.","Le panneau ne répond pas.")),reliable?12000:4000);
    function abort(s,refused=false){
      if(link.waiter?.abort!==abort)return;
      clearTimeout(timeout);link.waiter=null;
      fail(Object.assign(Error(displayName(link)+" · "+s),{refused,link}));
    }
    link.waiter={abort,accept(reply){
      if(reply.length<5 || data[2]!==reply[2] || data[3]!==reply[3])return;
      if(reply[4]===0){abort(tr("The panel rejected the transfer.","Envoi refusé."),true);return;}
      clearTimeout(timeout);link.waiter=null;ok(reply);
    }};
    (async()=>{
      for(let pos=0;pos<data.length;pos+=180){
        if(link.waiter?.abort!==abort)return;
        let chunk=data.slice(pos,pos+180);
        if(write.properties?.writeWithoutResponse&&write.writeValueWithoutResponse&&!(reliable&&write.properties.write)){
          await write.writeValueWithoutResponse(chunk);
          if(reliable&&pos+180<data.length)await new Promise(resolve=>setTimeout(resolve,7));
        }else if(write.writeValueWithResponse)await write.writeValueWithResponse(chunk);
        else await write.writeValue(chunk);
      }
    })().catch(e=>abort(e.message));
  });
}
function release(link){
  if(link.closed)return;
  link.closed=true;
  link.waiter?.abort(tr("Panel disconnected.","Panneau déconnecté."));
  link.notify?.removeEventListener?.("characteristicvaluechanged",link.onReply);
  link.device.removeEventListener?.("gattserverdisconnected",link.close);
  if(link.device.gatt.connected)link.device.gatt.disconnect();
}
function drop(link){
  const i=link?links.indexOf(link):0;
  if(i<0){release(link);return;}
  if(link)links.splice(i,1).forEach(release);
  else links.splice(0).forEach(release);
  if(mode==="independent"&&i===1){
    // Disconnecting B does not cancel a running animation on A.
    stopIndependent();mode="single";panelUI();liveControls();
  }else setMode("single");
  note(hasPanel()?displayName(links[0])+tr(" connected · Choose Send or Play."," connecté · Sélectionne Envoyer ou Jouer."):
    tr("Bluetooth disconnected · Local preview","Bluetooth déconnecté · Aperçu local"));
}
$("connect").onclick=safe(()=>{
  if(hasPanel()){drop();return;}
  return connectPanel();
});
async function connectPanel(add=false){
  if(guest||$("connect").disabled||paired()||add!==hasPanel())return;
  if(!navigator.bluetooth?.requestDevice)throw Error(bluetoothHelp());
  $("connect").disabled=$("addPanel").disabled=true;liveControls();
  const first=links[0];
  let device,link;
  try{
    const wanted=!add&&known.find(p=>p.id===$("targets").value);
    device=await navigator.bluetooth.requestDevice({filters:wanted?[{name:wanted.name}]:[{namePrefix:"LED_BLE"},{namePrefix:"iPixel"}],optionalServices:[0x00fa]});
    if(first&&(first.device===device||first.device.id===device.id)){
      device=null;
      throw Error(tr("DMD A is already connected. Choose another device.","Le DMD A est déjà connecté. Choisis l’autre panneau."));
    }
    if(wanted&&wanted.id!==device.id){
      device=null;
      throw Error(tr("Wrong panel. Check the selection under My panels.","Mauvais panneau. Vérifie la cible dans Mes panneaux."));
    }
    const service=await(await device.gatt.connect()).getPrimaryService(0x00fa);
    link=makeLink(device,await service.getCharacteristic(0xfa02));
    device.addEventListener("gattserverdisconnected",link.close,{once:true});
    link.notify=await service.getCharacteristic(0xfa03);
    link.onReply=e=>{const v=e.target.value;link.waiter?.accept(new Uint8Array(v.buffer,v.byteOffset,v.byteLength));};
    link.notify.addEventListener("characteristicvaluechanged",link.onReply);
    await link.notify.startNotifications();
    const now=new Date(),reply=await link.send(new Uint8Array([8,0,1,128,now.getHours(),now.getMinutes(),now.getSeconds(),0]));
    if(reply[4]!==0x83)throw Error(tr("This page requires a 64 × 16 iPixel panel (83).","Cette page nécessite le modèle iPixel 64 × 16 (83)."));
    if(link.closed||!device.gatt.connected||first!==links[0])throw Error(tr("Connection changed. Try again.","Connexion modifiée. Réessaie."));
    links.push(link);
    if(add)setMode(recallPair());
    else {connection++;panelUI();attractButtons();}
    note((add?tr("Two panels connected","Deux panneaux connectés"):displayName(link))+tr(" · Choose Send or Play."," · Sélectionne Envoyer ou Jouer."));
  }catch(e){
    if(link)drop(link);
    else if(device?.gatt.connected)device.gatt.disconnect();
    if(e.name==="NotFoundError"&&add){note(tr("No second panel selected.","Aucun second panneau sélectionné."));return;}
    throw e;
  }finally{$("connect").disabled=$("addPanel").disabled=false;liveControls();}
}
$("level").oninput=()=>$("percent").textContent=$("level").value+"%";
$("applyLevel").onclick=()=>{
  if(!hasPanel()||$("brightness").hidden)return;
  pendingLight={epoch:connection,value:Number($("level").value)};
  if(!transmitting)void drain();
};
let arcade=null,selected="speed";
// The audio context is created only by a user gesture. One local sample bank
// supplies the same effects and musical stings as the Windows console.
const cabinetAudio=(()=>{
  let ac,master,bank,loop,loopName,unlocking=false,load;
  const clips={},players=new Set();
  function unlock(){
    if(!volume||!arcade||!window.AudioContext)return;
    try{
      if(!ac){
        ac=new AudioContext({latencyHint:"interactive"});
        master=ac.createGain();master.gain.value=volume/100;master.connect(ac.destination);
      }
      if(ac.state==="suspended")ac.resume().catch(()=>{});
      if(!bank&&!unlocking){
        unlocking=true;
        load=fetch("arcade.wav?v=0.1.16").then(r=>{if(!r.ok)throw Error();return r.arrayBuffer();})
          .then(data=>ac.decodeAudioData(data)).then(data=>{bank=data;return true;})
          .catch(()=>{unlocking=false;$("sound").title="Audio unavailable. Click to retry.";return false;});
      }
    }catch{ $("sound").title="Audio unavailable"; }
  }
  function stop(){
    for(const node of players)node.stop();
    players.clear();loop=null;loopName="";
  }
  function start(name,repeat=false){
    if(!clips[name]){
      const [from,ms]=Arcade.samples[name],rate=bank.sampleRate;
      const b=ac.createBuffer(1,Math.round(ms*rate/1000),rate);
      bank.copyFromChannel(b.getChannelData(0),0,Math.round(from*rate/1000));clips[name]=b;
    }
    const node=ac.createBufferSource();
    node.buffer=clips[name];node.loop=repeat;node.connect(master);
    players.add(node);node.onended=()=>players.delete(node);node.start();
    return node;
  }
  function play(frame){
    if(!ac||!volume||!arcade||arcade.paused||arcade.ready||arcade.demo&&!demoSound||document.hidden)return;
    if(!bank){
      // Drop obsolete effects while the bank loads, but keep the opening cue.
      const owner=arcade;
      if(frame.ticks===1&&frame.run===1)load?.then(ok=>{
        if(ok&&arcade===owner&&owner.run.ticks<12&&owner.run.run===1)play({...frame,motor:0});
      });
      return;
    }
    const name=frame.motor<0?"turbine":frame.motor>0?"engine":"";
    if(name!==loopName){
      if(loop)loop.stop();
      loop=name?start(name,true):null;loopName=name;
    }
    if(loop)loop.playbackRate.setTargetAtTime(Math.abs(frame.motor),ac.currentTime,.075);
    if(frame.music==="over")stop();
    if(frame.music)start(frame.music);
    if(frame.cue)start(frame.cue);
  }
  function level(){if(!volume)stop();else unlock();if(master)master.gain.value=volume/100;}
  return {play,unlock,level,stop};
})();
function setting(key,fallback,max){
  try{const x=localStorage.getItem("arcade."+key);if(x!==null&&Number.isInteger(+x)&&+x>=0&&+x<=max)return +x;}catch{}
  return fallback;
}
function rememberOption(key,value){try{localStorage.setItem("arcade."+key,String(value));}catch{}}
let demoSound=false,look=setting("look",2,3),volume=setting("volume",32,100),lastVolume=volume||32;
$("look").value=String(look);
$("look").onchange=()=>{
  look=Number($("look").value);rememberOption("look",look);$("look").blur();
  if(arcade)arcadeFrame(false);
};
function audioLabel(){
  const audible=volume>0&&(!arcade?.demo||demoSound);
  $("sound").textContent=audible?tr("Sound","Son"):tr("Muted","Muet");
  $("sound").setAttribute("aria-pressed",String(audible));
  $("volume").value=String(volume);
}
function setVolume(value){
  if(volume)lastVolume=volume;
  volume=value;rememberOption("volume",volume);audioLabel();cabinetAudio.level();
}
audioLabel();
$("sound").onclick=()=>{
  if(arcade?.demo){
    demoSound=!demoSound;
    if(!demoSound)cabinetAudio.stop();
    else if(!volume)setVolume(lastVolume);
    audioLabel();
  }else setVolume(volume?0:lastVolume);
};
$("volume").onpointerup=()=>$("volume").blur();
$("volume").oninput=()=>{if(arcade?.demo)demoSound=+$("volume").value>0;setVolume(Number($("volume").value));};
for(const event of ["keydown","pointerdown","click"])document.addEventListener(event,cabinetAudio.unlock,true);

// Radial sprites are cached per colour. Only the preview has sub-LED bloom.
const halos=new Map();
function bloom(data,width){
  led.save();led.globalCompositeOperation="lighter";
  for(let n=0;n<data.length/4;n++){
    const i=n*4,r=data[i],g=data[i+1],b=data[i+2];
    if(Math.max(r,g,b)<40)continue;
    const key=(r<<16)|(g<<8)|b;
    let stamp=halos.get(key);
    if(!stamp){
      stamp=document.createElement("canvas");stamp.width=stamp.height=56;
      const c=stamp.getContext("2d"),grad=c.createRadialGradient(28,28,0,28,28,28);
      for(const [p,a] of [[0,.39],[.23,.32],[.36,.17],[.62,.06],[1,0]])
        grad.addColorStop(p,"rgba("+r+","+g+","+b+","+a+")");
      c.fillStyle=grad;c.fillRect(0,0,56,56);
      if(halos.size>=512)halos.clear();halos.set(key,stamp);
    }
    led.drawImage(stamp,n%width*16-20,Math.floor(n/width)*16-20);
  }
  led.restore();
}

const arrows={bomb:"Bomb",left:"←",up:"↑",down:"↓",right:"→",aimLeft:"Aim ←",aimUp:"Aim ↑",aimRight:"Aim →",aimDown:"Aim ↓"};
const keys={ArrowUp:"up",ArrowDown:"down",ArrowRight:"right",ArrowLeft:"left"," ":"action",x:"bomb",q:"aimLeft",a:"aimLeft",d:"aimRight",z:"aimUp",w:"aimUp",s:"aimDown"};
const keyDir=e=>keys[e.key]||keys[e.key.toLowerCase()];
function recordKey(){return "high."+arcade.run.info.id;}
function saveBest(){
  if(!arcade||arcade.demo||arcade.run.score<=arcade.best)return;
  arcade.best=arcade.run.score;
  try{localStorage.setItem(recordKey(),String(arcade.best));}catch{}
}
function arcadeFrame(sound=true){
  const {run,output,paused,ready,demo,deck}=arcade;
  const frame=deck.capture(look,demoSound);
  saveBest();
  drawRows(frame.rows,run.info.colors,frame.tail);show(output);
  if(sound)cabinetAudio.play(frame);
  $("score").textContent="Score "+run.score+"   ·   Best "+arcade.best+"   ·   Lives "+run.lives+"   ·   Level "+run.stage;
  $("detail").textContent=frame.detail;
  if(demo){
    $("score").textContent="Attract · "+run.info.name;
    $("pause").textContent="Start";
    note((output?"Panel":"Preview")+" · Demo · Press Start to play");
    return;
  }
  $("pause").textContent=ready?"Start":paused?"Resume":"Pause";
  const where=output?"Panel":"Preview";
  note(ready?where+" · Press a control to start":paused?"Paused · P to resume":run.state==="lost"?"Game over · Restarting automatically":where+" · Playing");
}
function stepTour(a,count){
  for(let i=0;i<count;i++){
    if(a.deck.stepDemo())continue;
    const next=(Arcade.entries.indexOf(a.run.info)+1)%Arcade.entries.length;
    playArcade(Arcade.entries[next].id,a.output,true);
    return false;
  }
  return true;
}
function startTourClock(a){
  if(typeof Worker==="undefined")return false;
  try{
    const clock=new Worker("attract-clock.js?v=0.1.16");
    demoClock=clock;
    clock.onmessage=({data})=>{
      if(arcade!==a||demoClock!==clock)return;
      if(!stepTour(a,data))return;
      arcadeFrame();
      clock.postMessage("ack");
    };
    clock.onerror=()=>{
      if(demoClock!==clock)return;
      cancelTick();
      timer=setTimeout(arcadeTick,a.run.info.ms);
    };
    clock.postMessage(a.run.info.ms);
    return true;
  }catch{cancelTick();return false;}
}
function arcadeTick(){
  if(!arcade||arcade.paused||arcade.ready)return;
  const a=arcade;
  if(a.demo){
    if(!stepTour(a,1))return;
  }else a.run.step(a.held|a.taps|a.pad);
  a.taps=0;
  arcadeFrame();
  if(a.demo&&!a.clockTried){a.clockTried=true;if(startTourClock(a))return;}
  timer=setTimeout(arcadeTick,a.run.info.ms);
}
function takeOver(){
  if(arcade?.demo)playArcade(selected,arcade.output);
}
function arcadeKey(dir,held){
  if(arcade?.demo&&held){takeOver();togglePause();return;}
  const a=arcade;
  if(!a||!a.run.info.controls.includes(dir)||(held&&a.run.state!=="playing"))return;
  const bit=Arcade.buttons[dir];
  if(held){a.held|=bit;a.taps|=bit;}
  else a.held&=~bit;
  a.buttons[dir].classList.toggle("down",held);
  if(held&&a.ready){a.ready=false;arcadeTick();}
}
function togglePause(){
  if(!arcade)return;
  takeOver();
  const a=arcade;
  clearTimeout(timer);
  if(a.ready||a.paused){a.ready=a.paused=false;a.held=a.taps=0;arcadeTick();}
  else{cabinetAudio.stop();a.paused=true;a.held=a.taps=0;for(const b of Object.values(a.buttons))b.classList.remove("down");arcadeFrame();}
}
function pauseBlur(){
  if(arcade?.demo){if(document.hidden)cabinetAudio.stop();}
  else if(arcade&&!arcade.paused&&!arcade.ready)togglePause();
}
window.addEventListener("blur",pauseBlur);
document.addEventListener("visibilitychange",()=>{if(document.hidden)pauseBlur();else if(arcade?.demo)paint();});
$("pause").onclick=togglePause;
$("restart").onclick=safe(()=>{if(arcade)return play({type:"arcade",name:selected},arcade.output&&hasPanel());});
function attractButtons(){
  const demo=!!arcade?.demo;
  $("attract").setAttribute("aria-pressed",String(demo));
  $("attract").textContent=demo?tr("Exit demo","Quitter la démo"):hasPanel()&&!$("brightness").hidden?tr("Attract → panel","Attract → panneau"):"Attract";
  $("castDemo").hidden=!(demo&&hasPanel()&&!arcade.output);
}
$("attract").onclick=safe(()=>{
  if(arcade?.demo)return playArcade(selected,arcade.output);
  return play({type:"arcade",name:"attract"},hasPanel()&&!$("brightness").hidden);
});
$("castDemo").onclick=safe(()=>start(true));
function playArcade(id,output,demo=false){
  cancelTick();cabinetAudio.stop();
  if(id==="attract"){demo=true;id=selected;}
  if(!demo)demoSound=false;
  const run=Arcade.create(id);
  selected=id;
  arcade={run,output,demo,deck:Arcade.cabinet(run),ready:!demo,paused:false,held:0,taps:0,pad:0,best:0,buttons:{}};
  try{arcade.best=Number(localStorage.getItem(recordKey()))||0;}catch{}
  $("caption").textContent=run.info.name+" · PixelH";
  $("pad").hidden=$("goal").hidden=$("arcadeActions").hidden=false;
  audioLabel();$("cabinet").hidden=false;
  attractButtons();
  $("goal").textContent=demo?tr("Automatic tour · Start or press a control to play this game.","Défilement automatique · Appuie sur Start ou une commande pour jouer."):run.info.goal;
  const area=document.querySelector(".keys");area.replaceChildren();area.classList.add("arcade");
  for(const dir of ["left","up","down","right","action","bomb","aimLeft","aimUp","aimDown","aimRight"]){
    if(!run.info.controls.includes(dir))continue;
    const b=document.createElement("button");
    b.textContent=arrows[dir]||run.info.action;
    if(dir.startsWith("aim"))b.className="aim";
    if(dir==="action"||dir==="bomb")b.className=dir;
    b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);arcadeKey(dir,true);};
    b.onlostpointercapture=b.onpointercancel=b.onpointerup=()=>arcadeKey(dir,false);
    b.onclick=e=>{if(e.detail===0){arcadeKey(dir,true);arcadeKey(dir,false);}};
    b.oncontextmenu=e=>e.preventDefault();
    arcade.buttons[dir]=b;area.append(b);
  }
  for(const b of $("catalog").children)b.setAttribute("aria-pressed",String(b.dataset.id===id));
  $("data").blur();if(demo)arcadeTick();else arcadeFrame();
}
for(const info of Arcade.entries){
  const b=document.createElement("button"),thumb=document.createElement("canvas"),year=document.createElement("small");
  thumb.width=64;thumb.height=16;
  const ink=thumb.getContext("2d");
  Arcade.create(info.id).rows().forEach((row,y)=>[...row].forEach((s,x)=>{
    ink.fillStyle="#"+(info.colors[s]||Pixel.inks[Pixel.symbols.indexOf(s)]);ink.fillRect(x,y,1,1);
  }));
  b.dataset.id=info.id;year.textContent=info.year;b.append(info.name,year,thumb);
  b.onclick=safe(()=>play({type:"arcade",name:info.id},!!arcade?.output&&hasPanel()));
  $("catalog").append(b);
}
document.addEventListener("keyup",e=>{if(arcade&&keyDir(e))arcadeKey(keyDir(e),false);});
document.addEventListener("keydown",e=>{
  if(editingB||!arcade||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)||e.altKey||e.ctrlKey||e.metaKey)return;
  const dir=keyDir(e),k=e.key.toLowerCase();
  if(!dir&&k!=="p"&&k!=="r"&&k!=="escape"&&!(arcade.demo&&k==="enter"))return;
  e.preventDefault();if(e.repeat)return;
  if(k==="p"||k==="escape"||k==="enter")togglePause();
  else if(k==="r")$("restart").click();
  else arcadeKey(dir,true);
});

let lastPad=0,nextMove=0;
function pollPad(){
  if(editingB||document.hidden||!document.hasFocus()||(!game&&!arcade)){
    if(arcade)arcade.pad=0;
    lastPad=0;return;
  }
  let pad;
  try{pad=Array.from(navigator.getGamepads()).find(p=>p?.connected);}
  catch{return;}
  const mask=Pixel.controller(pad),down=mask&~lastPad;
  lastPad=mask;
  if(arcade){
    if($("gamepad").classList.contains("connected")!==!!pad){
      $("gamepad").classList.toggle("connected",!!pad);
      $("gamepad").textContent=pad?"Gamepad connected · Press A for the main action, Start to pause, B to restart and Y to switch games. X drops bombs in Pixramble.":"Gamepad · Press a button to connect.";
    }
    if(down&8192){$("attract").click();return;}
    if(down&2048){
      const next=(Arcade.entries.indexOf(arcade.run.info)+1)%Arcade.entries.length;
      safe(()=>play({type:"arcade",name:Arcade.entries[next].id},arcade.output&&hasPanel()))();return;
    }
    if(down&1024){$("restart").click();return;}
    if(down&512||arcade.demo&&(down&4127)){togglePause();return;}
    const allowed=arcade.run.info.controls.reduce((m,d)=>m|Arcade.buttons[d],0);
    arcade.pad=mask&allowed;
    if(!arcade.paused)arcade.taps|=down&allowed;
    if(arcade.ready&&(down&(allowed|16))){arcade.ready=false;arcadeTick();}
  }else if(game&&(mask&15)&&((down&15)||performance.now()>=nextMove)){
    nextMove=performance.now()+120;
    move(mask&1?"left":mask&2?"right":mask&4?"up":"down");
  }
}
if(navigator.getGamepads)setInterval(pollPad,20);
function drawScore(connected){
  drawRows(game.rows());show(connected);
  $("score").textContent="Score "+game.score+(game.state==="won"?" · You win!":game.state==="lost"?" · Game over":"");
  if(game.state!=="playing"){
    clearTimeout(timer);
    note(game.state==="won"?"You win! Restarting…":"Game over · Restarting…");
    const id=generation;
    timer=setTimeout(()=>{if(generation===id)safe(()=>play(current,connected&&hasPanel()))();},2500);
  }
}
function move(dir){
  if(game?.state==="playing"){game.step(dir);drawScore(game.output);}
}
function pad(items){
  const area=document.querySelector(".keys");area.replaceChildren();area.classList.remove("arcade");
  const valid=["left","up","down","right"];
  const fallback=valid.map((dir,i)=>({dir,label:["←","↑","↓","→"][i]}));
  controls=Array.isArray(items)?items.filter(it=>valid.includes(it?.dir)).slice(0,6):[];
  if(!controls.length)controls=fallback;
  for(const item of controls){
    const button=document.createElement("button");
    button.textContent=String(item.label||item.dir).slice(0,14);
    if(/^#[0-9a-f]{6}$/i.test(item.color||""))button.style.backgroundColor=item.color;
    button.onpointerdown=e=>{e.preventDefault();move(item.dir)};
    button.onclick=e=>{if(e.detail===0)move(item.dir);};
    area.append(button);
  }
}
document.addEventListener("keydown",event=>{
  if(!game || /INPUT|TEXTAREA/.test(event.target.tagName)||event.altKey||event.ctrlKey||event.metaKey)return;
  const dir=({ArrowUp:"up",ArrowDown:"down",ArrowRight:"right",ArrowLeft:"left"})[event.key]||
    controls.find(c=>typeof c.key==="string"&&c.key.length===1&&c.key.toLowerCase()===event.key.toLowerCase())?.dir;
  if(dir){event.preventDefault();move(dir);}
});
function repeat(id,fn,ms){
  if(generation!==id)return;
  const delay=fn();
  if(generation===id && (!game||game.state==="playing"))timer=setTimeout(()=>repeat(id,fn,ms),delay||ms);
}
function playImages(item,output,id){
  const frames=item.frames;
  let index=0;
  function paintNext(){
    const f=frames[index];
    index=(index+1)%frames.length;
    ctx.putImageData(f.image,0,0);paint();
    return f.ms;
  }
  function preview(){
    if(frames.length>1)repeat(id,paintNext);else paintNext();
  }
  if(!output){preview();return;}
  const epoch=connection;
  const valid=()=>generation===id&&epoch===connection&&hasPanel();
  function send(job){
    if(!valid())return;
    queued={...job,epoch,id};
    if(!transmitting)void drain();
  }
  // An image sequence is not a game. Never skip a frame while a previous
  // Bluetooth write is pending, even for animations with variable delays.
  function stream(){
    if(!valid())return;
    const frame=frames[index],n=index+1,start=performance.now(),delay=paintNext();
    send({frame:panelFrame(frame),done(){
      if(n===1||n===frames.length)note(tr("Panel · Frame ","Panneau · Image ")+n+" / "+frames.length+tr(" confirmed"," confirmée"));
      if(frames.length>1)timer=setTimeout(stream,Math.max(0,delay-(performance.now()-start)));
    }});
  }
  if(!wall()&&item.compact&&transferMode().value==="direct"){
    preview();directPlayback=true;
    note(tr("Sending compact GIF · ","Envoi du GIF compact · ")+frames.length+tr(" frames"," images"));
    send({gif:item.compact,done(){
      note(tr("GIF confirmed by panel · ","GIF confirmé par le panneau · ")+frames.length+tr(" frames"," images"));
    },refused(){
      clearTimeout(timer);directPlayback=false;index=0;transferMode().value="frames";
      note(tr("Direct GIF rejected · Trying frame streaming","GIF direct refusé · Essai image par image"));stream();
    }});
  }else{
    note(tr("Streaming frames · Waiting for the panel","Envoi image par image · En attente du panneau"));stream();
  }
}
function bluetoothHelp(){
  return tr("Local preview and export work here. Sending requires a browser with Web Bluetooth.",
    "Aperçu et export disponibles ici. L’envoi demande un navigateur avec Web Bluetooth.");
}
function playText(item,output,id){
  const ticker=item.type==="ticker",portrait=buf.width<buf.height;
  const extent=portrait?buf.height:buf.width;
  const msg=item.text.replace(/\s+/g," ").trim().normalize("NFC"),letters=Array.from(msg);
  const color=item.color||$("ink").value;
  ctx.font="bold 14px sans-serif";
  const length=portrait?letters.length*16:Math.ceil(ctx.measureText(msg).width);
  if(!portrait&&!ticker&&length<=extent){text(msg,color);show(output);return;}
  const scroll=ticker||length>extent,period=Math.max(extent,length)+14;
  ctx.textAlign=portrait?"center":"left";ctx.textBaseline="middle";
  const positive=()=>ticker&&$("tickerDir").value==="right";
  let pos=length<=extent?Math.floor((extent-length)/2):positive()?extent-length:0;
  function render(){
    ctx.fillStyle="#000";ctx.fillRect(0,0,buf.width,buf.height);
    ctx.fillStyle=ticker?$("tickerInk").value:color;
    for(const offset of [pos-period,pos,pos+period]){
      if(offset>=extent||offset+length<=0)continue;
      if(!portrait)ctx.fillText(msg,offset,buf.height/2);
      else for(let j=0;j<letters.length;j++){
        const top=offset+j*16;
        if(top<extent&&top> -16)ctx.fillText(letters[j],buf.width/2,top+8,buf.width-1);
      }
    }
    show(output);
    pos=(pos+(positive()?1:-1))%period;
    return ticker?1000/Number($("tickerRate").value):90;
  }
  if(scroll)repeat(id,render);else render();
}
// Pixel lettering keeps the accent and the six-letter signs readable on either axis.
const signs={
  O:[6,9,9,9,9,9,6],P:[14,9,9,14,8,8,8],E:[15,8,8,14,8,8,15],N:[17,25,25,21,19,19,17],
  C:[7,8,8,8,8,8,7],L:[8,8,8,8,8,8,15],S:[7,8,8,6,1,1,14],D:[14,9,9,9,9,9,14],
  U:[9,9,9,9,9,9,6],V:[17,17,17,17,10,10,4],R:[14,9,9,14,10,9,9],T:[31,4,4,4,4,4,4],
  F:[15,8,8,14,8,8,8],M:[17,27,21,21,17,17,17]
};
function drawSign(item,output){
  const portrait=buf.width<buf.height,sy=portrait?1:2;
  const letters=[...item.text],width=c=>"NVMT".includes(c)?5:4;
  const total=letters.reduce((n,c)=>n+2*width(c),0)+2*(letters.length-1);
  let left=Math.floor((64-total)/2);
  if(wall()){ctx.save();ctx.scale(buf.width/(portrait?16:64),buf.height/(portrait?64:16));}
  ctx.fillStyle="black";ctx.fillRect(0,0,buf.width,buf.height);
  ctx.fillStyle=item.open?"#00ff40":"#ff1010";
  for(const [i,c] of letters.entries()){
    const w=width(c),glyph=signs[c==="É"?"E":c];
    const x=portrait?8-w:left,y=portrait?Math.floor((64-letters.length*10)/2)+i*10+2:item.text.endsWith("É")?2:1;
    for(let j=0;j<7;j++)for(let k=0;k<w;k++)
      if(glyph[j]&(1<<(w-1-k)))ctx.fillRect(x+2*k,y+sy*j,2,sy);
    if(c==="É"){ctx.fillRect(x+4,y-2,3,1);ctx.fillRect(x+3,y-1,2,1);}
    left+=2*w+2;
  }
  if(wall())ctx.restore();
  signLive=output;show(output);
  if(output)note(tr("Live · Tap a status to update the panel.","En direct · Touche un état pour actualiser le panneau."));
}
async function play(item,output){
  if(output&&!hasPanel())throw Error(!navigator.bluetooth?.requestDevice?bluetoothHelp():tr("Connect a panel or choose Preview to play locally.","Connecte le panneau, ou choisis Aperçu pour jouer sur cet appareil."));
  stop();const id=generation;
  layout(["arcade","project","demo"].includes(item.type));
  current=item;
  $("gifOptions").hidden=!item.compact;
  if(item.type==="arcade"){
    tab("games");playArcade(item.name,output);
    // The last rows of the catalogue can be several screens below the LEDs.
    // Bring them back once on selection. Automatic tour changes never scroll.
    if(window.scrollY>0)document.querySelector(".screen").scrollIntoView({block:"start"});
    return;
  }
  if(item.type==="demo"){
    const url="samples/"+item.name+".json";
    const p=Pixel.validate(await(await fetch(url)).json());
    if(id!==generation)return;
    item={type:"project",project:p};
  }
  const p=item.project;
  $("caption").textContent=String(p?.name||item.name||tr("LED preview","Aperçu LED")).slice(0,80);
  note(output?tr("Playing on panel","Affichage sur le panneau"):tr("Local preview · ","Aperçu local · ")+buf.width+" × "+buf.height);
  if(p?.mode==="game"){
    $("pad").hidden=false;
    game=Pixel.game(p);game.output=output;pad(p.controls);drawScore(output);
    $("send").textContent=tr("Play on panel →","Jouer sur le panneau →");$("data").blur();
    timer=setTimeout(()=>repeat(id,()=>move("tick"),p.tickMs),p.tickMs);
  }else if(p){
    let n=0;
    repeat(id,()=>{const f=p.frames[n++%p.frames.length];drawRows(f.rows);show(output);return f.ms;});
  }else if(item.type==="image"){
    playImages(item,output,id);
  }else if(item.type==="counter"){
    drawSign(item,output);
  }else{
    playText(item,output,id);
  }
}
async function decodeGif(data,id,grab){
  if(typeof window.ImageDecoder!=="function")return false;
  let decoder;
  try{
    decoder=new window.ImageDecoder({data,type:"image/gif"});
    await decoder.tracks.ready;
    const total=decoder.tracks.selectedTrack?.frameCount;
    if(!total||total>600)return false;
    for(let i=0;i<total&&id===generation;i++){
      const {image}=await decoder.decode({frameIndex:i});
      try{if(id===generation)grab(image,Math.max(20,image.duration/1000||100));}
      finally{image.close();}
    }
    return true;
  }catch{
    // Some browsers expose ImageDecoder but do not support animated GIFs.
    return false;
  }finally{decoder?.close();}
}
async function decodeGifPatches(data,id,grab){
  const {width,height,frames}=Pixel.gifParts(new Uint8Array(data));
  const canvas=document.createElement("canvas");
  canvas.width=width;canvas.height=height;
  try{
    const layer=canvas.getContext("2d",{alpha:false,willReadFrequently:true});
    if(!layer)throw Error(tr("Reduce the GIF dimensions first.","Réduis d’abord les dimensions du GIF."));
    layer.fillStyle=frames[0].background;layer.fillRect(0,0,width,height);
    for(const [i,f] of frames.entries()){
      if(id!==generation)return;
      if(i%10===0)note(tr("Reading GIF · ","Lecture du GIF · ")+(i+1)+" / "+frames.length);
      const url=URL.createObjectURL(new Blob(f.parts,{type:"image/gif"}));
      try{
        const img=new Image();
        await new Promise((resolve,reject)=>{
          img.onload=resolve;
          img.onerror=()=>reject(Error(tr("Unreadable GIF frame.","Image du GIF illisible.")));
          img.src=url;
        });
        if(id!==generation)return;
        const {left,top,w,h}=f;
        const previous=f.disposal===3?layer.getImageData(left,top,w,h):null;
        layer.drawImage(img,left,top);
        grab(canvas,f.ms);
        if(previous)layer.putImageData(previous,left,top);
        else if(f.disposal===2){layer.fillStyle=f.background;layer.fillRect(left,top,w,h);}
      }finally{URL.revokeObjectURL(url);}
    }
  }finally{canvas.width=canvas.height=1;}
}
async function load(file,toEditor=false){
  if(!file)return;
  if(file.size>16000000)throw Error(tr("File exceeds 16 MB.","Fichier trop grand (16 Mo maximum)."));
  stop();const id=generation;
  current=null;$("gifOptions").hidden=true;
  if(/\.(json|txt)$/i.test(file.name)){const raw=await file.text();if(id!==generation)return;$("data").value=raw;tab("clip");return play(Pixel.parse(raw),false);}
  tab(toEditor?"draw":"pick");layout();
  if(toEditor)current={type:"loading"}; // Drawing again cancels an unfinished import.
  else{lastFile=file;imported=null;$("editImage").hidden=true;}
  const frames=[];
  function grab(img,ms){
    const w=img.displayWidth||img.width,h=img.displayHeight||img.height,f=Math.min(buf.width/w,buf.height/h);
    ctx.fillStyle="black";ctx.fillRect(0,0,buf.width,buf.height);ctx.imageSmoothingEnabled=true;
    ctx.drawImage(img,(buf.width-w*f)/2,(buf.height-h*f)/2,w*f,h*f);
    frames.push({image:ctx.getImageData(0,0,buf.width,buf.height),ms});
  }
  if(/\.gif$/i.test(file.name)||file.type==="image/gif"){
    note(tr("Reading GIF…","Lecture du GIF…"));
    try{
      const data=await file.arrayBuffer();
      if(id!==generation)return;
      if(!await decodeGif(data,id,grab)&&id===generation){
        frames.length=0;
        await decodeGifPatches(data,id,grab);
      }
    }catch(error){if(id!==generation)return;throw error;}
  }else{
    const image=await createImageBitmap(file);
    try{if(generation===id)grab(image,100);}
    finally{image.close();}
  }
  if(generation!==id)return;
  if(toEditor)return openDrawing(frames);
  const compact=compactForPanel(frames);
  $("gifMode").value=compact?"direct":"frames";
  imported={type:"image",frames,name:file.name,compact,orientation};
  $("editImage").hidden=false;
  await play(imported,false);
  if(compact)note(tr("Local preview · Compact GIF available. If the panel freezes, select Frame streaming.","Aperçu local · GIF compact disponible. Si le panneau reste figé, choisis Image par image."));
  else if(frames.length>1)note(tr("Local preview · Frame streaming requires this tab to stay open.","Aperçu local · Envoi image par image, garde cet onglet ouvert."));
}
function download(blob,name){
  const url=URL.createObjectURL(blob),link=document.createElement("a");
  link.href=url;link.download=name;
  document.body.append(link);link.click();link.remove();
  setTimeout(()=>URL.revokeObjectURL(url),30000);
}
let drawingLive=false,drawingPaint=0;
function liveControls(message){
  const button=$("liveDraw"),hint=$("liveHint");
  button.disabled=$("connect").disabled;
  button.setAttribute("aria-pressed",String(drawingLive));
  let label=tr("Show this frame on the panel as you draw.","Affiche cette image sur le panneau pendant le dessin.");
  if(button.disabled)label=tr("Connecting…","Connexion…");
  else if(drawingLive){
    const target=destinations().map(displayName).join(" + ");
    label=tr("Live on ","En direct sur ")+target;
  }
  hint.textContent=message||label;
  hint.classList.toggle("error",!!message);
}
function endLiveDrawing(){
  if(!drawingLive)return;
  drawingLive=false;
  if(drawingPaint){cancelAnimationFrame(drawingPaint);drawingPaint=0;paint();}
  liveControls();
}
$("liveDraw").onclick=safe(async()=>{
  if(drawingLive){
    stop();note(tr("Live drawing off · Last frame kept","Dessin en direct désactivé · Dernière image conservée"));
    return;
  }
  const id=generation;
  if(!hasPanel()){
    try{await connectPanel();}
    catch(error){
      if(id!==generation)return;
      const message=error.name==="NotFoundError"?tr("No panel selected.","Aucun panneau sélectionné."):error.message;
      liveControls(message);note(message,true);return;
    }
  }
  // The chooser may still be open when the user stops or changes modes.
  if(id!==generation||activeTab!=="draw"||!hasPanel()||$("brightness").hidden)return;
  stop();current=null;drawingLive=true;liveControls();
  editor.draw();
});
function drawingCaption(i,n){
  const title=tr("Drawing · ","Dessin · ")+(i+1)+" / "+n;
  const action=n>1?tr("Play animation","Lire l’animation"):tr("Preview","Aperçu");
  const status=drawingLive?tr("Live drawing · Tap Stop to finish","Dessin en direct · Arrêter pour terminer"):tr("Editing locally","Modification locale");
  // Avoid repeating the same live-region announcement on every pointer event.
  if($("caption").textContent!==title)$("caption").textContent=title;
  if($("preview").textContent!==action)$("preview").textContent=action;
  if($("state").textContent!==status)note(status);
}
function previewDrawing(frame,i,n){
  if(activeTab!=="draw")return;
  if(current||timer){stop();current=null;}
  ctx.putImageData(frame.image,0,0);
  if(!drawingLive){
    drawingCaption(i,n);paint();return;
  }
  // Keep the grid responsive. Render the LED preview at most once per screen
  // refresh, independently of the radio's acknowledgement rate.
  if(!drawingPaint)drawingPaint=requestAnimationFrame(()=>{
    drawingPaint=0;drawingCaption(editor.index,editor.frames.length);paint();
  });
  // Each image includes the entire stroke so far. Replace the unsent frame
  // while a write is in flight, then send the newest state on acknowledgement.
  queued={drawing:frame.image,epoch:connection,id:generation};
  if(!transmitting)void drain();
}
function openDrawing(frames){
  stop();tab("draw");layout();current=null;
  if(!editor)editor=PixelEditor.mount({width:buf.width,height:buf.height,download,load,safe,preview:previewDrawing});
  liveControls();editor.open(buf.width,frames,buf.height);
}
function setSigns(){
  const fr=$("signLanguage").value==="fr";
  $("signOpen").textContent=fr?"OUVERT":"OPEN";$("signClosed").textContent=fr?"FERMÉ":"CLOSED";
  $("signOpen").setAttribute("aria-pressed",String(signOpen));
  $("signClosed").setAttribute("aria-pressed",String(!signOpen));
}
function setDirections(){
  const [a,b]=$("tickerDir").options||[];
  if(!a)return;
  a.textContent=buf.width<buf.height?tr("↑ Up","↑ Haut"):tr("← Left","← Gauche");
  b.textContent=buf.width<buf.height?tr("↓ Down","↓ Bas"):tr("Right →","Droite →");
}
function openMode(id){
  if(id==="games")return play({type:"arcade",name:selected},false);
  if(id==="draw")return openDrawing();
  stop();tab(id);layout();current=null;
  if(id==="counter"){setSigns();return start(false);}
  if(id==="ticker"){
    setDirections();
    if($("tickerText").value.trim())return start(false);
  }
  if(id==="pick"&&lastFile){
    if(imported?.orientation!==orientation||imported?.frames[0].image.width!==buf.width||imported?.frames[0].image.height!==buf.height)return load(lastFile);
    return play(imported,false);
  }
  if(id==="pick")$("gifOptions").hidden=$("editImage").hidden=true;
  if(id==="clip"&&$("data").value.trim())return start(false);
  $("caption").textContent=tr("LED preview","Aperçu LED");
  ctx.fillStyle="#000";ctx.fillRect(0,0,buf.width,buf.height);paint();
  note(tr("Local preview","Aperçu local"));
}
for(const id of Object.keys(modes))$(id).onclick=safe(()=>openMode(id));
$("orientation").onchange=safe(()=>{
  orientation=$("orientation").value;
  if(drawingLive){layout();editor.open(buf.width,null,buf.height);return;}
  return openMode(activeTab);
});
for(const open of [true,false])$(open?"signOpen":"signClosed").onclick=safe(()=>{
  signOpen=open;setSigns();return start(signLive&&hasPanel());
});
$("signLanguage").onchange=safe(()=>{signCustom=true;setSigns();return start(signLive&&hasPanel());});
$("tickerRate").oninput=()=>$("rateValue").textContent=$("tickerRate").value+" px/s";
$("tickerText").oninput=safe(()=>openMode("ticker"));
$("editImage").onclick=safe(()=>{if(imported)openDrawing(imported.frames);});
$("file").onchange=safe(e=>{const file=e.target.files[0];e.target.value="";return load(file);});
$("saveGif").onclick=safe(()=>{
  if(!current?.compact)return;
  const bytes=buf.width<buf.height?Pixel.encodeGif(current.frames,16):current.compact;
  download(new Blob([bytes],{type:"image/gif"}),current.name.replace(/\.gif$/i,"")+"-ipixel.gif");
});
$("loadGame").onclick=()=>$("file").click();
document.ondragover=e=>e.preventDefault();
document.ondrop=safe(e=>{e.preventDefault();return load(e.dataTransfer.files[0],activeTab==="draw")});
$("stop").onclick=()=>{const freeze=directPlayback&&hasPanel();stop();if(freeze)show(true);note(activeTab==="games"?"Stopped · Last frame kept":tr("Stopped · Last frame kept","Lecture arrêtée · Dernière image conservée."));};
$("paste").onclick=safe(async()=>{$("data").value=await navigator.clipboard.readText();await play(Pixel.parse($("data").value),false);});
function start(output){
  if(activeTab==="games"&&arcade?.demo&&(!output||hasPanel())){
    arcade.output=output;attractButtons();arcadeFrame(false);return;
  }
  if(activeTab==="clip")return play(Pixel.parse($("data").value),output);
  if(activeTab==="ticker"){
    const msg=$("tickerText").value.trim();
    if(!msg)throw Error(tr("Enter a message.","Saisis un message."));
    return play({type:"ticker",text:msg,name:tr("Scrolling text","Texte défilant")},output);
  }
  if(activeTab==="counter"){
    const text=$(signOpen?"signOpen":"signClosed").textContent;
    return play({type:"counter",name:text,text,open:signOpen},output);
  }
  if(activeTab==="draw"){
    const frames=editor.frames;
    return play({type:"image",name:tr("Drawing","Dessin"),frames,compact:output?compactForPanel(frames):null},output);
  }
  if(activeTab==="games")return play({type:"arcade",name:arcade?.demo?"attract":selected},output);
  if(activeTab==="pick"&&current?.type!=="image"&&current?.type!=="demo")throw Error(tr("Choose a file.","Choisis un fichier."));
  if(!current)throw Error(tr("Choose a file.","Choisis un fichier."));
  return play(current,output);
}
for(const [id,output] of [["preview",false],["send",true]])$(id).onclick=safe(async()=>{
  try{await start(output);}
  finally{
    if(activeTab!=="games"&&window.scrollY>0){
      const screen=document.querySelector(".screen");
      if(screen.getBoundingClientRect().top<0)screen.scrollIntoView({block:"start"});
    }
  }
});
const base="Réponds uniquement par un bloc de code JSON valide pour iPixel, avec ipixel:1 à la racine. Aucune instruction JavaScript. ";
const format=" Chaque image est {ms:150,rows:[...]}, avec exactement 16 lignes de 64 caractères. Vérifie les longueurs avant de répondre. Symboles . noir, @ turquoise, # bleu, * jaune, ! rouge, a blanc, b orange, c violet, d cyan, e vert, f rose, g marron, h bleu foncé, i vert foncé, j gris, k gris clair. ";
const gameSpec='Écris {"ipixel":1,"mode":"game","name":"Jeu","tickMs":300,"frames":[...],"blocks":[{"when":"left","do":"left"}],"controls":[{"dir":"left","label":"Gauche","key":"q","color":"#205090"}]}. Un seul plateau, un seul @ joueur, # mur, * étoile, ! piège. Les blocs sont évalués dans l’ordre à chaque touche ou tick. Valeurs when: left,right,up,down,tick,star,danger,empty. Valeurs do: left,right,up,down,fall,collect,score,win,lose,reset. Ajoute les déplacements, puis les collisions star→collect, danger→lose et empty→win. Boutons controls pour les directions utilisées, avec label, key et color. ';
const animSpec='Écris {"ipixel":1,"name":"Mon animation","mode":"animation","frames":[...]}. Propose 3 à 5 images.';
for(const id of ["copyAnim","copyGame"])$(id).onclick=safe(async()=>{
  const en="Return one valid iPixel JSON code block with ipixel set to 1. No JavaScript. "+
    (id==="copyGame"?'Use {"ipixel":1,"mode":"game","name":"Game","tickMs":300,"frames":[...],"blocks":[{"when":"left","do":"left"}],"controls":[{"dir":"left","label":"Left","key":"a","color":"#205090"}]}. One board, exactly one @ player, # walls, * stars, ! traps. Each key or tick runs blocks in order. Triggers are left,right,up,down,tick,star,danger,empty. Actions are left,right,up,down,fall,collect,score,win,lose,reset. Add movement before star→collect, danger→lose and empty→win. Include labeled direction buttons. ':
      'Use {"ipixel":1,"name":"Animation","mode":"animation","frames":[...]}. Include 3 to 5 frames. ')+
    'Each frame is {"ms":150,"rows":[...]}. Check exactly 16 rows of 64 symbols each. . black, @ mint, # blue, * yellow, ! red, a white, b orange, c purple, d cyan, e green, f pink, g brown, h navy, i dark green, j gray, k silver. My idea is ';
  await navigator.clipboard.writeText(tr(en,base+(id==="copyGame"?gameSpec:animSpec)+format+"Mon idée : "));
  note(tr("Prompt copied. Paste it into ChatGPT and add your idea.","Consigne copiée. Colle-la dans ChatGPT et ajoute ton idée."));
});
function receive(raw,auto){
  const item=Pixel.parse(raw,auto);
  tab("clip");$("data").value=raw;
  return play(item,auto&&hasPanel());
}
if(extension){
  $("autoHelp").hidden=false;
  chrome.runtime.onMessage.addListener((msg,sender,reply)=>{
    if(sender.id!==chrome.runtime.id || msg.target!=="receiver")return;
    if(msg.command==="status")$("autoInfo").textContent=msg.info;
    if(msg.raw)safe(()=>editingB?second.contentWindow.secondDmd.receive(msg.raw,msg.auto):receive(msg.raw,msg.auto))();
    reply({ok:true});
  });
  $("autoStop").onclick=()=>{stop();second?.contentWindow.secondDmd?.stop();chrome.runtime.sendMessage({command:"off"});};
  chrome.runtime.sendMessage({command:"ready"});
}
function language(code){
  const fr=code==="fr";
  Pixel.setLanguage(fr?"fr":"en");
  $("language").value=fr?"fr":"en";
  if(document.documentElement){
    document.documentElement.lang=$("language").value;
    document.title=tr("iPixel Web · LED console","iPixel Web · Console LED");
    for(const node of document.querySelectorAll("[data-fr]")){
      node.dataset.en??=node.textContent;
      node.textContent=fr?node.dataset.fr:node.dataset.en;
    }
    for(const attr of ["aria-label","placeholder","title"]){
      for(const node of document.querySelectorAll("[data-fr-"+attr+"]")){
        const original="data-en-"+attr;
        if(!node.hasAttribute(original))node.setAttribute(original,node.getAttribute(attr));
        node.setAttribute(attr,node.getAttribute(fr?"data-fr-"+attr:original));
      }
    }
  }
  $("device").textContent=hasPanel()?tr("Disconnect","Déconnecter"):tr("Connect","Connecter");
  if(!current&&!arcade&&!game){
    $("caption").textContent=tr("LED preview","Aperçu LED");
    note(hasPanel()?tr("Connected","Connecté"):tr("Preview · Bluetooth disconnected","Mode aperçu · Bluetooth déconnecté"));
  }
  tab(activeTab);attractButtons();audioLabel();setDirections();
  orientationLabels(Pixel.wallSize(mode));
  if(!signCustom&&!signLive){
    $("signLanguage").value=$("language").value;
    if(activeTab==="counter"){setSigns();safe(()=>start(false))();}
  }
  if(activeTab==="draw"&&editor){
    liveControls();editor.thumbnails();
    if(!current)drawingCaption(editor.index,editor.frames.length);
  }
  if(arcade?.demo)$("goal").textContent=tr("Automatic tour · Start or press a control to play this game.","Défilement automatique · Appuie sur Start ou une commande pour jouer.");
  if(!guest){if(mode==="independent")second?.contentWindow.secondDmd?.language(code);panelUI();}
  if(extension)chrome.runtime.sendMessage({command:"language",language:$("language").value});
}
$("language").onchange=()=>{
  language($("language").value);
  try{localStorage.setItem("ipixel-language",$("language").value);}catch{}
};
let initialLanguage="en";
try{initialLanguage=localStorage.getItem("ipixel-language")||"en";}catch{}
language(initialLanguage);
function openLink(){
  const query=new URLSearchParams(location.hash.slice(1));
  if(query.has("portrait")){
    orientation=query.get("portrait")==="ccw"?"ccw":"cw";$("orientation").value=orientation;
  }
  if(query.has("draw")||query.has("gif")){
    safe(()=>openMode(query.has("draw")?"draw":"pick"))();
  }else if(query.has("ticker")){
    $("tickerText").value=query.get("ticker").slice(0,120);
    if(query.has("speed"))$("tickerRate").value=String(Math.max(2,Math.min(40,Number(query.get("speed"))||12)));
    $("tickerRate").oninput();
    $("tickerDir").value=["right","down"].includes(query.get("dir"))?"right":"left";
    if(/^[0-9a-f]{6}$/i.test(query.get("color")))$("tickerInk").value="#"+query.get("color");
    safe(()=>openMode("ticker"))();
  }else if(query.has("counter")){
    signOpen=query.get("counter")!=="closed";
    if(["en","fr"].includes(query.get("lang"))){signCustom=true;$("signLanguage").value=query.get("lang");}
    safe(()=>openMode("counter"))();
  }else if(query.get("sample")==="comet"){
    tab("pick");safe(()=>play({type:"demo",name:"demo"},false))();
  }else if(query.has("text")){
    stop();tab("clip");
    $("data").value=query.get("text").slice(0,120);
    if(/^[0-9a-f]{6}$/i.test(query.get("color")))$("ink").value="#"+query.get("color");
    safe(()=>start(false))();
  }else if(query.get("game")==="attract"||Arcade.entries.some(e=>e.id===query.get("game"))){
    safe(()=>play({type:"arcade",name:query.get("game")},false))();
  }
  else{
    stop();tab("clip");layout();
    if(buf.width<buf.height){playText({text:"LED",color:"#63f0c0"},false,generation);return;}
    ctx.fillStyle="black";ctx.fillRect(0,0,64,16);
    const grad=ctx.createLinearGradient(9,0,55,0);
    ["#59edff","#61f3ab","#f7df51","#ff745f","#fe569a"].forEach((c,i)=>grad.addColorStop(i/4,c));
    ctx.font="900 14px sans-serif";ctx.fillStyle=grad;ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText("iPixel",32,8,43);
    for(let i=0;i<3;i++){ctx.fillRect(4+i*3,5-i,2,6+i*2);ctx.fillRect(58-i*3,5-i,2,6+i*2);}
    paint();
  }
}
window.addEventListener("hashchange",openLink);
openLink();
if(guest){
  document.body.classList.add("guest");
  const frame=window.frameElement;
  const refresh=()=>{
    if(!frame.hidden)frame.style.height=Math.ceil($("console").getBoundingClientRect().height+2)+"px";
  };
  window.secondDmd={
    attach(link,code){
      connection++;links.splice(0,links.length,link);
      language(code);panelUI();liveControls();refresh();
    },
    release(){connection++;stop();pendingLight=null;links.length=0;},
    refresh,language,receive,stop
  };
  new ResizeObserver(refresh).observe($("console"));
}
