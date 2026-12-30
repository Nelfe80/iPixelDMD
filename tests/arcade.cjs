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
  const walls=info.id==="pixman"?rows.map(row=>[...row].map(c=>"hj".includes(c))):null;
  for(const v of Object.values(info.colors))assert.match(v,/^[0-9a-f]{6}$/i);
  if(info.id==="pixout")for(const [y,row] of rows.entries()){
    const layer=y%5?"dd.cc.bb":"........";
    assert.equal(row.slice(56),layer);
    assert.doesNotMatch(row.slice(0,56),/[dcb]/);
  }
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
    if(info.id==="pixman"){
      const frame=g.rows(),at=pilot(frame);
      if(g.stage===1&&at){
        for(let y=at.y-1;y<=at.y+1;y++)for(let x=at.x-1;x<=at.x+1;x++)
          assert.equal(walls[y][x],false,"Pilot crosses a wall");
      }
      mask=throughMaze(frame);
    }
    if(info.id==="lunar")mask=approach(t);
    g.step(mask);
    if(t%10===0)check(g.rows());
  }
  assert.ok(g.score>0,info.name);
  if(info.id!=="pixade")assert.ok(g.stage>1,info.name);
  console.log(info.id,g.ticks,g.score,g.stage,g.lives);
}
function pilot(rows){
  const y=rows.findIndex(row=>row.includes("a"));
  if(y===-1)return null;
  const x=rows[y].indexOf("a");
  return {x,y,shape:rows.slice(y-1,y+2).map(row=>row.slice(x-1,x+2))};
}
function testTurns(){
  const g=Arcade.create("pixman");
  const frame=()=>pilot(g.rows());
  const advance=(...keys)=>keys.forEach(key=>g.step(key));
  advance(2,0);
  assert.deepEqual(frame(),{x:10,y:7,shape:["**.",".a*","**."]});
  advance(4,0,0,0);
  assert.equal(frame().x,14);
  assert.equal(frame().y,7);
  advance(0);
  assert.deepEqual(frame(),{x:14,y:6,shape:[".*.","*a*","*.*"]});
  advance(0,0,0,0,0,0);
  assert.equal(frame().y,2); // stopped at the wall, still facing up
  advance(8);
  assert.deepEqual(frame(),{x:14,y:3,shape:["*.*","*a*",".*."]});
  advance(1,0,0,0,0);
  assert.deepEqual(frame(),{x:13,y:7,shape:[".**","*a.",".**"]});
  advance(2,0);
  assert.equal(frame().x,15); // immediate U-turn
  const another=Arcade.create("pixman");
  for(const key of [2,0,4,0,8,0,0])another.step(key);
  assert.equal(pilot(another.rows()).y,8); // last request takes priority
}
function testPen(){
  const g=Arcade.create("pixman");
  const until=t=>{while(g.ticks<t)g.step(0);};
  const hatch=()=>g.rows()[4].slice(31,34);
  assert.equal(hatch(),"ccc");
  assert.deepEqual([26,30,34,38].map(x=>g.rows()[9][x]),["!","b","f","@"]);
  until(16);
  assert.equal(hatch(),".!.");
  until(18);
  assert.equal(g.rows()[2][32],"!");
  assert.equal(hatch(),"ccc");
  assert.deepEqual([30,34,38].map(x=>g.rows()[9][x]),["b","f","@"]);

  const chase=Arcade.create("pixman");
  // Grab the top-left battery. Try to enter the hatch from above.
  const walk=t=>{while(chase.ticks<t)chase.step(0);};
  chase.step(1);walk(6);chase.step(4);walk(11);chase.step(2);walk(41);
  assert.equal(pilot(chase.rows()).x,32);
  chase.step(8);
  assert.deepEqual(pilot(chase.rows()),{x:33,y:2,shape:["**.",".a*","**."]});
  const score=chase.score;
  walk(47);
  assert.equal(chase.score,score+75);
  assert.ok(chase.rows()[2].includes("k.k"));
  walk(51);
  assert.equal(chase.rows()[4].slice(31,34),"k.k");
  walk(62);
  assert.equal(chase.rows()[9][26],"!");
  walk(86);
  assert.equal(chase.rows()[9][26],"!");
  walk(88);
  assert.equal(chase.rows()[9][26],".");
  assert.equal(chase.lives,3);
}
function testBunkers(){
  for(const row of [3,4,5,10,11,12]){
    const g=Arcade.create("invaders");
    for(let i=0;i<Math.abs(row-7);i++)g.step(row<7?4:8);
    const top=row<7?3:10;
    const pixels=()=>g.rows().slice(top,top+3).join("").split("e").length-1;
    assert.equal(pixels(),5);
    for(const count of [4,3,0]){
      g.step(16);
      for(let t=0;t<3;t++)g.step(0);
      assert.equal(pixels(),count);
      assert.ok(!g.rows()[row].includes("*"));
      assert.equal(g.score,0);
    }
    g.step(16);
    for(let t=0;t<4;t++)g.step(0);
    assert.equal(g.rows()[row].slice(14,16),"**");
    assert.equal(g.rows().join("").split("e").length-1,5);
  }
  // With the initial fleet, the first incoming bolt reaches the lower
  // edge of the top bunker. It must not pass through to the ship.
  const g=Arcade.create("invaders");
  for(let t=0;t<41;t++)g.step(t<2?4:0);
  assert.equal(g.rows()[5].slice(12,16),"ee!!");
  g.step(0);
  assert.equal(g.rows()[5].slice(12,16),".e..");
  for(let t=0;t<12;t++)g.step(0);
  assert.equal(g.lives,3);
}
function testLander(){
  const a=Arcade.create("lunar"),b=Arcade.create("lunar");
  const nose=g=>g.rows().find(r=>r.includes("a")).indexOf("a");
  for(let n=0;n<8;n++){a.step(n<2?1:0);b.step(n<2?2:0);}
  assert.match(a.detail,/30° L/);assert.match(b.detail,/30° R/);
  assert.ok(nose(a)<nose(b));
  a.step(8);b.step(8);
  assert.deepEqual(a.rows(),b.rows()); // rotating alone adds no sideways acceleration
  for(let n=0;n<12;n++){a.step(1);b.step(2);}
  assert.match(a.detail,/60° L/);assert.match(b.detail,/60° R/);
  for(let n=0;n<7;n++){a.step(4);b.step(4);}
  a.step(8);b.step(8);
  assert.ok(nose(b)-nose(a)>=2);
  assert.ok(a.rows()[14].includes("eeeeeeeeeeeee"));
  const level=Arcade.create("lunar"),tilted=Arcade.create("lunar");
  for(let t=0;t<104;t++){
    level.step(approach(t));
    tilted.step(t===99?1:approach(t));
  }
  assert.equal(level.detail,"Touchdown!");
  assert.equal(level.lives,3);
  assert.equal(tilted.lives,2); // same speed and position, tilted at contact
  assert.equal(tilted.score,0);
}
function approach(t){
  if(t===17||t===18)return 1;
  if(t===25)return 8;
  return (t>=19&&t<25)||(t>=35&&t<41)||(t>=60&&t<62)||(t>=85&&t<90)?4:0;
}
// Drive using only the visible 3 × 3 clearance, not the game's internal map.
function throughMaze(rows){
  const player=pilot(rows);
  if(!player)return 0;
  const {x,y}=player;
  if(rows[0].includes("i")||![2,7,13].includes(y)||(![2,8,14,20,26,32,38,44,50,56,61].includes(x)))return 0;
  const screen=rows.join(""),p=y*64+x,q=[p],first={[p]:0};
  for(let i=0;i<q.length;i++){
    const n=q[i];
    if(screen[n]==="d"||screen[n]==="f")return first[n];
    for(const [delta,dir] of [[-1,1],[1,2],[-64,4],[64,8]]){
      const b=n+delta;
      if(b in first||b<128||b>=896||b%64<2||b%64>61)continue;
      if([-65,-64,-63,-1,0,1,63,64,65].some(o=>"hj!".includes(screen[b+o])))continue;
      first[b]=first[n]||dir;q.push(b);
    }
  }
  return 0;
}
testTurns();
testPen();
testBunkers();
testLander();
assert.equal(distinct.size,Arcade.entries.length);
