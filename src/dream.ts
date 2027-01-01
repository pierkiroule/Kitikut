import type {Piece,Intention,KitiId} from './kitModel';
import {envelope,mix,ramp,clamp01} from './choreo.ts';
export const dreamPalettes={
 'Aube':{paper:0xf2eee3,ink:0x28251f,accent:0xb76b13,secondary:0x66869a,light:0xffe3b1},
 'Étrange':{paper:0xe9e5e0,ink:0x25212b,accent:0xb52c58,secondary:0x746ca8,light:0xf9dae6},
 'Brume':{paper:0xe6e9e9,ink:0x253a42,accent:0x236e99,secondary:0x6b9b91,light:0xd9f4f4},
 'Vivant':{paper:0xeee9da,ink:0x252e23,accent:0x628b24,secondary:0xd38b16,light:0xe4f6b9},
 'Inconnu':{paper:0xe8e5ee,ink:0x242239,accent:0x6854ba,secondary:0xbd832d,light:0xdfd4ff},
} as const;
export type DreamPalette=keyof typeof dreamPalettes;
export const autoPalette:Record<Intention,DreamPalette>={Habiter:'Aube',Apaiser:'Brume',Explorer:'Inconnu',Relier:'Vivant',Libérer:'Étrange',Transformer:'Étrange','S’émerveiller':'Aube'};
export function sheet(w:number,h:number){const width=Math.min(w,h*210/297),height=width*297/210;return {x:(w-width)/2,y:(h-height)/2,width,height}}
export function placement(p:Piece,w:number,h:number,tw:number,th:number){const r=sheet(w,h);return {x:r.x+p.x*r.width,y:r.y+p.y*r.height,scale:Math.min(r.width*.29,r.height*.27)/Math.max(tw,th)*p.scale,rotation:p.rotation*Math.PI/180}}
export function focalOrder(pieces:Piece[]){const result=[...pieces].sort((a,b)=>(a.kiti==='eye'?-.55:Math.hypot(a.x-.5,a.y-.5))-(b.kiti==='eye'?-.55:Math.hypot(b.x-.5,b.y-.5)));if(result.length<2)return result;const a=result[0];return [a,...result.slice(1).sort((b,c)=>Math.hypot(a.x-b.x,a.y-b.y)-Math.hypot(a.x-c.x,a.y-c.y))]}
export function camera(t:number,order:Piece[],w:number,h:number,strength:number,beat=0){
 const r=sheet(w,h),a=order[0],b=order[1]??a,c=order.at(-1)??a,center={x:w/2,y:h/2};
 const points=[{t:0,...center,z:1},{t:2,...center,z:1},{t:7,x:r.x+(a?.x??.5)*r.width,y:r.y+(a?.y??.5)*r.height,z:2.55},{t:10,x:r.x+(a?.x??.5)*r.width,y:r.y+(a?.y??.5)*r.height,z:2.4},{t:16,x:r.x+(b?.x??.5)*r.width,y:r.y+(b?.y??.5)*r.height,z:1.9},{t:22,x:r.x+(c?.x??.5)*r.width,y:r.y+(c?.y??.5)*r.height,z:2.25},{t:26,...center,z:1.17},{t:30,...center,z:1}];
 const j=Math.max(0,points.findIndex((p,i)=>i<points.length-1&&t>=p.t&&t<=points[i+1].t)),p=points[j],q=points[j+1],e=ramp(t,p.t,q.t);
 const z=1+(mix(p.z,q.z,e)-1)*strength+beat*.035*strength*envelope(t,4,8,24,28);
 return {x:mix(center.x,mix(p.x,q.x,e),strength),y:mix(center.y,mix(p.y,q.y,e),strength),zoom:z,transition:Math.sin(Math.PI*e)*envelope(t,2,4,25,29),focus:t<12?a?.id:t<18?b?.id:c?.id}
}
export function pigment(t:number,rank:number,count:number){const begin=4+rank*(13/Math.max(1,count-1));return ramp(t,begin,begin+3)*(1-ramp(t,25,30))}
export function detailMask(id:KitiId,x:number,y:number){const oval=(cx:number,cy:number,rx:number,ry:number)=>clamp01(1-Math.hypot((x-cx)/rx,(y-cy)/ry))**.65;
 switch(id){case 'eye':return oval(.5,.5,.21,.42);case 'butterfly':return Math.max(oval(.28,.39,.25,.40),oval(.73,.39,.25,.40));case 'sprout':return Math.max(oval(.25,.22,.33,.36),oval(.70,.17,.32,.32));case 'cloud':return oval(.58,.40,.48,.35);case 'boat':return oval(.52,.67,.53,.26);case 'door':return oval(.48,.52,.30,.42);case 'compass':return oval(.50,.50,.29,.29);case 'hourglass':return oval(.50,.64,.27,.25);case 'feather':return oval(.53,.43,.45,.27);case 'thread':return oval(.6,.5,.36,.33);case 'hand':return oval(.45,.32,.34,.31);case 'stone':return oval(.60,.42,.33,.30)}
}
