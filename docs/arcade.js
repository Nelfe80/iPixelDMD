"use strict";
// PixelH for iPixel. All games use a fixed clock, the Maker palette and a
// 64 × 16 framebuffer. Hosts supply a bitmask, never an executable project.
const Arcade=(()=>{
  const buttons={left:1,right:2,up:4,down:8,action:16,aimLeft:32,aimRight:64,aimUp:128,aimDown:256};
  const titles=[
    ["speed",1979,"Speed Pix","Dodge traffic and collect diamonds. Steer with ← → and shift gears with ↑ ↓.","lrud","",95,traffic],
    ["pixteroids",1979,"Pixteroids","Break the rocks. Turn with ← →, thrust with ↑ and hold Space to fire.","lrua","Fire",100,space],
    ["night",1976,"Night Pixer","Follow the roadside posts. Steer with ← →, hold ↑ to accelerate or ↓ to brake.","lrud","",90,night],
    ["pixong",1972,"Pixong","Defend the left side with ↑ ↓. Use the paddle tips to change the angle. Shoot through the bright gate for a bonus.","ud","",85,pixong],
    ["pixout",1976,"Pixout","Clear three columns of vertical bricks. Move with ↑ ↓. The paddle tips give sharper angles.","ud","",85,pixout],
    ["pixwar",1973,"Pix War","Turn with ← → and move with ↑ ↓. Find the dot on the radar and fire down the corridor before the divider lights up.","lruda","Fire",130,corridor],
    ["invaders",1978,"Pix Invaders","Move with ↑ ↓ and fire with Space. Each green bunker blocks three shots from either side.","uda","Fire",100,invaders],
    ["lunar",1979,"Lunar Pixer","Tilt with ← →, thrust with ↑ and level out with ↓. Land upright and gently on the green pad when the light turns green.","lrud","",105,lunar],
    ["pixman",1980,"Pix-Man","Tap to move. Queue turns early. Clear all white dots. Batteries let you chase bots for 4 s.","lrud","",100,maze],
    ["seapix",1976,"Sea Pix","Lead the convoy with ← →. Fire with Space. Avoid the mines. Four tubes, then reload. Each escaped ship costs one life.","lra","Fire",100,sea],
    ["pixade",1976,"Pixade","Steer the bright green trail with the arrows. Trap your rival without crossing a wall or either trail.","lrud","",135,trails],
    ["pixlaga",1981,"Pixlaga","Dodge diving squadrons with ↑ ↓. Hit the green carrier twice and catch the blue wing for twin fire.","uda","Fire",100,squad],
    ["pixotron",1982,"Pixotron","Save the pink crew. Move with the arrows. Aim with ZQSD or WASD, or let auto-fire target the nearest robot.","lrud","",105,arena]
  ];
  // PixelH display tints, applied only to these games. Maker files always
  // use the standard palette, regardless of the previous game.
  const white="ffffff",dim="848994",ice="c8c8c8",green="5dff8a",blue="5aa8ff";
  const vector={"@":white,"#":ice,"*":white,b:white,c:white,d:ice,e:white,f:white,h:"252a34",i:dim,j:dim,k:white};
  const tints={
    pixong:{"@":white,f:white,h:dim,e:ice,"*":white},
    pixout:{"@":"2a8ad8",a:ice,d:"e2d63c",c:"2fa84a",b:"e0322a",e:ice,"*":"e8912a"},
    speed:{...vector,"#":white,j:ice,"!":white},night:vector,pixteroids:vector,
    lunar:{...vector,e:"80ffab",b:"ffae4a",k:"bdc9db",j:"656e7d"},
    pixwar:{"@":green,"#":green,c:"32a962",h:"176538",f:green,j:green,i:"55da80","*":green},
    invaders:{b:white,f:white,c:white,"@":"3dff5a",i:"3dff5a",e:"3dff5a","*":white},
    pixman:{"#":"53d8ff","*":"ffff00",a:"ffff00",d:white,h:"2038ff",j:"0c1866",c:"ffc0a8",f:"ff83bc",k:white,"!":"ff4040"},
    seapix:{d:blue,i:"3975c9"},pixade:{e:"4dff5a",i:"1c9a35",h:"19642c"},
    pixlaga:{f:"ff9ad0","#":"4080ff","!":"ff4040"},pixotron:{f:"ff40ff","!":"ff3030",e:"40ff40",d:"40ffff","*":"ffff40"}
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
        for(const x of [0,63])bar(x,4,1,8,"!");
      }
      return board.map(r=>r.join(""));
    }
    return {info,step,rows,get score(){return g.score},get state(){return g.state},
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
      const speed=.012+.005*gear+Math.min(.014,travel*.0005);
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
          if(o.gem){bonus+=100;flash=5;}else if(g.crash())gear=1;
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

  // Longitudinal rally. Bounce against y = 0/14 and the planes of the
  // paddles, including when a high-speed ball crosses a plane mid-tick.
  function pixong(g,d){
    let left=5,right=5,x=31,y=7,vx=-1,vy=.36,gate=4,flash=0,returns=0,goals=0,serve=0;
    function reset(){
      x=31;y=7;vx=-1;vy=(g.rand(2)?1:-1)*.36;serve=9;
    }
    function stats(){g.detail="Returns "+returns+" · Goals "+goals;}
    stats();
    return {tick(k){
      left=clamp(left+k.y,0,10);
      if(flash)flash--;
      if(serve){serve--;return;}
      if(g.t%3!==0&&x>39&&vx>0)right=clamp(right+sign(round(y-2)-right),0,10);
      const speed=Math.min(3.2,1.4+g.stage*.16);
      const steps=Math.ceil(speed);
      for(let i=0;i<steps;i++){
        const old=x;
        x+=vx*speed/steps;y+=vy*speed/steps;
        if(y<0||y>14){y=y<0?-y:28-y;vy=-vy;}
        if(vx>0&&old<32&&x>=32&&abs(y+.5-gate)<=2){g.score+=40;gate=gate<8?10+g.rand(4):2+g.rand(4);flash=5;}
        if(x>2&&x<60)continue;
        const player=x<=2,impact=y-((player?left:right)+2);
        if(abs(round(y)-(player?left:right)-2)>3){
          if(player)g.crash();else{goals++;g.score+=100;}
          reset();break;
        }
        if(player){returns++;g.score+=10;g.stage=1+Math.floor(returns/3);}
        x=player?4-x:120-x;vx=-vx;
        vy=clamp(impact*.28+(player?k.y*.11:(g.rand(9)-4)*.06),-.9,.9);
        if(abs(vy)<.12)vy=vy<0?-.12:.12;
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

  // Three layers of vertical bricks. The 2 × 2 ball advances less than one
  // pixel per axis per substep, including after the speed has reached its cap.
  function pixout(g,d){
    const w=2,h=4,colors=["d","c","b"],rows=3,total=rows*colors.length;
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
          x=4-x;vx=1;chain=0;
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
      if(thrust){vx+=co*.15;vy+=si*.15;}
      vx=clamp(vx*.955,-1.2,1.2);vy=clamp(vy*.955,-.85,.85);
      x=mod(x+vx,64);y=mod(y+vy,16);
      if(k.a&&cd<=0){shots.push({x,y,vx:co,vy:si,ttl:41});cd=4;}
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
      if(thrust)fuel--;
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
      if(--cd<=0&&k.a){shots.push({x:5,y});cd=4;}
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

  // 7 × 7 radar on the left. The same cell grid drives occlusion, the
  // centre ray, open side passages, pursuit and line-of-sight damage.
  function corridor(g,d){
    const map=["#######","#.....#","#.###.#","#...#.#","#.#...#","#...#.#","#######"].join("");
    const delta=[1,7,-1,-7],floor=seq(49).filter(i=>map[i]===".");
    let p=8,face=0,enemy=12,laser=0,cool=0,charge=0,kills=0;
    const open=i=>map[i]===".";
    function sight(from,step){
      for(let i=from+step;open(i);i+=step)if(i===enemy)return true;
      return false;
    }
    function reset(){
      const far=floor.filter(i=>abs(i%7-p%7)+abs(Math.floor(i/7)-Math.floor(p/7))>=4);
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
        laser=2;cool=5;
        if(sight(p,dir)){kills++;g.score+=100;g.stage=1+Math.floor(kills/3);reset();}
      }
      if(g.t%Math.max(5,15-g.stage)===0&&p!==enemy)advance();
      charge=delta.some(step=>sight(p,step))?charge+1:0;
      if(p===enemy||charge>=Math.max(9,21-g.stage)){
        g.crash();reset();
      }
      stats();
    },draw(){
      for(let i=0;i<49;i++)if(!open(i))d.bar(1+i%7*2,1+Math.floor(i/7)*2,2,2,"h");
      const x=1+p%7*2,y=1+Math.floor(p/7)*2;
      d.bar(1+enemy%7*2,1+Math.floor(enemy/7)*2,2,2,"!");
      d.bar(x,y,2,2,"@");d.dot(x+[2,0,-1,0][face],y+[0,2,0,-1][face],"a");
      d.bar(16,0,1,16,charge>5?"!":"j");
      const dir=delta[face],side=delta[(face+1)%4];
      const width=[23,15,10,7,5,3],top=[0,2,4,5,6,7];
      let target=-1;
      for(let n=0;n<5;n++){
        const cell=p+n*dir,a=width[n],b=width[n+1],u=top[n],v=top[n+1];
        if(cell===enemy)target=n;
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
    function stats(){g.detail=reload?"Reloading":"Tubes "+ammo+" / 4";}
    stats();
    return {tick(k){
      x=clamp(x+k.x*1.5,4,59);
      if(splash&&--splash.ttl===0)splash=null;
      if(reload&&--reload===0)ammo=4;
      if(--cool<=0&&ammo&&k.a){shots.push({x,y:12});cool=4;if(--ammo===0)reload=22;}
      mines[0]=mod(mines[0]+.37,64);mines[1]=mod(mines[1]-.29,64);
      for(const b of ships){
        b.x+=b.v;
        if(b.x>68){g.crash();spawn(b);}
      }
      for(const b of shots){
        b.y--;
        if(b.y===9&&mines.some(m=>abs(m-b.x)<=1.4)){b.y=0;continue;}
        if(b.y!==4)continue;
        const ship=ships.find(v=>abs(b.x-v.x)<5);
        if(ship){
          g.score+=100;hits++;g.stage=1+Math.floor(hits/5);
          splash={x:ship.x,ttl:5};spawn(ship);
        }
        b.y=0;
      }
      shots=shots.filter(b=>b.y>0);stats();
    },draw(){
      for(let i=0;i<64;i++)d.dot(i,5+Math.floor((i+g.t/2)/3)%2,"i");
      for(const b of ships)d.sprite(b.x-4,1,"...d.d...",".dddddd..","ddddddddd",".ddddddd.");
      for(const m of mines)d.sprite(m-1,8,"d.d",".d.","d.d");
      for(const b of shots)d.bar(b.x,b.y,1,2,"d");
      d.sprite(x-4,12,"...dd....","..d.dd...",".ddddddd.","ddddddddd");
      if(splash)for(let i=0;i<7;i++)d.dot(splash.x+(6-splash.ttl)*Math.cos(i*.5),5-(6-splash.ttl)*Math.sin(i*.5),"d");
      for(let i=0;i<ammo;i++)d.bar(1+i*2,13,1,2,"d");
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
      if(turn&&turn!==-dir)dir=turn;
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
      if(--cool<=0){
        let sx=Number(!!(k.mask&64))-Number(!!(k.mask&32)),sy=Number(!!(k.mask&256))-Number(!!(k.mask&128));
        if(!sx&&!sy){const target=bots.reduce((a,b)=>dist(a)<dist(b)?a:b);sx=target.x-x;sy=target.y-y;cool=7;}
        else cool=3;
        const a=Math.atan2(sy,sx);
        shots.push({x,y,dx:Math.cos(a),dy:Math.sin(a)});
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
    const gate=pos(5,0),bay=pos(5,1),inks=["!","b","f","@"];
    let doorstep;
    function reset(){
      p=start;dir=1;turn=0;stride=0;
      const interval=Math.max(32,68-4*g.stage);
      foes=inks.map((ink,j)=>({ink,at:j?null:bay,mode:j?"waiting":"home",ready:g.t+(j?j*interval:6)}));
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
      for(const i of open)links.set(i,directions.filter(v=>open.has(i+v)).map(v=>i+v));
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
      cells=new Set([pos(0,0),pos(10,2)]);
      dots.delete(start);
      for(const cell of cells)dots.delete(cell);
      stats();
    }
    function stats(){
      g.detail=dots.size+" dot"+(dots.size===1?"":"s")+
        (power?" · Power "+Math.ceil(4*power/powerSteps)+" s":"");
    }
    function distances(from){
      const dist=new Map([[from,0]]),q=[from];
      for(let i=0;i<q.length;i++)for(const n of links.get(q[i])){
        if(!dist.has(n)){dist.set(n,dist.get(q[i])+1);q.push(n);}
      }
      return dist;
    }
    // The single bay and its hatch are reserved from entry to departure.
    // Captured bots take priority over new arrivals at the next vacancy.
    function moveBots(){
      if(!foes.some(f=>f.mode==="home"||f.mode==="out"||f.mode==="dock")){
        const back=foes.find(f=>f.mode==="return"&&f.at===gate);
        if(back)back.mode="dock";
        else if(!power){
          const next=foes.find(f=>f.mode==="waiting"&&f.ready<=g.t);
          if(next){next.at=bay;next.mode="home";next.ready=g.t+6;}
        }
      }
      let dist;
      const pace=Math.max(2,4-Math.floor(g.stage/3));
      const signOfTarget=power?-1:1;
      for(let j=0;j<foes.length;j++){
        const f=foes[j];
        if(f.mode==="waiting")continue;
        if(f.mode==="home"){
          if(power||g.t<f.ready)continue;
          f.mode="out";
        }
        if(f.mode==="out"){
          f.at-=64;
          if(f.at===gate)f.mode="hunt";
        }else if(f.mode==="return"){
          for(let n=0;n<2&&f.at!==gate;n++){
            f.at=links.get(f.at).find(i=>doorstep.get(i)<doorstep.get(f.at));
          }
        }else if(f.mode==="dock"){
          f.at+=64;
          if(f.at===bay){f.mode="home";f.ready=g.t+25;}
        }else if((g.t+j)%pace===0){
          if(!dist)dist=distances(p);
          const moves=links.get(f.at).filter(i=>!foes.some(b=>b.mode==="hunt"&&b.at===i));
          if(!moves.length)continue;
          moves.sort((a,b)=>(dist.get(a)-dist.get(b))*signOfTarget);
          f.at=!power&&moves.length>2&&g.rand(5)===0?moves[g.rand(moves.length)]:moves[0];
        }
      }
    }
    function encounter(){
      for(const f of foes){
        if(f.mode!=="hunt")continue;
        if(abs(f.at%64-p%64)+abs(Math.floor(f.at/64)-Math.floor(p/64))>2)continue;
        if(power){g.score+=75;f.mode="return";}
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
      if(turn&&open.has(p+turn)){dir=turn;turn=0;stride=0;}
      if(open.has(p+dir)){p+=dir;stride=stride%4+1;}
      else stride=0;
      if(dots.delete(p))g.score+=10;
      if(cells.delete(p)){power=powerSteps;g.score+=20;}
      if(!dots.size){g.score+=200;pending=10;g.detail="New maze";return;}
      if(encounter()){stats();return;}
      moveBots();encounter();
      stats();
    },draw(){
      const draw=(i,...shape)=>d.sprite(i%64-1,Math.floor(i/64)-1,...shape);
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
          draw(f.at,c+"."+c,"."+c+".",c+c+c);
        }
      }
      if(power)d.bar(0,0,Math.ceil(64*power/powerSteps),1,"c");
      // The centre marker keeps its CLI identity but shares the same
      // yellow as its eight neighbours. Only the leading pixel blinks.
      d.bar(p%64-1,Math.floor(p/64)-1,3,3,"*");
      d.dot(p%64,Math.floor(p/64),"a");
      if(stride<3)d.dot((p+dir)%64,Math.floor((p+dir)/64),".");
    }};
  }
  return {entries,create,buttons};
})();
if(typeof module!=="undefined")module.exports=Arcade;
