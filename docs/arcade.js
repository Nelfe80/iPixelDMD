"use strict";
// PixelH for iPixel. All games use a fixed clock, the Maker palette and a
// 64 × 16 framebuffer. Hosts supply a bitmask, never an executable project.
const Arcade=(()=>{
  const buttons={left:1,right:2,up:4,down:8,action:16,aimLeft:32,aimRight:64,aimUp:128,aimDown:256,bomb:4096};
  const titles=[
    ["speed",1979,"Speed Pix","Dodge traffic and collect diamonds. Steer with ← → and shift gears with ↑ ↓.","lrud","",80,traffic],
    ["pixteroids",1979,"Pixteroids","Break the rocks. Turn with ← →, thrust with ↑ and hold Space to fire.","lrua","Fire",100,space],
    ["night",1976,"Night Pixer","Follow the roadside posts. Steer with ← →, hold ↑ to accelerate or ↓ to brake.","lrud","",90,night],
    ["pixong",1972,"Pixong","Move with ↑ ↓. Each return speeds up the ball. Aim with the tips or swing as you hit. Pass the gate for a bonus.","ud","",85,pixong],
    ["pixout",1976,"Pixout","Clear nine columns of vertical bricks. Move with ↑ ↓. The paddle tips give sharper angles.","ud","",85,pixout],
    ["pixwar",1973,"Pix War","Green is you. Red is the target. Turn with ← →, move with ↑ ↓ and fire with Space. The white edge dot shows your heading.","lruda","Fire",130,corridor],
    ["invaders",1978,"Pix Invaders","Move with ↑ ↓ and fire with Space. Each green bunker blocks three shots from either side.","uda","Fire",100,invaders],
    ["lunar",1979,"Lunar Pixer","Tilt with ← →, thrust with ↑ and level out with ↓. Land upright and gently on the green pad when the light turns green.","lrud","",105,lunar],
    ["pixman",1980,"Pix-Man","Collect white dots. Use the side tunnel to escape. Grab a flashing cross to chase blue bots for 4 s.","lrud","",100,maze],
    ["seapix",1976,"Sea Pix","Move the red sight with ← →. Lead ships and fire with Space. Dodge mines. Four shots, then reload. Speedboats are worth 300.","lra","Fire",100,sea],
    ["pixade",1976,"Pixade","Steer the bright green trail with the arrows. Trap your rival without crossing a wall or either trail.","lrud","",135,trails],
    ["pixlaga",1981,"Pixlaga","Dodge diving squadrons with ↑ ↓. Hit the green carrier twice and catch the blue wing for twin fire.","uda","Fire",100,squad],
    ["pixotron",1982,"Pixotron","Save the pink crew. Move with the arrows. Fire with WASD, ZQSD or the right stick. Release to stop shooting.","lrud","",105,arena],
    ["pixix",1981,"Pixix","Use the arrows to draw from safe ground and back. Claim 75%. Dodge the spinner and the red rim spark.","lrud","",90,territory],
    ["pixile",1980,"Pixile Command","Aim with the arrows. Fire with Space ahead of the white tips. Chain bursts to save the six blue cities.","lruda","Fire",95,command],
    ["pixfight",1975,"Pix Fight","Dodge with ↑ ↓, aim with ← → and fire with Space. Shoot through the cactus or bank a shot off the edge.","lruda","Fire",95,showdown],
    ["pixcus",1977,"Pixcus","Move with ← → and flip with Space. Catch each acrobat on the raised end. Bounce high to pop 16 balloons.","lra","Flip",90,seesaw],
    ["pixramble",1981,"Pixramble","Fly with the arrows. Fire with Space and drop bombs with X. Hit yellow tanks to refuel.","lrudab","Fire",90,canyon]
  ];
  // PixelH display tints, applied only to these games. Maker files always
  // use the standard palette, regardless of the previous game.
  const white="ffffff",dim="848994",ice="c8c8c8",green="5dff8a",blue="5aa8ff";
  const vector={"@":white,"#":ice,"*":white,b:white,c:white,d:ice,e:white,f:white,h:"252a34",i:dim,j:dim,k:white};
  const tints={
    pixong:{"@":white,f:white,h:dim,e:ice,"*":white},
    pixout:{"@":"2a8ad8",a:ice,j:"ff529c",k:"d548ed",g:"8150ff",h:"3777ff",i:"26d4e4",c:"2fa84a",d:"e2d63c",f:"ff8724",b:"e0322a",e:ice,"*":"e8912a"},
    speed:{...vector,"#":white,j:ice,"!":white},night:vector,pixteroids:vector,
    lunar:{...vector,e:"80ffab",b:"ffae4a",k:"bdc9db",j:"656e7d"},
    pixwar:{"@":green,"#":green,c:"32a962",h:"176538",f:green,j:green,i:"55da80","*":green},
    invaders:{b:white,f:white,c:white,"@":"3dff5a",i:"3dff5a",e:"3dff5a","*":white},
    pixman:{"#":"53d8ff","*":"ffff00",a:"ffff00",d:white,h:"2038ff",j:"0c1866",c:"ffc0a8",f:"ff83bc",k:white,"!":"ff4040"},
    seapix:{d:blue,i:"3975c9","!":"ff2727",k:"a6e6ff"},pixade:{e:"4dff5a",i:"1c9a35",h:"19642c"},
    pixlaga:{f:"ff9ad0","#":"4080ff","!":"ff4040"},pixotron:{f:"ff40ff","!":"ff3030",e:"40ff40",d:"40ffff","*":"ffff40"},
    pixix:{k:"c8d6e0",i:"108080",j:"a02818","!":"ff4040","*":"ffff40",e:"40ff40","#":"40ffff",f:"ff60ff",b:"ff8020"},
    pixile:{d:"e0c020",h:"2040ff","#":"2060ff",i:"40a0ff","@":"40ffff","!":"ff2020","*":"ffff40",b:"ff8218",j:"8a7010",g:"902044",e:"40ff40",f:"ff40ff"},
    pixfight:{"*":"ffe81a",a:"fff8a0",e:"f1c531","!":"ffe81a"},
    pixcus:{k:"ff454f",g:"ba203f","*":"ffdf28",b:"ff841a",d:"26ebff","#":"2485ff",
      a:white,i:"dceaff",e:"92ff30",f:"ff4ac8",c:"ad76ff",h:"ff9426","@":white,"!":"ff3030"},
    pixramble:{"#":"0000e0",e:"00a020",c:"8000d0",g:"b03000",a:white,d:"40ffff",b:"ff8820","*":"ffdc18","!":"ff2c24",j:"bc3828"}
  };
  const entries=titles.map(([id,year,name,goal,keys,action,ms])=>({
    id,year,name,goal,ms,action,colors:tints[id],
    controls:Object.keys(buttons).filter(k=>k.startsWith("aim")?id==="pixotron":keys.includes(k[0]))
  }));
  const clamp=(a,b,c)=>Math.max(b,Math.min(c,a)),abs=Math.abs,round=Math.round,sign=Math.sign;
  const mod=(x,w)=>(x%w+w)%w, seq=n=>Array.from({length:n},(_,i)=>i);
  const font={
    G:"74557",A:"25755",M:"57755",E:"74647",O:"75557",V:"55552",R:"65655",
    0:"75557",1:"26227",2:"71747",3:"71717",4:"55711",5:"74717",6:"74757",7:"71111",8:"75757",9:"75717"
  };
  // A short scoreboard separates consecutive runs. The hosts keep the
  // same target, timer and best score across this transition.
  function create(id){
    let game=roundGame(id),remaining=0,run=1;
    return {
      info:game.info,rows:()=>game.rows(),
      step(mask){
        if(remaining){
          if(--remaining===0){game=roundGame(id);run++;}
          return;
        }
        game.step(mask);
        if(game.state==="lost")remaining=Math.ceil(2500/game.info.ms);
      },
      get state(){return game.state;},get score(){return game.score;},get ticks(){return game.ticks;},
      get lives(){return game.lives;},get stage(){return game.stage;},get run(){return run;},
      get cue(){return game.cue;},get motor(){return game.motor;},
      get detail(){return remaining?"Next run in "+Math.ceil(remaining*game.info.ms/1000)+" s":game.detail;},
      snapshot(){return {...game.snapshot(),detail:this.detail,run};}
    };
  }
  function roundGame(id){
    const index=entries.findIndex(e=>e.id===id);
    if(index<0)throw Error("Unknown PixelH game.");
    const info=entries[index], board=seq(16).map(()=>Array(64).fill("."));
    let seed=127+index;
    function rand(n){seed=(seed*16807)%2147483647;return Math.floor(n*seed/2147483647);}
    const g={id,t:0,score:0,state:"playing",detail:"",lives:3,stage:1,shield:0,rand,
      crash(){
        if(g.shield)return false;
        if(--g.lives===0)g.state="lost";
        g.shield=Math.ceil(1700/info.ms);
        return true;
      }};
    function dot(x,y,c){
      x=round(x);y=round(y);
      if(x>=0&&x<64&&y>=0&&y<16)board[y][x]=c;
    }
    function bar(x,y,w,h,c){for(let j=0;j<h;j++)for(let i=0;i<w;i++)dot(x+i,y+j,c);}
    function line(x,y,a,b,c){
      const n=Math.max(1,Math.ceil(Math.max(abs(a-x),abs(b-y))));
      for(let i=0;i<=n;i++)dot(x+(a-x)*i/n,y+(b-y)*i/n,c);
    }
    function sprite(x,y,...pattern){
      pattern.forEach((s,j)=>{for(let i=0;i<s.length;i++)if(s[i]!==".")dot(x+i,y+j,s[i]);});
    }
    function stars(){for(let i=0;i<20;i++)dot((17*i+9)%64,(i*i*3+i+1)%16,i%7?"h":"j");}
    function text(s,y,c){
      let x=32-s.length*2;
      for(const ch of s){
        const glyph=font[ch];
        if(glyph)for(let j=0;j<5;j++)for(let i=0;i<3;i++)if(glyph[j]&(4>>i))dot(x+i,y+j,c);
        x+=4;
      }
    }
    const scene=titles[index][7](g,{dot,bar,line,sprite,stars});
    let last=0;
    function step(mask){
      if(g.state!=="playing")return;
      g.cue="";g.motor=0;
      g.t++;if(g.shield)g.shield--;
      const pressed=mask&~last;
      scene.tick({x:((mask>>1)&1)-(mask&1),y:((mask>>3)&1)-((mask>>2)&1),a:!!(mask&16),pressed,mask});
      last=mask;
    }
    function rows(){
      for(const row of board)row.fill(".");
      scene.draw();
      if(g.state==="lost"){
        for(const row of board)row.fill(".");
        text("GAME OVER",2,"a");
        text(String(g.score),9,"*");
      }else if(g.shield>0&&g.shield%4<2&&id!=="pixong"&&id!=="pixout"){
        for(const x of [0,63]){
          if(id==="pixman"){bar(x,4,1,2,"!");bar(x,9,1,3,"!");}
          else if(id!=="pixwar"||x!==0)bar(x,4,1,8,"!");
        }
      }
      return board.map(r=>r.join(""));
    }
    return {info,step,rows,get cue(){return g.cue;},get motor(){return g.motor;},get score(){return g.score},get state(){return g.state},
      get lives(){return g.lives},get stage(){return g.stage},get detail(){return g.detail},get ticks(){return g.t},
      snapshot(){return {rows:rows(),score:g.score,state:g.state,detail:g.detail,ticks:g.t,lives:g.lives,stage:g.stage};}};
  }

  // The ten scanlines below the horizon represent increasing depth. Each
  // obstacle is projected using the same centre and lane width as the road.
  function skyline({line,dot,bar}){
    const peaks=[5,3,5,2,5,4,5,4,5,2,5,4,5,3,5,4,5];
    for(let i=0;i<16;i++)line(i*4,peaks[i],i*4+4,peaks[i+1],"j");
  }
  function car(d,x,y,paint){
    d.sprite(x-3,y-3,"..@@@..",".@...@.","a@@@@@a",".i...i.");
    if(paint)d.bar(x-2,y-1,5,1,paint);
  }
  function traffic(g,d){
    let x=0,gear=2,travel=0,bonus=0,flash=0;
    let objects=[{z:.58,lane:-1,gem:false},{z:.16,lane:1,gem:true}],next=.29;
    const center=z=>32+Math.sin(travel*.57+1-z)*4*(1-z);
    const lane=z=>2+14*z;
    g.detail="Gear 2 / 4";
    return {tick(k){
      if(k.pressed&4)gear=Math.min(4,gear+1);
      if(k.pressed&8)gear=Math.max(1,gear-1);
      x=clamp(x+k.x*.25,-1.23,1.23);
      const speed=1.25*(.012+.005*gear+Math.min(.014,travel*.0005));
      g.motor=.63+(gear-1)*.25+Math.min(.34,travel*.015);
      travel+=speed;next-=speed;flash=Math.max(0,flash-1);
      if(next<=0){
        const pos=g.rand(3)-1;
        objects.push({z:0,lane:pos,gem:g.rand(5)===0});
        if(travel>=5&&g.rand(4)===0)objects.push({z:0,lane:mod(pos+2,3)-1,gem:false});
        next+=Math.max(.43,.64-travel*.012);
      }
      for(const o of objects){
        o.z+=speed;
        if(!o.checked && o.z>=.83&&o.z<=1.05&&abs(x-o.lane)<(o.gem?.4:.45)){
          o.checked=true;
          if(o.gem){bonus+=100;flash=5;g.cue="bonus";}else if(g.crash())gear=1;
        }
        if(!o.checked&&o.z>1.05){o.checked=true;if(!o.gem)bonus+=25;}
      }
      objects=objects.filter(o=>o.z<1.17&&!(o.checked&&o.gem));
      g.score=Math.floor(travel*100)+bonus;g.stage=1+Math.floor(travel/4);g.detail="Gear "+gear+" / 4";
    },draw(){
      skyline(d);
      for(let j=0;j<=10;j++){
        const z=j/10,c=center(z),w=lane(z);
        for(const side of [-1,1]){
          const edge=c+w*1.65*side;
          if(j)d.line(center(z-.1)+lane(z-.1)*1.65*side,4+j,edge,5+j,"#");
          if(j>2&&mod(Math.floor(travel*12)-j,6)===0){
            const pole=edge+4*side;d.bar(pole,j+2,1,4,"a");
            d.line(pole-1,j+3,pole,j+1,"a");d.line(pole+1,j+3,pole,j+1,"a");
          }
          if(mod(Math.floor(travel*14)-j,4)<2)d.dot(c+w*.5*side,5+j,"j");
        }
      }
      for(const o of objects.slice().reverse()){
        const X=center(o.z)+lane(o.z)*o.lane,Y=5+o.z*10;
        if(o.gem)d.sprite(X-1,Y-2,".e.","e.e",".e.");
        else if(o.z<.32)d.bar(X-1,Y-1,3,2,"!");
        else if(o.z<.62)d.sprite(X-2,Y-2,".bbb.","!...!",".b.b.");
        else d.sprite(X-3,Y-3,".bbbbb.",".b...b.","!bb*bb!",".b...b.");
      }
      car(d,32+x*16,15,flash?"e":g.shield?"d":"");
      for(let i=0;i<gear;i++)d.bar(1+i*3,0,2,1,"*");
    }};
  }
  function night(g,d){
    let dist=0,offset=0,rate=0,bonus=0;
    const path=t=>.58*Math.sin(t*.022)+.43*Math.sin(t*.046)+.66*Math.sin(t*.01);
    const bend=(ahead)=>path(dist+ahead)-path(dist);
    g.detail="Headlights";
    return {tick(k){
      const speed=(1.34+.045*Math.min(15,g.stage-1))*(1-.38*k.y);
      g.motor=Math.min(1.95,speed*.73);
      rate=clamp(rate*.52+k.x*.054,-.11,.11);
      offset+=rate-bend(speed);
      dist+=speed;
      if(abs(offset)>1){
        if(g.crash())rate=0;
        offset=0;
      }
      if(abs(offset)<.26)bonus++;
      g.score=Math.floor(dist)+bonus;g.stage=1+Math.floor(dist/150);
      g.detail=Math.round(speed*81)+" km/h · "+(abs(offset)<.26?"On track":offset>0?"Steer left":"Steer right");
    },draw(){
      for(let j=0;j<=10;j++){
        const z=j/10,ahead=(1-z)*40;
        const c=32+(bend(ahead)-offset)*(10+12*z),w=3+18*z;
        const bright=mod(Math.floor(dist/3)-j,4)===0;
        for(const s of [-1,1]){
          if(bright)d.bar(c+s*w,j+4-round(z),1,2+round(z),"*");
        }

      }
      d.sprite(27,11,"....aaa....","..aa...aa..",".aaaaaaaaa.","aaa..a..aaa",".aa.....aa.");
      if(abs(offset)>.62)d.bar(offset>0?60:0,13,4,2,"!");
    }};
  }

  // Use the time of contact, so corners and fast rallies never skip a
  // paddle. The speed is the length of the velocity, independent of aim.
  function pixong(g,d){
    const base=1.55;
    let left=5,right=5,x=31,y=7,vx=-Math.cos(.34),vy=Math.sin(.34),speed=100;
    let gate=4,flash=0,returns=0,goals=0,serve=0;
    function reset(){
      x=31;y=7;vx=-Math.cos(.34);vy=(g.rand(2)?1:-1)*Math.sin(.34);serve=9;
      speed=Math.min(160,100+4*(g.stage-1));
    }
    function stats(){
      g.detail="Returns "+returns+" · Goals "+goals+" · Speed "+speed+"%";
    }
    function bounce(player,offset,stroke){
      // A central hit carries some of the incoming slope. A hit near a
      // tip sends the ball up or down, with extra lift from a moving bat.
      const angle=clamp(.89*clamp(offset/3,-1,1)+.26*Math.asin(vy)+.18*stroke,-1.08,1.08);
      const aim=abs(angle)<.095?(angle<0?-.095:.095):angle;
      vx=(player?1:-1)*Math.cos(aim);
      vy=Math.sin(aim);
      speed=Math.min(220,speed+6);
    }
    stats();
    return {tick(k){
      const oldLeft=left,oldRight=right;
      left=clamp(left+k.y,0,10);
      if(flash)flash--;
      if(serve){serve--;return;}
      if(g.t%3!==0&&x>39&&vx>0)right=clamp(right+sign(round(y-2)-right),0,10);
      let remaining=base*speed/100;
      while(remaining>1e-8){
        const player=vx<0,plane=player?2:60,edge=vy<0?0:14;
        const bat=(plane-x)/vx,wall=(edge-y)/vy;
        const travel=Math.min(remaining,bat,wall);
        if(vx>0&&x<32&&x+vx*travel>=32&&abs(y+vy*(32-x)/vx+.5-gate)<=2){
          g.cue="bonus";g.score+=40;gate=gate<8?10+g.rand(4):2+g.rand(4);flash=5;
        }
        x+=vx*travel;y+=vy*travel;remaining-=travel;
        if(travel===wall){y=edge;vy=-vy;}
        if(travel!==bat)continue;
        x=plane;
        const top=player?left:right;
        if(abs(round(y)-top-2)>3){
          if(player)g.crash();else{goals++;g.cue="bonus";g.score+=100;}
          reset();break;
        }
        if(player){returns++;g.score+=10;g.stage=1+Math.floor(returns/3);}
        bounce(player,y-top-2,top-(player?oldLeft:oldRight));g.cue="bounce";
      }
      stats();
    },draw(){
      for(let j=0;j<16;j+=2)d.dot(32,j,"h");
      d.dot(32,gate-2,flash?"e":"*");d.dot(32,gate+2,flash?"e":"*");
      d.bar(0,left,2,6,"@");d.bar(62,right,2,6,"f");
      for(let i=0;i<g.lives;i++)d.dot(5+i*2,0,"e");
      d.bar(x,y,2,2,"a");
    }};
  }

  // Nine columns of vertical bricks. The 2 × 2 ball advances less than one
  // pixel per axis per substep, including after the speed has reached its cap.
  function pixout(g,d){
    const w=2,h=4,colors=["j","k","g","h","i","c","d","f","b"],rows=3,total=rows*colors.length;
    let left=5,x=3,y=7,vx=1,vy=.31,bricks=[],serve=0,chain=0,hit=null;
    function build(){
      bricks=seq(total).map(i=>{
        const column=Math.floor(i/rows);
        return {x:65-(colors.length-column)*(w+1),y:1+(h+1)*(i%rows),color:colors[column]};
      });
    }
    function reset(){x=3;y=left+2;vx=1;vy=(g.rand(2)?1:-1)*.31;serve=8;chain=0;}
    function stats(){g.detail="Bricks "+bricks.length+" / "+total+" · Combo "+chain;}
    build();stats();
    return {tick(k){
      left=clamp(left+k.y,0,10);
      if(hit&&--hit.life===0)hit=null;
      if(serve){serve--;y=left+2;return;}
      const speed=Math.min(3.2,1.65+.14*(g.stage-1)+.018*(total-bricks.length));
      const steps=Math.ceil(speed*1.25);
      for(let i=0;i<steps;i++){
        const prevX=x,prevY=y;
        x+=vx*speed/steps;y+=vy*speed/steps;
        if(y<0||y>14){y=y<0?-y:28-y;vy=-vy;}
        if(x>=62){x=124-x;vx=-1;}
        if(x<=2&&vx<0){
          if(abs(round(y)-left-2)>3){g.crash();reset();break;}
          x=4-x;vx=1;chain=0;g.cue="bounce";
          vy=clamp((y-left-2)*.28+k.y*.11,-.92,.92);
          if(abs(vy)<.12)vy=vy<0?-.12:.12;
        }
        const b=bricks.find(b=>round(x)+1>=b.x&&round(x)<b.x+w&&round(y)+1>=b.y&&round(y)<b.y+h);
        if(!b)continue;
        if(round(prevX)+1<b.x||round(prevX)>=b.x+w){x=prevX;vx=-vx;}
        else{y=prevY;vy=-vy;}
        bricks.splice(bricks.indexOf(b),1);hit={...b,life:3};
        g.score+=10*Math.min(5,++chain);
        if(!bricks.length){g.score+=150;g.stage++;build();reset();hit=null;break;}
      }
      stats();
    },draw(){
      d.bar(0,left,2,6,"@");
      for(const b of bricks)d.bar(b.x,b.y,w,h,b.color);
      if(hit){d.dot(hit.x,hit.y,"*");d.dot(hit.x+w-1,hit.y+h-1,"*");}
      for(let i=0;i<g.lives;i++)d.dot(5+i*2,0,"e");
      d.bar(x,y,2,2,"a");
    }};
  }

  // The field wraps around all four edges. Shots advance in two
  // substeps to avoid jumping over a one-pixel fragment.
  function space(g,d){
    const tau=2*Math.PI;
    let x,y,vx,vy,angle,cd,thrust,targets=[],shots=[],sparks=[],between=0;
    const dx=(a,b)=>mod(a-b+32,64)-32,dy=(a,b)=>mod(a-b+8,16)-8;
    const distance=(x,y,a,b)=>Math.hypot(dx(x,a),dy(y,b));
    function spawn(){x=10;y=8;vx=vy=angle=cd=0;thrust=false;}
    function wave(){
      const n=Math.min(7,3+Math.floor(g.stage/2));
      shots=[];
      for(let i=0;i<n;i++){
        const a=tau*i/n+g.stage*.49;
        const tx=mod(x+12+i*40/n,64);
        const speed=.16+.026*Math.min(10,g.stage);
        targets.push({x:tx,y:2+g.rand(12),vx:speed*Math.cos(a),vy:speed*Math.sin(a)*.67,r:2.4,angle:a});
      }
      g.detail="Rocks · "+targets.length;
    }
    function burst(t,c){
      for(let i=0;i<6;i++)sparks.push({x:t.x,y:t.y,vx:Math.cos(i*1.04),vy:Math.sin(i*1.04),ttl:4,c});
    }
    function impact(){
      if(g.crash()){
        burst({x,y},"!");spawn();shots=[];
      }
    }
    spawn();wave();
    return {tick(k){
      if(between&&--between===0){g.stage++;wave();g.shield=Math.max(g.shield,10);}
      angle=mod(angle+k.x*Math.PI/8,tau);cd--;
      const co=Math.cos(angle),si=Math.sin(angle);
      thrust=k.y<0;
      if(thrust){g.motor=-1.24;vx+=co*.15;vy+=si*.15;}
      vx=clamp(vx*.955,-1.2,1.2);vy=clamp(vy*.955,-.85,.85);
      x=mod(x+vx,64);y=mod(y+vy,16);
      if(k.a&&cd<=0){g.cue="fire";shots.push({x,y,vx:co,vy:si,ttl:41});cd=4;}
      for(const t of targets){
        t.x=mod(t.x+t.vx,64);t.y=mod(t.y+t.vy,16);t.angle+=.067;
      }
      for(const b of shots){
        for(let i=0;i<2&&b.ttl>0;i++){
          b.x=mod(b.x+b.vx,64);b.y=mod(b.y+b.vy,16);b.ttl--;
          const t=targets.find(t=>distance(b.x,b.y,t.x,t.y)<t.r+.48);
          if(!t)continue;
          b.ttl=0;targets.splice(targets.indexOf(t),1);burst(t,"b");
          if(t.r>2)for(const s of [-1,1]){
            targets.push({x:t.x,y:t.y,r:1.1,vx:t.vx*.6+.32*s,vy:t.vy*.5-.19*s,angle:0});
          }
          g.score+=t.r>2?25:50;
        }
      }
      for(const s of sparks){s.x+=s.vx;s.y+=s.vy;s.ttl--;}
      shots=shots.filter(b=>b.ttl>0);sparks=sparks.filter(s=>s.ttl>0);
      if(targets.some(t=>distance(x,y,t.x,t.y)<t.r+.9))impact();
      if(!targets.length&&!between){between=12;g.score+=150;}
      g.detail=between?"Next wave": "Rocks · "+targets.length;
    },draw(){
      const pixel=(x,y,c)=>d.dot(mod(round(x),64),mod(round(y),16),c);
      for(const t of targets){
        if(t.r>2){
          for(let i=0;i<18;i++){
            const a=t.angle+i*tau/18,r=i%6===0?1.8:2.5;
            pixel(t.x+r*Math.cos(a),t.y+r*Math.sin(a),i<8?"k":"d");
          }
        }else{
          pixel(t.x,t.y,"k");pixel(t.x+1,t.y,"d");pixel(t.x,t.y-1,"d");
        }
      }
      for(const s of sparks)pixel(s.x,s.y,s.c);
      for(const b of shots)pixel(b.x,b.y,"*");
      const ax=Math.cos(angle),ay=Math.sin(angle);
      if(thrust)pixel(x-ax*2,y-ay*2,"b");
      for(const side of [-1,1])pixel(x-ax+side*ay,y-ay-side*ax,g.shield?"#":"@");
      pixel(x,y,"@");pixel(x+ax,y+ay,"@");pixel(x+2*ax,y+2*ay,"a");
    }};
  }

  function lunar(g,d){
    let x,y,vx,vy,pad,width,fuel,terrain,thrust,tilt,landed=0,retry=0;
    // The white nose, cabin and landing legs rotate around the same point
    // as the thrust vector. Bound the hull by its actual lit pixels.
    const hull=[[0,-2,"a"],[-1,-1,"@"],[1,-1,"@"],[-1,0,"@"],[0,0,"@"],[1,0,"@"],[-2,1,"k"],[2,1,"k"]];
    const poses=seq(9).map(i=>{
      const angle=(i-4)*Math.PI/12,s=Math.sin(angle),c=Math.cos(angle);
      const nearest=n=>sign(n)*Math.floor(abs(n)+.500001);
      const rotate=(u,v,color)=>[nearest(c*u-s*v),nearest(s*u+c*v),color];
      return {s,c,body:hull.map(([u,v,color])=>rotate(u,v,color)),jet:[rotate(0,2,"b"),rotate(0,3,"b")]};
    });
    const gentle=()=>tilt===0&&abs(vx)<=.28&&vy<=.27;
    function stats(){
      const angle=tilt===0?"Upright":abs(tilt)*15+"° "+(tilt<0?"L":"R");
      g.detail="Fuel "+fuel+" · "+angle+" · "+(abs(vx)>.28?"Drift "+(vx<0?"←":"→"):vy>.27?"Brake":tilt?"Level out":"Safe");
    }
    function site(){
      const east=g.stage%2===1;
      x=east?9:54;y=3;vx=east?.38:-.38;vy=0;tilt=0;
      pad=east?36+g.rand(17):11+g.rand(17);width=Math.max(3,6-Math.floor(g.stage/3));
      const phase=g.rand(32);
      terrain=seq(64).map(i=>abs(i-pad)<=width?14:clamp(round(12+1.5*Math.sin(i*.41+phase)+Math.sin(i*.83)),10,15));
      fuel=Math.max(28,44-g.stage);thrust=false;stats();
    }
    site();
    return {tick(k){
      if(landed){if(--landed===0){g.stage++;site();}return;}
      if(retry){if(--retry===0)site();return;}
      if(k.y>0)tilt=0;
      else tilt=clamp(tilt+k.x,-4,4);
      const pose=poses[tilt+4];
      thrust=k.y<0&&fuel>0;
      const force=thrust?.044:0;
      if(thrust){fuel--;g.motor=-.94;}
      vx=clamp(vx+force*pose.s,-1.1,1.1);
      vy=clamp(vy+.0095+Math.min(.004,g.stage*.0003)-force*pose.c,-.4,.66);
      x+=vx;y+=vy;
      if(x<2||x>61){x=clamp(x,2,61);vx=0;}
      if(y<3){y=3;vy=0;}
      stats();
      const cx=round(x),cy=round(y);
      if(pose.body.some(([dx,dy])=>cy+dy>=terrain[cx+dx])){
        if(abs(cx-pad)+2<=width&&gentle()){
          landed=13;g.score+=100+fuel*5;g.detail="Touchdown!";y=12;
        }else{g.crash();retry=10;g.detail="Crash · Retry";}
      }
    },draw(){
      d.stars();
      for(let i=1;i<64;i++)d.line(i-1,terrain[i-1],i,terrain[i],"k");
      d.bar(pad-width,14,2*width+1,1,"e");
      d.bar(1,0,Math.ceil(fuel/2),1,fuel<8?"!":"d");d.bar(59,0,4,1,gentle()?"e":"!");
      for(let i=-4;i<=4;i++)d.dot(32+i*2,0,i===0?"k":"h");
      d.dot(32+tilt*2,0,tilt?"b":"e");
      d.dot(pad-width,13,"*");d.dot(pad+width,13,"*");
      if(retry)d.sprite(x-2,y-2,"!.b.!","..*..","b*a*b","..*..","!.b.!");
      else{
        const pose=poses[tilt+4];
        if(thrust&&!landed)for(const [dx,dy,c] of pose.jet){
          if(round(y)+dy<terrain[round(x)+dx])d.dot(x+dx,y+dy,c);
        }
        for(const [dx,dy,c] of pose.body)d.dot(x+dx,y+dy,c);
      }
    }};
  }

  function invaders(g,d){
    let y=7,cd=0,x,shift,dir,fleet,shots,bolts,shields,wait=0;
    function wave(){
      x=40;shift=0;dir=1;shots=[];bolts=[];
      fleet=seq(12).map(i=>({x:(i%4)*6,y:3+Math.floor(i/4)*4,c:["b","f","c"][i%3]}));
      shields=[{y:4,hp:3},{y:11,hp:3}];
    }
    // The full-height core survives until the third hit. Its two fins
    // disappear first. Drawing and collision use the same intact pixels.
    const core=13;
    function leftEdge(s,row){
      return core-((row===s.y-1&&s.hp>=2)||(row===s.y+1&&s.hp===3)?1:0);
    }
    function blocked(from,to,row){
      const s=shields.find(s=>s.hp&&abs(s.y-row)<=1);
      if(!s||round(Math.min(from,to))>core||round(Math.max(from,to))<leftEdge(s,row))return false;
      s.hp--;return true;
    }
    function stats(){g.detail=wait?"Next fleet":"Targets "+fleet.length+" / 12";}
    wave();stats();
    return {tick(k){
      y=clamp(y+k.y,1,14);
      if(wait){if(--wait===0){g.stage++;wave();stats();}return;}
      if(--cd<=0&&k.a){g.cue="fire";shots.push({x:5,y});cd=4;}
      if(g.t%Math.max(3,8-Math.floor(g.stage/2))===0){
        shift+=dir;
        if(abs(shift)===2){dir*=-1;x-=2;}
      }
      if(g.t%Math.max(8,21-g.stage)===0){
        const t=fleet[g.rand(fleet.length)];
        bolts.push({x:x+t.x,y:t.y+shift});
      }
      for(const b of shots){
        if(blocked(b.x,b.x+2,b.y)){b.x=70;continue;}
        b.x+=2;
        const i=fleet.findIndex(t=>abs(b.x-x-t.x)<=2&&abs(b.y-shift-t.y)<=1);
        if(i!==-1){fleet.splice(i,1);b.x=70;g.score+=25;}
      }
      for(const b of bolts){
        const next=b.x-1-Math.min(1,g.stage*.08);
        if(blocked(b.x,next,b.y)){b.x=-1;continue;}
        b.x=next;
        if(b.x>=0&&b.x<=4&&abs(y-b.y)<2){g.crash();b.x=-1;}
      }
      shots=shots.filter(b=>b.x<64);bolts=bolts.filter(b=>b.x>0);
      if(!fleet.length){g.score+=150;wait=10;}
      else if(fleet.some(t=>t.x+x<=6)){g.crash();wave();}
      stats();
    },draw(){
      for(const s of shields)if(s.hp)for(let row=s.y-1;row<=s.y+1;row++){
        const edge=leftEdge(s,row);
        d.bar(edge,row,core-edge+1,1,"e");
      }
      d.sprite(0,y-1,"i@@..",".@@@a","i@@..");
      for(const t of fleet){
        const c=t.c;
        d.sprite(x+t.x-2,shift+t.y-1,"."+c+c+"."+c,c+"a."+c+".","."+c+c+"."+c);
      }
      for(const b of bolts)d.bar(b.x,b.y,2,1,"!");
      for(const b of shots)d.bar(b.x-1,b.y,2,1,"*");
    }};
  }

  // One radar LED per cell. Solid borders stop both movement and sight.
  function corridor(g,d){
    const maze=[
      "##############",
      "#............#",
      "#.##.####.##.#",
      "#..#.........#",
      "##.###.###.#.#",
      "#....#.....#.#",
      "#.##.###.###.#",
      "#..#...#...#.#",
      "##.###...#...#",
      "#....###.###.#",
      "#.##.....#...#",
      "#.##.###.#.#.#",
      "#............#",
      "##############"
    ];
    const size=maze.length,map=maze.join(""),delta=[1,size,-1,-size];
    const col=i=>i%size,row=i=>Math.floor(i/size);
    const open=i=>map[i]===".";
    const floor=seq(map.length).filter(open);
    let p=size+1,face=0,enemy=size+9,laser=0,cool=0,charge=0,kills=0;
    // Sight extends beyond the five wall segments that fit in perspective.
    function sight(step){
      for(let i=p+step;open(i);i+=step)if(i===enemy)return (i-p)/step;
      return 0;
    }
    function reset(){
      const far=floor.filter(i=>i!==enemy&&abs(col(i)-col(p))+abs(row(i)-row(p))>=8);
      enemy=far[g.rand(far.length)];charge=0;
    }
    function advance(){
      const queue=[p],seen=new Set(queue);
      for(let j=0;j<queue.length;j++)for(const step of delta){
        const n=queue[j]+step;
        if(n===enemy){enemy=queue[j];return;}
        if(open(n)&&!seen.has(n)){queue.push(n);seen.add(n);}
      }
    }
    function stats(){g.detail=["East","South","West","North"][face]+" · "+kills+" targets"+(charge?" · Danger":"");}
    stats();
    return {tick(k){
      if(k.pressed&3)face=mod(face+k.x,4);
      const dir=delta[face],next=p-dir*k.y;
      if(((k.pressed&12)||g.t%3===0)&&open(next))p=next;
      if(laser)laser--;
      if(--cool<=0&&k.a){
        g.cue="fire";laser=2;cool=5;
        if(sight(dir)){kills++;g.score+=100;g.stage=1+Math.floor(kills/3);reset();}
      }
      if(g.t%Math.max(5,15-g.stage)===0&&p!==enemy)advance();
      charge=delta.some(sight)?charge+1:0;
      const range=abs(row(enemy)-row(p))+abs(col(enemy)-col(p));
      if(!g.cue&&(charge===1||g.t%clamp(range+2,4,16)===0))g.cue="radar";
      if(p===enemy||charge>=Math.max(9,21-g.stage)){
        g.crash();reset();
      }
      stats();
    },draw(){
      for(let i=0;i<map.length;i++)if(!open(i))d.dot(1+col(i),1+row(i),"h");
      const x=1+col(p),y=1+row(p);
      d.dot(1+col(enemy),1+row(enemy),"!");
      d.dot(x,y,"@");
      // The compass stays in the margin, even when the target is adjacent.
      d.dot(face===0?size+1:face===2?0:x,face===1?size+1:face===3?0:y,"a");
      d.bar(16,0,1,16,charge>5?"!":"j");
      const dir=delta[face],side=delta[(face+1)%4];
      const width=[23,15,10,7,5,3],top=[0,2,4,5,6,7];
      const target=sight(dir);
      for(let n=0;n<width.length-1;n++){
        const cell=p+n*dir,a=width[n],b=width[n+1],u=top[n],v=top[n+1];
        for(const s of [-1,1]){
          const xa=40+a*s,xb=40+b*s;
          if(open(cell+side*s)){
            d.line(xa,v,xb,v,"c");d.line(xa,15-v,xb,15-v,"c");
          }else{
            d.line(xa,u,xb,v,"#");d.line(xa,15-u,xb,15-v,"#");
          }
          d.line(xb,v,xb,15-v,"h");
        }
        if(!open(cell+dir)){
          d.bar(40-b,v,2*b+1,16-2*v,"h");
          d.line(40-b,v,40+b,v,"#");d.line(40-b,15-v,40+b,15-v,"#");break;
        }
      }
      if(target>0){
        const w=Math.max(1,5-target);
        for(let i=-w;i<=w;i++)d.bar(40+i,8-w+abs(i),1,1+2*(w-abs(i)),charge>7?"!":"f");
        d.dot(40,8,"a");
      }
      if(laser){d.line(31,15,40,8,"*");d.line(49,15,40,8,"*");}
      d.dot(38,8,"@");d.dot(42,8,"@");d.sprite(38,13,"..@..",".@a@.","ii@ii");
    }};
  }

  // Four tubes, a moving mine belt and ships whose speed increases with rank.
  function sea(g,d){
    let x=32,ammo=4,reload=0,cool=0,hits=0,shots=[],splash=null;
    const ships=[{x:12,v:.43},{x:44,v:.54}],mines=[12,51];
    const spawn=b=>{b.x=-6;b.v=.36+g.rand(4)*.085+Math.min(.6,g.stage*.05);};
    // Speedboats have a separate lane on the horizon. Missing one costs no life.
    let fast=null,nextPass=70,dir=-1;
    function stats(){g.detail=(fast?"Speedboat +300 · ":"")+(reload?"Reloading":"Tubes "+ammo+" / 4");}
    stats();
    return {tick(k){
      x=clamp(x+k.x*1.5,3,60);
      if(splash&&--splash.ttl===0)splash=null;
      if(reload&&--reload===0)ammo=4;
      if(g.t%25===1)g.cue="sonar";
      if(--cool<=0&&ammo&&k.a){g.cue="torpedo";shots.push({x:round(x),y:12});cool=4;if(--ammo===0)reload=22;}
      if(g.t===nextPass){
        fast={x:dir<0?65:-2,v:dir*2};dir=-dir;
        nextPass+=95+g.rand(41);
      }else if(fast){
        fast.x+=fast.v;
        if(fast.x< -2||fast.x>65)fast=null;
      }
      mines[0]=mod(mines[0]+.37,64);mines[1]=mod(mines[1]-.29,64);
      for(const b of ships){
        b.x+=b.v;
        if(b.x>68){g.crash();spawn(b);}
      }
      for(const b of shots){
        b.y--;
        if(b.y===9&&mines.some(m=>abs(m-b.x)<=1.4)){b.y=0;continue;}
        if(b.y===1&&fast&&abs(fast.x-b.x)<=2){
          g.score+=300;splash={x:fast.x,ttl:5};fast=null;b.y=0;continue;
        }
        if(b.y!==4)continue;
        const ship=ships.find(v=>abs(b.x-v.x)<5);
        if(ship){
          g.score+=100;hits++;g.stage=1+Math.floor(hits/5);
          splash={x:ship.x,ttl:5};spawn(ship);b.y=0;
        }
      }
      shots=shots.filter(b=>b.y>0);stats();
    },draw(){
      for(let i=0;i<64;i++)d.dot(i,5+Math.floor((i+g.t/2)/3)%2,"i");
      for(const b of ships)d.sprite(b.x-4,2,"...d.d...","ddddddddd",".ddddddd.");
      if(fast)d.sprite(fast.x-2,0,fast.v<0?"...k.":".k...","kkkkk");
      for(const m of mines)d.sprite(m-1,8,"d.d",".d.","d.d");
      if(splash)for(let i=0;i<7;i++)d.dot(splash.x+(6-splash.ttl)*Math.cos(i*.5),5-(6-splash.ttl)*Math.sin(i*.5),"d");
      // The centre column is the actual launch bearing. Torpedoes pass in front.
      d.bar(x,1,1,14,"!");d.bar(x-3,7,2,1,"!");d.bar(x+2,7,2,1,"!");
      for(const b of shots)d.bar(b.x,b.y,1,2,"a");
      for(let i=0;i<ammo;i++)d.dot(1+i*2,15,"d");
    }};
  }

  function trails(g,d){
    const trail=new Map(),dirs=[1,-1,64,-64];
    let p,rival,dir,ai,delay=0,won=false;
    const free=i=>i>63&&i<960&&i%64!==0&&i%64!==63&&!trail.has(i);
    function start(){
      p=8*64+9;rival=7*64+54;dir=1;ai=-1;
      trail.clear();trail.set(p,"e");trail.set(rival,"i");g.detail="Green trail";
    }
    start();
    return {tick(k){
      if(delay){if(--delay===0)start();return;}
      const turn=k.y?64*k.y:k.x;
      if(turn&&turn!==-dir&&turn!==dir){dir=turn;g.cue="tick";}
      const options=dirs.filter(s=>free(rival+s));
      if(!options.includes(ai)||g.rand(Math.min(25,11+g.stage))===0){
        const room=s=>{let n=0;while(n<16&&free(rival+s*(n+1)))n++;return n;};
        options.sort((a,b)=>room(b)-room(a));ai=options[0]||0;
      }
      const next=p+dir;
      if(!free(next)||next===rival+ai){won=false;g.crash();delay=12;g.detail="Collision";return;}
      p=next;trail.set(p,"e");g.score++;
      if(!ai){won=true;g.stage++;g.score+=250;delay=12;g.detail="Rival trapped";return;}
      rival+=ai;trail.set(rival,"i");
    },draw(){
      d.bar(0,0,64,1,"h");d.bar(0,15,64,1,"h");d.bar(0,0,1,16,"h");d.bar(63,0,1,16,"h");
      trail.forEach((v,i)=>d.dot(i%64,Math.floor(i/64),v));
      for(const [pos,c] of [[p,"a"],[rival,"e"]]){
        const x=pos%64,y=Math.floor(pos/64);
        d.dot(x,y,c);d.dot(x,y+1,c);d.dot(x,y-1,c);
      }
      if(delay)d.bar((won?rival:p)%64-1,Math.floor((won?rival:p)/64),3,1,"a");
    }};
  }

  // A carrier breaks formation with a captured wing. Rescue it in flight
  // for two independent shot lanes, which also absorb the next hit.
  function squad(g,d){
    let y=8,fleet,bolts,shots,wing=false,cool=0,pod,wait=0;
    function formation(){
      fleet=seq(10).map(i=>({x:i===9?58:32+i%3*8,y:i===9?8:3+5*Math.floor(i/3),slot:i,leader:i===9,hp:i===9?2:1,flight:0}));
      shots=[];bolts=[];pod=null;
    }
    function hit(){if(!g.shield&&wing){wing=false;g.shield=16;}else g.crash();}
    function stats(){g.detail=wing?"Twin fire":pod?"Catch the blue wing":wait?"Next squad":"Targets "+fleet.length;}
    formation();stats();
    return {tick(k){
      y=clamp(y+k.y,wing?2:1,wing?13:14);
      if(wait){if(--wait===0){g.stage++;formation();stats();}return;}
      if(--cool<=0&&k.a){
        g.cue="fire";
        for(const lane of wing?[-1,1]:[0])shots.push({x:4,y:y+lane});
        cool=4;
      }
      if(fleet.length&&g.t%Math.max(14,32-g.stage)===0){
        const candidates=fleet.filter(t=>!t.flight);
        const t=candidates.find(t=>t.leader)||candidates[g.rand(candidates.length)];
        if(t){t.flight=1;t.base=t.y;}
      }
      for(const t of fleet){
        if(t.flight){
          t.flight++;t.x-=.8+Math.min(g.stage,10)*.055;
          t.y=clamp(t.base+4*Math.sin(t.flight*.14),1,14);
          if(t.x<=4&&abs(y-t.y)<2.2)hit();
          if(t.x<=0)t.flight=0;
        }else{
          t.x=(t.leader?58:32+t.slot%3*8)+Math.sin(g.t*.06)*2;
          t.y=(t.leader?8:3+5*Math.floor(t.slot/3))+Math.sin(g.t*.11)*1.3;
        }
      }
      if(fleet.length&&g.t%Math.max(10,24-g.stage)===0){
        const t=fleet[g.rand(fleet.length)];bolts.push({x:t.x,y:t.y});
      }
      for(const b of shots){
        b.x+=2;
        const t=fleet.find(t=>abs(b.x-t.x)<2.4&&abs(b.y-t.y)<1.6);
        if(!t)continue;
        b.x=70;
        if(--t.hp===0){
          if(t.leader&&!wing)pod={x:t.x+2,y:t.y};
          g.score+=t.flight?160:80;fleet.splice(fleet.indexOf(t),1);
        }
      }
      for(const b of bolts){
        b.x-=1.3;
        if(b.x<5&&abs(b.y-y)<(wing?2.3:1.55)){hit();b.x=-1;}
      }
      shots=shots.filter(b=>b.x<64);bolts=bolts.filter(b=>b.x>=0);
      if(pod){
        pod.x-=1;
        if(pod.x<6&&abs(pod.y-y)<2.5){wing=true;g.score+=300;pod=null;}
        else if(pod.x<0)pod=null;
      }
      if(!fleet.length&&!pod){g.score+=300;wait=12;}
      stats();
    },draw(){
      for(let i=0;i<18;i++)d.dot(mod(i*17-g.t/3,64),i*7%16,i%2?"h":"j");
      for(const t of fleet){
        if(t.leader){
          d.sprite(t.x-2,t.y-1,"e.ebe",".e*ee","e.ebe");
          if(!wing)d.sprite(t.x+2,t.y-1,".#.","dd.",".#.");
        }else{
          const c=t.slot%2?"f":"b",tip=g.t%6<3?c:".";
          d.sprite(t.x-2,t.y-1,tip+c+"."+c,c+"*"+c+".",tip+c+"."+c);
        }
      }
      for(const b of shots)d.bar(b.x,b.y,2,1,"#");
      for(const b of bolts)d.bar(b.x,b.y,2,1,"!");
      if(pod)d.sprite(pod.x-1,pod.y-1,".#.","ddd",".#.");
      g.cue="fire";
        for(const lane of wing?[-2,2]:[0])d.sprite(0,y+lane-1,"!a...",".a#aa","!a...");
    }};
  }

  function arena(g,d){
    let x=32,y=8,bots,people,shots,cool=0,wait=0,saved=0;
    const dist=o=>Math.hypot(o.x-x,o.y-y);
    function wave(){
      x=32;y=8;shots=[];
      bots=seq(Math.min(20,7+g.stage)).map(i=>({x:i%2?2+g.rand(18):43+g.rand(18),y:2+g.rand(12)}));
      people=seq(3).map(i=>({x:9+i*19+g.rand(8),y:3+g.rand(10)}));
    }
    function stats(){g.detail="Saved "+saved+" · Bots "+bots.length;}
    wave();stats();
    return {tick(k){
      if(wait){if(--wait===0){g.stage++;wave();stats();}return;}
      x=clamp(x+k.x,2,61);y=clamp(y+k.y,2,13);
      for(const b of bots){
        if(g.t%Math.max(2,5-Math.floor(g.stage/3)))break;
        const a=Math.atan2(y-b.y,x-b.x)+(g.rand(9)-4)*.085;
        b.x+=Math.cos(a);b.y+=Math.sin(a);
      }
      const sx=Number(!!(k.mask&64))-Number(!!(k.mask&32)),sy=Number(!!(k.mask&256))-Number(!!(k.mask&128));
      if(--cool<=0&&(sx||sy)){
        cool=3;
        const a=Math.atan2(sy,sx);
        g.cue="fire";shots.push({x,y,dx:Math.cos(a),dy:Math.sin(a)});
      }
      for(const b of shots){
        for(let i=0;i<2;i++){
          b.x+=b.dx;b.y+=b.dy;
          const index=bots.findIndex(o=>Math.hypot(o.x-b.x,o.y-b.y)<1.6);
          if(index>=0){bots.splice(index,1);g.score+=100;b.x=-1;break;}
        }
      }
      shots=shots.filter(b=>b.x>0&&b.y>0&&b.x<63&&b.y<15);
      for(const b of bots)if(dist(b)<1.7&&g.crash()){b.x=x<32?61:2;}
      people=people.filter(p=>{if(dist(p)>1.7)return true;saved++;g.score+=1000;return false;});
      if(!bots.length)wait=12;
      stats();
    },draw(){
      const c=["!","*","e","d","f"][Math.floor(g.t/12)%5];
      for(const j of [0,15])d.bar(0,j,64,1,c);
      for(const i of [0,63])d.bar(i,0,1,16,c);
      for(const p of people)d.sprite(p.x-1,p.y-1,".b.","fff","#.#");
      for(const b of bots)d.sprite(b.x-1,b.y-1,"!e!","!!!","!.!");
      for(const b of shots)d.line(b.x,b.y,b.x-b.dx,b.y-b.dy,c);
      d.sprite(x-1,y-1,".a.","@a@","a.a");
    }};
  }

  // A six-round cylinder and an independent seven-position gun arm.
  // Bullets cross each LED in turn, chipping away at the cactus.
  function showdown(g,d){
    const gold="*",edge=1,bottom=15;
    let left,right,shots,cacti,wagon,wait=0,aimDelay=0,won=false;
    const gun=(x,dir)=>({x,dir,y:8,tilt:0,rounds:6,cool:dir===1?0:14});
    function roundStart(){
      left=gun(4,1);right=gun(59,-1);shots=[];aimDelay=0;cacti=new Set();
      function cactus(x,y){
        const shape=["..x..","..x.x","x.x.x","x.xxx","xxx..","..x..","..x.."];
        shape.forEach((s,j)=>{for(let i=0;i<5;i++)if(s[i]==="x")cacti.add(64*(y+j-3)+x+i-2);});
      }
      if(g.stage===1)cactus(32,8);
      else{cactus(23,5);cactus(41,11);}
      wagon=g.stage>=3?8:null;stats();
    }
    function stats(){
      g.detail=wait?(won?"Duel won":"Hit!"):(left.rounds?"Ammo "+left.rounds+"/6":"Reloading")+" · Aim "+
        (left.tilt===0?"level":abs(left.tilt)+(left.tilt<0?" up":" down"));
    }
    function fire(f){
      if(f.cool>0)return;
      g.cue="fire";const slope=f.tilt*.115;
      shots.push({x:f.x+5*f.dir,y:f.y+slope*5,dx:f.dir,dy:slope});
      f.cool=--f.rounds?(f===left?5:Math.max(8,17-g.stage)):23;
    }
    function outfit(f){
      const x=f.x,y=f.y;
      if(wait&&won===(f===right)){
        d.sprite(x-3,y+1,"..***..","*******");return;
      }
      d.sprite(x-2,y-3,f===left?".***.":".*.*.","*****",".***.","..*..",".***.",".*.*.");
      d.line(x,y,x+4*f.dir,y+f.tilt*.55,"a");
      d.dot(x+5*f.dir,y+f.tilt*.55,"a");
      for(let i=0;i<f.rounds;i++)d.dot((f.dir===1?1:62)+f.dir*2*i,0,"e");
    }
    roundStart();
    return {tick(k){
      if(wait){if(--wait===0){if(won)g.stage++;roundStart();}return;}
      for(const f of [left,right])if(f.cool&&--f.cool===0&&!f.rounds)f.rounds=6;
      left.y=clamp(left.y+k.y,4,13);
      if(!k.x)aimDelay=0;
      else if(!aimDelay||k.pressed&3){left.tilt=clamp(left.tilt+k.x,-3,3);aimDelay=2;}
      else aimDelay--;
      if(k.a)fire(left);
      if(g.t%Math.max(3,7-Math.floor(g.stage/2))===0){
        const step=g.rand(3)-1;
        right.y=clamp(right.y+step,4,13);
      }
      const aim=clamp(round((left.y-right.y)/6),-3,3);
      if(g.t%3===0)right.tilt+=sign(aim-right.tilt);
      fire(right);
      if(wagon!==null)wagon=8+round(5*Math.sin(g.t*.06));
      for(const shot of shots){
        // Three substeps for the player, two for the robot.
        for(let i=0;i<(shot.dx>0?3:2);i++){
          shot.x+=shot.dx;shot.y+=shot.dy;
          if(shot.y<edge||shot.y>bottom){
            shot.y=shot.y<edge?2*edge-shot.y:2*bottom-shot.y;shot.dy=-shot.dy;
          }
          const cell=round(shot.y)*64+shot.x;
          if(cacti.has(cell)){
            cacti.delete(cell);
            for(const step of [-64,64,-1,1])cacti.delete(cell+step);
            shot.done=true;break;
          }
          if(wagon!==null&&abs(shot.x-32)<=2&&abs(shot.y-wagon)<=1){shot.done=true;break;}
          const target=shot.dx>0?right:left;
          if(abs(shot.x-target.x)<=1&&round(shot.y)>=target.y-3&&round(shot.y)<=target.y+2){
            shot.done=true;
            if(target===left&&!g.crash())break;
            won=target===right;if(won)g.score+=150+left.rounds*10;
            wait=10;shots=[];stats();return;
          }
        }
      }
      shots=shots.filter(s=>!s.done&&s.x>=0&&s.x<64);stats();
    },draw(){
      for(const n of cacti)d.dot(n%64,Math.floor(n/64),gold);
      if(wagon!==null)d.sprite(30,wagon-1,"*****","*****",".*.*.");
      outfit(left);outfit(right);
      for(const s of shots)d.bar(s.x-(s.dx>0?1:0),s.y,2,1,"a");
    }};
  }

  // The airborne acrobat launches their partner from the other end.
  // Moving the pivot changes the lever arm and hence the height of flight.
  function seesaw(g,d){
    const goal=16;
    const balloons=[[".k.","kkk",".g."],[".*.","***",".b."],[".d.","ddd",".#."]];
    let pivot,raised,x,y,vx,vy,balls,hits,limit,partner,wait=0,clear=false,pace;
    function stats(){g.detail=wait?(clear?"Ring clear":"Miss!"):"Balloons "+hits+" / "+goal;}
    function drop(){
      x=pivot+raised*4;y=9.5;vx=-raised*.5;vy=0;limit=0;
    }
    function ring(){
      pivot=32;raised=-1;partner=hits=0;pace=Math.min(1.45,1+.05*(g.stage-1));
      balls=seq(36).map(i=>({x:2+(i%12)*5+(Math.floor(i/12)%2)*2,y:1+3*Math.floor(i/12)}));
      drop();stats();
    }
    function clown(cx,cy,air,id){
      const color=air?"a":"i";
      d.dot(cx,cy-1,color);
      d.bar(cx-1,cy,3,1,id?"f":"e");
      if(id)d.dot(cx,cy+1,color);
      else{d.dot(cx-1,cy+1,color);d.dot(cx+1,cy+1,color);}
    }
    ring();
    return {tick(k){
      if(wait){if(--wait===0){if(clear){g.stage++;ring();}else{drop();stats();}}return;}
      pivot=clamp(pivot+k.x,7,56);
      if(k.pressed&16){raised*=-1;g.cue="tick";}
      for(const b of balls)b.x=2+mod(b.x-2+(b.y===4?-.24:.2)*pace,60);
      for(let step=0;step<2;step++){
        const dt=pace*.5;
        x+=vx*dt;y+=vy*dt+.055*dt*dt;vy+=.11*dt;
        if(x<2||x>61){x=x<2?4-x:122-x;vx=-vx;}
        if(y<1.5){y=1.5;vy=abs(vy);}
        if(vy<0){
          const n=balls.findIndex(b=>abs(b.x-x)<1.9&&abs(b.y-y+1)<1.2);
          if(n>=0){
            balls.splice(n,1);hits++;g.score+=20;
            if(--limit<=0)vy=.18;
            if(hits>=goal){g.score+=200;clear=true;wait=10;break;}
          }
        }
        if(y<11.5||vy<=0)continue;
        const contact=(x-pivot)*raised;
        if(contact>=-.5&&contact<=7.5){
          g.cue="jump";const leverage=clamp(contact/6,0,1);
          x=pivot-raised*5;y=11.4;raised*=-1;partner=1-partner;
          vx=(g.rand(64)<x?-1:1)*(.47+g.rand(32)/100);
          vy=-(1.17+.42*leverage);limit=1+round(leverage*2);
        }else{
          if(g.crash()){wait=8;clear=false;}else drop();
        }
        break;
      }
      stats();
    },draw(){
      for(const b of balls)d.sprite(round(b.x)-1,b.y-1,...balloons[(b.y-1)/3]);
      d.line(pivot-raised*6,15,pivot+raised*6,13,"c");
      d.bar(pivot-1,15,3,1,"h");d.dot(pivot,14,"h");
      d.dot(pivot+raised*6,13,"@");
      clown(pivot-raised*5,13,false,1-partner);
      if(!wait||clear)clown(round(x),round(y),true,partner);
      else d.sprite(round(x)-1,12,"!.!",".!.","!.!");
    }};
  }

  // Terrain and launch sites share world coordinates. Projectiles move
  // relative to the screen, including the initial drift of a falling bomb.
  function canyon(g,d){
    const terrain=["#","e","c","g"];
    const floor=u=>round(13+1.35*Math.sin(u*.13)+.8*Math.sin(u*.24));
    const roof=u=>round(2+.95*Math.sin(u*.105)+.65*Math.sin(u*.18));
    let scroll=0,x=10,y=7,fuel=70,tanks=0,gun=0,rack=0,next=25;
    let sites=[],shots=[],bursts=[];
    function populate(){
      while(next<scroll+68){
        const tank=(next-25)%30===0;
        sites.push({u:next,y:floor(next)-2,tank,flying:false});
        next+=15;
      }
    }
    function stats(){g.detail="Fuel "+Math.ceil(fuel)+"% · Tanks "+tanks;}
    function burst(x,y){bursts.push({x,y,life:5});}
    function crash(){
      if(!g.crash())return;
      burst(x,y);x=10;y=7;fuel=70;
    }
    populate();stats();
    return {tick(k){
      const speed=1+Math.min(.6,(g.stage-1)*.08);
      g.motor=-(speed*.77+.08*k.x);
      scroll+=speed;g.stage=1+Math.floor(scroll/120);
      if(g.t%3===0)g.score++;
      x=clamp(x+k.x,4,34);y=clamp(y+k.y,2,14);
      fuel-=.5;
      for(const b of bursts){b.life--;b.x-=speed;}
      bursts=bursts.filter(b=>b.life);
      populate();
      for(const s of sites){
        const gap=s.u-scroll-x;
        if(!s.tank&&gap>0&&gap<17&&g.t%3===0)s.flying=true;
        if(s.flying)s.y-=.53;
      }
      if(gun)gun--;
      if(rack)rack--;
      if(k.a&&!gun){g.cue="fire";shots.push({x:x+2,y,bomb:false});gun=4;}
      if((k.mask&buttons.bomb)&&!rack){g.cue="torpedo";shots.push({x,y:y+1,bomb:true,vy:.24});rack=6;}
      for(const p of shots){
        // Step across every LED so narrow launchers cannot be skipped.
        const n=p.bomb?2:3;
        if(p.bomb)p.vy+=.27;
        for(let i=0;i<n;i++){
          p.x+=p.bomb ? .32 : 1;
          if(p.bomb)p.y+=p.vy/n;
          const u=p.x+scroll;
          const hit=sites.find(s=>!s.dead&&abs(u-s.u)<(s.tank?2:1.5)&&abs(s.y-p.y)<1.6);
          if(hit){
            hit.dead=p.dead=true;burst(hit.u-scroll,hit.y);
            g.cue="boom";if(hit.tank){tanks++;fuel=Math.min(100,fuel+26);g.score+=100;}
            else g.score+=50;
            break;
          }
          if(p.x>63||p.y>=floor(u)||p.y<=roof(u)){p.dead=true;break;}
        }
      }
      shots=shots.filter(p=>!p.dead);
      sites=sites.filter(s=>!s.dead&&s.u>=scroll-2&&s.y>roof(s.u));
      const u=scroll+x;
      if(fuel<=0||y-1<=roof(u)||y+1>=floor(u)||
        sites.some(s=>abs(s.u-u)<3.5&&abs(s.y-y)<2.5))crash();
      stats();
    },draw(){
      const color=terrain[(g.stage-1)%terrain.length];
      for(let i=0;i<64;i++){
        const u=scroll+i,hi=roof(u),lo=floor(u);
        d.bar(i,1,1,hi,color);d.bar(i,lo,1,16-lo,color);
        d.dot(i,lo,"b");d.dot(i,hi,"j");
      }
      for(const s of sites){
        const sx=round(s.u-scroll);
        if(s.tank)d.sprite(sx-1,s.y-1,".*.","*e*","***");
        else d.sprite(sx-1,round(s.y)-1,".!.",".a.","!.!");
      }
      for(const p of shots){
        if(p.bomb)d.sprite(p.x,p.y-1,"b","*");
        else d.bar(p.x-1,p.y,2,1,"d");
      }
      for(const b of bursts){
        const r=1+(5-b.life)%3;
        for(const v of [-1,1])d.line(b.x-r,b.y-r*v,b.x+r,b.y+r*v,b.life%2?"!":"*");
      }
      d.sprite(x-2,y-1,".ad..","aaaaa",".aa..");
      d.dot(x-3,y,g.t%2?"!":"b");
      d.bar(0,0,Math.ceil(fuel/5),1,fuel<20?"!":"*");
    }};
  }

  // Pixix: an unfinished line divides the field only once it reconnects
  // with safe ground. Flood from the spinner to find the side to keep open.
  function territory(g,d){
    const border=[],colors=["!","*","e","#","f"],area=62*14;
    for(let x=0;x<64;x++)border.push(x);
    for(let y=1;y<16;y++)border.push(y*64+63);
    for(let x=62;x>=0;x--)border.push(960+x);
    for(let y=14;y>0;y--)border.push(y*64);
    const index=(x,y)=>round(y)*64+round(x);
    let grid,p,anchor,trace,captured,tint,spark,wait=0,stuck=0;
    let x,y,vx,vy,spin,arm,echo;
    function segment(){
      const dx=3*Math.cos(spin),dy=3*Math.sin(spin),points=[];
      for(let j=-4;j<=4;j++){
        const a=round(x+dx*j/4),b=round(y+dy*j/4),i=index(a,b);
        if(a>0&&a<63&&b>0&&b<15&&grid[i]<2)points.push(i);
      }
      return points;
    }
    function field(){
      grid=Array(1024).fill(0);
      for(const i of border)grid[i]=2;
      p=anchor=index(31,15);trace=[];captured=stuck=0;tint=3;spark=16;
      x=g.stage%2?48:15;y=7;vx=g.stage%2?.54:-.54;vy=.37;spin=-.8;echo=[];arm=segment();
      stats();
    }
    function stats(){
      g.detail=wait?"Field clear":"Area "+Math.floor(100*captured/area)+"% / 75%";
    }
    function close(){
      const seed=index(x,y),q=[seed],seen=new Set(q);
      for(let j=0;j<q.length;j++)for(const delta of [-1,1,-64,64]){
        const n=q[j]+delta;
        if(!grid[n]&&!seen.has(n)){q.push(n);seen.add(n);}
      }
      for(let n=65;n<959;n++)if(grid[n]<2&&!seen.has(n)){
        grid[n]=tint;captured++;g.score++;
      }
      trace=[];echo=[];tint=7-tint;
      if(captured*4>=area*3){g.score+=250;wait=10;}
      stats();
    }
    function cut(){
      if(!g.crash())return;
      for(const i of trace)grid[i]=0;
      trace=[];p=anchor;stuck=0;
    }
    field();
    return {tick(k){
      if(wait){if(--wait===0){g.stage++;field();}return;}
      const horizontal=k.x&&(!k.y||k.pressed&3);
      const u=p%64+(horizontal?k.x:0),v=Math.floor(p/64)+(horizontal?0:k.y);
      const next=index(u,v);
      if(u>=0&&u<64&&v>=0&&v<16&&next!==p&&grid[next]!==1){
        stuck=0;
        if(grid[next]===0){
          if(!trace.length)anchor=p;
          trace.push(next);grid[next]=1;p=next;
          if(arm.includes(p))cut();
        }else{
          p=anchor=next;
          if(trace.length)close();
        }
      }else if(trace.length&&++stuck>20)cut();
      if(wait)return;

      // A perimeter spark keeps moving even while the pen rests on a rail.
      if(g.t%Math.max(1,3-Math.floor(g.stage/3))===0)spark=(spark+1)%border.length;
      if(p===border[spark]||p===border[mod(spark-1,border.length)])cut();
      const pace=Math.min(1.65,1+(g.stage-1)*.08);
      if(grid[index(x+vx*pace,y)]>=2)vx=-vx;
      if(grid[index(x+vx*pace,y)]<2)x+=vx*pace;
      if(grid[index(x,y+vy*pace)]>=2)vy=-vy;
      if(grid[index(x,y+vy*pace)]<2)y+=vy*pace;
      spin+=.23*pace;
      echo.unshift(arm);if(echo.length>3)echo.pop();
      arm=segment();
      if(arm.some(i=>grid[i]===1))cut();
    },draw(){
      const point=(i,c)=>d.dot(i%64,Math.floor(i/64),c);
      for(let n=0;n<1024;n++){
        const k=grid[n];
        if(!k)continue;
        if(k===1||k===2)point(n,k===1?"a":"k");
        else if(!grid[n-1]||!grid[n+1]||!grid[n-64]||!grid[n+64])point(n,"k");
        else point(n,k===3?"i":"j");
      }
      for(let j=echo.length-1;j>=0;j--)for(const n of echo[j])if(!grid[n])point(n,colors[mod(Math.floor(g.t/3)-j-1,5)]);
      for(const n of arm)if(!grid[n])point(n,colors[Math.floor(g.t/3)%5]);
      d.dot(x,y,"a");
      point(border[mod(spark-1,border.length)],"b");point(border[spark],"!");
      point(p,"*");
      if(!trace.length){
        const px=p%64,py=Math.floor(p/64);
        d.dot(px-1,py,"*");d.dot(px+1,py,"*");
      }
    }};
  }

  // Three independent launchers. Interceptors fly to the position
  // selected at launch. A lingering burst can set off a chain of hits.
  function command(g,d){
    const cities=[10,17,24,39,46,53].map(x=>({x,alive:true}));
    const bases=[3,32,60].map(x=>({x,ammo:0}));
    let x=32,y=7,last=0,held=0,cool=0,wait=0,remaining,until,threats,shots,bursts;
    const living=()=>cities.filter(c=>c.alive);
    function stats(){
      const ammo=bases.reduce((sum,b)=>sum+b.ammo,0);
      g.detail=wait?"Sector clear":"Cities "+living().length+"/6 · Ammo "+ammo+" · Incoming "+(remaining+threats.length);
    }
    function incoming(){
      const live=living();
      if(!live.length){remaining=0;return;}
      const candidates=live.filter(c=>!threats.some(t=>t.city===c));
      const pool=candidates.length?candidates:live;
      const city=pool[g.rand(pool.length)];
      const start=clamp(city.x+g.rand(29)-14,1,62);
      threats.push({start,x:start,y:0,city,step:1/Math.max(23,52-2*g.stage+g.rand(7))});
      remaining--;
    }
    function wave(){
      for(const b of bases)b.ammo=5;
      for(const c of cities)c.alive=true;
      threats=[];shots=[];bursts=[];remaining=Math.min(13,5+g.stage);
      until=20;cool=held=last=0;
      incoming();incoming();
      for(const t of threats){t.y=1.5+g.rand(3);t.x=t.start+(t.city.x-t.start)*t.y/14;}
      stats();
    }
    function launch(){
      const ready=bases.filter(b=>b.ammo>0);
      if(!ready.length)return;
      const base=ready.reduce((a,b)=>abs(a.x-x)<=abs(b.x-x)?a:b);
      g.cue="fire";base.ammo--;cool=5;
      shots.push({start:base.x,x:base.x,y:13,tx:x,ty:y});
    }
    function burst(x,y,chain=false){bursts.push({x,y,age:chain?3:0,r:chain?2:1});}
    wave();
    return {tick(k){
      if(wait){if(--wait===0){g.stage++;wave();}return;}
      held=k.x&&last===k.x?held+1:0;last=k.x;
      x=clamp(x+k.x*(held>=3?2:1),1,62);y=clamp(y+k.y,1,12);
      if(cool)cool--;
      if(k.a&&!cool)launch();
      if(remaining&&--until===0){incoming();until=Math.max(11,25-g.stage);}
      for(const b of bursts)b.r=1+3.1*Math.sin(Math.PI*++b.age/13);
      bursts=bursts.filter(b=>b.age<13);
      shots=shots.filter(s=>{
        const dx=s.tx-s.x,dy=s.ty-s.y,length=Math.hypot(dx,dy);
        if(length<=2.4){g.cue="boom";burst(s.tx,s.ty);return false;}
        s.x+=2.4*dx/length;s.y+=2.4*dy/length;return true;
      });
      threats=threats.filter(t=>{
        t.y+=14*t.step;t.x=t.start+(t.city.x-t.start)*t.y/14;
        if(bursts.some(b=>Math.hypot(t.x-b.x,t.y-b.y)<=b.r+.4)){
          g.score+=50;burst(t.x,t.y,true);return false;
        }
        if(t.y<13.7)return true;
        if(t.city.alive){t.city.alive=false;g.crash();}
        burst(t.city.x,14);return false;
      });
      if(!remaining&&!threats.length&&!bursts.length&&g.state==="playing"){
        g.score+=25*living().length;wait=11;
      }
      stats();
    },draw(){
      d.bar(0,15,64,1,"d");
      for(const b of bases){
        d.bar(b.x-3,14,7,1,"d");d.bar(b.x-1,13,3,1,"d");
        if(b.ammo)d.bar(b.x-2,14,b.ammo,1,"h");
      }
      for(const c of cities){
        if(c.alive)d.sprite(c.x-2,12,"..#..",".i#i.","#i#i#");
        else d.bar(c.x-2,14,5,1,"j");
      }
      for(const t of threats){d.line(t.start,0,t.x,t.y,"!");d.dot(t.x,t.y,"a");}
      for(const s of shots){d.line(s.start,13,s.x,s.y,"#");d.dot(s.x,s.y,"a");d.dot(s.tx,s.ty,"f");}
      for(const b of bursts){
        const r=round(b.r),color=["a","*","b","!","f","@","e"][Math.floor(b.age/2)];
        for(let i=-r;i<=r;i++)for(let j=-r;j<=r;j++){
          const rr=i*i+j*j;
          if(rr<=r*r&&round(b.y)+j<=14)d.dot(b.x+i,b.y+j,rr>(r-1)*(r-1)?color:"g");
        }
      }
      d.bar(x-1,y,3,1,"@");d.bar(x,y-1,1,3,"@");
    }};
  }

  // Carve three-pixel-wide passages around a one-pixel centreline. Every
  // legal centre has a full 3 × 3 footprint, even at bends and junctions.
  function maze(g,d){
    const xs=[2,8,14,20,28,32,36,44,50,56,61],ys=[2,7,13];
    const pos=(col,row)=>ys[row]*64+xs[col],start=pos(1,1);
    const directions=[-1,1,-64,64];
    const powerSteps=Math.round(4000/entries.find(e=>e.id===g.id).ms);
    const open=new Set(),floor=new Set(),links=new Map(),walls=[],dots=new Set();
    let p,dir,turn,stride,foes,cells,power,pending=0;
    function carve(a,b){
      const step=a%64===b%64?64:1;
      for(let i=a;i<=b;i+=step){
        open.add(i);
        for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)floor.add(i+64*dy+dx);
      }
      // Fill each corridor end to end. Neighbouring segments share one
      // dot at the junction, even if they have different lengths.
      const length=(b-a)/step,gaps=Math.ceil(length/3);
      for(let i=0;i<=gaps;i++)dots.add(a+step*round(length*i/gaps));
    }
    const gate=pos(5,0),bay=pos(5,1),tunnel=pos(0,1)-2;
    const roles=[
      {ink:"!",corner:pos(10,0)}, // Pursue directly.
      {ink:"f",corner:pos(0,0)},  // Ambush ahead.
      {ink:"@",corner:pos(10,2)}, // Intercept from the other side.
      {ink:"b",corner:pos(0,2)}   // Retreat at close range.
    ];
    let doorstep,patrol,phaseLeft;
    function nextTo(i,v){
      if(i===tunnel&&v===-1)return tunnel+63;
      if(i===tunnel+63&&v===1)return tunnel;
      return i+v;
    }
    function reset(){
      p=start;dir=1;turn=0;stride=0;patrol=true;phaseLeft=40;
      const interval=Math.max(26,48-3*g.stage);
      foes=roles.map((role,j)=>({...role,at:j?null:bay,mode:j?"waiting":"home",
        last:null,reverse:false,ready:g.t+(j?j*interval:6)}));
    }
    function lap(){
      open.clear();floor.clear();links.clear();dots.clear();walls.length=0;
      for(const row of [0,2]){
        const gap=(g.stage+row/2)%2?8:1;
        for(let col=0;col<10;col++)if(col!==gap)carve(pos(col,row),pos(col+1,row));
        const first=Math.min(1,row),last=first+1;
        const extra=g.stage%3===0?(gap===1?9:1):(gap===1?8:2);
        for(const col of [0,3,4,6,7,10,gap,gap+1,extra])carve(pos(col,first),pos(col,last));
      }
      for(const col of [0,1,2,3,6,7,8,9])carve(pos(col,1),pos(col+1,1));
      // The centre line continues through both edges. The three-pixel
      // opening is shared by movement, route finding, rendering and hits.
      for(const x of [0,1,62,63])open.add(tunnel+x);
      for(const x of [0,63])for(const dy of [-64,0,64])floor.add(tunnel+x+dy);
      dots.add(tunnel);
      for(const i of open)links.set(i,directions.map(v=>nextTo(i,v)).filter(n=>open.has(n)));
      for(let i=0;i<1024;i++){
        if(floor.has(i))continue;
        const x=i%64,y=Math.floor(i/64);
        if(x>=31&&x<=33&&y>=4&&y<=8)continue;
        const edge=i<64||i>=960||x===0||x===63;
        const outline=edge||directions.some(v=>floor.has(i+v));
        walls.push({x,y,color:outline?"h":"j"});
      }
      reset();power=0;
      doorstep=distances(gate);
      cells=new Set(roles.map(role=>role.corner));
      dots.delete(start);
      for(const cell of cells)dots.delete(cell);
      stats();
    }
    function stats(){
      g.detail=dots.size+" dot"+(dots.size===1?"":"s")+
        (power?" · Power "+Math.ceil(4*power/powerSteps)+" s":patrol?" · Patrol":" · Chase");
    }
    function distances(from){
      const dist=new Map([[from,0]]),q=[from];
      for(let i=0;i<q.length;i++)for(const n of links.get(q[i])){
        if(!dist.has(n)){dist.set(n,dist.get(q[i])+1);q.push(n);}
      }
      return dist;
    }
    // Each bot commits to a corridor. Only a phase change or a battery
    // can reverse its direction before the next junction.
    function reverseHunters(){
      for(const f of foes)if(f.mode==="hunt")f.reverse=true;
    }
    function ahead(steps){
      let point=p;
      for(let j=0;j<steps;j++){
        const next=nextTo(point,dir);
        if(!open.has(next))break;
        point=next;
      }
      return point;
    }
    function target(f){
      if(patrol)return f.corner;
      if(f.ink==="!")return p;
      if(f.ink==="f")return ahead(6);
      if(f.ink==="b")return distances(p).get(f.at)<=12?f.corner:p;

      // Aim past the player's projected path, away from the red bot.
      // Snap the target to an actual passage on this wide, shallow board.
      const pivot=ahead(3),red=foes[0].mode==="hunt"?foes[0].at:gate;
      const x=pivot%64,y=Math.floor(pivot/64);
      const tx=x+clamp(x-red%64,-10,10),ty=y+clamp(y-Math.floor(red/64),-6,6);
      let best=pivot,nearest=Infinity;
      for(const n of open){
        const dx=n%64-tx,dy=Math.floor(n/64)-ty,cost=dx*dx+dy*dy;
        if(cost<nearest){best=n;nearest=cost;}
      }
      return best;
    }
    function advanceBot(f){
      const available=links.get(f.at).filter(n=>!foes.some(b=>b.mode==="hunt"&&b.at===n));
      if(!available.length)return;
      const forward=available.filter(n=>n!==f.last);
      let next;
      if(f.reverse&&available.includes(f.last))next=f.last;
      else if(!forward.length)next=available[0];
      else if(forward.length===1)next=forward[0];
      else if(power)next=forward[g.rand(forward.length)];
      else{
        const dist=distances(target(f));
        next=forward.reduce((a,b)=>dist.get(a)<=dist.get(b)?a:b);
      }
      f.last=f.at;f.at=next;f.reverse=false;
    }
    // The single bay and its hatch are reserved from entry to departure.
    // Captured bots take priority over new arrivals at the next vacancy.
    function moveBots(){
      if(!power&&--phaseLeft===0){
        patrol=!patrol;
        phaseLeft=patrol?Math.max(24,46-3*g.stage):140+10*g.stage;
        reverseHunters();
      }
      if(!foes.some(f=>f.mode==="home"||f.mode==="out"||f.mode==="dock")){
        const back=foes.find(f=>f.mode==="return"&&f.at===gate);
        if(back)back.mode="dock";
        else if(!power){
          const next=foes.find(f=>f.mode==="waiting"&&f.ready<=g.t);
          if(next){next.at=bay;next.mode="home";next.ready=g.t+6;}
        }
      }
      // Ten ticks per second. Stagger the four ghosts and keep the
      // pilot faster even at the highest level.
      const speed=power?3:Math.min(8,5+Math.floor((g.stage-1)/2));
      for(let j=0;j<foes.length;j++){
        const f=foes[j];
        if(f.mode==="waiting")continue;
        if(f.mode==="home"){
          if(power||g.t<f.ready)continue;
          f.mode="out";
        }
        if(f.mode==="out"){
          f.at-=64;
          if(f.at===gate){f.mode="hunt";f.last=null;f.reverse=false;}
        }else if(f.mode==="return"){
          for(let n=0;n<2&&f.at!==gate;n++){
            f.at=links.get(f.at).find(i=>doorstep.get(i)<doorstep.get(f.at));
          }
        }else if(f.mode==="dock"){
          f.at+=64;
          if(f.at===bay){f.mode="home";f.ready=g.t+25;}
        }else if((g.t*speed+j*3)%10<speed){
          advanceBot(f);
        }
      }
    }
    function encounter(){
      for(const f of foes){
        if(f.mode!=="hunt")continue;
        const dx=abs(f.at%64-p%64),dy=abs(Math.floor(f.at/64)-Math.floor(p/64));
        if(Math.min(dx,64-dx)+dy>2)continue;
        if(power){g.cue="bonus";g.score+=75;f.mode="return";}
        else if(g.crash()){reset();return true;}
      }
      return false;
    }
    lap();
    return {tick(k){
      if(pending){if(--pending===0){g.stage++;lap();}return;}
      if(power)power--;
      // A new turn replaces the buffered one. A held key does not override
      // the most recent tap. A reversal can be made between junctions.
      const input=k.pressed&15;
      if(input){
        const requested=directions.filter((v,i)=>input&(1<<i));
        turn=requested.find(v=>abs(v)!==abs(dir))||requested[0];
      }
      if(turn&&open.has(nextTo(p,turn))){dir=turn;turn=0;stride=0;}
      const next=nextTo(p,dir);
      if(open.has(next)){p=next;stride=stride%4+1;}
      else stride=0;
      if(dots.delete(p)){g.cue="tick";g.score+=10;}
      if(cells.delete(p)){g.cue="bonus";power=powerSteps;g.score+=20;reverseHunters();}
      if(!dots.size){g.score+=200;pending=10;g.detail="New maze";return;}
      if(encounter()){stats();return;}
      moveBots();encounter();
      stats();
    },draw(){
      const draw=(i,...shape)=>{
        const x=i%64,y=Math.floor(i/64);
        d.sprite(x-1,y-1,...shape);
        if(x===0||x===63)d.sprite(x===0?63:-2,y-1,...shape);
      };
      for(const wall of walls)d.dot(wall.x,wall.y,pending?"i":wall.color);
      for(const i of dots)d.dot(i%64,Math.floor(i/64),"d");
      for(const i of cells)draw(i,".c.",g.t%6<3?"ckc":"ccc",".c.");
      const hatchOpen=foes.some(f=>f.mode==="out"||f.mode==="dock");
      d.bar(31,5,3,1,hatchOpen?".":"c");
      d.bar(31,9,3,1,"h");
      for(const f of foes){
        if(f.mode==="waiting")continue;
        if(f.mode==="return"||f.mode==="dock"){
          draw(f.at,"...","k.k","...");
        }else{
          const c=power&&f.mode==="hunt"?(power<10&&g.t%4<2?"k":"#"):f.ink;
          draw(f.at,c+c+c,c+c+c,c+"."+c);
          // Keep the notch dark even while crossing a white dot.
          d.dot(f.at%64,Math.floor(f.at/64)+1,".");
        }
      }
      if(power)d.bar(0,0,Math.ceil(64*power/powerSteps),1,"c");
      // The centre marker keeps its CLI identity but shares the same
      // yellow as its eight neighbours. Only the leading pixel blinks.
      draw(p,"***","*a*","***");
      const front=nextTo(p,dir);
      if(stride<3)d.dot(front%64,Math.floor(front/64),".");
    }};
  }
  // Offsets and lengths in milliseconds in our 24 kHz mono arcade.wav.
  const samples={"intro":[0,1280],"over":[1300,1160],"sonar":[2480,1240],"radar":[3740,195],"boom":[3955,545],"torpedo":[4520,415],"engine":[4955,1350],"turbine":[6325,1640],"fire":[7985,167],"bounce":[8172,113],"tick":[8305,76],"brick":[8401,145],"pop":[8566,150],"jump":[8736,200],"bonus":[8956,398],"miss":[9374,488]};
  const looks=["LED","Glow","Trails","Trails+"];
  const scored={pixout:"brick",pixteroids:"boom",invaders:"boom",pixwar:"boom",seapix:"boom",
    pixlaga:"boom",pixotron:"boom",pixfight:"boom",pixcus:"pop",lunar:"bonus",pixix:"bonus",pixile:"boom"};
  const musical=new Set(["pixong","pixout","pixcus","pixman","pixlaga","invaders","pixix","pixade","pixfight","pixotron","pixramble","speed"]);
  // Presentation is separate from the rules. Only vacant LEDs can take a
  // fading trail. Each triple is a cell index, palette character and opacity.
  function cabinet(run){
    const {id,ms,name}=run.info;
    let last=null,look=-1,tail=[],demo=-1,wasTitle=false;
    const glow=new Map();
    function fade(s,mode){
      const now=s.rows.join(""),prev=last.rows.join("");
      const decay=Math.pow(mode===3 ? .68 : .49,ms/100);
      const result=[];
      for(let pos=0;pos<1024;pos++){
        if(now[pos]!=="."){glow.delete(pos);continue;}
        const ch=prev[pos];
        if(id==="seapix"&&ch==="!")continue;
        if(id==="pixwar"&&(pos%64<17||!"*!f".includes(ch)&&ch!=="."))continue;
        if(id==="pixman"){
          const x=pos%64,left=now[pos+(x?-1:63)],right=now[pos+(x===63?-63:1)];
          if((left!=="."&&left===right)||(now[pos-64]==="*"&&now[pos+64]==="*")){
            glow.delete(pos);continue;
          }
        }
        let light=glow.get(pos);
        if(ch!==".")light={code:ch.charCodeAt(0),level:255};
        if(!light)continue;
        light.level=Math.floor(light.level*decay);
        if(light.level<12){glow.delete(pos);continue;}
        glow.set(pos,light);result.push(pos,light.code,light.level);
      }
      return result;
    }
    function capture(mode=2,demoSound=false){
      const s=run.snapshot(),repeat=last&&s.run===last.run&&s.ticks===last.ticks;
      const title=demo>=0&&demo*ms<1600;
      if(title){s.rows=marquee(name);s.detail="Demo "+(entries.indexOf(run.info)+1)+" / "+entries.length+" · "+run.info.year;}
      const clean=!last||last.run!==s.run||last.lives!==s.lives||last.stage!==s.stage||
        s.state!=="playing"||look!==mode||mode<2||title||wasTitle;
      if(clean){glow.clear();tail=[];}
      else if(!repeat)tail=fade(s,mode);
      let cue="",music="";
      const audible=demo<0||demoSound;
      if(last&&!repeat&&audible){
        if(s.state==="lost"){
          if(musical.has(id))music="over";else cue="boom";
        }else if(s.run===last.run){
          cue=run.cue||"";
          if(s.lives<last.lives)cue=["pixcus","pixong","pixout","pixman"].includes(id)?"miss":"boom";
          else if(s.stage>last.stage)cue="bonus";
          else if(s.score>last.score&&scored[id])cue=scored[id];
          if(s.ticks===1&&s.run===1&&musical.has(id))music="intro";
        }
      }
      last=s;look=mode;wasTitle=title;
      const motor=audible&&s.state==="playing"?(run.motor||0):0;
      return {...s,tail,cue,music,motor};
    }
    function stepDemo(){
      demo++;
      if(demo*ms>=14500)return false;
      if(demo*ms>=1600){
        run.step(autoplay(id,run.rows(),run.ticks,run.detail));
        if(run.state==="lost")return false;
      }
      return true;
    }
    return {capture,stepDemo};
  }

  // Compact 3 × 5 marquee for the physical panel and its previews.
  function marquee(name){
    const glyphs={...font,B:"65656",C:"74447",D:"65556",F:"74644",H:"55755",I:"72227",
      J:"71157",K:"55655",L:"44447",N:"57775",P:"75744",S:"74717",T:"72222",U:"55557",
      W:"55775",X:"55255",Y:"55222",Z:"71247","-":"00700"};
    const r=seq(16).map(()=>Array(64).fill("."));
    function label(str,top,ink){
      let left=32-str.length*2;
      for(const ch of str){
        const glyph=glyphs[ch];
        if(glyph)for(let y=0;y<5;y++)for(let x=0;x<3;x++)if(glyph[y]&(4>>x))r[top+y][left+x]=ink;
        left+=4;
      }
    }
    label(name.toUpperCase(),2,"a");label("PRESS START",9,"@");
    return r.map(line=>line.join(""));
  }
  // Demo input uses exactly the same controls and collision rules as play.
  function autoplay(id,r,t,detail){
    const wave=n=>t%(2*n)<n,origin=c=>r.findIndex(row=>row.includes(c));
    const chase=(delta,lo,hi)=>delta<0?lo:delta>0?hi:0;
    switch(id){
      case "pixong":case "pixout":
        return chase(origin("a")-r.findIndex(row=>row.startsWith("@@"))-2,4,8);
      case "pixcus":{
        const y=origin("a");
        return y<0?0:chase(r[y].indexOf("a")-r[13].indexOf("@"),1,2);
      }
      case "pixwar":{
        const map=r.slice(1,15).map(row=>row.slice(1,15)).join("");
        const p=map.indexOf("@"),e=map.indexOf("!"),delta=[1,14,-1,-14];
        const face=["East","South","West","North"].findIndex(v=>detail.startsWith(v));
        const q=[p],seen=new Set(q),first=[];
        for(const v of q)for(let i=0;i<4;i++){
          const n=v+delta[i];
          if(map[n]==="h"||seen.has(n))continue;
          first[n]=v===p?i:first[v];seen.add(n);q.push(n);
        }
        if(face!==first[e])return t%2?0:mod(first[e]-face,4)===3?1:2;
        return r[8][40]==="a"?16:4;
      }
      case "pixix":return t%50<15?4:t%50<31?2:t%50<46?8:0;
      case "pixfight":return 16|(t%19<2?(wave(19)?4:8):0);
      case "seapix":return 16|(wave(20)?2:1);
      case "invaders":case "pixlaga":return 16|(wave(13)?8:4);
      case "pixramble":return 16|buttons.bomb|(t%39<2?4:t%39<4?8:0);
      case "pixteroids":return 16|(t%5?2:4);
      case "pixade":return [2,8,1,4,2,4,1,8][Math.floor(t/5)%8];
      case "pixotron":{
        // Only the demo aims for the player, with the same two sticks.
        const y=r.findIndex(row=>row.includes("@a@"));
        if(y<0)return 0;
        const x=r[y].indexOf("@a@")+1;
        let closest=Infinity,dx=0,dy=0;
        for(let j=1;j<14;j++)for(let i=1;i<61;i++){
          if(!r[j].startsWith("!e!",i))continue;
          const a=i+1-x,b=j+1-y,dist=abs(a)+abs(b);
          if(dist<closest){closest=dist;dx=a;dy=b;}
        }
        if(!isFinite(closest))return 0;
        const vertical=abs(dx)<=1,diagonal=abs(abs(dx)-abs(dy))<=1;
        const aim=(vertical?0:chase(dx,32,64))|((vertical||diagonal)?chase(dy,128,256):0);
        const move=vertical?chase(dx,1,2):diagonal?0:chase(dy,4,8);
        return aim|move;
      }
      case "pixile":return 16|(wave(24)?2:1)|(t%17<2?(wave(17)?4:8):0);
      case "speed":return (t%19<4?(wave(19)?2:1):0)|(t===5?4:0);
      case "night":return (t%8<3?(wave(8)?1:2):0)|(wave(14)?4:0);
      case "lunar":return t>=17&&t<19?1:t>=19&&t<25||t>=35&&t<41||t>=60&&t<62||t>=85&&t<90?4:t===25?8:0;
      case "pixman":return [1,4,2,8,2,4,1,8][Math.floor(t/7)%8];
    }
    return 0;
  }
  return {entries,create,buttons,cabinet,samples,looks};
})();
if(typeof module!=="undefined")module.exports=Arcade;
