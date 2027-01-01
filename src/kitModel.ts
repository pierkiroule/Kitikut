export const kit=[
 {id:'compass',name:'Boussole',motion:'Hésite, se réoriente'},
 {id:'cloud',name:'Nuage',motion:'Dérive et fait pleuvoir'},
 {id:'door',name:'Porte',motion:'S’ouvre vers la lumière'},
 {id:'thread',name:'Pelote',motion:'Déploie un fil'},
 {id:'boat',name:'Bateau',motion:'Tangue et navigue'},
 {id:'eye',name:'Œil',motion:'Cligne et explore'},
 {id:'butterfly',name:'Papillon',motion:'Bat des ailes et s’envole'},
 {id:'sprout',name:'Pousse',motion:'Grandit et oscille'},
 {id:'hand',name:'Main',motion:'Ondule et s’incline'},
 {id:'stone',name:'Galet',motion:'S’ancre ou dérive'},
 {id:'feather',name:'Plume',motion:'Flotte et virevolte'},
 {id:'hourglass',name:'Sablier',motion:'Se retourne'},
] as const;
export type KitiId=typeof kit[number]['id'];
export const intentions=['Habiter','Apaiser','Explorer','Relier','Libérer','Transformer','S’émerveiller'] as const;
export type Intention=typeof intentions[number];
export type Step='compose'|'color'|'reveal';
export type Point={x:number;y:number};
export type Stroke={points:Point[];color:string;width:number;id:number};
export type Piece={id:number;kiti:KitiId;x:number;y:number;scale:number;rotation:number;strokes:Stroke[];still:boolean};
export type Settings={intention:Intention;intensity:number;chance:number;speed:number};
export const initialSettings:Settings={intention:'Habiter',intensity:60,chance:40,speed:45};
export const base=import.meta.env?.BASE_URL ?? "./";
export function asset(id:KitiId){return base+(id==='eye'?'kiti/eye-001/print.png':'kiti/uncertainty/'+id+'.png')}
export const clamp=(n:number,min:number,max:number)=>Math.max(min,Math.min(max,n));
export function makePiece(id:number,kiti:KitiId,index:number):Piece{return {id,kiti,x:.35+(index%3)*.15,y:.32+(Math.floor(index/3)%3)*.16,scale:1,rotation:0,strokes:[],still:false}}
export const demo=(start:number):Piece[]=>[
 {...makePiece(start,'cloud',0),x:.46,y:.20,scale:1.55,rotation:-8},
 {...makePiece(start+1,'boat',1),x:.48,y:.60,scale:1.55,rotation:-5},
 {...makePiece(start+2,'eye',2),x:.42,y:.45,scale:1.25,rotation:7},
 {...makePiece(start+3,'butterfly',3),x:.73,y:.28,scale:.82,rotation:12},
 {...makePiece(start+4,'sprout',4),x:.24,y:.77,scale:1.05,rotation:-6},
];
export const colors=['#d44e43','#d99c36','#80a145','#328b83','#426db2','#a16aaa','#24221e','#fffdf8'];
