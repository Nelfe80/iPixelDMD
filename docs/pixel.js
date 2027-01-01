"use strict";
// Shared, closed data format. No evaluation, navigation or network access from a project.
const Pixel = (() => {
  let language="en";
  const setLanguage=code=>{language=code==="fr"?"fr":"en";};
  const tr=(en,fr)=>language==="fr"?fr:en;
  const symbols=".@#*!abcdefghijk";
  const inks=["000000","52ffd4","356bf1","ffce38","fe3854","ffffff","ff852c","b45aff","53d8ff","82ed58","ff83bc","995433","153471","248568","686d80","c5c6d8"];
  const directions=["left","right","up","down"];
  const events=directions.concat("tick","star","danger","empty");
  const actions=directions.concat("fall","collect","lose","win","score","reset");
  const fail=msg=>{throw Error(msg)};
  function validate(p) {
    if (!p || !["game","animation"].includes(p.mode) || !Array.isArray(p.frames) || !p.frames.length || p.frames.length>600) fail(tr("Invalid iPixel project.","Projet iPixel invalide."));
    for(const f of p.frames) {
      if(!f || !Array.isArray(f.rows) || f.rows.length!==16 || f.rows.some(l=>typeof l!=="string"||l.length!==64||[...l].some(c=>!symbols.includes(c))))
        fail(tr("Each frame must contain 16 rows of 64 palette characters.","Chaque image doit comporter 16 lignes de 64 caractères de la palette."));
      if(!Number.isInteger(f.ms) || f.ms<20 || f.ms>60000) fail(tr("Frame duration must be between 20 and 60000 ms.","Durée attendue entre 20 et 60000 ms."));
    }
    if(p.mode==="game"){
      if(p.frames.length!==1 || p.frames[0].rows.join("").split("@").length!==2) fail(tr("Provide one board with exactly one @ player.","Il faut un plateau et un seul joueur @."));
      if(!Number.isInteger(p.tickMs) || p.tickMs<50 || p.tickMs>5000) fail(tr("tickMs must be between 50 and 5000.","tickMs doit être compris entre 50 et 5000."));
      if(!Array.isArray(p.blocks) || p.blocks.length>64 || p.blocks.some(b=>!b||!events.includes(b.when)||!actions.includes(b.do))) fail(tr("Invalid game rule.","Règle de jeu invalide."));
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
  // Browsers without WebCodecs still decode single GIF images. Split out each
  // patch for that decoder, keeping palette and interlace data intact. The
  // caller composites the patches in order before fitting them to the panel.
  function gifParts(bytes){
    const invalid=()=>fail(tr("Invalid or incomplete GIF.","GIF invalide ou incomplet."));
    let pos=0;
    function take(n){
      const start=pos;
      if((pos+=n)>bytes.length)invalid();
      return bytes.subarray(start,pos);
    }
    const byte=()=>take(1)[0],word=()=>byte()|(byte()<<8);
    function blocks(){for(let n=byte();n;n=byte())take(n);}
    function palette(flags){return take(flags&128?6<<(flags&7):0);}
    if(!/^GIF8[79]a$/.test(String.fromCharCode(...take(6))))invalid();
    const width=word(),height=word(),flags=byte(),bg=byte();
    if(!width||!height)invalid();
    if(width*height>16777216)fail(tr("Reduce the GIF dimensions first.","Réduis d’abord les dimensions du GIF."));
    byte(); // Pixel aspect ratio
    const global=palette(flags),frames=[];
    const background=bg*3+2<global.length?"rgb("+global.subarray(bg*3,bg*3+3).join(",")+")":"black";
    let control=0,delay=0,transparent=0;
    while(true){
      const tag=byte();
      if(tag===0x3b)break;
      if(tag===0x21){
        const label=byte();
        if(label===0xf9){
          if(byte()!==4)invalid();
          control=byte();delay=word();transparent=byte();
          if(byte()!==0)invalid();
        }else{
          blocks(); // Comments, application data and plain text
          if(label===1)control=delay=0;
        }
        continue;
      }
      if(tag!==0x2c)invalid();
      if(frames.length>=600)fail(tr("Choose a GIF with 1 to 600 frames.","GIF de 1 à 600 images attendu."));
      const left=word(),top=word(),start=pos,w=word(),h=word();
      if(!w||!h||left+w>width||top+h>height)invalid();
      const local=palette(byte());
      if(!local.length&&!global.length)invalid();
      const codeSize=byte();
      if(codeSize<1||codeSize>8||!bytes[pos])invalid();
      blocks();
      // Rebase the rectangle to (0,0) in a standalone GIF. Keep transparency
      // but apply delay and disposal on the composite, never on this patch.
      const header=Uint8Array.from(bytes.subarray(0,13));
      header[4]=57;header.set(bytes.subarray(start,start+4),6);
      const image=Uint8Array.of(0x21,0xf9,4,control&1,0,0,transparent,0,0x2c,0,0,0,0);
      frames.push({left,top,w,h,ms:Math.max(20,delay*10||100),disposal:(control>>2)&7,
        background:control&1?"black":background,
        parts:[header,global,image,bytes.subarray(start,pos),Uint8Array.of(0x3b)]});
      control=delay=transparent=0;
    }
    if(!frames.length)invalid();
    return {width,height,frames};
  }
  // Rotate a logical grid without interpolation. The BLE panel always receives 64 × 16.
  function rotateImage(image,clockwise){
    const {width:w,height:h,data}=image;
    const out=new ImageData(h,w);
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const src=4*(y*w+x),dst=4*(clockwise?x*h+h-1-y:(w-1-x)*h+y);
      out.data.set(data.subarray(src,src+4),dst);
    }
    return out;
  }
  // Orient the whole canvas first. Cut only complete, native 64 × 16
  // rectangles for the two Bluetooth controllers. Games keep a 64 × 16
  // logical board, doubled on just the joined axis.
  function wallSize(mode){
    return {width:mode==="wide"?128:64,height:mode==="stack"?32:16};
  }
  function scalePixels(image,width,height){
    if(image.width===width&&image.height===height)return image;
    const out=new ImageData(width,height);
    for(let y=0;y<height;y++)for(let x=0;x<width;x++){
      const i=4*(Math.floor(y*image.height/height)*image.width+Math.floor(x*image.width/width));
      out.data.set(image.data.subarray(i,i+4),4*(x+y*width));
    }
    return out;
  }
  function wallParts(image,mode){
    const {width,height}=wallSize(mode),full=scalePixels(image,width,height);
    return [0,1].map(n=>{
      const part=new Uint8ClampedArray(4096);
      for(let y=0;y<16;y++){
        const i=4*(y*width+n*(mode==="wide"?64:1024));
        part.set(full.data.subarray(i,i+256),y*256);
      }
      return part;
    });
  }
  // Build a fresh 64 × 16 animation from the decoded, composited frames.
  // Never send file bytes or metadata directly to the display.
  function compactGif(frames){
    if(frames.length<2||frames.length>9||frames[0].image.data.length!==4096)return null;
    const bytes=encodeGif(frames);
    return bytes&&bytes.length<=12288?bytes:null;
  }
  // File export uses the full timeline, independently of the panel's packet limit.
  function encodeGif(frames,width=64){
    if(!frames.length||frames.length>600)return null;
    const pixels=frames[0].image.data.length/4,height=pixels/width;
    if(!["64x16","16x64","128x16","16x128","64x32","32x64"].includes(width+"x"+height))return null;
    const histogram=new Map();
    let mask=0xffffff;
    const color=(data,i)=>((data[i]<<16)|(data[i+1]<<8)|data[i+2])&mask;
    for(const f of frames){
      const data=f.image.data;
      if(data.length!==pixels*4||!Number.isFinite(f.ms))return null;
      for(let i=0;i<pixels*4;i+=4){
        const c=color(data,i);
        histogram.set(c,(histogram.get(c)||0)+1);
        if(histogram.size>32768&&mask===0xffffff){
          // Keep memory bounded for long photo animations. Small palettes stay exact.
          mask=0xf8f8f8;
          const colors=[...histogram];histogram.clear();
          for(const [rgb,count] of colors)histogram.set(rgb&mask,count+(histogram.get(rgb&mask)||0));
        }
      }
    }
    // A single colour table for the entire loop prevents palette flicker.
    // Split the broadest populated box until the display palette is full.
    function box(colors){
      let axis=0,range=0;
      for(const shift of [8,16,0]){
        let lo=255,hi=0;
        for(const c of colors){const n=(c>>shift)&255;lo=Math.min(n,lo);hi=Math.max(n,hi);}
        if(hi-lo>range){axis=shift;range=hi-lo;}
      }
      return {colors,axis,weight:range*Math.sqrt(colors.length)};
    }
    const boxes=[box([...histogram.keys()])];
    while(boxes.length<256){
      let k=0;
      for(let j=1;j<boxes.length;j++)if(boxes[j].weight>boxes[k].weight)k=j;
      const {colors,axis,weight}=boxes[k];
      if(!weight)break;
      colors.sort((a,b)=>((a>>axis)&255)-((b>>axis)&255));
      const split=colors.length>>1;
      boxes[k]=box(colors.slice(0,split));boxes.push(box(colors.slice(split)));
    }
    const out=[],lookup=new Map();
    const ascii=s=>{for(const c of s)out.push(c.charCodeAt(0));};
    ascii("GIF89a");out.push(width,0,height,0,0xf7,0,0);
    for(const [j,{colors}] of boxes.entries()){
      let r=0,g=0,b=0,sum=0;
      for(const c of colors){
        const n=histogram.get(c);
        lookup.set(c,j);sum+=n;
        r+=n*(c>>16);g+=n*((c>>8)&255);b+=n*(c&255);
      }
      out.push(Math.round(r/sum),Math.round(g/sum),Math.round(b/sum));
    }
    while(out.length<781)out.push(0);
    out.push(33,255,11);ascii("NETSCAPE2.0");out.push(3,1,0,0,0);
    for(const f of frames){
      const cs=Math.min(65535,Math.max(2,Math.round(f.ms/10)));
      out.push(33,249,4,4,cs&255,cs>>8,0,0,44,0,0,0,0,width,0,height,0,0,8);
      // Reset before the GIF LZW dictionary needs a tenth bit.
      const bytes=[];let bits=0,left=0;
      function emit(value){
        bits|=value<<left;left+=9;
        while(left>=8){bytes.push(bits&255);bits>>>=8;left-=8;}
      }
      for(let i=0;i<pixels;i++){
        if(i%253===0)emit(256);
        emit(lookup.get(color(f.image.data,4*i)));
      }
      emit(257);if(left)bytes.push(bits);
      for(let i=0;i<bytes.length;i+=255){
        const block=bytes.slice(i,i+255);out.push(block.length,...block);
      }
      out.push(0);
    }
    out.push(59);
    return Uint8Array.from(out);
  }
  function crc32(bytes){
    let crc=0xffffffff;
    for(const b of bytes){crc^=b;for(let i=0;i<8;i++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);}
    return (~crc)>>>0;
  }
  // Same minimal truecolour PNG as the Windows renderer. No alpha or profiles.
  async function rgbPng(rgba){
    if(rgba.length!==4096)fail(tr("Expected a 64 × 16 image.","Image 64 × 16 attendue."));
    const raw=new Uint8Array(16*193);
    let at=0;
    for(let i=0;i<rgba.length;i+=4){
      if(i%256===0)at++;
      raw[at++]=rgba[i];raw[at++]=rgba[i+1];raw[at++]=rgba[i+2];
    }
    const stream=new Blob([raw]).stream().pipeThrough(new CompressionStream("deflate"));
    const data=new Uint8Array(await new Response(stream).arrayBuffer());
    const png=new Uint8Array(57+data.length),dv=new DataView(png.buffer);
    png.set([137,80,78,71,13,10,26,10]);at=8;
    function chunk(tag,body){
      dv.setUint32(at,body.length);at+=4;
      for(const c of tag)png[at++]=c.charCodeAt(0);
      png.set(body,at);at+=body.length;
      dv.setUint32(at,crc32(png.subarray(at-body.length-4,at)));at+=4;
    }
    chunk("IHDR",[0,0,0,64,0,0,0,16,8,2,0,0,0]);chunk("IDAT",data);chunk("IEND",[]);
    return png;
  }
  function packet(bytes,gif=false){
    if(!bytes.length || bytes.length>12288)fail(tr("Image is too large.","Image trop volumineuse."));
    const out=new Uint8Array(15+bytes.length),dv=new DataView(out.buffer);
    dv.setUint16(0,out.length,true);out[2]=gif?3:2;dv.setUint32(5,bytes.length,true);
    dv.setUint32(9,crc32(bytes),true);out[13]=gif?2:0;out.set(bytes,15);return out;
  }
  function parse(raw,auto=false){
    const s=raw.trim().replace(/^\x60{3}(?:json)?\s*/i,"").replace(/\s*\x60{3}$/,"");
    if(!s || s.length>2000000)fail(tr("Empty or oversized input.","Données vides ou trop longues."));
    if(s[0]!=="{"){if(auto)fail(tr("Missing iPixel marker.","Marqueur absent."));return {type:"text",text:s.slice(0,120)};}
    const v=JSON.parse(s);
    if(auto && v.ipixel!==1)fail(tr("Missing iPixel marker.","Marqueur absent."));
    if(v.type==="text"){
      if(typeof v.text!=="string" || !v.text.trim() || v.text.length>120)fail(tr("Enter 1 to 120 characters.","Texte de 1 à 120 caractères."));
      return {type:"text",text:v.text,color:/^#?[a-f0-9]{6}$/i.test(v.color||"")?"#"+v.color.replace("#",""):"#67f2c1"};
    }
    if(v.type==="demo" && v.name==="demo")return {type:"demo",name:"demo"};
    if(v.type==="arcade" && (v.name==="attract"||Arcade.entries.some(e=>e.id===v.name)))return {type:"arcade",name:v.name};
    return {type:"project",project:validate(v.project||v)};
  }
  function controller(pad){
    if(!pad)return 0;
    const b=i=>pad.buttons[i]?.pressed||pad.buttons[i]?.value>.5;
    const [x,y,rx,ry]=pad.axes;
    return (b(14)||x<-.45?1:0)|(b(15)||x>.45?2:0)|(b(12)||y<-.45?4:0)|(b(13)||y>.45?8:0)|
      (b(0)||b(7)?16:0)|(rx<-.45?32:0)|(rx>.45?64:0)|(ry<-.45?128:0)|(ry>.45?256:0)|
      (b(9)?512:0)|(b(1)?1024:0)|(b(3)?2048:0)|(b(2)||b(6)?4096:0)|(b(8)?8192:0);
  }
  return {tr,setLanguage,symbols,inks,validate,game,packet,rotateImage,wallSize,scalePixels,wallParts,gifParts,encodeGif,compactGif,rgbPng,parse,controller};
})();
if(typeof module!=="undefined")module.exports=Pixel;
