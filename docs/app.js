"use strict";
const $=id=>document.getElementById(id);
const led=$("matrix").getContext("2d"),buf=document.createElement("canvas");
buf.width=64;buf.height=16;
const ctx=buf.getContext("2d",{alpha:false,willReadFrequently:true});
const extension=!!globalThis.chrome?.runtime?.id;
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
  if(!writer || !device?.gatt.connected || !alias)throw Error("Connecte un panneau puis donne-lui un nom.");
  if(known.some(p=>p.alias===alias&&p.id!==device.id))throw Error("Ce nom est déjà pris.");
  known=known.filter(p=>p.id!==device.id).concat({id:device.id,name:device.name,alias});
  localStorage.setItem("panels",JSON.stringify(known));localStorage.setItem("target",device.id);
  profiles(device.id);note("Association mémorisée : "+alias);
});
$("forget").onclick=safe(()=>{
  if(writer)throw Error("Déconnecte le panneau avant d’oublier l’association.");
  known=known.filter(p=>p.id!==$("targets").value);
  localStorage.setItem("panels",JSON.stringify(known));localStorage.removeItem("target");profiles("");
});
let device,writer,notify,waiter,transmitting=false,queued=null,connection=0;
let activeTab="clip",generation=0,game=null,timer=0,current=null,controls=[];
const note=(s,err=false)=>{$("state").textContent=s;$("state").classList.toggle("error",err)};
function safe(fn){return async(...args)=>{try{await fn(...args);}catch(e){note(e.message||"Action impossible.",true)}}}
function tab(id){
  activeTab=id;
  for(const [b,p] of [["clip","inputPanel"],["pick","files"],["games","choices"]]){
    $(p).hidden=id!==b;$(b).classList.toggle("active",b===id);
  }
  $("send").textContent=id==="games"?"Jouer sur le panneau →":"Envoyer au panneau →";
}
function stop(){generation++;clearTimeout(timer);game=null;queued=null;$("pad").hidden=true;}
function paint(){
  const data=ctx.getImageData(0,0,64,16).data;
  led.fillStyle="#070a10";led.fillRect(0,0,1024,256);
  for(let i=0;i<1024;i++){
    const n=i*4;
    led.fillStyle="rgb("+Math.max(22,data[n])+","+Math.max(28,data[n+1])+","+Math.max(39,data[n+2])+")";
    led.beginPath();led.arc(i%64*16+8,Math.floor(i/64)*16+8,6.6,0,Math.PI*2);led.fill();
  }
}
function drawRows(rows){
  rows.forEach((s,y)=>[...s].forEach((v,x)=>{ctx.fillStyle="#"+Pixel.inks[Pixel.symbols.indexOf(v)];ctx.fillRect(x,y,1,1)}));
}
function text(s,color){
  ctx.fillStyle="black";ctx.fillRect(0,0,64,16);
  ctx.fillStyle=color;ctx.font="bold 14px sans-serif";ctx.textAlign="center";ctx.textBaseline="middle";
  ctx.fillText(s,32,8,63);
}
function show(toPanel){
  paint();
  if(toPanel && writer){
    queued={url:buf.toDataURL("image/png"),epoch:connection,id:generation};
    if(!transmitting)void drain();
  }
}
async function drain(){
  transmitting=true;
  try{
    while(queued && writer){
      const job=queued;queued=null;
      const bytes=Uint8Array.from(atob(job.url.split(",")[1]),c=>c.charCodeAt(0));
      if(job.epoch===connection && job.id===generation)await exchange(Pixel.packet(bytes));
    }
  }catch(e){stop();note(e.message+" Reconnecte le panneau.",true);device?.gatt.disconnect();}
  finally{transmitting=false;}
}
function exchange(data){
  return new Promise((ok,fail)=>{
    if(waiter || !writer){fail(Error("Connexion Bluetooth indisponible."));return;}
    const write=writer;
    const timeout=setTimeout(()=>abort("Le panneau ne répond pas."),4000);
    function abort(s){if(waiter?.abort!==abort)return;clearTimeout(timeout);waiter=null;fail(Error(s));}
    waiter={abort,accept(reply){
      if(reply.length<5 || data[2]!==reply[2] || data[3]!==reply[3])return;
      if(reply[4]===0){abort("Envoi refusé.");return;}
      clearTimeout(timeout);waiter=null;ok(reply);
    }};
    (async()=>{
      for(let pos=0;pos<data.length;pos+=180){
        if(write!==writer)throw Error("Bluetooth déconnecté.");
        let chunk=data.slice(pos,pos+180);
        if(write.properties.writeWithoutResponse)await write.writeValueWithoutResponse(chunk);
        else await write.writeValueWithResponse(chunk);
      }
    })().catch(e=>abort(e.message));
  });
}
function disconnected(){
  connection++;writer=null;queued=null;waiter?.abort("Panneau déconnecté.");
  $("targets").disabled=false;
  $("device").textContent="Connecter";$("connect").classList.remove("on");
  if(!$("state").classList.contains("error"))note("Bluetooth déconnecté · Aperçu local");
}
$("connect").onclick=safe(async()=>{
  if(device?.gatt.connected){device.gatt.disconnect();return;}
  if(!navigator.bluetooth)throw Error("Utilise Chrome sur Windows, macOS ou Android, dans une page HTTPS.");
  $("connect").disabled=true;
  try{
    const wanted=known.find(p=>p.id===$("targets").value);
    device=await navigator.bluetooth.requestDevice({filters:wanted?[{name:wanted.name}]:[{namePrefix:"LED_BLE"},{namePrefix:"iPixel"}],optionalServices:[0x00fa]});
    if(wanted && wanted.id!==device.id)throw Error("Mauvais panneau. Vérifie la cible dans Mes panneaux.");
    device.addEventListener("gattserverdisconnected",disconnected,{once:true});
    const service=await(await device.gatt.connect()).getPrimaryService(0x00fa);
    const tx=await service.getCharacteristic(0xfa02);
    notify=await service.getCharacteristic(0xfa03);
    notify.addEventListener("characteristicvaluechanged",e=>{const v=e.target.value;waiter?.accept(new Uint8Array(v.buffer,v.byteOffset,v.byteLength));});
    await notify.startNotifications();writer=tx;
    const now=new Date(),reply=await exchange(new Uint8Array([8,0,1,128,now.getHours(),now.getMinutes(),now.getSeconds(),0]));
    if(reply[4]!==0x83)throw Error("Cette page nécessite le modèle iPixel 64 × 16 (83).");
    $("device").textContent="Déconnecter";$("connect").classList.add("on");
    $("targets").disabled=true;
    note((wanted?.alias||device.name)+" connecté · Sélectionne Envoyer ou Jouer.");
  }catch(e){device?.gatt.disconnect();disconnected();throw e;}
  finally{$("connect").disabled=false;}
});
function drawScore(connected){
  drawRows(game.rows());show(connected);
  $("score").textContent="Score "+game.score+(game.state==="won"?" · Gagné !":game.state==="lost"?" · Perdu":"");
  if(game.state!=="playing"){clearTimeout(timer);note("Partie terminée. Relance le jeu pour recommencer.");}
}
function move(dir){
  if(game?.state==="playing"){game.step(dir);drawScore(game.output);}
}
function pad(items){
  const area=document.querySelector(".keys");area.replaceChildren();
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
async function play(item,output){
  stop();const id=generation;
  if(output&&!writer)throw Error("Connecte le panneau, ou choisis Aperçu pour jouer sur cet appareil.");
  current=item;
  if(item.type==="demo"){
    const url="samples/"+item.name+".json";
    const p=Pixel.validate(await(await fetch(url)).json());
    if(id!==generation)return;
    item={type:"project",project:p};
  }
  const p=item.project;
  $("caption").textContent=String(p?.name||item.name||"Aperçu LED").slice(0,80);
  note(output?"Affichage sur le panneau":"Aperçu local · 64 × 16");
  if(p?.mode==="game"){
    $("pad").hidden=false;
    game=Pixel.game(p);game.output=output;pad(p.controls);drawScore(output);
    $("send").textContent="Jouer sur le panneau →";$("data").blur();
    timer=setTimeout(()=>repeat(id,()=>move("tick"),p.tickMs),p.tickMs);
  }else if(p){
    let n=0;
    repeat(id,()=>{const f=p.frames[n++%p.frames.length];drawRows(f.rows);show(output);return f.ms;});
  }else if(item.type==="image"){
    let n=0;
    const apply=()=>{const f=item.frames[n++%item.frames.length];ctx.putImageData(f.image,0,0);show(output);return f.ms;};
    if(item.frames.length>1)repeat(id,apply);else apply();
  }else{
    const msg=item.text.replace(/\s+/g," "),color=item.color||$("ink").value;
    ctx.font="bold 14px sans-serif";
    const w=Math.ceil(ctx.measureText(msg).width);
    if(w<=64){text(msg,color);show(output);}
    else{
      let x=0;
      repeat(id,()=>{
        ctx.fillStyle="#000";ctx.fillRect(0,0,64,16);ctx.textAlign="left";ctx.textBaseline="middle";ctx.fillStyle=color;
        ctx.fillText(msg,x,8);ctx.fillText(msg,x+w+14,8);x=x<=-w-14?0:x-1;show(output);
      },90);
    }
  }
}
async function load(file){
  if(!file)return;
  if(file.size>16000000)throw Error("Fichier trop grand (16 Mo maximum).");
  stop();
  if(/\.(json|txt)$/i.test(file.name)){const raw=await file.text();$("data").value=raw;tab("clip");return play(Pixel.parse(raw),false);}
  tab("pick");
  const frames=[];
  function grab(img,ms){
    const w=img.displayWidth||img.width,h=img.displayHeight||img.height,f=Math.min(64/w,16/h);
    ctx.fillStyle="black";ctx.fillRect(0,0,64,16);ctx.imageSmoothingEnabled=true;
    ctx.drawImage(img,(64-w*f)/2,(16-h*f)/2,w*f,h*f);
    frames.push({image:ctx.getImageData(0,0,64,16),ms});img.close();
  }
  if(/\.gif$/i.test(file.name)){
    if(!window.ImageDecoder)throw Error("Le décodage GIF demande une version récente de Chrome ou Edge.");
    const decoder=new ImageDecoder({data:await file.arrayBuffer(),type:"image/gif"});
    try{
      await decoder.tracks.ready;
      const total=decoder.tracks.selectedTrack.frameCount;
      if(total<1||total>600)throw Error("GIF de 1 à 600 images attendu.");
      for(let i=0;i<total;i++){const {image}=await decoder.decode({frameIndex:i});grab(image,Math.max(25,image.duration/1000||100));}
    }finally{decoder.close();}
  }else grab(await createImageBitmap(file),100);
  await play({type:"image",frames,name:file.name},false);
}
for(const id of ["games","pick","clip"])$(id).onclick=()=>tab(id);
$("file").onchange=safe(e=>load(e.target.files[0]));
$("loadGame").onclick=()=>$("file").click();
document.ondragover=e=>e.preventDefault();
document.ondrop=safe(e=>{e.preventDefault();return load(e.dataTransfer.files[0])});
$("stop").onclick=()=>{stop();note("Lecture arrêtée · Dernière image conservée.");};
$("paste").onclick=safe(async()=>{$("data").value=await navigator.clipboard.readText();await play(Pixel.parse($("data").value),false);});
for(const name of ["maze","rain"])$(name).onclick=safe(()=>play({type:"demo",name},false));
function start(output){
  if(activeTab==="clip")return play(Pixel.parse($("data").value),output);
  if(activeTab==="games"&&current?.type!=="demo")return play({type:"demo",name:"maze"},output);
  if(!current)throw Error("Choisis un fichier.");
  return play(current,output);
}
$("preview").onclick=safe(()=>start(false));$("send").onclick=safe(()=>start(true));
const base="Réponds uniquement par un bloc de code JSON valide pour iPixel, avec ipixel:1 à la racine. Aucune instruction JavaScript. ";
const format=" Chaque image est {ms:150,rows:[...]}, avec exactement 16 lignes de 64 caractères. Vérifie les longueurs avant de répondre. Symboles . noir, @ turquoise, # bleu, * jaune, ! rouge, a blanc, b orange, c violet, d cyan, e vert, f rose, g marron, h bleu foncé, i vert foncé, j gris, k gris clair. ";
const gameSpec='Écris {"ipixel":1,"mode":"game","name":"Jeu","tickMs":300,"frames":[...],"blocks":[{"when":"left","do":"left"}],"controls":[{"dir":"left","label":"Gauche","key":"q","color":"#205090"}]}. Un seul plateau, un seul @ joueur, # mur, * étoile, ! piège. Les blocs sont évalués dans l’ordre à chaque touche ou tick. Valeurs when: left,right,up,down,tick,star,danger,empty. Valeurs do: left,right,up,down,fall,collect,score,win,lose,reset. Ajoute les déplacements, puis les collisions star→collect, danger→lose et empty→win. Boutons controls pour les directions utilisées, avec label, key et color. ';
const animSpec='Écris {"ipixel":1,"name":"Mon animation","mode":"animation","frames":[...]}. Propose 3 à 5 images.';
for(const id of ["copyAnim","copyGame"])$(id).onclick=safe(async()=>{
  await navigator.clipboard.writeText(base+(id==="copyGame"?gameSpec:animSpec)+format+"Mon idée : ");
  note("Consigne copiée. Colle-la dans ChatGPT et ajoute ton idée.");
});
function receive(raw,auto){
  const item=Pixel.parse(raw,auto);
  tab("clip");$("data").value=raw;
  return play(item,auto&&!!writer);
}
if(extension){
  $("autoHelp").hidden=false;
  chrome.runtime.onMessage.addListener((msg,sender,reply)=>{
    if(sender.id!==chrome.runtime.id || msg.target!=="receiver")return;
    if(msg.command==="status")$("autoInfo").textContent=msg.info;
    if(msg.raw)safe(()=>receive(msg.raw,msg.auto))();
    reply({ok:true});
  });
  $("autoStop").onclick=()=>{stop();chrome.runtime.sendMessage({command:"off"});};
  chrome.runtime.sendMessage({command:"ready"});
}
const query=new URLSearchParams(location.hash.slice(1));
if(query.has("text")){
  $("data").value=query.get("text").slice(0,120);
  if(/^[0-9a-f]{6}$/i.test(query.get("color")))$("ink").value="#"+query.get("color");
  safe(()=>start(false))();
}else if(["maze","rain"].includes(query.get("game"))){tab("games");$(query.get("game")).click();}
else{
  ctx.fillStyle="black";ctx.fillRect(0,0,64,16);
  const grad=ctx.createLinearGradient(9,0,55,0);
  ["#59edff","#61f3ab","#f7df51","#ff745f","#fe569a"].forEach((c,i)=>grad.addColorStop(i/4,c));
  ctx.font="900 14px sans-serif";ctx.fillStyle=grad;ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText("iPixel",32,8,43);
  for(let i=0;i<3;i++){ctx.fillRect(4+i*3,5-i,2,6+i*2);ctx.fillRect(58-i*3,5-i,2,6+i*2);}
  paint();
}
