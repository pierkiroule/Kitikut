import {motifs,type MotifId} from './resonanceArt.ts';
import {envelope,clamp01,ramp} from './choreo.ts';
import type {Piece,KitiId,Intention} from './kitModel';
import type {Overrides} from './sprites';
type Choice={id:MotifId;with?:KitiId;intents?:Intention[]};
const library:Record<KitiId,Choice[]>={
 cloud:[{id:'rainUmbrella',intents:['Apaiser']},{id:'flyingFish',with:'boat',intents:['Explorer','Libérer','Transformer','S’émerveiller']},{id:'cloudMoon',intents:['Apaiser','Habiter']},{id:'flyingFish',intents:['Transformer','Relier']}],
 compass:[{id:'lantern',with:'boat',intents:['Explorer','Habiter','Relier']},{id:'starfish',with:'cloud',intents:['Transformer','S’émerveiller']},{id:'guidingStar',intents:['Apaiser','Libérer']}],
 door:[{id:'moonDoor',intents:['Explorer','Transformer','S’émerveiller']},{id:'keyBird',with:'butterfly',intents:['Relier','Libérer']},{id:'palmHouse',intents:['Habiter','Apaiser']}],
 thread:[{id:'redThread',with:'hand',intents:['Libérer','Transformer','S’émerveiller']},{id:'knotBridge',with:'door',intents:['Relier','Habiter']},{id:'windScript',intents:['Apaiser','Explorer']}],
 boat:[{id:'sailWings',with:'butterfly',intents:['Transformer','Libérer','S’émerveiller']},{id:'starTraveler',intents:['Explorer','Relier']},{id:'buoy',intents:['Apaiser','Habiter']},{id:'paperFlight',with:'cloud'}],
 eye:[{id:'pearlHeart',intents:['Relier']},{id:'irisConstellation',intents:['Explorer','Apaiser','S’émerveiller']},{id:'tearFish',with:'cloud',intents:['Transformer','Libérer']},{id:'eyeFlower',with:'sprout',intents:['Habiter','Relier']}],
 butterfly:[{id:'driftingBalloon',intents:['Libérer']},{id:'flowerWings',with:'sprout',intents:['Habiter','Transformer','S’émerveiller']},{id:'windScript',with:'feather',intents:['Libérer','Apaiser']},{id:'guidingStar',intents:['Explorer','Relier']}],
 sprout:[{id:'risingSun',intents:['Apaiser']},{id:'rootLeaves',with:'hand',intents:['Relier','Transformer']},{id:'eyeFlower',with:'eye',intents:['Habiter','Explorer','S’émerveiller']},{id:'stoneTree',intents:['Apaiser','Libérer']}],
 hand:[{id:'palmHouse',with:'door',intents:['Habiter','Apaiser']},{id:'handBird',with:'feather',intents:['Libérer','Relier','Explorer']},{id:'rootLeaves',with:'sprout',intents:['Transformer','S’émerveiller']}],
 stone:[{id:'openBook',intents:['Relier']},{id:'doorKey',with:'door',intents:['Explorer','Habiter','Transformer']},{id:'stoneTree',with:'sprout',intents:['Apaiser','Relier','S’émerveiller']},{id:'guidingStar',intents:['Libérer']}],
 feather:[{id:'featherFish',with:'boat',intents:['Explorer','Transformer','S’émerveiller']},{id:'windScript',intents:['Libérer','Apaiser','Habiter']},{id:'handBird',with:'hand',intents:['Relier']}],
 hourglass:[{id:'crowFlower',with:'sprout',intents:['Transformer','S’émerveiller','Habiter','Libérer']},{id:'reverseTree',intents:['Apaiser','Relier','Explorer']},{id:'crowFlower'}],
};
export const RESONANCE_OPACITY=1;
export type Emergence={id:MotifId;anchor:number;partner?:number;side:-1|1;start:number;end:number};
const windows=[[3,10],[10.65,18],[18.65,25.5]] as const;
const distance=(a:Piece,b:Piece)=>Math.hypot(a.x-b.x,(a.y-b.y)*1.414);
const seed=(a:number,b:number)=>{const x=Math.sin(a*79.13+b*13.7)*43758.54;return x-Math.floor(x)};
export function planEmergences(pieces:Piece[],order:Piece[],intent:Intention,overrides:Overrides={}):Emergence[]{
 const usable=pieces.filter(p=>!p.still&&overrides[p.id]!=='Immobile'),result:Emergence[]=[];
 if(!usable.length)return result;
 const used=new Set<MotifId>(),seen=new Set<number>();
 for(let i=0;i<windows.length;i++){
  const focal=order[i===2?order.length-1:i]?.id;
  const candidates=usable.flatMap(p=>library[p.kiti].map((c,k)=>{
   const partner=c.with?usable.filter(x=>x.id!==p.id&&x.kiti===c.with).sort((a,b)=>distance(a,p)-distance(b,p))[0]:undefined;
   const affinity=partner?2.8/(1+distance(partner,p)*1.8):0;
   // Optical placement and the phrase of the film vary, not any inference about the person.
   const score=(c.intents?.includes(intent)?3.1:0)+affinity+(p.id===focal?2.3:0)+(i===0&&p.kiti==='cloud'&&c.id==='flyingFish'&&partner?3.5:0)-(seen.has(p.id)?2.0:0)+seed(p.id,i*29+k)*.45;
   return {p,c,partner,score}
  })).filter(v=>!used.has(v.c.id)).sort((a,b)=>b.score-a.score||a.p.id-b.p.id);
  const next=candidates[0];if(!next)break;
  const {p,c,partner}=next;used.add(c.id);seen.add(p.id);
  // Pick the quieter half of the paper once, rather than jumping during camera movements.
  const neighbors=usable.filter(q=>q.id!==p.id);
  const left=neighbors.reduce((sum,q)=>sum+(q.x<p.x?1/(.13+distance(q,p)):0),0)+(p.x<.3?7:0);
  const right=neighbors.reduce((sum,q)=>sum+(q.x>=p.x?1/(.13+distance(q,p)):0),0)+(p.x>.7?7:0);
  const [start,end]=windows[i];result.push({id:c.id,anchor:p.id,partner:partner?.id,side:left<right?-1:1,start,end});
 }
 return result;
}
export function emergenceAt(plan:readonly Emergence[],time:number,intensity:number){
 const e=plan.find(p=>time>=p.start&&time<p.end);if(!e||intensity<=0)return null;
 const elapsed=time-e.start,duration=e.end-e.start;
 // The ink itself always has full opacity; intensity changes the cinematographic rhythm, not its black.
 const alpha=RESONANCE_OPACITY*(1-ramp(time,e.end-.55,e.end));
 const drawDuration=duration*(.74+.13*(1-clamp01(intensity)));
 return {e,alpha,reveal:clamp01(elapsed/drawDuration),life:clamp01(elapsed/duration),motif:motifs[e.id]};
}
export type OpticalActor={id:number;x:number;y:number;rx:number;ry:number};
export function placeEmergence(e:Emergence,actor:OpticalActor,actors:readonly OpticalActor[],width:number,height:number,life:number,wordY:number|null){
 const motif=motifs[e.id],s=Math.min(width,height),motion=motif.motion;
 // Motifs have breathing room; the anchor's photographic silhouette is preserved.
 const size=Math.max(s*.19,Math.min(s*.30,actor.rx*.85+actor.ry*.30));
 const pad=size*.54,clamp=(n:number,min:number,max:number)=>Math.max(min,Math.min(max,n));
 if(actor.x+actor.rx<0||actor.x-actor.rx>width||actor.y+actor.ry<0||actor.y-actor.ry>height)return null;
 let x=actor.x+e.side*(motion==='perch'?actor.rx*.42:actor.rx*.77+size*.26);
 let y=actor.y-(motion==='perch'?actor.ry+size*.26:motion==='grow'?actor.ry*.55:actor.ry*.7+size*.18);
 if(y<pad&&actor.y+actor.ry+size*.6<height) y=actor.y+actor.ry+size*.2;
 // Certain metaphors literally grow from a meaningful part of their host.
 if(e.id==='sailWings'){x=actor.x+e.side*actor.rx*.09;y=actor.y-actor.ry*.60;}
 if(e.id==='rootLeaves'){x=actor.x+e.side*actor.rx*.14;y=actor.y+actor.ry+size*.16;}
 if(e.id==='crowFlower'||e.id==='lantern'||e.id==='palmHouse'){x=actor.x+e.side*actor.rx*.25;y=actor.y-actor.ry-size*.27;}
 if(e.id==='buoy'||e.id==='paperFlight'){x=actor.x+e.side*actor.rx*.54;y=actor.y+actor.ry*.32;}
 const partner=actors.find(a=>a.id===e.partner);
 if(partner&&motion!=='perch'){
  const dx=partner.x-actor.x,dy=partner.y-actor.y,d=Math.max(1,Math.hypot(dx,dy));
  // Suggest direction using a small arc; never pull away from the original collage.
  x+=dx/d*size*.18*Math.sin(life*Math.PI);y+=dy/d*size*.12*Math.sin(life*Math.PI);
 }
 x+=Math.sin(life*Math.PI*2)*size*(motion==='perch'?.012:.075);
 y-=Math.sin(life*Math.PI)*size*(motion==='float'?.19:motion==='grow'?.08:.04);
 x=clamp(x,pad,width-pad);y=clamp(y,pad,height-pad);
 // The word overlays remain legible. Bounded vertical clearance leaves the original actors intact.
 if(wordY!==null){const d=y-wordY,clear=size*.52+height*.09;if(Math.abs(d)<clear)y=clamp(wordY+(actor.y<wordY?-clear:clear),pad,height-pad)}
 // If the motif would cross another actor's center, reduce its presence rather than rearranging the photo.
 let crowd=1;
 for(const other of actors)if(other.id!==actor.id){const d=Math.hypot((x-other.x)/Math.max(size*.6,other.rx),(y-other.y)/Math.max(size*.6,other.ry));if(d<.67)crowd=Math.min(crowd,.7)}
 const tilt=(motion==='perch'?.012:.04)*Math.sin(life*6.28);
 return {x,y,size,tilt,crowd};
}
