import type {KitiId} from './kitModel';
import type {Act} from './sprites';
export const photoIds=['compass','cloud','door','thread','boat','butterfly','hand','stone','feather','hourglass'] as const;
export type PhotoId=typeof photoIds[number];
export type PhotoAtlasMeta={file:string;gif:string;cols:number;rows:number;count:number;width:number;height:number;bounds:[number,number,number,number];frameMs:number};
export type PhotoManifest=Partial<Record<PhotoId,PhotoAtlasMeta>>;
export function isPhotoId(id:KitiId):id is PhotoId{return (photoIds as readonly string[]).includes(id)}
// One photographic loop per fragment; its tempo and reach follow the semantic mode.
export function photoFrame(id:PhotoId,act:Act,count:number,frameMs:number):number|null{
 if(act.power<=0||act.mode==='Immobile'||count<2)return null;
 const mode=act.mode;
 if(mode==='Suspendre'||mode==='Se stabiliser'||mode==='S’ancrer')return 0;
 const rate=mode==='Battre des ailes'||mode==='Accélérer'||mode==='Tanguer'?1.5:mode==='Frémir'||mode==='Respirer'||mode==='Flotter'?.65:1;
 const direction=mode==='Se refermer'?-1:1;
 const phase=Math.floor(Math.max(0,act.elapsed)*1000*rate/frameMs)%count;
 return direction===1?phase:(count-phase)%count;
}
export function validPhotoMeta(m:PhotoAtlasMeta):boolean{
 return Number.isInteger(m.count)&&m.count>=2&&m.count<=16&&Number.isInteger(m.cols)&&m.cols>0&&Number.isInteger(m.rows)&&m.rows>0&&m.cols*m.rows>=m.count&&Number.isInteger(m.width)&&m.width>0&&Number.isInteger(m.height)&&m.height>0&&m.frameMs>=20&&m.bounds?.length===4&&m.bounds.every(Number.isFinite)&&m.bounds[2]>0&&m.bounds[3]>0&&m.bounds[0]>=0&&m.bounds[1]>=0&&m.bounds[0]+m.bounds[2]<=m.width&&m.bounds[1]+m.bounds[3]<=m.height&&/^[a-z-]+\.webp$/.test(m.file)&&/^[a-z-]+\.gif$/.test(m.gif)
}
