"use strict";
// A timeline snapshot shares its unmodified frames. A stroke copies just one
// image, even when the source animation has hundreds of frames.
const PixelEditor=(()=>{
  function blank(width,height){
    const image=new ImageData(width,height);
    for(let i=3;i<image.data.length;i+=4)image.data[i]=255;
    return image;
  }
  function timeline(width,height=1024/width){
    let frames=[{image:blank(width,height),ms:150}],index=0;
    const past=[],future=[];
    const snapshot=()=>({frames,index});
    function save(){
      past.push(snapshot());if(past.length>48)past.shift();
      future.length=0;frames=frames.slice();
    }
    function orient(w){
      if(width!==w){height=width;width=w;}
      if(frames[0].image.width!==w)
        frames=frames.map(({image,ms})=>({image:Pixel.rotateImage(image,w<height),ms}));
    }
    function restore(from,to){
      if(!from.length)return;
      to.push(snapshot());({frames,index}=from.pop());orient(width);
    }
    function change(action,value){
      const f=frames[index],last=frames.length-1;
      if(action==="undo")return restore(past,future);
      if(action==="redo")return restore(future,past);
      if(action==="select"){index=Math.max(0,Math.min(last,value));return;}
      if(action==="duration"&&value===f.ms||action==="delete"&&!last||
        action==="left"&&!index||action==="right"&&index===last||
        (action==="add"||action==="duplicate")&&frames.length>=600)return;
      save();
      switch(action){
        case "import": frames=value.slice();index=0;orient(width);break;
        case "add":case "duplicate":
          frames.splice(++index,0,action==="duplicate"?f:{image:blank(width,height),ms:f.ms});break;
        case "delete":frames.splice(index,1);index=Math.min(index,frames.length-1);break;
        case "left":case "right":
          frames.splice(index,1);index+=action==="left"?-1:1;frames.splice(index,0,f);break;
        case "duration":frames[index]={...f,ms:value};break;
        case "clear":frames[index]={...f,image:blank(width,height)};break;
        case "stroke":{
          const image=blank(width,height);image.data.set(f.image.data);frames[index]={...f,image};break;
        }
      }
    }
    return {change,orient,get frames(){return frames;},get index(){return index;},
      get frame(){return frames[index];},get canUndo(){return !!past.length;},get canRedo(){return !!future.length;}};
  }
  function line(image,from,to,color){
    const dx=to.x-from.x,dy=to.y-from.y,n=Math.max(1,Math.abs(dx),Math.abs(dy));
    for(let i=0;i<=n;i++){
      const x=Math.round(from.x+dx*i/n),y=Math.round(from.y+dy*i/n);
      if(x>=0&&y>=0&&x<image.width&&y<image.height)image.data.set(color,4*(x+y*image.width));
    }
  }
  function fill(image,{x,y},color){
    if(x<0||y<0||x>=image.width||y>=image.height)return;
    const {width:w,data}=image,first=y*w+x,old=data.slice(first*4,first*4+4);
    if(old.every((v,i)=>v===color[i]))return;
    const queue=[first];
    while(queue.length){
      const p=queue.pop();
      if(!old.every((v,i)=>v===data[p*4+i]))continue;
      data.set(color,p*4);
      if(p%w)queue.push(p-1);
      if(p%w<w-1)queue.push(p+1);
      if(p>=w)queue.push(p-w);
      if(p+w<data.length/4)queue.push(p+w);
    }
  }
  function mount({width,height=1024/width,preview,download,load,safe}){
    const $=id=>document.getElementById(id),grid=$("grid"),ctx=grid.getContext("2d",{alpha:false});
    // Each screen format has its own undo history. Disconnecting a DMD
    // must not crop or overwrite the user's large animation.
    const timelines=new Map(),view=$("viewport"),cursor=$("cursor");
    let model=timeline(width,height);
    timelines.set(Math.max(width,height)+"x"+Math.min(width,height),model);
    const swatches=["#ffffff","#ffe238","#ff892a","#ff3333","#ff50cf","#aa63ff","#447bff","#22efff","#63f0c0","#6dff36","#111f50","#000000"];
    let tool="pen",stroke=null,pointer=null,keyPos={x:0,y:0};
    function selectTool(name){
      tool=name;
      for(const id of ["pen","eraser","fill"])$(id).setAttribute("aria-pressed",String(name===id));
      for(const b of $("swatches").children)b.setAttribute("aria-pressed",String(name!=="eraser"&&b.dataset.color===$("paintColor").value));
    }
    for(const color of swatches){
      const b=document.createElement("button");b.dataset.color=color;b.style.backgroundColor=color;
      b.setAttribute("aria-label",color);b.title=color;
      b.onclick=()=>{$("paintColor").value=color;selectTool(tool==="fill"?"fill":"pen");};
      $("swatches").append(b);
    }
    $("paintColor").oninput=()=>selectTool(tool==="fill"?"fill":"pen");
    for(const t of ["pen","eraser","fill"])$(t).onclick=()=>selectTool(t);
    selectTool("pen");
    function draw(){
      ctx.putImageData(model.frame.image,0,0);
      preview(model.frame,model.index,model.frames.length);
    }
    function thumbnails(){
      const frames=model.frames,n=frames.length,k=model.index;
      $("frameCount").textContent=(k+1)+" / "+n;
      $("duration").value=model.frame.ms;
      $("undo").disabled=!model.canUndo;$("redo").disabled=!model.canRedo;
      $("earlier").disabled=$("previous").disabled=k===0;
      $("later").disabled=$("next").disabled=k===n-1;
      $("deleteFrame").disabled=n===1;
      $("duplicate").disabled=$("addFrame").disabled=n>=600;
      $("artModeLabel").hidden=grid.width*grid.height!==1024||n<2||n>9;
      const strip=$("timeline"),count=Math.max(3,Math.min(8,Math.floor(strip.clientWidth/68)));
      const start=Math.max(0,Math.min(n-count,k-Math.floor(count/2)));
      strip.replaceChildren();
      for(let j=start;j<Math.min(n,start+count);j++){
        const b=document.createElement("button"),thumb=document.createElement("canvas");
        thumb.width=grid.width;thumb.height=grid.height;
        thumb.getContext("2d").putImageData(frames[j].image,0,0);
        b.setAttribute("aria-pressed",String(j===k));
        b.setAttribute("aria-label",Pixel.tr("Frame ","Image ")+(j+1)+" · "+frames[j].ms+" ms");
        b.append(thumb,String(j+1));b.onclick=()=>act("select",j);strip.append(b);
      }
    }
    function finish(){
      if(pointer===null)return;
      pointer=null;stroke=null;thumbnails();
    }
    function act(action,value){
      finish();model.change(action,value);thumbnails();draw();
    }
    function point(e){
      const r=grid.getBoundingClientRect();
      return {x:Math.floor(grid.width*(e.clientX-r.left)/r.width),y:Math.floor(grid.height*(e.clientY-r.top)/r.height)};
    }
    function ink(erase){
      const v=erase?0:parseInt($("paintColor").value.slice(1),16);
      return [v>>16,(v>>8)&255,v&255,255];
    }
    function begin(p,erase){
      const color=ink(erase||tool==="eraser");
      model.change("stroke");
      if(!erase&&tool==="fill")fill(model.frame.image,p,color);
      else{line(model.frame.image,p,p,color);stroke={color,p};}
      draw();
    }
    grid.oncontextmenu=e=>e.preventDefault();
    grid.onpointerdown=e=>{
      if(pointer!==null||e.button!==0&&e.button!==2)return;
      const p=point(e);
      if(p.x<0||p.y<0||p.x>=grid.width||p.y>=grid.height)return;
      e.preventDefault();cursor.hidden=true;keyPos=p;
      pointer=e.pointerId;grid.setPointerCapture(pointer);
      begin(p,e.button===2);
    };
    grid.onpointermove=e=>{
      if(e.pointerId!==pointer||!stroke)return;
      const p=point(e);
      if(p.x<0||p.y<0||p.x>=grid.width||p.y>=grid.height){stroke.p=null;return;}
      if(stroke.p?.x===p.x&&stroke.p.y===p.y)return;
      line(model.frame.image,stroke.p||p,p,stroke.color);stroke.p=p;draw();
    };
    grid.onpointerup=grid.onpointercancel=grid.onlostpointercapture=e=>{if(e.pointerId===pointer)finish();};
    function highlight(){
      cursor.hidden=false;cursor.style.left=100*keyPos.x/grid.width+"%";cursor.style.top=100*keyPos.y/grid.height+"%";
      cursor.scrollIntoView({block:"nearest",inline:"nearest"});
    }
    grid.onfocus=()=>{if(grid.matches(":focus-visible")&&pointer===null)highlight();};
    grid.onblur=()=>cursor.hidden=true;
    grid.onkeydown=e=>{
      if(e.ctrlKey||e.metaKey||e.altKey||pointer!==null)return;
      const move={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
      if(move){
        keyPos.x=Math.max(0,Math.min(grid.width-1,keyPos.x+move[0]));
        keyPos.y=Math.max(0,Math.min(grid.height-1,keyPos.y+move[1]));
      }else if([" ","Enter","Delete","Backspace"].includes(e.key)){
        begin(keyPos,e.key==="Delete"||e.key==="Backspace");stroke=null;thumbnails();
      }else return;
      e.preventDefault();highlight();
    };
    for(const [id,action] of Object.entries({undo:"undo",redo:"redo",clearFrame:"clear",addFrame:"add",
      duplicate:"duplicate",deleteFrame:"delete",earlier:"left",later:"right"}))$(id).onclick=()=>act(action);
    $("previous").onclick=()=>act("select",model.index-1);
    $("next").onclick=()=>act("select",model.index+1);
    $("duration").onchange=()=>{
      const v=Number($("duration").value)||model.frame.ms;
      act("duration",Math.max(20,Math.min(655350,10*Math.round(v/10))));
    };
    $("duration").onkeydown=e=>{if(e.key==="Enter")e.target.blur();};
    $("importArt").onclick=()=>$("artFile").click();
    $("artFile").onchange=safe(e=>{const file=e.target.files[0];e.target.value="";return load(file,true);});
    $("savePng").onclick=safe(()=>grid.toBlob(blob=>download(blob,"ipixel-"+(model.index+1)+".png"),"image/png"));
    $("exportGif").onclick=safe(()=>{
      const bytes=Pixel.encodeGif(model.frames,grid.width);
      if(!bytes)throw Error(Pixel.tr("Could not encode GIF.","Encodage GIF impossible."));
      download(new Blob([bytes],{type:"image/gif"}),"ipixel-"+grid.width+"x"+grid.height+".gif");
    });
    function panSize(){
      return grid.width<grid.height?view.scrollHeight-view.clientHeight:view.scrollWidth-view.clientWidth;
    }
    function panValue(){
      const size=panSize();
      $("pan").hidden=size<1;
      $("pan").value=size>0?100*(grid.width<grid.height?view.scrollTop:view.scrollLeft)/size:0;
    }
    $("pan").oninput=()=>{view[grid.width<grid.height?"scrollTop":"scrollLeft"]=panSize()*Number($("pan").value)/100;};
    view.onscroll=panValue;
    function zoom(){
      $("sheet").style.setProperty("--zoom",$("zoom").value);
      panValue();
    }
    $("zoom").onchange=zoom;
    window.addEventListener("resize",()=>{if(!$("editor").hidden){panValue();thumbnails();}});
    function open(w,frames,h=1024/w){
      finish();
      const format=Math.max(w,h)+"x"+Math.min(w,h);
      if(!timelines.has(format)){
        const fresh=timeline(w,h);
        if(model&&!frames)fresh.change("import",model.frames.map(({image,ms})=>({
          image:Pixel.scalePixels(image,w,h),ms
        })));
        timelines.set(format,fresh);
      }
      model=timelines.get(format);
      model.orient(w);grid.width=w;grid.height=h;
      $("sheet").style.setProperty("--cols",grid.width);$("sheet").style.setProperty("--rows",grid.height);
      keyPos={x:0,y:0};cursor.hidden=true;
      if(frames)model.change("import",frames);
      zoom();thumbnails();draw();
    }
    return {open,draw,thumbnails,get index(){return model.index;},get frames(){return model.frames;}};
  }
  return {mount,timeline,line,fill};
})();
if(typeof module!=="undefined")module.exports=PixelEditor;
