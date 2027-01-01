import type {Piece,KitiId,Intention} from './kitModel';
import {envelope,clamp01} from './choreo.ts';
export const repertoire={
 eye:['Cligner','Regarder','Pleurer','Aimer','Dormir'],
 butterfly:['Frémir','Battre des ailes','Rayonner'],
 cloud:['Respirer','Pleuvoir','S’éclaircir'],
 compass:['Hésiter','S’orienter','Se stabiliser'],
 door:['S’entrouvrir','S’illuminer','Se refermer'],
 sprout:['Frémir','Grandir','Éclore'],
 boat:['Flotter','Tanguer','Se déployer'],
 thread:['Vibrer','Se dérouler','Tisser'],
 hand:['Respirer','Tendre','Accueillir'],
 stone:['S’ancrer','Vibrer','S’illuminer'],
 feather:['Frémir','Onduler','S’alléger'],
 hourglass:['S’écouler','Accélérer','Suspendre'],
} as const satisfies Record<KitiId,readonly string[]>;
export type SpriteMode=typeof repertoire[KitiId][number];
export type Overrides=Record<number,SpriteMode|'Auto'|'Immobile'>;
export type Relation={from:number;to:number;kind:'rain'|'gaze'|'guide'|'thread'|'light'|'invite';start:number;end:number};
export function relations(pieces:Piece[],intention:Intention,overrides:Overrides={}):Relation[]{
 const links:Relation[]=[];
 const pair=(from:KitiId,to:KitiId,kind:Relation['kind'],start:number,end:number)=>{for(const a of pieces.filter(p=>p.kiti===from&&!p.still)){const b=pieces.filter(p=>p.kiti===to&&p.id!==a.id&&!p.still).sort((b,c)=>distance(a,b)-distance(a,c))[0];if(b)links.push({from:a.id,to:b.id,kind,start,end})}};
 pair('cloud','sprout','rain',9,20);pair('compass','boat','guide',8,20);pair('thread','door','thread',9,21);pair('door','butterfly','light',11,23);pair('hand','butterfly','invite',9,20);
 for(const a of pieces.filter(p=>p.kiti==='eye'&&!p.still)){const list=pieces.filter(p=>p.id!==a.id);const clouds=list.filter(p=>p.kiti==='cloud');const b=(clouds.length?clouds:list).sort((b,c)=>distance(a,b)-distance(a,c))[0];if(b)links.push({from:a.id,to:b.id,kind:'gaze',start:4,end:intention==='Explorer'?24:16})}
 return links.filter(r=>{const from=overrides[r.from],to=overrides[r.to];if(from==='Immobile'||to==='Immobile')return false;if(!from||from==='Auto')return true;return ({rain:'Pleuvoir',gaze:'Regarder',guide:'S’orienter',thread:'Tisser',light:'S’illuminer',invite:'Tendre'} as Record<Relation['kind'],string>)[r.kind]===from});
}
function distance(a:Piece,b:Piece){return Math.hypot(a.x-b.x,(a.y-b.y)*1.414)}
const modeOrders:Record<Intention,[number,number,number]>={Habiter:[0,1,2],Apaiser:[0,2,0],Explorer:[1,0,1],Relier:[0,1,2],Libérer:[1,2,1],Transformer:[0,1,2],'S’émerveiller':[1,2,0]};
const eyeModes:Record<Intention,[SpriteMode,SpriteMode,SpriteMode]>={Habiter:['Cligner','Regarder','Cligner'],Apaiser:['Cligner','Dormir','Cligner'],Explorer:['Regarder','Cligner','Regarder'],Relier:['Regarder','Aimer','Cligner'],Libérer:['Cligner','Pleurer','Regarder'],Transformer:['Regarder','Pleurer','Aimer'],'S’émerveiller':['Regarder','Aimer','Cligner']};
export type Act={mode:SpriteMode|'Immobile';power:number;elapsed:number;target?:number};
export function performance(p:Piece,t:number,intent:Intention,links:Relation[],override:Overrides={},intensity=1):Act{
 const manual=override[p.id]??'Auto';if(p.still||manual==='Immobile'||t<=2||t>=29||intensity===0)return {mode:'Immobile',power:0,elapsed:0};
 const phase=t<10?0:t<19?1:2,begin=[2,10,19][phase],end=[10,19,29][phase],power=envelope(t,begin,begin+1.1,end-.85,end)*intensity;
 let mode:SpriteMode=p.kiti==='eye'?eyeModes[intent][phase]:repertoire[p.kiti][modeOrders[intent][phase]],target:number|undefined;
 const incoming=links.find(r=>r.to===p.id&&t>=r.start+2&&t<=r.end),outgoing=links.find(r=>r.from===p.id&&t>=r.start&&t<=r.end);
 if(outgoing){target=outgoing.to;switch(outgoing.kind){case 'rain':mode='Pleuvoir';break;case 'gaze':if(intent!=='Apaiser'&&intent!=='Libérer'&&intent!=='Transformer'&&intent!=='Relier')mode='Regarder';break;case 'guide':mode='S’orienter';break;case 'thread':mode='Tisser';break;case 'light':mode='S’illuminer';break;case 'invite':mode='Tendre';break}}
 if(incoming){target=target??incoming.from;switch(incoming.kind){case 'rain':mode=t<incoming.start+6?'Grandir':'Éclore';break;case 'guide':mode='Se déployer';break;case 'thread':mode='S’entrouvrir';break;case 'light':mode='Rayonner';break;case 'invite':mode='Battre des ailes';break}}
 if(manual!=='Auto'&&(repertoire[p.kiti] as readonly string[]).includes(manual))mode=manual;
 return {mode,power:clamp01(power),elapsed:t-begin,target};
}
export function localPose(id:KitiId,act:Act,t:number,beat=0){
 const a=act.power,u=t,osc=Math.sin(u*2.15),wave=.5+.5*osc;let sx=1,sy=1,rotation=0,shiftY=0;
 switch(id){
 case 'butterfly':sx=act.mode==='Battre des ailes'?1-a*.57*(.5+.5*Math.sin(u*10)):1-a*.13*wave;sy=1+a*.035*osc;break;
 case 'cloud':sx=1+a*.09*osc;sy=1-a*.045*osc;break;
 case 'door':sx=1-a*(act.mode==='S’entrouvrir'?.48:act.mode==='Se refermer'?.30:.04)*(.5+.5*Math.sin(u*1.1));break;
 case 'sprout':sy=1+a*(act.mode==='Grandir'||act.mode==='Éclore'?.38:.05)*(.55+.45*Math.sin(u*.75));sx=1+a*(act.mode==='Éclore'?.15:.04)*wave;shiftY=-(sy-1)*.23;break;
 case 'boat':rotation=osc*a*(act.mode==='Tanguer'?.24:.085);sy=1+a*(act.mode==='Se déployer'?.12:.025)*wave;break;
 case 'thread':rotation=osc*a*.08;sx=1+a*.08*wave;break;
 case 'hand':rotation=osc*a*.09;sy=1+a*(act.mode==='Tendre'?.12:.04)*wave;break;
 case 'stone':sx=1+a*.018*osc;sy=1-a*.018*osc;break;
 case 'feather':rotation=osc*a*.18;sx=1+a*.075*osc;sy=1-a*.035*osc;break;
 default:break;
 }
 return {sx,sy,rotation,shiftY,glow:a*(.6+.4*wave+beat*.1)};
}

// The uploaded atlas is a progressive 4×4 sequence. Scrubbing and export use the same clock.
export function sproutFrame(act:Act):number|null{
 if(act.power<=0||!['Grandir','Éclore'].includes(act.mode))return null;
 const p=clamp01(act.elapsed/5);return act.mode==='Grandir'?Math.round(p*8):8+Math.round(p*7);
}
