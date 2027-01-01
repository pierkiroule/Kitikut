import {clamp01,envelope,mix} from './choreo.ts';
import type {Intention,KitiId} from './kitModel';
import type {Act,Relation} from './sprites';
export type ParticlePoint={id:number;kiti:KitiId;x:number;y:number;radius:number;act:Act};
type Point={x:number;y:number};
export type ParticleLink={from:ParticlePoint;to:ParticlePoint;kind:Relation['kind']|'journey';power:number};
export type ParticleShape=0|1|2|3; // pigment, soft light, filament, glint
export type ParticleColor=0|1|2;
export type ParticleLayer=0|1; // behind / in front of the photographs
export type ParticleSink=(layer:ParticleLayer,shape:ParticleShape,color:ParticleColor,x:number,y:number,size:number,stretch:number,rotation:number,alpha:number)=>void;
export type Field={time:number;width:number;height:number;budget:number;energy:number;atmos:number;climax:number;fusion:number;transition:number;intention:Intention;actors:ParticlePoint[];links:ParticleLink[];focal:Point;signal:{bass:number;mid:number;high:number;beat:number}};
const tau=2*Math.PI;
const fract=(x:number)=>x-Math.floor(x);
const rng=Float32Array.from({length:4096},(_,i)=>fract(Math.sin((i+1)*12.9898+78.233)*43758.5453));
const r=(i:number)=>rng[i&4095];
const profile:Record<Intention,{speed:number;curl:number;lift:number;spread:number}>={
 Habiter:{speed:.8,curl:.8,lift:.65,spread:1},
 Apaiser:{speed:.42,curl:.55,lift:.38,spread:1.2},
 Explorer:{speed:1.05,curl:1.2,lift:.75,spread:1.1},
 Relier:{speed:.75,curl:.8,lift:.55,spread:.65},
 Libérer:{speed:1.35,curl:1.1,lift:1.3,spread:1.35},
 Transformer:{speed:1.1,curl:1.65,lift:.9,spread:1.05},
 'S’émerveiller':{speed:.85,curl:.9,lift:1.1,spread:1.13}
};
// Fixed upper bounds, no particle spawning or growing allocations over time.
export function particleBudget(width:number,height:number,software=false){
 const short=Math.min(width,height);
 return software?(short<450?72:96):short<450?96:short<700?120:144;
}
export function activeLinks(actors:ParticlePoint[],relations:Relation[],order:number[],t:number,energy:number):ParticleLink[]{
 const byId=new Map(actors.map(a=>[a.id,a])),links:ParticleLink[]=[];
 for(const link of relations){const from=byId.get(link.from),to=byId.get(link.to);if(!from||!to)continue;
  const power=envelope(t,link.start,link.start+1.4,link.end-1.6,link.end)*energy;
  if(power>.01)links.push({from,to,kind:link.kind,power});
 }
 for(let i=0;i<order.length-1;i++){const from=byId.get(order[i]),to=byId.get(order[i+1]),start=5+i*(13/Math.max(1,order.length-1));
  if(!from||!to||links.some(l=>l.from===from&&l.to===to))continue;
  const power=envelope(t,start,start+1.2,start+3.1,start+5)*energy;
  if(power>.01)links.push({from,to,kind:'journey',power});
 }
 return links;
}
function distribute(total:number,index:number,count:number){return count?Math.floor(total/count)+(index<total%count?1:0):0}
export function sampleParticles(f:Field,emit:ParticleSink){
 const {width:w,height:h,time:t,links,signal:s}=f,actors=f.actors.filter(a=>a.act.power>.006&&a.x+a.radius*1.5>=0&&a.x-a.radius*1.5<=w&&a.y+a.radius*1.5>=0&&a.y-a.radius*1.5<=h),scale=Math.min(w,h),p=profile[f.intention];
 const budget=Math.max(0,Math.floor(f.budget)),energy=clamp01(f.energy),atmos=clamp01(f.atmos);
 if(!budget||!energy||!atmos||w<=0||h<=0)return;
 const temporal=.65+.35*f.climax,breath=.9+.1*Math.sin(t*.85),audio=1+Math.min(1,s.high)*.12+Math.min(1,s.bass)*.05;
 const amount=Math.max(0,Math.min(budget,Math.ceil(budget*(.38+.38*energy+.24*f.climax))));
 const ambient=Math.floor(amount*(links.length?.36:.42)),burst=Math.floor(amount*(.055+.045*f.climax)),flow=links.length?Math.floor(amount*.27):0,aura=amount-ambient-flow-burst;
 const safe:ParticleSink=(layer,shape,color,x,y,size,stretch,rotation,alpha)=>{
  if(alpha>.012&&x>-size*stretch&&x<w+size*stretch&&y>-size*stretch&&y<h+size*stretch)emit(layer,shape,color,x,y,size*(shape===1?.60:shape===2?.76:shape===3?.62:.72),stretch,rotation,Math.min(.36,alpha*(shape===1?.34:shape===3?.30:.49)));
 };
 // Several depths travel at different speeds, like pigment suspended in a beam of light.
 for(let i=0;i<ambient;i++){
  const k=i*9,depth=r(k+1),life=fract(r(k)+t*(.018+depth*.035)*p.speed),front=i%2===0;
  const x=w*(r(k+2)*1.12-.06)+Math.sin(t*.38*p.speed+i*1.6+life*3)*scale*(.018+depth*.055)*p.curl;
  const y=h*(1.09-life*1.18),soft=i%11===0,glint=i%23===0,shape:ParticleShape=soft?1:glint?3:0;
  const size=scale*(soft?.022+depth*.045:glint?.012+depth*.014:.0055+depth*.009)*audio;
  const col:ParticleColor=soft?i%3===0?2:i%2===0?0:1:i%3===0?1:0;
  const alpha=atmos*Math.sin(Math.PI*life)*(soft?.30+depth*.20:front?.52+depth*.36:.44+depth*.36)*breath;
  safe(front?1:0,shape,col,x,y,size,1,t*.11+depth,alpha);
 }
 // Each anatomical/poetic actor has its own moving halo; the fragment never moves from its page coordinates.
 for(let a=0;a<actors.length;a++){
  const actor=actors[a],n=distribute(aura,a,actors.length),amp=actor.act.power;
  if(amp<.006)continue;
  const rise=actor.kiti==='sprout'||actor.kiti==='feather'||actor.kiti==='butterfly';
  const rain=actor.kiti==='cloud'&&actor.act.mode==='Pleuvoir';
  const sand=actor.kiti==='hourglass'&&actor.act.mode!=='Suspendre';
  const rock=actor.kiti==='stone'||actor.kiti==='compass';
  const thread=actor.kiti==='thread';
  for(let i=0;i<n;i++){
   const k=i*11+actor.id*127+407,life=fract(r(k)+t*(.11+r(k+1)*.16)*p.speed),angle=r(k+2)*tau+life*p.curl*1.7+(thread?t*.15:0);
   const spread=(actor.radius*(.85+life*.95)+scale*.028)*p.spread,wind=Math.sin(angle*2+t*.9)*scale*.034;
   let x=actor.x+Math.cos(angle)*spread+wind,y=actor.y+Math.sin(angle)*spread*.78;
   if(rain){x=actor.x+(r(k+2)-.5)*actor.radius*1.6+wind*.22;y=actor.y+actor.radius*.25+life*(actor.radius*1.7+scale*.12)}
   else if(sand){x=actor.x+(r(k+3)-.5)*actor.radius*.85;y=actor.y+(life-.25)*actor.radius*1.85}
   else if(rise)y-=life*scale*.11*p.lift;
   else if(rock){x=actor.x+Math.cos(angle)*spread*1.05;y=actor.y+Math.sin(angle)*spread*.75}
   else y-=life*scale*.035*p.lift;
   const glow=i%10===0,star=i%19===0,shape:ParticleShape=rain||sand?2:glow?1:star?3:thread&&i%3===0?2:0;
   const color:ParticleColor=glow?(i%3===0?2:0):rain?1:i%4===0?1:0;
   const size=scale*(glow?.028+r(k+4)*.026:star?.012+r(k+4)*.010:.006+r(k+4)*.009)*audio;
   const alpha=amp*temporal*Math.sin(Math.PI*life)*(glow?.28:.43+r(k+5)*.49);
   safe(i%3===0?0:1,shape,color,x,y,size,rain?3.5:sand?2.2:thread&&shape===2?2.6:1,rain||sand?Math.PI/2:angle+Math.PI/2,alpha);
  }
 }
 // Pigment rides curved streams between actual actors, including rain, gaze, thread and light.
 for(let a=0;a<links.length;a++){
  const l=links[a],n=distribute(flow,a,links.length),dx=l.to.x-l.from.x,dy=l.to.y-l.from.y,d=Math.max(1,Math.hypot(dx,dy)),nx=-dy/d,ny=dx/d;
  const rain=l.kind==='rain',thread=l.kind==='thread',light=l.kind==='light',gaze=l.kind==='gaze';
  for(let i=0;i<n;i++){
   const k=i*13+311+l.from.id*79+l.to.id*31,life=fract(r(k)+t*(rain?.48:.24+r(k+1)*.13)*p.speed),wave=Math.sin(Math.PI*life);
   const bend=(r(k+2)-.5)*scale*(thread?.055:gaze?.075:.22)*wave*p.spread;
   const swirl=Math.sin(life*7+t*.65+r(k+3)*tau)*scale*(rain?.02:.047)*wave*p.curl;
   const x=mix(l.from.x,l.to.x,life)+nx*(bend+swirl),y=mix(l.from.y,l.to.y,life)+ny*(bend+swirl)-Math.sin(Math.PI*life)*scale*(rain?.005:.035);
   const shape:ParticleShape=rain||i%4===0?2:i%12===0?1:i%23===0?3:0;
   const color:ParticleColor=light&&i%3===0?2:rain||i%5===0?1:0;
   const size=scale*(shape===1?.026+r(k+4)*.020:shape===3?.011+r(k+4)*.011:.006+r(k+4)*.008)*audio;
   const alpha=l.power*wave*(shape===1?.38:.49+r(k+5)*.44);
   safe(i%3===0?0:1,shape,color,x,y,size,shape===2?(rain?3.8:2.4):1,Math.atan2(dy,dx)+Math.sin(life*7+t*.65)*.3,alpha);
  }
 }
 // Gentle star-like sparks and bokeh expand during the cinematic revelation.
 const climax=clamp01(f.climax*.8+f.fusion*.35+f.transition*.22+s.beat*.17);
 for(let i=0;i<burst;i++){
  const k=1307+i*13,life=fract(r(k)+t*(.12+r(k+1)*.14)*p.speed),theta=r(k+2)*tau+life*.45*p.curl;
  const distance=scale*(.07+life*(.29+r(k+3)*.38)),x=f.focal.x+Math.cos(theta)*distance,y=f.focal.y+Math.sin(theta)*distance;
  const shape:ParticleShape=i%8===0?1:i%13===0?3:i%3===0?2:0;
  const size=scale*(shape===1?.034+r(k+4)*.032:shape===3?.014+r(k+4)*.011:.006+r(k+4)*.008)*audio;
  safe(i%3===0?0:1,shape,i%7===0?2:i%4===0?1:0,x,y,size,shape===2?2.2:1,theta,atmos*climax*Math.sin(Math.PI*life)*(.48+r(k+5)*.48));
 }
}
