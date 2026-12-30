"use strict";
// Shared, closed data format. No evaluation, navigation or network access from a project.
const Pixel = (() => {
  const symbols=".@#*!abcdefghijk";
  const inks=["000000","52ffd4","356bf1","ffce38","fe3854","ffffff","ff852c","b45aff","53d8ff","82ed58","ff83bc","995433","153471","248568","686d80","c5c6d8"];
  const directions=["left","right","up","down"];
  const events=directions.concat("tick","star","danger","empty");
  const actions=directions.concat("fall","collect","lose","win","score","reset");
  const fail=msg=>{throw Error(msg)};
  function validate(p) {
    if (!p || !["game","animation"].includes(p.mode) || !Array.isArray(p.frames) || !p.frames.length || p.frames.length>600) fail("Projet iPixel invalide.");
    for(const f of p.frames) {
      if(!f || !Array.isArray(f.rows) || f.rows.length!==16 || f.rows.some(l=>typeof l!=="string"||l.length!==64||[...l].some(c=>!symbols.includes(c))))
        fail("Chaque image doit comporter 16 lignes de 64 caractères de la palette.");
      if(!Number.isInteger(f.ms) || f.ms<20 || f.ms>60000) fail("Durée attendue entre 20 et 60000 ms.");
    }
    if(p.mode==="game"){
      if(p.frames.length!==1 || p.frames[0].rows.join("").split("@").length!==2) fail("Il faut un plateau et un seul joueur @.");
      if(!Number.isInteger(p.tickMs) || p.tickMs<50 || p.tickMs>5000) fail("tickMs doit être compris entre 50 et 5000.");
      if(!Array.isArray(p.blocks) || p.blocks.length>64 || p.blocks.some(b=>!b||!events.includes(b.when)||!actions.includes(b.do))) fail("Règle de jeu invalide.");
    }
    return p;
  }
  function game(project){
    const p=validate(project), board=p.frames[0].rows.map(x=>[...x]);
    const sy=board.findIndex(l=>l.includes("@")),sx=board[sy].indexOf("@");
    board[sy][sx]=".";
    let x=sx,y=sy,score=0,state="playing";
    function step(event){
      for(const rule of p.blocks){
        if(state!=="playing")return;
        const match=rule.when==="star"?board[y][x]==="*":rule.when==="danger"?board[y][x]==="!":rule.when==="empty"?!board.some(l=>l.includes("*")):event===rule.when;
        if(!match)continue;
        const act=rule.do;
        if(directions.includes(act)){
          const nx=x+(act==="right")-(act==="left"),ny=y+(act==="down")-(act==="up");
          if(board[ny]?.[nx] && board[ny][nx]!=="#"){x=nx;y=ny;}
        }else if(act==="fall"){
          const old=board.map(l=>l.slice());
          for(const row of board)for(let i=0;i<64;i++)if("*!".includes(row[i]))row[i]=".";
          old.forEach((row,j)=>row.forEach((s,i)=>{if("*!".includes(s)&&board[(j+1)%16][i]!=="#")board[(j+1)%16][i]=s;}));
        }else if(act==="collect"&&board[y][x]==="*"){board[y][x]=".";score++;}
        else if(act==="reset"){x=sx;y=sy;}
        else if(act==="score")score++;
        else if(act==="win")state="won";
        else if(act==="lose")state="lost";
      }
    }
    return {step,get score(){return score},get state(){return state},rows(){
      const b=board.map(l=>l.slice());b[y][x]=state==="lost"?"!":"@";return b.map(l=>l.join(""));
    }};
  }
  function packet(bytes){
    if(!bytes.length || bytes.length>12288)fail("Image trop volumineuse.");
    const out=new Uint8Array(15+bytes.length), dv=new DataView(out.buffer);
    dv.setUint16(0,out.length,true);out[2]=2;dv.setUint32(5,bytes.length,true);
    let crc=0xffffffff;
    for(const b of bytes){crc^=b;for(let i=0;i<8;i++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);}
    dv.setUint32(9,(~crc)>>>0,true);out.set(bytes,15);return out;
  }
  function parse(raw,auto=false){
    const s=raw.trim().replace(/^\x60{3}(?:json)?\s*/i,"").replace(/\s*\x60{3}$/,"");
    if(!s || s.length>2000000)fail("Données vides ou trop longues.");
    if(s[0]!=="{"){if(auto)fail("Marqueur absent.");return {type:"text",text:s.slice(0,120)};}
    const v=JSON.parse(s);
    if(auto && v.ipixel!==1)fail("Marqueur absent.");
    if(v.type==="text"){
      if(typeof v.text!=="string" || !v.text.trim() || v.text.length>120)fail("Texte de 1 à 120 caractères.");
      return {type:"text",text:v.text,color:/^#?[a-f0-9]{6}$/i.test(v.color||"")?"#"+v.color.replace("#",""):"#67f2c1"};
    }
    if(v.type==="demo" && v.name==="demo")return {type:"demo",name:"demo"};
    if(v.type==="arcade" && Arcade.entries.some(e=>e.id===v.name))return {type:"arcade",name:v.name};
    return {type:"project",project:validate(v.project||v)};
  }
  function controller(pad){
    if(!pad)return 0;
    const b=i=>pad.buttons[i]?.pressed||pad.buttons[i]?.value>.5;
    const [x,y,rx,ry]=pad.axes;
    return (b(14)||x<-.45?1:0)|(b(15)||x>.45?2:0)|(b(12)||y<-.45?4:0)|(b(13)||y>.45?8:0)|
      (b(0)||b(7)?16:0)|(rx<-.45?32:0)|(rx>.45?64:0)|(ry<-.45?128:0)|(ry>.45?256:0)|
      (b(9)?512:0)|(b(1)?1024:0)|(b(3)?2048:0);
  }
  return {symbols,inks,validate,game,packet,parse,controller};
})();
if(typeof module!=="undefined")module.exports=Pixel;
