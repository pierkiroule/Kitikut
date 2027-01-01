import type {Overrides} from './sprites';
import type {DreamPalette} from './dream';
import type {Intention,Piece} from './kitModel';
export const DURATION=30;
export const clamp01=(x:number)=>Math.max(0,Math.min(1,x));
export const smooth=(x:number)=>{x=clamp01(x);return x*x*(3-2*x)};
export const ramp=(t:number,a:number,b:number)=>smooth((t-a)/(b-a));
export const envelope=(t:number,a:number,b:number,c:number,d:number)=>ramp(t,a,b)*(1-ramp(t,c,d));
export const mix=(a:number,b:number,x:number)=>a+(b-a)*x;
export const presets={
 Habiter:{accent:0xe9a34f,secondary:0x8db6c0,night:0x172b30,energy:.88,merge:.82,words:['Et si…','Entre deux','Un possible ?']},
 Apaiser:{accent:0xb4c78c,secondary:0x86b9c9,night:0x263936,energy:.48,merge:.56,words:['Un instant','À mon rythme','Ici']},
 Explorer:{accent:0xf0ba50,secondary:0x8aa8d8,night:0x202c40,energy:1.04,merge:.79,words:['Ailleurs ?','Et si…','À découvrir']},
 Relier:{accent:0xe8a177,secondary:0x9ac4b2,night:0x302b3b,energy:.8,merge:1,words:['Entre','Avec','Un lien ?']},
 Libérer:{accent:0xef936d,secondary:0x82c9bf,night:0x1e3338,energy:1.15,merge:.66,words:['De l’espace','Un élan ?','Autrement']},
 Transformer:{accent:0xe5a34d,secondary:0xa1a3e8,night:0x2d233b,energy:1.12,merge:1,words:['Et si…','Autrement','Un devenir ?']},
 'S’émerveiller':{accent:0xf3cb72,secondary:0x9bc7d0,night:0x202739,energy:.94,merge:.76,words:['Un détail','Une lumière','À contempler']},
} satisfies Record<Intention,{accent:number;secondary:number;night:number;energy:number;merge:number;words:string[]}>
export type FilmSettings={intention:Intention;intensity:number;words:string[];soundReactive:boolean;palette:DreamPalette|'Auto';overrides?:Overrides};
export const initialFilm:FilmSettings={intention:'Habiter',intensity:70,words:[...presets.Habiter.words],soundReactive:true,palette:'Auto'};
export function nearestPair(pieces:Piece[]):[number,number] | null{
 if(pieces.length<2)return null;let best=Infinity,ids:[number,number]=[pieces[0].id,pieces[1].id];
 for(let i=0;i<pieces.length;i++)for(let j=i+1;j<pieces.length;j++){const a=pieces[i],b=pieces[j],d=Math.hypot(a.x-b.x,a.y-b.y);if(d<best){best=d;ids=[a.id,b.id]}}
 return ids;
}
export function shot(t:number){
 t=Math.max(0,Math.min(DURATION,t));
 return {time:t,recognize:1-ramp(t,2,5),drift:envelope(t,2,7,23,29),fusion:envelope(t,9,13,16.4,21),night:envelope(t,8,11,22,26),climax:envelope(t,17,21,24,28),color:envelope(t,4,10,26,30),finish:ramp(t,25,30),act:t<5?0:t<10?1:t<17?2:t<25?3:4};
}
export function clockText(t:number){return '0:'+String(Math.max(0,Math.min(30,Math.floor(t)))).padStart(2,'0')}
export function wordAt(t:number,words:string[]){
 const windows=[[5,6.6,8.4,9.8],[13,15,17,19],[24,26,28.5,30]];
 for(let i=0;i<3;i++){const [a,b,c,d]=windows[i],opacity=envelope(t,a,b,c,d);if(opacity>0&&words[i]?.trim())return {text:words[i].trim(),alpha:opacity,index:i,progress:ramp(t,a,b)}}
 return {text:'',alpha:0,index:-1,progress:0}
}
export function paletteMix(a:number,b:number,t:number){const r=Math.round(mix(a>>16&255,b>>16&255,t)),g=Math.round(mix(a>>8&255,b>>8&255,t)),bl=Math.round(mix(a&255,b&255,t));return r<<16|g<<8|bl}
