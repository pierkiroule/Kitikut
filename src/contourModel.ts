import {clamp01,smooth} from './choreo.ts';
import type {Intention} from './kitModel';
import type {Act} from './sprites';
export type EdgePoint={x:number;y:number;nx:number;ny:number};
export type ContourMap={wash:Uint8Array;rim:Uint8Array;points:EdgePoint[]};
export const noise=(n:number)=>{const a=Math.sin((n+1)*127.1+311.7)*43758.5453;return a-Math.floor(a)};
const diagonal=Math.SQRT2;
function distance(mask:Uint8Array,w:number,h:number,inside:boolean){
 const d=new Float32Array(w*h);for(let i=0;i<d.length;i++)d[i]=(mask[i]>96)===inside?0:1e4;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){let k=y*w+x,v=d[k];if(x)v=Math.min(v,d[k-1]+1);if(y){v=Math.min(v,d[k-w]+1);if(x)v=Math.min(v,d[k-w-1]+diagonal);if(x<w-1)v=Math.min(v,d[k-w+1]+diagonal)}d[k]=v}
 for(let y=h-1;y>=0;y--)for(let x=w-1;x>=0;x--){let k=y*w+x,v=d[k];if(x<w-1)v=Math.min(v,d[k+1]+1);if(y<h-1){v=Math.min(v,d[k+w]+1);if(x)v=Math.min(v,d[k+w-1]+diagonal);if(x<w-1)v=Math.min(v,d[k+w+1]+diagonal)}d[k]=v}
 return d;
}
// A pair of inexpensive chamfer maps derived from the actual photographic alpha.
// They are generated once per frame, never at the cinematographic frame rate.
export function contourMap(alpha:Uint8Array,w:number,h:number):ContourMap{
 if(w<3||h<3||alpha.length!==w*h)throw Error('Invalid contour mask');
 const outer=distance(alpha,w,h,true),inner=distance(alpha,w,h,false),wash=new Uint8Array(w*h),rim=new Uint8Array(w*h),points:EdgePoint[]=[];
 for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
  const k=y*w+x,inside=alpha[k]>96,d=outer[k],di=inner[k],grain=noise(k),cloud=.83+.17*Math.sin(x*.29+y*.21)*Math.cos(y*.18-x*.17);
  if(!inside&&d<15){const wide=Math.exp(-d*d/38),near=Math.exp(-d*d/9);wash[k]=Math.round(255*clamp01((wide*.40+near*.25)*cloud*(.84+grain*.16)*(1-smooth(d/15))))}
  // A deliberately irregular emulsion rim: translucent on both sides, never a hard outline.
  const rd=inside?di:d;
  if(rd<3.6)rim[k]=Math.round(255*Math.exp(-rd*rd/4.5)*(.22+.78*grain)*(inside?1:.62));
  if(inside&&di<=1.5){
   const dx=inner[k-1]-inner[k+1],dy=inner[k-w]-inner[k+w],len=Math.hypot(dx,dy);
   if(len>.1)points.push({x,y,nx:dx/len,ny:dy/len});
  }
 }
 return {wash,rim,points};
}
const style:Record<Intention,{halo:number;dissolve:number;speed:number;spread:number}>={
 Habiter:{halo:.86,dissolve:.82,speed:.83,spread:.88},
 Apaiser:{halo:.91,dissolve:.45,speed:.48,spread:.72},
 Explorer:{halo:.86,dissolve:.79,speed:1.04,spread:1.05},
 Relier:{halo:.95,dissolve:.74,speed:.75,spread:.88},
 Libérer:{halo:.82,dissolve:1.1,speed:1.22,spread:1.24},
 Transformer:{halo:1,dissolve:1.15,speed:.98,spread:1.15},
 'S’émerveiller':{halo:1.14,dissolve:.93,speed:.77,spread:1.05}
};
export function contourMood(t:number,act:Act,intent:Intention,atmos:number,climax:number,fusion:number,beat:number,seed:number){
 const p=style[intent],breath=.83+.17*Math.sin(t*.85*p.speed+seed*.8),power=act.mode==='Immobile'?0:clamp01(act.power),amp=clamp01(atmos)*power;
 return {halo:.32*clamp01(amp*(.82+.42*climax+.20*fusion)*p.halo*breath),rim:.42*clamp01(amp*(.42+.5*fusion+.48*climax)*p.dissolve),dissolve:.65*clamp01(amp*(.64+.65*climax+.18*fusion)*p.dissolve),spread:p.spread*(1+.14*clamp01(beat)),speed:p.speed,breath};
}
export function edgeGrain(point:EdgePoint,t:number,i:number,seed:number,speed:number,spread:number){
 const k=i*7+seed*137,life=((noise(k)+t*(.22+noise(k+1)*.16)*speed)%1+1)%1;
 const travel=(2+life*(4+noise(k+2)*10))*spread,drift=Math.sin(life*4+t*.6+noise(k+3)*6.28)*life*5;
 return {x:point.x+point.nx*travel-point.ny*drift,y:point.y+point.ny*travel+point.nx*drift,life,alpha:Math.sin(Math.PI*life)**.7*(.50+.50*noise(k+4)),size:.55+noise(k+5)*1.15,stretch:1+noise(k+6)*1.6,angle:Math.atan2(point.ny,point.nx)};
}
// A gentle, bounded film-gate patina, not a strobe or a displaced collage.
export function filmPatina(t:number,energy:number,atmos:number){
 const a=clamp01(energy),b=clamp01(atmos);
 return {grain:.12+b*.12,vignette:.12+a*.08+b*.16,veil:a*(.014+.014*(.5+.5*Math.sin(t*.61))),scratch:a*b*.12,driftX:Math.sin(t*.92)*1.8*a,driftY:Math.cos(t*.73)*1.4*a};
}

// One shared edge-grain budget, independent of the number of fragments.
export function contourGrainLimit(actors:number,software:boolean){return Math.max(0,Math.floor((software?24:36)/Math.max(1,actors)))}
