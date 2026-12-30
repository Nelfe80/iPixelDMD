"use strict";
const assert=require("node:assert/strict");
const Arcade=require("../docs/arcade.js");
const Pixel=require("../docs/pixel.js");
const distinct=new Set();
function check(rows){
  assert.equal(rows.length,16);
  for(const s of rows)assert.ok(s.length===64&&[...s].every(c=>Pixel.symbols.includes(c)));
}
function court(id){
  const g=Arcade.create(id);
  let min=16,max=0;
  for(let t=0;t<2300;t++){
    const r=g.rows();check(r);
    const player=r.findIndex(row=>row.startsWith("@@"));
    assert.equal(r.filter(row=>row.startsWith("@@")).length,6);
    if(id==="pixong")assert.equal(r.filter(row=>row.endsWith("ff")).length,6);
    const y=r.findIndex(row=>row.includes("a")),x=r[y].indexOf("a");
    assert.equal(r.join("").split("a").length,5);
    assert.ok(x>=2&&x<=(id==="pixong"?60:62));
    assert.ok(r[y].slice(x,x+2)==="aa"&&r[y+1].slice(x,x+2)==="aa");
    min=Math.min(min,y);max=Math.max(max,y);
    const delta=y-player-2;
    g.step(delta<0?4:delta>0?8:0);
    if(g.state!=="playing")break;
  }
  assert.deepEqual([min,max],[0,14]);
  assert.ok(g.stage>1&&g.ticks===2300);
  console.log(id,g.ticks,g.score,g.stage,g.lives,min,max);
}
for(const info of Arcade.entries){
  const g=Arcade.create(info.id);
  const rows=g.rows();check(rows);distinct.add(rows.join(""));
  for(const v of Object.values(info.colors))assert.match(v,/^[0-9a-f]{6}$/i);
  if(info.id==="pixout")for(const c of "dcb")assert.equal(rows.join("").split(c).length-1,5*4*2);
  const idle=Arcade.create(info.id);
  for(let n=0;n<5000&&idle.state==="playing";n++)idle.step(0);
  assert.equal(idle.state,"lost",info.name);
  check(idle.rows());
  for(let n=0;n<Math.ceil(2500/info.ms);n++)idle.step(0);
  assert.deepEqual([idle.run,idle.lives,idle.score,idle.state],[2,3,0,"playing"]);
  assert.deepEqual(idle.rows(),rows);
  idle.step(0);assert.equal(idle.ticks,1);
  if(info.id==="pixong"||info.id==="pixout"){court(info.id);continue;}
  for(let t=0;t<1200&&g.state==="playing";t++){
    let mask=t%32;
    if(info.id==="invaders")mask=16+(t%26<13?8:4);
    if(info.id==="pixman")mask=rails(g.rows());
    g.step(mask);
    if(t%10===0)check(g.rows());
  }
  assert.ok(g.score>0,info.name);
  if(info.id!=="pixade")assert.ok(g.stage>1,info.name);
  console.log(info.id,g.ticks,g.score,g.stage,g.lives);
}
function rails(rows){
  const x=i=>2+4*(i%16),y=i=>2+4*Math.floor(i/16);
  const cell=i=>rows[y(i)][x(i)];
  let p=Array.from({length:64},(_,i)=>i).find(i=>cell(i)==="a");
  if(p===undefined)return 0;
  const q=[p],first={[p]:0};
  for(let i=0;i<q.length;i++){
    const n=q[i];
    if(cell(n)==="d"||cell(n)==="f")return first[n];
    for(const [delta,dir] of [[-1,1],[1,2],[-16,4],[16,8]]){
      const b=n+delta;
      if(b<0||b>63||b in first||Math.abs(x(n)-x(b))>4)continue;
      if(rows[(y(n)+y(b))/2][(x(n)+x(b))/2]!=="h"||cell(b)==="!")continue;
      first[b]=first[n]||dir;q.push(b);
    }
  }
  return 0;
}
assert.equal(distinct.size,Arcade.entries.length);
