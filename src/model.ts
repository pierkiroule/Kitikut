export const behaviors=['Blink','Look','Cry','Love','Sleep'] as const;
export type Behavior=typeof behaviors[number];
export type Actor={id:number;x:number;y:number;scale:number;rotation:number;behavior:Behavior;restart:number};
export const initial:Actor={id:1,x:.5,y:.47,scale:1,rotation:0,behavior:'Blink',restart:0};
export const clamp=(n:number,min:number,max:number)=>Math.max(min,Math.min(max,n));
export function blinkFrame(sec:number){const t=sec%3.8;return t<2.8?0:Math.min(8,Math.floor((t-2.8)*9));}
export function sleepFrame(sec:number){const t=sec%6;return t<.7?Math.min(4,Math.floor(t/.14)):t<4.8?4:Math.min(8,4+Math.floor((t-4.8)/.16));}
export function gazeFrame(dx:number,dy:number){return (dy < -22?0:dy>22?2:1)*3+(dx < -22?0:dx>22?2:1);}
export function duplicate(actor:Actor,id:number):Actor{return {...actor,id,x:clamp(actor.x+.09,.08,.92),y:clamp(actor.y+.09,.08,.92),restart:0}}
