import {Container,Sprite,Texture} from 'pixi.js';
import {motifs,doodlePaths,type MotifId,type Motif, type Part} from './resonanceArt';
import {emergenceAt,placeEmergence,type Emergence,type OpticalActor} from './resonanceModel';
const SIZE=256;
type Stroke={path:Path2D;length:number;part:Part};
type Figure={strokes:Stroke[];total:number};
function compile(motif:Motif):Figure{
 const strokes:Stroke[]=[];
 for(const part of motif.parts){
  for(const d of doodlePaths[part.icon]){
   const svg=document.createElementNS('http://www.w3.org/2000/svg','path');svg.setAttribute('d',d);
   let length=0;try{length=svg.getTotalLength()}catch{length=80}
   if(length>0)strokes.push({path:new Path2D(d),length,part});
  }
 }
 return {strokes,total:strokes.reduce((sum,s)=>sum+s.length*s.part.size,0)};
}
export class ResonanceRenderer{
 readonly layer=new Container();
 private canvas=document.createElement('canvas');
 private texture:Texture;private sprite:Sprite;
 private cache=new Map<MotifId,Figure>();
 private last='';private previous=-1;
 constructor(){
  this.canvas.width=this.canvas.height=SIZE;
  this.texture=Texture.from(this.canvas);this.sprite=new Sprite(this.texture);
  this.sprite.anchor.set(.5);this.sprite.visible=false;this.layer.addChild(this.sprite);
 }
 private figure(id:MotifId){let figure=this.cache.get(id);if(!figure){figure=compile(motifs[id]);this.cache.set(id,figure)}return figure}
 private trace(id:MotifId,progress:number){
  // A continuously drawn stroke, not an opacity crossfade or a sequence of generated images.
  if(this.last===id&&Math.abs(progress-this.previous)<.0015)return;
  this.last=id;this.previous=progress;
  const ctx=this.canvas.getContext('2d')!,figure=this.figure(id);
  ctx.clearRect(0,0,SIZE,SIZE);
  ctx.strokeStyle='#171512';ctx.lineCap='round';ctx.lineJoin='round';
  let remaining=figure.total*progress;
  for(const stroke of figure.strokes){
   if(remaining<=0)break;
   const {part,path,length}=stroke,drawn=Math.min(length,remaining/part.size);
   ctx.save();ctx.translate(SIZE*(.5+part.x),SIZE*(.5+part.y));ctx.rotate(part.rotation??0);
   ctx.scale(SIZE*part.size/48,SIZE*part.size/48);ctx.translate(-24,-24);
   // Normalize the original stroke width into a fine black drafting pen.
   ctx.lineWidth=1.35/Math.sqrt(part.size);
   ctx.setLineDash(drawn<length?[drawn,length+4]:[]);
   ctx.stroke(path);ctx.restore();remaining-=length*part.size;
  }
  this.texture.source.update();
 }
 draw(plan:Emergence[],actors:OpticalActor[],t:number,energy:number,w:number,h:number,wordY:number|null){
  const show=emergenceAt(plan,t,energy);this.sprite.visible=false;if(!show||show.alpha<.012||show.reveal<=0)return '';
  const actor=actors.find(a=>a.id===show.e.anchor);if(!actor)return '';
  const place=placeEmergence(show.e,actor,actors,w,h,show.life,wordY);if(!place)return '';
  this.trace(show.e.id,show.reveal);
  this.sprite.position.set(place.x,place.y);this.sprite.scale.set(place.size/SIZE);this.sprite.rotation=place.tilt;this.sprite.alpha=show.alpha;this.sprite.visible=true;
  return show.e.id;
 }
 dispose(){this.cache.clear();this.texture.destroy(true)}
}
