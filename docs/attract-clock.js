"use strict";
// Tick the tour independently of canvas painting. Keep only one message in
// flight. A delayed or suspended page advances at most two seconds at a time.
let interval=0,last=0,waiting=false;
function pulse(){
  const now=performance.now(),ticks=Math.floor((now-last)/interval);
  if(!waiting)last+=ticks*interval;
  setTimeout(pulse,waiting?interval:Math.ceil(interval-(now-last)));
  if(waiting||ticks<1)return;
  waiting=true;
  postMessage(Math.min(ticks,Math.ceil(2000/interval)));
}
onmessage=({data})=>{
  if(data==="ack"){waiting=false;return;}
  if(interval||!Number.isInteger(data)||data<20||data>1000)return;
  interval=data;last=performance.now();
  setTimeout(pulse,interval);
};
