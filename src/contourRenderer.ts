import {Container,Sprite,Texture,Rectangle} from 'pixi.js';
import {contourMap,contourMood,edgeGrain,noise,type EdgePoint} from './contourModel';
import type {Intention} from './kitModel';
import type {Act} from './sprites';
import {paletteMix} from './choreo';
type Profile={base:Texture;wash:Texture;rim:Texture;points:EdgePoint[];w:number;h:number;innerW:number;innerH:number;pad:number};
type Colors={paper:number;accent:number;secondary:number;light:number};
const canvas=(w:number,h:number)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
export class ContourBank{
 private profiles=new Map<Texture,Profile|null>();
 readonly grain:Texture;
 constructor(){
  const c=canvas(32,32),ctx=c.getContext('2d')!,g=ctx.createRadialGradient(16,16,0,16,16,15);
  g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.33,'rgba(255,255,255,.94)');g.addColorStop(.65,'rgba(255,255,255,.35)');g.addColorStop(1,'rgba(255,255,255,0)');ctx.fillStyle=g;ctx.fillRect(0,0,32,32);this.grain=Texture.from(c);
 }
 get(texture:Texture):Profile|null{
  if(this.profiles.has(texture))return this.profiles.get(texture)!;
  // All photographic textures are full canvas or a rectangular atlas cell.
  const frame=texture.frame,src=texture.source.resource as CanvasImageSource;
  if(!src||frame.width<2||frame.height<2){this.profiles.set(texture,null);return null}
  try{
   const max=Math.max(frame.width,frame.height),innerW=Math.max(2,Math.round(frame.width/max*96)),innerH=Math.max(2,Math.round(frame.height/max*96)),pad=25,w=innerW+pad*2,h=innerH+pad*2;
   const cell=canvas(w,h),ctx=cell.getContext('2d',{willReadFrequently:true})!;
   ctx.drawImage(src,frame.x,frame.y,frame.width,frame.height,pad,pad,innerW,innerH);
   const pixels=ctx.getImageData(0,0,w,h).data,alpha=new Uint8Array(w*h);
   for(let i=0;i<alpha.length;i++)alpha[i]=pixels[i*4+3];
   const map=contourMap(alpha,w,h);if(!map.points.length){this.profiles.set(texture,null);return null}
   const atlas=canvas(w*2,h),ac=atlas.getContext('2d')!;
   for(const [j,mask] of [map.wash,map.rim].entries()){
    const data=ac.createImageData(w,h);for(let i=0;i<mask.length;i++){data.data[i*4]=data.data[i*4+1]=data.data[i*4+2]=255;data.data[i*4+3]=mask[i]}ac.putImageData(data,j*w,0)
   }
   const base=Texture.from(atlas),wash=new Texture({source:base.source,frame:new Rectangle(0,0,w,h)}),rim=new Texture({source:base.source,frame:new Rectangle(w,0,w,h)});
   const profile={base,wash,rim,points:map.points,w,h,innerW,innerH,pad};this.profiles.set(texture,profile);return profile;
  }catch{this.profiles.set(texture,null);return null}
 }
 dispose(){for(const p of this.profiles.values())if(p){p.wash.destroy(false);p.rim.destroy(false);p.base.destroy(true)}this.profiles.clear();this.grain.destroy(true)}
}
export class ContourEffect{
 readonly back=new Container();readonly front=new Container();private wash=new Sprite(Texture.EMPTY);private echo=new Sprite(Texture.EMPTY);private rim=new Sprite(Texture.EMPTY);private grains:Sprite[]=[];
 constructor(private bank:ContourBank){this.back.addChild(this.echo,this.wash);this.front.addChild(this.rim);this.back.visible=this.front.visible=false;}
 draw(image:Sprite,body:Container,t:number,act:Act,intent:Intention,atmos:number,climax:number,fusion:number,beat:number,seed:number,palette:Colors,maxGrains:number,focused:boolean){
  const mood=contourMood(t,act,intent,atmos,climax,fusion,beat,seed);
  if(mood.halo<.009&&mood.dissolve<.009){this.back.visible=this.front.visible=false;return 0}
  const p=this.bank.get(image.texture);if(!p){this.back.visible=this.front.visible=false;return 0}
  this.back.visible=this.front.visible=true;
  for(const node of [this.back,this.front]){node.position.copyFrom(body.position);node.scale.copyFrom(body.scale);node.rotation=body.rotation}
  const iw=image.texture.frame.width*image.scale.x,ih=image.texture.frame.height*image.scale.y;
  const ax=(p.pad+image.anchor.x*p.innerW)/p.w,ay=(p.pad+image.anchor.y*p.innerH)/p.h;
  const sx=iw/p.innerW,sy=ih/p.innerH;
  for(const sprite of [this.wash,this.echo,this.rim]){
   const texture=sprite===this.rim?p.rim:p.wash;if(sprite.texture!==texture)sprite.texture=texture;
   sprite.anchor.set(ax,ay);sprite.position.copyFrom(image.position);sprite.width=p.w*sx;sprite.height=p.h*sy;
  }
  // Diffused pigment follows the true silhouette. Two offset passes read as halation, not an outline.
  this.wash.tint=paletteMix(palette.paper,palette.accent,.35);this.wash.alpha=mood.halo*(focused?.64:.32);
  this.echo.tint=paletteMix(palette.paper,palette.secondary,.24);this.echo.alpha=mood.halo*(focused?.24:.12);
  this.echo.position.set(image.x+Math.sin(t*.57+seed)*iw*.018,image.y+Math.cos(t*.43+seed)*ih*.025);
  this.echo.scale.set(this.echo.scale.x*(1+mood.breath*.10),this.echo.scale.y*(1+mood.breath*.10));
  // A paper-colored matte partially erodes only the noisy perimeter, not the photographic interior.
  this.rim.tint=palette.paper;this.rim.alpha=mood.rim*.50;
  const count=Math.floor(maxGrains*Math.min(1,mood.dissolve*1.8)*(focused?1:.75));
  for(let i=0;i<count;i++){
   let sp=this.grains[i];if(!sp){sp=new Sprite(this.bank.grain);sp.anchor.set(.5);this.grains.push(sp);this.front.addChild(sp)}
   const pt=p.points[Math.min(p.points.length-1,Math.floor(noise(i*13+seed*53)*p.points.length))],g=edgeGrain(pt,t,i,seed,mood.speed,mood.spread);
   sp.visible=true;sp.position.set(image.x+(g.x-p.pad-image.anchor.x*p.innerW)*sx,image.y+(g.y-p.pad-image.anchor.y*p.innerH)*sy);
   const size=(Math.abs(sx)+Math.abs(sy))*.5*g.size*(.8+g.life*.6);sp.scale.set(size*g.stretch/32,size/32);sp.rotation=g.angle;sp.alpha=g.alpha*mood.dissolve*.48;sp.tint=paletteMix(palette.paper,i%3===0?palette.secondary:palette.accent,.55);
  }
  for(let i=count;i<this.grains.length;i++)this.grains[i].visible=false;
  return count;
 }
}
