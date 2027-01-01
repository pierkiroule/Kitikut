import {Application,Assets,Container,Graphics,Rectangle,Sprite,Texture} from 'pixi.js';
import {Actor,blinkFrame,sleepFrame,gazeFrame,clamp} from './model';
const root=import.meta.env.BASE_URL+'kiti/eye-001/';
type Visual={group:Container;sprite:Sprite;effects:Graphics;outline:Graphics};
type Atlas={frames:Record<string,{frame:{x:number;y:number;w:number;h:number}}>};
export class Scene{
 app=new Application(); visuals=new Map<number,Visual>();actors:Actor[]=[];selected=1;running=true;time=0;pointer={x:0,y:0};drag:{id:number;dx:number;dy:number}|null=null;blink:Texture[]=[];look:Texture[]=[];ready=false;disposed=false;
 constructor(private host:HTMLElement,private select:(id:number)=>void,private move:(id:number,x:number,y:number)=>void){}
 async init(){
  await this.app.init({resizeTo:this.host,backgroundAlpha:0,antialias:true,resolution:Math.min(devicePixelRatio,2),autoDensity:true,preference:'webgl'});
  if(this.disposed){this.app.destroy(true,{children:true});return;}
  this.host.appendChild(this.app.canvas);
  const load=async(name:string)=>{const [image,data]=await Promise.all([Assets.load<Texture>(root+name+'.png'),fetch(root+name+'.json').then(r=>{if(!r.ok)throw Error('Atlas load failed');return r.json() as Promise<Atlas>})]);return Object.values(data.frames).map(({frame:f})=>new Texture({source:image.source,frame:new Rectangle(f.x,f.y,f.w,f.h)}));};
  [this.blink,this.look]=await Promise.all([load('blink'),load('look')]);
  if(this.disposed)return;
  this.ready=true;
  const c=this.app.canvas;
  const pos=(e:PointerEvent)=>{const r=c.getBoundingClientRect();return {x:(e.clientX-r.left)*this.app.screen.width/r.width,y:(e.clientY-r.top)*this.app.screen.height/r.height}};
  c.addEventListener('pointerdown',e=>{
   const p=pos(e);this.pointer=p;
   for(const a of [...this.actors].reverse()){
    const v=this.visuals.get(a.id);if(!v)continue;
    const dx=p.x-v.group.x,dy=p.y-v.group.y,ang=-v.group.rotation,xx=dx*Math.cos(ang)-dy*Math.sin(ang),yy=dx*Math.sin(ang)+dy*Math.cos(ang);
    if(Math.abs(xx)<192*v.group.scale.x&&Math.abs(yy)<128*v.group.scale.y){this.select(a.id);this.drag={id:a.id,dx,dy};c.setPointerCapture(e.pointerId);break}
   }
  });
  c.addEventListener('pointermove',e=>{this.pointer=pos(e);if(this.drag)this.move(this.drag.id,clamp((this.pointer.x-this.drag.dx)/this.app.screen.width,.03,.97),clamp((this.pointer.y-this.drag.dy)/this.app.screen.height,.03,.97))});
  const stop=()=>{this.drag=null};c.addEventListener('pointerup',stop);c.addEventListener('pointercancel',stop);c.addEventListener('lostpointercapture',stop);
  this.app.ticker.add(t=>{if(this.running)this.time+=Math.min(t.deltaMS,100)/1000;this.draw()});
 }
 sync(actors:Actor[],selected:number,running:boolean){this.actors=actors;this.selected=selected;this.running=running}
 draw(){
  if(!this.ready)return;
  const w=this.app.screen.width,h=this.app.screen.height;
  for(const [id,v] of this.visuals){if(!this.actors.some(a=>a.id===id)){v.group.destroy({children:true});this.visuals.delete(id)}}
  this.actors.forEach((a,i)=>{
   let v=this.visuals.get(a.id);
   if(!v){const group=new Container(),sprite=new Sprite(this.blink[0]),effects=new Graphics(),outline=new Graphics();sprite.anchor.set(.5);group.addChild(sprite,effects,outline);this.app.stage.addChild(group);v={group,sprite,effects,outline};this.visuals.set(a.id,v)}
   this.app.stage.setChildIndex(v.group,i);
   v.group.position.set(a.x*w,a.y*h);v.group.rotation=a.rotation*Math.PI/180;v.group.scale.set(Math.min(w*.67,h*.72,420)/384*a.scale);
   const elapsed=Math.max(0,this.time-a.restart),g=v.effects;g.clear();
   v.sprite.texture=this.blink[0];
   if(a.behavior==='Blink')v.sprite.texture=this.blink[blinkFrame(elapsed)];
   if(a.behavior==='Sleep')v.sprite.texture=this.blink[sleepFrame(elapsed)];
   if(a.behavior==='Look'){const dx=this.pointer.x-v.group.x,dy=this.pointer.y-v.group.y,ang=-v.group.rotation;v.sprite.texture=this.look[gazeFrame(dx*Math.cos(ang)-dy*Math.sin(ang),dx*Math.sin(ang)+dy*Math.cos(ang))]}
   if(a.behavior==='Cry'){
    const p=(elapsed%1.7)/1.7, y=54+p*104, x=38+Math.sin(p*4)*7;
    g.moveTo(x,y-15).bezierCurveTo(x-3,y-3,x-12,y+4,x-9,y+10).bezierCurveTo(x-4,y+19,x+12,y+12,x+9,y+2).closePath().fill({color:0x91c4df,alpha:(1-p)*.85}).stroke({color:0xe9f9ff,width:1,alpha:1-p});g.circle(x-3,y+3,2).fill({color:0xffffff,alpha:1-p});
   }
   if(a.behavior==='Love'){
    const s=1+Math.sin(elapsed*5)*.10,x=0,y=-7;
    g.moveTo(x,y+24*s).bezierCurveTo(x-53*s,y-9*s,x-19*s,y-39*s,x,y-19*s).bezierCurveTo(x+19*s,y-39*s,x+53*s,y-9*s,x,y+24*s).closePath().fill({color:0x242424,alpha:1});
    g.ellipse(-10*s,y-14*s,5*s,2.7*s).fill({color:0xffffff,alpha:.85});
   }
   v.outline.clear();if(a.id===this.selected){v.outline.roundRect(-194,-130,388,260,14).stroke({color:0x66752b,width:1.5,alpha:.8});for(const x of [-194,194])for(const y of [-130,130])v.outline.circle(x,y,4.5).fill(0xc5e63e).stroke({color:0x22221f,width:1});}
  });
 }
 dispose(){this.disposed=true;if(this.ready)this.app.destroy(true,{children:true});}
}
