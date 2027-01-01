import {Container,Sprite,Texture,Rectangle} from 'pixi.js';
import {sampleParticles,type Field,type ParticleShape,type ParticleLayer,type ParticleColor} from './particleField';
import {paletteMix} from './choreo';
type Colors={accent:number;secondary:number;light:number;paper:number};
// All four procedural optical marks share one tiny texture source.
function particleAtlas(){
 const c=document.createElement('canvas');c.width=256;c.height=64;const ctx=c.getContext('2d')!;
 const radial=(cx:number,cy:number,r:number,stops:[number,number][])=>{const g=ctx.createRadialGradient(cx,cy,0,cx,cy,r);for(const [at,a] of stops)g.addColorStop(at,'rgba(255,255,255,'+a+')');return g};
 ctx.fillStyle=radial(32,32,31,[[0,1],[.30,.98],[.52,.68],[.79,.15],[1,0]]);ctx.fillRect(0,0,64,64);
 ctx.fillStyle=radial(96,32,31,[[0,.61],[.24,.42],[.62,.16],[1,0]]);ctx.fillRect(64,0,64,64);
 ctx.save();ctx.translate(160,32);ctx.scale(1,.31);ctx.fillStyle=radial(0,0,30,[[0,1],[.35,.86],[.72,.26],[1,0]]);ctx.fillRect(-32,-32,64,64);ctx.restore();
 ctx.fillStyle=radial(224,32,31,[[0,1],[.16,.85],[.46,.16],[1,0]]);ctx.fillRect(192,0,64,64);
 ctx.save();ctx.translate(224,32);ctx.fillStyle='rgba(255,255,255,.82)';ctx.beginPath();ctx.moveTo(-26,0);ctx.quadraticCurveTo(-3,-3,0,-26);ctx.quadraticCurveTo(3,-3,26,0);ctx.quadraticCurveTo(3,3,0,26);ctx.quadraticCurveTo(-3,3,-26,0);ctx.fill();ctx.restore();
 const base=Texture.from(c),frames=Array.from({length:4},(_,i)=>new Texture({source:base.source,frame:new Rectangle(i*64,0,64,64)}));return {base,frames};
}
export class ParticleRenderer{
 readonly back=new Container();readonly front=new Container();private atlas=particleAtlas();private pools:[Sprite[],Sprite[]]=[[],[]];private used:[number,number]=[0,0];private previous:[number,number]=[0,0];
 draw(field:Field,palette:Colors){
  this.used[0]=this.used[1]=0;
  const colors=[paletteMix(palette.paper,palette.accent,.64),paletteMix(palette.paper,palette.secondary,.56),palette.light];
  const emit=(layer:ParticleLayer,shape:ParticleShape,color:ParticleColor,x:number,y:number,size:number,stretch:number,rotation:number,alpha:number)=>{
   const i=this.used[layer]++,pool=this.pools[layer];
   let sp=pool[i];if(!sp){sp=new Sprite(this.atlas.frames[shape]);sp.anchor.set(.5);pool.push(sp);(layer?this.front:this.back).addChild(sp)}
   if(sp.texture!==this.atlas.frames[shape])sp.texture=this.atlas.frames[shape];
   sp.visible=true;sp.position.set(x,y);sp.scale.set(size*stretch/64,size/64);sp.rotation=rotation;sp.alpha=alpha;sp.tint=colors[color];
  };
  sampleParticles(field,emit);
  for(const layer of [0,1] as const){for(let i=this.used[layer];i<this.previous[layer];i++)this.pools[layer][i].visible=false;this.previous[layer]=this.used[layer]}
  return this.used[0]+this.used[1];
 }
 dispose(){for(const tx of this.atlas.frames)tx.destroy(false);this.atlas.base.destroy(true);this.pools=[[],[]]}
}
