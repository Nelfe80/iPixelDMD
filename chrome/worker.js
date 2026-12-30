"use strict";
importScripts("pixel.js");
const session=chrome.storage.session;
const patterns=["https://chatgpt.com/*","https://www.chatgpt.com/*"];
const url=chrome.runtime.getURL("index.html");
const enabledOn=tab=>tab?.url && /^https:\/\/(www\.)?chatgpt\.com\//.test(tab.url);
chrome.runtime.onInstalled.addListener(()=>{
  chrome.contextMenus.removeAll(()=>{
    chrome.contextMenus.create({id:"send",title:"Envoyer la sélection à iPixel",contexts:["selection"],documentUrlPatterns:patterns});
    chrome.contextMenus.create({id:"auto",title:"iPixel · Activer Auto pour ce chat (30 min)",contexts:["action","page","selection"],documentUrlPatterns:patterns});
    chrome.contextMenus.create({id:"off",title:"iPixel · Désactiver Auto",contexts:["action","page","selection"]});
  });
});
async function receiver(focus=true,raw=null){
  const {tabId}=await session.get("tabId");
  const tab=tabId?await chrome.tabs.get(tabId).catch(()=>null):null;
  if(tab && (!tab.url || tab.url===url)){
    try{
      if(raw)await chrome.runtime.sendMessage({target:"receiver",raw,auto:false});
      if(focus)await chrome.tabs.update(tabId,{active:true});
      return;
    }catch{}
  }
  if(raw)await session.set({pending:raw});
  const page=await chrome.tabs.create({url,active:focus});
  await session.set({tabId:page.id});
}
async function status(info){
  await session.set({info});
  await chrome.runtime.sendMessage({target:"receiver",command:"status",info}).catch(()=>{});
}
async function off(){
  const {source}=await session.get("source");
  await session.remove(["source","expires"]);
  if(source){
    await chrome.scripting.executeScript({target:{tabId:source},func:()=>globalThis.stopIPixel?.()}).catch(()=>{});
  }
  await chrome.action.setBadgeText({text:""});
  await status("Auto désactivé. Active-le depuis le menu contextuel dans la page ChatGPT.");
}
function observe(until){
  globalThis.stopIPixel?.();
  let original=location.pathname;
  const selector='[data-message-author-role="assistant"]';
  const known=new WeakSet(document.querySelectorAll(selector));
  const seen=new Set([...document.querySelectorAll(selector)].map(n=>n.getAttribute("data-message-id")).filter(Boolean));
  const handled=new WeakSet();
  let changed=0,previous="",lastRaw="",detached=false;
  const interval=setInterval(()=>{
    if(detached)return;
    if(original==="/" && location.pathname.startsWith("/c/"))original=location.pathname;
    if(Date.now()>until || original!==location.pathname){
      globalThis.stopIPixel();
      chrome.runtime.sendMessage({command:"expire"}).catch(()=>{});
      return;
    }
    const node=[...document.querySelectorAll(selector)].at(-1);
    const id=node?.getAttribute("data-message-id");
    if(!node || known.has(node) || (id && seen.has(id)) || handled.has(node))return;
    const blocks=[...node.querySelectorAll("pre code")];
    const raw=blocks.length?blocks.at(-1).textContent.trim():node.innerText.trim();
    if(raw.length>150000 || !raw.startsWith("{") || !raw.endsWith("}"))return;
    if(raw!==previous){previous=raw;changed=Date.now();return;}
    if(Date.now()-changed<1200 || raw===lastRaw)return;
    try{
      if(JSON.parse(raw).ipixel!==1)return;
      handled.add(node);if(id)seen.add(id);lastRaw=raw;
      chrome.runtime.sendMessage({command:"push",raw}).catch(()=>globalThis.stopIPixel());
    }catch{}
  },500);
  globalThis.stopIPixel=()=>{detached=true;clearInterval(interval);};
}
chrome.action.onClicked.addListener(()=>receiver());
chrome.contextMenus.onClicked.addListener(async(info,tab)=>{
  if(info.menuItemId==="off")return off();
  if(!enabledOn(tab))return;
  if(info.menuItemId==="send"){
    const raw=info.selectionText?.trim();
    if(raw && raw.length<=150000)await receiver(true,raw);
    return;
  }
  if(info.menuItemId!=="auto")return;
  await off();
  const expires=Date.now()+1800000;
  try{
    await session.set({source:tab.id,expires});
    await chrome.scripting.executeScript({target:{tabId:tab.id},func:observe,args:[expires]});
    await chrome.action.setBadgeBackgroundColor({color:"#146342"});
    await chrome.action.setBadgeText({text:"AUTO"});
    await receiver(true);
    await status("Auto actif pour l’onglet ChatGPT choisi jusqu’à "+new Date(expires).toLocaleTimeString()+". Connecte le panneau et laisse cet onglet ouvert.");
  }catch{await off();}
});
chrome.runtime.onMessage.addListener((msg,sender,answer)=>{
  if(sender.id!==chrome.runtime.id || !sender.tab || msg.target==="receiver")return;
  (async()=>{
    const s=await session.get(null);
    if(sender.url===url){
      if(msg.command==="ready"){
        await session.set({tabId:sender.tab.id});
        if(s.pending){
          await session.remove("pending");
          await chrome.runtime.sendMessage({target:"receiver",raw:s.pending,auto:false});
        }
        if(s.expires && Date.now()>s.expires)await off();else if(s.info)await status(s.info);
      }
      if(msg.command==="off")await off();
    }else if(sender.tab.id===s.source && /^https:\/\/(www\.)?chatgpt\.com\//.test(sender.url||"")){
      if(msg.command==="expire" || Date.now()>s.expires)return off();
      if(msg.command==="push" && typeof msg.raw==="string" && msg.raw.length<=150000){
        const command=Pixel.parse(msg.raw,true);
        await chrome.runtime.sendMessage({target:"receiver",raw:msg.raw,auto:true});
        if(command.project?.mode==="game" || ["maze","rain"].includes(command.name))
          await chrome.tabs.update(s.tabId,{active:true});
      }
    }
  })().then(()=>answer(true)).catch(()=>answer(false));
  return true;
});
chrome.tabs.onRemoved.addListener(async id=>{
  const s=await session.get(["source","tabId"]);
  if(id===s.source || id===s.tabId)await off();
  if(id===s.tabId)await session.remove(["tabId","pending"]);
});
chrome.tabs.onUpdated.addListener(async(id,change)=>{
  if(change.status==="loading" && (await session.get("source")).source===id)await off();
});
