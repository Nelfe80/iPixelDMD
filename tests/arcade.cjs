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
  let min=16,max=0,prevX=31,prevY=7,peak=0;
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
    let aim=y;
    if(id==="pixong"){
      const speed=Number(g.detail.match(/Speed (\d+)%/)[1]);
      assert.ok(speed>=100&&speed<=220);
      peak=Math.max(peak,speed);
      // Aim ahead on fast returns, using just the last two frames.
      if(x<prevX&&x<18){
        aim+=Math.min(3,(x-2)/(prevX-x))*(y-prevY);
        if(aim<0||aim>14)aim=aim<0?-aim:28-aim;
      }
      prevX=x;prevY=y;
    }
    const delta=aim-player-2;
    g.step(delta<0?4:delta>0?8:0);
    if(g.state!=="playing")break;
  }
  assert.deepEqual([min,max],[0,14]);
  assert.ok(g.stage>1&&g.ticks===2300);
  if(id==="pixong")assert.equal(peak,220);
  console.log(id,g.ticks,g.score,g.stage,g.lives,min,max);
}
for(const info of Arcade.entries){
  const g=Arcade.create(info.id);
  const rows=g.rows();check(rows);distinct.add(rows.join(""));
  const walls=info.id==="pixman"?rows.map(row=>[...row].map(c=>"hj".includes(c))):null;
  for(const v of Object.values(info.colors))assert.match(v,/^[0-9a-f]{6}$/i);
  if(info.id==="pixout")assert.equal(g.detail,"Bricks 27 / 27 · Combo 0");
  if(info.id==="pixout")for(const [y,row] of rows.entries()){
    const layer=y%5?"jj.kk.gg.hh.ii.cc.dd.ff.bb":".".repeat(26);
    assert.equal(row.slice(38),layer);
    assert.doesNotMatch(row.slice(0,38),/[jkghicdfb]/);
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
    if(["speed","night","pixtris","pixtrack","pixtcha","seapix"].includes(info.id))mask=g.demoInput();
    if(info.id==="invaders")mask=16+(t%26<13?8:4);
    if(info.id==="pixman"){
      const frame=g.rows(),at=pilot(frame);
      if(g.stage===1&&at){
        for(let y=at.y-1;y<=at.y+1;y++)for(let x=at.x-1;x<=at.x+1;x++)
          assert.equal(walls[y][(x+64)%64],false,"Pilot crosses a wall");
      }
      mask=throughMaze(frame);
    }
    if(info.id==="lunar")mask=approach(t);
    if(info.id==="pixix")mask=t<15?4:t<31?2:t<46?8:0;
    if(info.id==="pixile")mask=defend(g.rows(),t);
    if(info.id==="pixfight")mask=16;
    if(info.id==="pixcus"){
      const frame=g.rows(),x=frame.find(row=>row.includes("a"))?.indexOf("a");
      const tip=frame[13].indexOf("@");
      mask=x<tip?1:x>tip?2:0;
    }
    if(info.id==="pixramble")mask=16|Arcade.buttons.bomb;
    if(info.id==="pixotron")mask=(t%13<6?4:8)|(t%17<8?32:64);
    g.step(mask);
    if(t%10===0)check(g.rows());
  }
  assert.ok(g.score>0,info.name);
  if(info.id!=="pixade")assert.ok(g.stage>1,info.name);
  console.log(info.id,g.ticks,g.score,g.stage,g.lives);
}
// The hairline stays on the firing column, including at the limits of travel.
// A held key must not drain the rack or change the bearing of a fired torpedo.
{
  const g=Arcade.create("seapix"),deck=Arcade.cabinet(g);
  assert.equal(g.info.colors["!"],"ff2727");
  function sight(rows,x){
    const widths=[1,3,1,1,5,1,1,9,1,1,5,1,1,3,1,0];
    for(const [y,width] of widths.entries()){
      const radius=y<11?4:2; // The readout shares the bottom rows.
      for(let dx=-radius;dx<=radius;dx++)
        assert.equal(rows[y][x+dx]==="!",Math.abs(dx)<width/2);
    }
  }
  function ready(rows,left,ammo){
    assert.equal(rows[11].slice(left,left+19),"!!..!!!..!..!!..!.!");
    for(const y of [12,13,14])
      assert.equal(rows[y].slice(left+21,left+28),Array(ammo).fill("!").join(".").padEnd(7,"."));
  }
  sight(g.rows(),32);ready(g.rows(),1,4);
  deck.capture(3);g.step(16);g.step(2|16);g.step(2|16);
  const moved=deck.capture(3);
  assert.equal(moved.rows[11][32],"a");assert.equal(moved.rows[11][35],"!");
  assert.ok(!moved.tail.some((code,i)=>i%3===1&&code===33));
  assert.equal(g.detail,"READY 3 / 4");
  for(const [key,column] of [[1,4],[2,59]]){
    for(let i=0;i<42;i++)g.step(key);
    sight(g.rows(),column);ready(g.rows(),key===1?35:1,3);
  }
  const rack=Arcade.create("seapix");
  for(let left=3;left>0;left--){
    rack.step(16);ready(rack.rows(),1,left);rack.step(0);
  }
  rack.step(16);
  assert.equal(rack.detail,"RELOAD 2.2 s");
  assert.equal(rack.rows().join("").split("a").length-1,8);
  assert.equal(rack.rows()[15].slice(26,29),"bbb");
  for(let i=0;i<21;i++){
    rack.step(i%2?16:0);assert.notEqual(rack.cue,"torpedo");
    assert.equal(rack.rows()[11].slice(1,24),"!!..!!!.!...!!!..!..!!.");
  }
  assert.equal(rack.rows()[15].slice(26,29),"!!!");
  assert.equal(rack.detail,"RELOAD 0.1 s");rack.step(0);
  assert.equal(rack.detail,"READY 4 / 4");assert.equal(rack.cue,"tick");
  ready(rack.rows(),1,4);
  rack.step(16);assert.equal(rack.cue,"torpedo");
  const pass=Arcade.create("seapix"),bonus=Arcade.create("seapix");
  let first=0,second=0;
  for(let t=1;t<=220;t++){
    // Lead one slow ship to keep the run alive through both bonus passes.
    pass.step(t<=7?1:t===12?16:0);
    if(t===21)assert.equal(pass.score,100);
    if(t<=92)bonus.step(t===74?16:0);
    const row=pass.rows()[1];
    if(pass.detail.startsWith("Speedboat")&&!first){first=t;assert.equal(row[63],"k");}
    if(t===first+4&&first)assert.equal(row.indexOf("k"),55);
    if(t===105){assert.ok(!row.includes("k"));assert.equal(pass.lives,2);}
    if(t>105&&pass.detail.startsWith("Speedboat")){second=t;assert.equal(row[0],"k");break;}
  }
  assert.equal(first,70);assert.ok(second-first>=95&&second-first<=135);
  assert.equal(bonus.score,300);assert.ok(!bonus.rows()[1].includes("k"));
}
{
  const g=Arcade.create("pixotron");
  for(let i=0;i<25;i++){
    g.step([0,2,1,16,32|64][i%5]);
    assert.equal(g.cue,"");assert.equal(g.score,0);
  }
  g.step(1|64);assert.equal(g.cue,"fire");
  assert.equal(g.rows()[8][33],"e");
  for(let t=0;t<12;t++){g.step(0);assert.notEqual(g.cue,"fire");}
  g.step(128|32);assert.equal(g.cue,"fire");
}
// Drive the same opening with five different human input traces. The truck
// arrives first, leaving a gap to pass the slower car and return to the right.
{
  function drive(keys,n=44,id="speed"){
    const g=Arcade.create(id);
    for(let t=0;t<n;t++)g.step(keys(t));
    return g;
  }
  const correct=drive(t=>t<15?0:t<30?1:2),early=drive(()=>1,15);
  const late=drive(()=>0,31),brake=drive(()=>8,31),gas=drive(()=>4,20);
  assert.equal(early.lives,2);assert.equal(late.lives,2);assert.equal(gas.lives,2);
  assert.equal(brake.lives,3);assert.equal(correct.lives,3);
  assert.match(correct.detail,/Passed 1$/);assert.match(late.detail,/Passed 0$/);
  assert.equal(correct.score,Math.floor(44*.08*51)+100);
  assert.doesNotMatch(correct.rows().join(""),/[@e]/); // first person, no pickups
  assert.ok(early.rows().join("").includes("b"));
  // Far posts already show a right bend. A straight steering wheel misses
  // it, a pulsed right turn clears it, and braking delays the entry.
  const posts=Arcade.create("night").rows();
  const far=posts.find(row=>row.includes("j"));
  assert.ok(far.indexOf("j")+far.lastIndexOf("j")>64);
  const bend=drive(t=>t>=10&&t<34&&t%2?2:0,45,"night");
  assert.equal(bend.lives,3);assert.match(bend.detail,/Bends 1/);
  assert.equal(drive(()=>0,34,"night").lives,2);
  assert.equal(drive(()=>4,21,"night").lives,2);
  assert.equal(drive(()=>8,45,"night").lives,3);
  assert.equal(drive(()=>1,10,"night").lives,2);
}
// The active shape rotates once on press, falls along the panel and locks
// on a hard drop. No held input may automatically drop the next shape.
{
  const g=Arcade.create("pixtris"),board=()=>g.rows().slice(1,15).map(row=>row.slice(11,53)).join("");
  const first=board();g.step(16);const rotated=board();assert.notEqual(rotated,first);
  assert.equal(rotated.split("b").length-1,12); // three red-orange blocks
  g.step(16);assert.equal(board(),rotated);
  g.step(1);assert.equal(board(),first);
  g.step(4);assert.notEqual(board(),first);g.step(2);g.step(2);
  assert.equal(g.score,0);assert.match(g.detail,/Pieces 1/);
  const pieces=()=>board().replace(/[.j]/g,"").length/4;
  assert.equal(pieces(),6);
  assert.equal(board().split("b").length-1,12); // all four LEDs stay lit after locking
  assert.equal(board().split("e").length-1,12);
  const bot=Arcade.create("pixtris");
  const opening=["X./XX","XXX","XX","XXXXX","XX/X./XX","X./XX","X../XX./.XX","XXX","XX","XXXXX"];
  const inks="begdfbcegd";
  assert.equal(new Set([...inks].map(c=>bot.info.colors[c])).size,6);
  const cells=(r,col,top,width,height,ink)=>{
    const rows=Array.from({length:height},(_,j)=>Array.from({length:width},(_,i)=>
      r[top+2*j][col+2*i]===ink?"X":".").join("")).filter(row=>row.includes("X"));
    const left=Math.min(...rows.map(s=>s.indexOf("X"))),end=Math.max(...rows.map(s=>s.lastIndexOf("X")));
    return rows.map(s=>s.slice(left,end+1)).join("/");
  };
  assert.equal(bot.info.colors.e,"6dff8f");
  let seen=0;
  for(let i=0;i<125;i++){
    const count=Number(/Pieces (\d+)/.exec(bot.detail)[1]);
    const r=bot.rows();
    // Both moving and stacked blocks stay solid, including after column clears.
    for(let y=1;y<15;y+=2)for(let x=11;x<53;x+=2){
      const ink=r[y][x];
      if(ink!==".")assert.equal(r[y].slice(x,x+2)+r[y+1].slice(x,x+2),ink.repeat(4));
    }
    if(count===seen&&seen<opening.length){
      assert.equal(cells(r,11,1,5,7,inks[seen]),opening[seen]);
      const index=(seen+1)%opening.length,next=opening[index].split("/");
      assert.equal(cells(r,5-next[0].length,5-next.length,next[0].length,next.length,inks[index]),next.join("/"));
      // The first clear shifts the surviving elbow cell one column to the right.
      if(seen===2)assert.equal(r[1].slice(49,53),"bbbb");
      if(seen===3)assert.equal(r[1].slice(49,53),"..bb");
      seen++;
    }
    bot.step(bot.demoInput());
  }
  assert.equal(seen,10);assert.ok(bot.stage>1);assert.match(bot.detail,/Columns [5-9]/);
  assert.equal(bot.lives,3);
}
// Check all 64 physical junctions every time the doors settle.
{
  const g=Arcade.create("pixtcha");
  let layout="",changes=0;
  for(let i=0;i<480;i++){
    if(i%16===2){
      const r=g.rows(),seen=new Set([0]),net=[];
      for(const a of seen){
        const x=1+(a%16)*4,y=1+Math.floor(a/16)*4;
        for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
          const X=x+dx*4,Y=y+dy*4;
          if(X<0||X>=64||Y<0||Y>=15)continue;
          const gate=r[y+2*dy][x+2*dx];
          if(gate==="i")net.push([x,y,dx,dy]);
          else seen.add(a+dx+16*dy);
        }
      }
      assert.equal(seen.size,64);
      if(layout!==String(net))changes++;
      layout=String(net);
    }
    g.step(g.demoInput());
  }
  assert.ok(changes>20&&g.score>=200&&g.stage>1);
}
// Speed without steering cannot complete a lap or farm points at the rail.
// Steering and timely braking under the same rules earn clean laps.
{
  const still=Arcade.create("pixtrack"),lap=Arcade.create("pixtrack"),brake=Arcade.create("pixtrack");
  let brakes=0;
  for(let i=0;i<290;i++){
    const key=lap.demoInput();if(key&8)brakes++;
    lap.step(key);still.step(0);brake.step(16);
    if(i===20)assert.ok(brake.score<still.score);
  }
  assert.ok(brakes>0);assert.equal(lap.lives,3);assert.ok(lap.stage>=2);
  assert.equal(still.stage,1);assert.ok(still.score<100);assert.equal(brake.stage,1);
  for(let i=0;i<10;i++)still.step(0);
  assert.equal(still.lives,2);
}
{
  const game=()=>Arcade.create("pixwar");
  const radar=g=>g.rows().slice(1,15).map(row=>row.slice(1,15)).join("");
  const g=game(),map=radar(g);
  for(let i=0;i<196;i++){
    if(i<14||i>=182||i%14===0||i%14===13)assert.equal(map[i],"h");
  }
  const reached=new Set([map.indexOf("@")]);
  for(const i of reached){
    const exits=[i+1,i-1,i+14,i-14].filter(n=>".@!".includes(map[n]));
    assert.ok(exits.length>=2,"Dead end on Pix War radar");
    for(const n of exits)reached.add(n);
  }
  assert.equal(reached.size,93);
  assert.equal(reached.size,map.replaceAll("h","").length);
  assert.equal(map.match(/@/g).length,1);
  assert.equal(map.match(/!/g).length,1);
  assert.equal(map.indexOf("!")-map.indexOf("@"),8);
  assert.equal(g.rows()[8][40],"a"); // Distant target beyond the wall segments.
  g.step(16);assert.equal(g.score,100);
  assert.notEqual(radar(g).indexOf("!"),map.indexOf("!"));

  const turn=game();
  turn.step(1);turn.step(4); // Face north, then try the outer wall.
  assert.equal(radar(turn),map);
  assert.equal(turn.rows()[0][2],"a");
  assert.notEqual(turn.rows()[8][40],"a");
  turn.step(16);assert.equal(turn.score,0);
  turn.step(8);assert.equal(radar(turn).indexOf("@"),map.indexOf("@")+14);

  const near=game();
  for(let i=0;i<7;i++){if(i)near.step(0);near.step(4);}
  assert.equal(near.rows()[2].slice(9,11),"@!"); // Both LEDs survive at contact range.
  assert.equal(near.rows()[2][15],"a");
  near.step(16);assert.equal(near.score,100);
}
{
  const g=Arcade.create("pixfight");
  assert.equal(g.rows()[8][32],"*");
  for(let n=0;n<26;n++)g.step(16);
  assert.equal(g.rows()[8][32],".");
  assert.match(g.detail,/Reloading/);
  const tilt=Arcade.create("pixfight");
  tilt.step(1);assert.match(tilt.detail,/Aim 1 up/);
  tilt.step(2);assert.match(tilt.detail,/Aim level/);
}
{
  const g=Arcade.create("pixcus");
  const rows=g.rows(),ink=g.info.colors;
  const fills=[rows[1][2],rows[4][4],rows[7][2]];
  assert.equal(new Set(fills.map(c=>ink[c])).size,3);
  for(const [i,c] of fills.entries()){
    assert.ok(ink[c]);
    assert.equal(rows[1+3*i].split(c.repeat(3)).length-1,12);
  }
  assert.notEqual(ink[rows[10][28]],ink[rows[13][37]]);
  const raised=()=>g.rows()[13].indexOf("@");
  assert.equal(raised(),26);
  g.step(16);g.step(16);assert.equal(raised(),38);
  g.step(1);g.step(16);assert.equal(raised(),25);
}
{
  assert.deepEqual(Arcade.entries.filter(e=>e.controls.includes("bomb")).map(e=>e.id),["pixramble"]);
  const fire=Arcade.create("pixramble"),both=Arcade.create("pixramble");
  for(let n=0;n<13;n++){fire.step(16);both.step(16|Arcade.buttons.bomb);}
  assert.match(fire.detail,/Tanks 0$/);
  assert.equal(both.detail,"Fuel 90% · Tanks 1");
  assert.equal(both.score,fire.score+100);
  assert.ok(both.rows()[7].includes("dd"));
}
function pilot(rows){
  const y=rows.findIndex(row=>row.includes("a"));
  if(y===-1)return null;
  const x=rows[y].indexOf("a");
  return {x,y,shape:rows.slice(y-1,y+2).map(row=>row[(x+63)%64]+row[x]+row[(x+1)%64])};
}
function testTurns(){
  const g=Arcade.create("pixman");
  const frame=()=>pilot(g.rows());
  const advance=(...keys)=>keys.forEach(key=>g.step(key));
  advance(2,0);
  assert.deepEqual(frame(),{x:10,y:7,shape:["***","*a.","***"]});
  advance(4);
  assert.deepEqual(frame().shape,["***","*a*","***"]); // one yellow pixel closes the gap
  advance(0,0,0);
  assert.deepEqual(frame().shape,["***","*a.","***"]);
  assert.equal(frame().x,14);
  assert.equal(frame().y,7);
  advance(0);
  assert.deepEqual(frame(),{x:14,y:6,shape:["*.*","*a*","***"]});
  advance(0,0,0,0,0,0);
  assert.equal(frame().y,2); // stopped at the wall, still facing up
  advance(8);
  assert.deepEqual(frame(),{x:14,y:3,shape:["***","*a*","*.*"]});
  advance(1,0,0,0,0);
  assert.deepEqual(frame(),{x:13,y:7,shape:["***",".a*","***"]});
  advance(2,0);
  assert.equal(frame().x,15); // immediate U-turn
  const another=Arcade.create("pixman");
  for(const key of [2,0,4,0,8,0,0])another.step(key);
  assert.equal(pilot(another.rows()).y,8); // last request takes priority
}
function testDots(){
  const g=Arcade.create("pixman"),frame=g.rows();
  assert.equal(g.info.colors.d,"ffffff");
  assert.equal(g.info.colors.a,"ffff00");
  assert.equal(g.info.colors["*"],g.info.colors.a);
  // Check all lanes, including each short vertical connection. Each
  // junction has a single dot and the longest gap is three pixels.
  const markers=new Set();
  function lane(x,y,endX,endY){
    const dx=Math.sign(endX-x),dy=Math.sign(endY-y);
    let last=-1;
    for(let i=0;;i++,x+=dx,y+=dy){
      const dot=frame[y][x]==="d";
      if(dot)markers.add(64*y+x);
      if(dot||frame[y][x]==="a"||frame[y][x]==="k"){
        assert.ok(i-last<=3,"Unmarked section of corridor");
        last=i;
      }
      if(x===endX&&y===endY){assert.equal(last,i);return;}
    }
  }
  lane(2,2,50,2);lane(56,2,61,2);
  lane(2,7,28,7);lane(36,7,61,7);
  lane(2,13,8,13);lane(14,13,61,13);
  for(const x of [2,14,20,28,36,44,50,56,61])lane(x,2,x,7);
  for(const x of [2,8,14,20,28,36,44,50,61])lane(x,7,x,13);
  assert.equal(frame[7][0],"d");
  markers.add(7*64);
  assert.equal(markers.size,78);
  assert.equal(frame.join("").split("d").length-1,markers.size);
  assert.equal(g.detail,markers.size+" dots · Patrol");
  for(let t=0;t<3;t++)g.step(0);
  assert.equal(g.detail,"77 dots · Patrol");
  g.step(1);g.step(0);g.step(0);
  assert.equal(g.rows()[7][11],".");
  g.step(2);g.step(0);g.step(0);
  assert.equal(g.score,10); // already collected
}
function testPen(){
  const g=Arcade.create("pixman");
  const until=(game,t)=>{for(let i=game.ticks;i<t;i++)game.step(0);};
  const inside=game=>game.rows().slice(6,9).map(row=>row.slice(30,35));
  assert.deepEqual(inside(g),["h!!!h","h!!!h","h!.!h"]);
  assert.equal(g.rows()[5].slice(30,35),"hccch");
  assert.equal(g.rows()[9].slice(30,35),"hhhhh");
  assert.doesNotMatch(g.rows().join(""),/[bf@]/);
  until(g,7);
  assert.equal(g.rows()[5].slice(31,34),"!!!");
  until(g,10);
  assert.equal(g.rows()[2][32],"!");
  assert.equal(g.rows()[5].slice(31,34),"ccc");
  assert.deepEqual(inside(g),["h...h","h...h","h...h"]);
  for(let t=10;t<=20;t++){
    until(g,t);
    const x=32+Math.floor((t-10)/2);
    assert.deepEqual(g.rows().slice(1,4).map(row=>row.slice(x-1,x+2)),["!!!","!!!","!.!"]);
  }

  // Collect the battery, then try to turn into the single bay. The
  // direction stays buffered until the passage on its right.
  const approachGate=(ticks=41)=>{
    const game=Arcade.create("pixman");
    game.step(1);until(game,6);game.step(4);until(game,11);game.step(2);until(game,ticks);
    return game;
  };
  const bypass=approachGate();
  assert.equal(pilot(bypass.rows()).x,32);
  bypass.step(8);
  assert.equal(pilot(bypass.rows()).x,33);
  until(bypass,46);
  assert.deepEqual(pilot(bypass.rows()),{x:36,y:3,shape:["***","*a*","*.*"]});

  // Turn down at x=28 to intercept the faster bot. Its return and 2.5 s
  // recovery must finish before the next bot can occupy the same bay.
  const chase=approachGate(37);
  chase.step(8);
  const score=chase.score;
  until(chase,39);
  assert.equal(chase.score,score+75);
  until(chase,43);
  assert.ok(chase.rows()[3].includes("k.k"));
  until(chase,45);
  assert.equal(chase.rows()[5].slice(31,34),"k.k");
  until(chase,47);
  for(let t=47;t<72;t++){
    assert.deepEqual(inside(chase),["h!!!h","h!!!h","h!.!h"]);
    assert.doesNotMatch(chase.rows().join(""),/[bf@]/);
    chase.step(0);
  }
  until(chase,76);
  assert.deepEqual(inside(chase),["h...h","h...h","h...h"]);
  chase.step(0);
  assert.deepEqual(inside(chase),["hfffh","hfffh","hf.fh"]);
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
function testRally(){
  // Same incoming ball. Only the height of the paddle and whether it
  // is moving at contact change the outgoing path.
  function path(target,moving=false){
    const g=Arcade.create("pixong");
    for(let i=0;i<27;i++){
      const left=g.rows().findIndex(s=>s.startsWith("@@"));
      const at=moving&&i<19?target-1:target;
      g.step(at===left?0:at>left?8:4);
    }
    assert.match(g.detail,/Returns 1 .* Speed 106%/);
    const y=g.rows().findIndex(s=>s.includes("a"));
    return {x:g.rows()[y].indexOf("a"),y};
  }
  const low=path(10),middle=path(8),high=path(6);
  assert.ok(middle.x>low.x&&middle.x>high.x);
  assert.ok(low.y<middle.y);
  assert.notDeepEqual(path(8,true),middle);
}
function testTunnel(){
  const g=Arcade.create("pixman");
  const frame=()=>pilot(g.rows());
  g.step(1);
  for(let i=1;i<8;i++)g.step(0);
  assert.equal(frame().x,0);
  assert.deepEqual(frame().shape,["***","*a*","***"]);
  g.step(0);
  assert.deepEqual(frame(),{x:63,y:7,shape:["***",".a*","***"]});
  g.step(2);
  assert.deepEqual(frame(),{x:0,y:7,shape:["***","*a.","***"]});
  g.step(0);assert.equal(frame().x,1);
  assert.equal(g.lives,3);
  for(const [x,side] of [[2,6],[61,11]])for(const [y,key] of [[2,4],[13,8]]){
    const tunnel=Arcade.create("pixman");
    const start=tunnel.rows();
    assert.equal(start[y].slice(x-1,x+2),"ckc");
    tunnel.step(1);
    for(let i=1;i<side;i++)tunnel.step(0);
    tunnel.step(key);
    for(let i=1;i<Math.abs(y-7);i++)tunnel.step(0);
    assert.deepEqual([pilot(tunnel.rows()).x,pilot(tunnel.rows()).y],[x,y]);
    assert.match(tunnel.detail,/Power 4 s/);
    for(let i=0;i<40;i++)tunnel.step(0);
    assert.doesNotMatch(tunnel.detail,/Power/);
  }
  const phase=Arcade.create("pixman");
  assert.match(phase.detail,/Patrol/);
  for(let i=0;i<40;i++)phase.step(0);
  assert.match(phase.detail,/Chase/);
}
function testTerritory(){
  const g=Arcade.create("pixix");
  for(let t=0;t<14;t++)g.step(4);
  assert.equal(g.score,0);
  g.step(4);
  assert.equal(g.detail,"Area 50% / 75%");
  assert.equal(g.score,31*14);
  assert.equal(g.rows()[8][5],"i");
  for(let t=0;t<16;t++)g.step(2);
  for(let t=0;t<15;t++)g.step(8);
  assert.equal(g.detail,"Field clear");
  for(let t=0;t<10;t++)g.step(0);
  assert.equal(g.stage,2);
  const danger=Arcade.create("pixix");
  for(let t=0;t<15;t++)danger.step(4);
  for(let t=0;t<18;t++)danger.step(2);
  for(let t=0;t<15;t++)danger.step(8);
  assert.equal(danger.lives,2);
  assert.equal(danger.score,31*14);
}
function defend(rows,t){
  let x,y,tx,ty;
  for(let i=0;i<14;i++){
    const row=rows[i];
    if(row.includes("@@@")){x=row.indexOf("@@@")+1;y=i;}
    for(let n=0;n<64;n++)if(row[n]==="a"&&(!i||rows[i-1].slice(Math.max(0,n-2),n+3).includes("!"))){tx=n;ty=Math.min(i+3,12);}
  }
  if(tx==null)return 0;
  let m=x<tx?2:x>tx?1:0;
  m|=y<ty?8:y>ty?4:0;
  if(Math.abs(x-tx)<=2&&Math.abs(y-ty)<=1&&t%6===0)m|=16;
  return m;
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
  if(rows[0].includes("i")||![2,7,13].includes(y)||![2,8,14,20,28,36,44,50,56,61].includes(x))return 0;
  const screen=rows.join(""),p=y*64+x,q=[p],first={[p]:0};
  const cell=(x,y)=>64*y+(x+64)%64;
  function blocked(x,y){
    for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
      if("hj!bf@".includes(screen[cell(x+i,y+j)]))return true;
    }
    return false;
  }
  for(let i=0;i<q.length;i++){
    const n=q[i],x=n%64,y=Math.floor(n/64);
    if(screen[n]==="d"||((screen[n]==="c"||screen[n]==="k")&&screen[n+1]==="c"&&screen[n-64]==="c"))return first[n];
    for(const [dx,dy,dir] of [[0,-1,4],[0,1,8],[-1,0,1],[1,0,2]]){
      const b=cell(x+dx,y+dy);
      if(b in first||b<128||b>=896||blocked(x+dx,y+dy))continue;
      first[b]=first[n]||dir;q.push(b);
    }
  }
  return 0;
}
testRally();
testTunnel();
testTerritory();
testTurns();
testDots();
testPen();
testBunkers();
testLander();
assert.equal(distinct.size,Arcade.entries.length);
