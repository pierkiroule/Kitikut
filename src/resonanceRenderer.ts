import {Container,Sprite,Texture,Rectangle} from 'pixi.js';
import {motifs,type MotifId,type Pigment,type Motif} from './resonanceArt';
import {emergenceAt,placeEmergence,type Emergence,type OpticalActor} from './resonanceModel';
const colors:Record<Pigment,string>={red:'153,48,38',blue:'57,91,125',ochre:'178,124,44',sage:'83,111,76'};
const N=12,S=160;
function rand(i:number){const r=Math.sin(i*12.9898+78.233)*43758.5453;return r-Math.floor(r)}
type Atlas={base:Texture;frames:Texture[]};
function compile(motif:Motif):Atlas{
 const c=document.createElement('canvas');c.width=S*4;c.height=S*3;const ctx=c.getContext('2d')!;
 const paths=motif.ink.map(d=>{
  const svg=document.createElementNS('http://www.w3.org/2000/svg','path');svg.setAttribute('d',d);
  let length=0;try{length=svg.getTotalLength()}catch{length=120}return {path:new Path2D(d),length:Math.max(1,length)};
 });
 const washes=motif.wash.map(({d,color})=>({path:new Path2D(d),rgb:colors[color]}));
 const total=paths.reduce((sum,p)=>sum+p.length,0);
 for(let f=0;f<N;f++){
  const progress=(f+1)/N;ctx.save();ctx.translate(f%4*S,Math.floor(f/4)*S);ctx.scale(S/112,S/112);ctx.translate(6,6);
  // Pigment seeps into the irregular shapes after the ink emerges. Fine granulation is painted only once.
  const water=Math.max(0,Math.min(1,(progress-.35)*1.65));
  for(let j=0;j<washes.length;j++){
   const {path,rgb}=washes[j];ctx.save();ctx.clip(path);ctx.globalAlpha=water;
   const g=ctx.createRadialGradient(36+j*12,32+j*9,2,47,51,66);g.addColorStop(0,'rgba('+rgb+',.64)');g.addColorStop(.52,'rgba('+rgb+',.43)');g.addColorStop(.88,'rgba('+rgb+',.68)');g.addColorStop(1,'rgba('+rgb+',.32)');ctx.fillStyle=g;ctx.fillRect(-6,-6,112,112);
   for(let i=0;i<220;i++){ctx.fillStyle='rgba('+rgb+','+(.035+rand(i+78)*.10)+')';ctx.beginPath();ctx.ellipse(rand(i*4+1)*100,rand(i*4+2)*100,.3+rand(i*4+3)*1.5,.25+rand(i*4+4)*1.1,rand(i+7)*6.28,0,Math.PI*2);ctx.fill()}
   ctx.strokeStyle='rgba('+rgb+',.26)';ctx.lineWidth=1.5;ctx.stroke(path);ctx.restore();
  }
  ctx.strokeStyle='rgba(45,40,34,.97)';ctx.lineCap='round';ctx.lineJoin='round';
  let remaining=total*progress;
  for(let i=0;i<paths.length;i++){
   const {path,length}=paths[i];if(remaining<=0)break;
   ctx.lineWidth=1.05+rand(i*9+17)*.55;
   const drawn=Math.min(length,remaining);if(drawn<length)ctx.setLineDash([drawn,length+4]);else ctx.setLineDash([]);
   ctx.stroke(path);remaining-=length;
  }
  ctx.restore();
 }
 const base=Texture.from(c);return {base,frames:Array.from({length:N},(_,i)=>new Texture({source:base.source,frame:new Rectangle(i%4*S,Math.floor(i/4)*S,S,S)}))};
}
export class ResonanceRenderer{
 readonly layer=new Container();private sprite=new Sprite(Texture.EMPTY);private cache=new Map<MotifId,Atlas>();
 constructor(){this.sprite.anchor.set(.5);this.sprite.visible=false;this.layer.addChild(this.sprite)}
 private get(id:MotifId){let a=this.cache.get(id);if(a){this.cache.delete(id);this.cache.set(id,a);return a}
  a=compile(motifs[id]);this.cache.set(id,a);
  // A bounded cache: at most six lightweight, procedural atlases.
  if(this.cache.size>6){const first=this.cache.keys().next().value!;const old=this.cache.get(first)!;this.cache.delete(first);for(const tx of old.frames)tx.destroy(false);old.base.destroy(true)}return a;
 }
 draw(plan:Emergence[],actors:OpticalActor[],t:number,energy:number,w:number,h:number,wordY:number|null){
  const show=emergenceAt(plan,t,energy);this.sprite.visible=false;if(!show||show.alpha<.012)return '';
  const actor=actors.find(a=>a.id===show.e.anchor);if(!actor)return '';
  const place=placeEmergence(show.e,actor,actors,w,h,show.life,wordY);if(!place)return '';
  const atlas=this.get(show.e.id),index=Math.min(N-1,Math.floor(show.reveal*N));this.sprite.texture=atlas.frames[index];
  this.sprite.position.set(place.x,place.y);this.sprite.scale.set(place.size/S*(.94+.06*show.reveal));this.sprite.rotation=place.tilt;this.sprite.alpha=show.alpha*place.crowd;this.sprite.visible=true;
  return show.e.id;
 }
 dispose(){for(const old of this.cache.values()){for(const t of old.frames)t.destroy(false);old.base.destroy(true)}this.cache.clear()}
}
