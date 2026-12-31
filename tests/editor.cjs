"use strict";
const assert=require("node:assert/strict");
global.ImageData=class{
  constructor(width,height){
    this.width=width;this.height=height;
    this.data=new Uint8ClampedArray(width*height*4);
  }
};
global.Pixel=require("../docs/pixel.js");
const editor=require("../docs/editor.js");
const art=editor.timeline(64),red=[255,0,0,255],blue=[0,0,255,255],off=[0,0,0,255];
const pixel=(image,x,y)=>Array.from(image.data.slice((x+y*image.width)*4,(x+y*image.width+1)*4));
const at=(x,y)=>pixel(art.frame.image,x,y);
const paint=()=>{art.change("stroke");return art.frame.image;};
const base=paint();
editor.line(base,{x:25,y:0},{x:25,y:15},red);
editor.fill(base,{x:0,y:0},blue);
editor.fill(base,{x:64,y:0},red);
for(let y=0;y<16;y++){
  assert.deepEqual(at(0,y),blue);
  assert.deepEqual(at(25,y),red);
  assert.deepEqual(at(26,y),off);
}
editor.line(base,{x:60,y:12},{x:63,y:15},red);
assert.deepEqual(at(62,14),red);
art.change("duplicate");
editor.fill(paint(),{x:0,y:0},red);
art.change("duration",310);
assert.deepEqual(at(0,0),red);
assert.deepEqual(pixel(base,0,0),blue);
art.change("left");assert.equal(art.index,0);
art.change("undo");assert.equal(art.index,1);
art.orient(16);
art.change("redo");assert.equal(art.index,0);
assert.deepEqual(at(15,0),red);
art.change("select",1);
assert.deepEqual(at(15,0),blue);
const vertical=art.frame.image;
assert.deepEqual(Pixel.rotateImage(vertical,false),base);
for(const clockwise of [true,false]){
  const rotated=Pixel.rotateImage(base,clockwise);
  for(const [x,y] of [[0,0],[0,15],[63,0],[63,15],[25,8],[6,14]]){
    assert.deepEqual(pixel(rotated,clockwise?15-y:y,clockwise?x:63-x),pixel(base,x,y));
  }
  assert.deepEqual(Pixel.rotateImage(rotated,!clockwise),base);
}
const gif=Pixel.encodeGif(art.frames,16),parts=Pixel.gifParts(gif);
assert.deepEqual([parts.width,parts.height],[16,64]);
assert.deepEqual(parts.frames.map(f=>f.ms),[310,150]);
for(const frame of parts.frames){
  const patch=Pixel.gifParts(Buffer.concat(frame.parts));
  assert.deepEqual([patch.width,patch.height,patch.frames.length],[16,64,1]);
}
assert.throws(()=>Pixel.gifParts(gif.slice(0,-1)));
assert.throws(()=>Pixel.gifParts(Uint8Array.of(71,73,70)));
const giant=gif.slice();giant.fill(255,6,10);assert.throws(()=>Pixel.gifParts(giant));
art.orient(64);
art.change("delete");art.change("delete");assert.equal(art.frames.length,1);
art.change("add");assert.deepEqual(at(0,0),off);
art.change("undo");assert.equal(art.frames.length,1);
art.change("clear");assert.equal(art.canRedo,false);
art.change("undo");assert.deepEqual(at(0,0),red);
for(const n of [1,2,9,10,12,600,601]){
  const frames=Array(n).fill(art.frame);
  const bytes=Pixel.encodeGif(frames);
  if(n<=600)assert.equal(Pixel.gifParts(bytes).frames.length,n);
  else assert.equal(bytes,null);
  assert.equal(!!Pixel.compactGif(frames),n>=2&&n<=9);
}
art.change("import",Array(600).fill(art.frame));art.change("duplicate");
assert.equal(art.frames.length,600);
art.change("undo");assert.equal(art.frames.length,1);
console.log("OK drawing tools, history, both rotations and GIF export from 1 to 600 frames");
