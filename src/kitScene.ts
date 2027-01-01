import {Application,Container,Graphics,Sprite,Texture} from 'pixi.js';
import {asset,kit,Piece,Point,Settings,Step,Stroke,clamp} from './kitModel';
import {blinkFrame,gazeFrame} from './model';
type Source={image:HTMLCanvasElement;alpha:Uint8ClampedArray};
type Visual={group:Container;sprite:Sprite;effects:Graphics;outline:Graphics;canvas:HTMLCanvasElement;texture:Texture;frame:HTMLCanvasElement|null;strokes:Stroke[]|null};
type Input={step:Step;pieces:Piece[];selected:number|null;settings:Settings;running:boolean;paper:Stroke[];color:string;width:number};
const canvas=(w:number,h:number)=>{const a=document.createElement('canvas');a.width=w;a.height=h;return a};
const loadImage=(path:string)=>new Promise<HTMLImageElement>((resolve,reject)=>{const a=new Image();a.onload=()=>resolve(a);a.onerror=()=>reject(Error('Image inaccessible: '+path));a.src=path});
const hex=(c:string)=>parseInt(c.slice(1),16);
function stroke(ctx:CanvasRenderingContext2D,s:Stroke,w:number,h:number){
 if(!s.points.length)return;
 ctx.lineCap='round';ctx.lineJoin='round';ctx.strokeStyle=s.color;ctx.fillStyle=s.color;ctx.globalAlpha=.44;ctx.lineWidth=s.width*Math.min(w,h);
 ctx.beginPath();ctx.moveTo(s.points[0].x*w,s.points[0].y*h);
 for(const p of s.points.slice(1))ctx.lineTo(p.x*w,p.y*h);
 if(s.points.length===1){const p=s.points[0];ctx.arc(p.x*w,p.y*h,ctx.lineWidth/2,0,Math.PI*2);ctx.fill()}else ctx.stroke();
}
export class KitScene{
 app=new Application();ready=false;disposed=false;time=0;visuals=new Map<number,Visual>();sources=new Map<string,Source>();blink:HTMLCanvasElement[]=[];look:HTMLCanvasElement[]=[];
 input:Input|null=null;paperLayer=new Graphics();relationLayer=new Graphics();actorsLayer=new Container();pointer={x:0,y:0};gesture: {id:number|null;dx:number;dy:number;paint:boolean}|null=null;lastPaper:Stroke[]|null=null;lastW=0;lastH=0;lastStep:Step='compose';
 constructor(private host:HTMLElement,private select:(id:number)=>void,private move:(id:number,x:number,y:number)=>void,private startStroke:(id:number|null,p:Point)=>void,private extendStroke:(id:number|null,p:Point)=>void){}
 async init(){
  await this.app.init({resizeTo:this.host,backgroundAlpha:0,antialias:true,resolution:Math.min(devicePixelRatio,2),autoDensity:true,preference:'webgl'});
  if(this.disposed){this.app.destroy(true,{children:true});return}
  this.host.appendChild(this.app.canvas);
  this.app.stage.addChild(this.paperLayer,this.relationLayer,this.actorsLayer);
  await Promise.all(kit.map(async k=>{const im=await loadImage(asset(k.id)), c=canvas(im.width,im.height),ctx=c.getContext('2d',{willReadFrequently:true})!;ctx.drawImage(im,0,0);this.sources.set(k.id,{image:c,alpha:ctx.getImageData(0,0,c.width,c.height).data})}));
  const frames=async(name:string)=>{const base=asset('eye').replace('print.png','');const [im,meta]=await Promise.all([loadImage(base+name+'.png'),fetch(base+name+'.json').then(r=>r.json())]);return Object.values(meta.frames).map(f=>{const {x,y,w,h}=(f as {frame:{x:number;y:number;w:number;h:number}}).frame,c=canvas(w,h);c.getContext('2d')!.drawImage(im,x,y,w,h,0,0,w,h);return c})};
  [this.blink,this.look]=await Promise.all([frames('blink'),frames('look')]);
  if(this.disposed)return;
  this.ready=true;
  const c=this.app.canvas;
  const position=(e:PointerEvent)=>{const r=c.getBoundingClientRect();return{x:(e.clientX-r.left)*this.app.screen.width/r.width,y:(e.clientY-r.top)*this.app.screen.height/r.height}};
  c.addEventListener('pointerdown',e=>{if(!this.input||this.input.step==='reveal')return;const p=position(e);this.pointer=p;const hit=this.hit(p);
   if(this.input.step==='color'){if(hit)this.select(hit.id);this.gesture={id:hit?.id??null,dx:0,dy:0,paint:true};this.startStroke(hit?.id??null,hit?this.local(hit.id,p):this.paperPoint(p));}
   else if(hit){this.select(hit.id);const v=this.visuals.get(hit.id)!;this.gesture={id:hit.id,dx:p.x-v.group.x,dy:p.y-v.group.y,paint:false};}
   if(this.gesture)c.setPointerCapture(e.pointerId);
  });
  c.addEventListener('pointermove',e=>{this.pointer=position(e);const g=this.gesture;if(!g)return;if(g.paint){const p=g.id===null?this.paperPoint(this.pointer):this.local(g.id,this.pointer);this.extendStroke(g.id,p)}else if(g.id!==null)this.move(g.id,clamp((this.pointer.x-g.dx)/this.app.screen.width,.03,.97),clamp((this.pointer.y-g.dy)/this.app.screen.height,.03,.97))});
  const stop=()=>{this.gesture=null};c.addEventListener('pointerup',stop);c.addEventListener('pointercancel',stop);c.addEventListener('lostpointercapture',stop);
  this.app.ticker.add(t=>{if(this.input?.running&&this.input.step==='reveal')this.time+=Math.min(t.deltaMS,80)/1000;this.draw()});
 }
 sync(input:Input){if(input.step!==this.lastStep){if(input.step==='reveal')this.time=0;this.lastStep=input.step}this.input=input}
 paperPoint(p:Point){return{x:p.x/this.app.screen.width,y:p.y/this.app.screen.height}}
 local(id:number,p:Point){const g=this.visuals.get(id)!.group,v=this.visuals.get(id)!;const dx=p.x-g.x,dy=p.y-g.y,a=-g.rotation;return{x:(dx*Math.cos(a)-dy*Math.sin(a))/g.scale.x/v.canvas.width+.5,y:(dx*Math.sin(a)+dy*Math.cos(a))/g.scale.y/v.canvas.height+.5}}
 hit(p:Point){for(const piece of [...(this.input?.pieces||[])].reverse()){if(!this.visuals.has(piece.id))continue;const q=this.local(piece.id,p),s=this.sources.get(piece.kiti)!;if(q.x>=0&&q.x<1&&q.y>=0&&q.y<1&&s.alpha[(Math.floor(q.y*s.image.height)*s.image.width+Math.floor(q.x*s.image.width))*4+3]>35)return piece}return null}
 private updateTexture(v:Visual,frame:HTMLCanvasElement,strokes:Stroke[]){
  if(v.frame===frame&&v.strokes===strokes)return;
  const ctx=v.canvas.getContext('2d')!;ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';ctx.clearRect(0,0,v.canvas.width,v.canvas.height);ctx.drawImage(frame,0,0,v.canvas.width,v.canvas.height);
  ctx.globalCompositeOperation='multiply';for(const s of strokes)stroke(ctx,s,v.canvas.width,v.canvas.height);
  ctx.globalAlpha=1;ctx.globalCompositeOperation='destination-in';ctx.drawImage(frame,0,0,v.canvas.width,v.canvas.height);ctx.globalCompositeOperation='source-over';
  v.texture.source.update();v.frame=frame;v.strokes=strokes;
 }
 draw(){
  const o=this.input;if(!this.ready||!o)return;
  const w=this.app.screen.width,h=this.app.screen.height,live=o.step==='reveal',s=o.settings;
  if(this.lastPaper!==o.paper||this.lastW!==w||this.lastH!==h){this.lastPaper=o.paper;this.lastW=w;this.lastH=h;const g=this.paperLayer;g.clear();for(const line of o.paper){if(!line.points.length)continue;const width=line.width*Math.min(w,h);if(line.points.length===1){g.circle(line.points[0].x*w,line.points[0].y*h,width/2).fill({color:hex(line.color),alpha:.46});continue}g.moveTo(line.points[0].x*w,line.points[0].y*h);for(const q of line.points.slice(1))g.lineTo(q.x*w,q.y*h);g.stroke({color:hex(line.color),width,alpha:.46,cap:'round',join:'round'})}}
  this.relationLayer.clear();
  if(live&&s.intention==='Relier'&&o.pieces.length>1){for(let i=1;i<o.pieces.length;i++){const a=o.pieces[i-1],b=o.pieces[i];this.relationLayer.moveTo(a.x*w,a.y*h).quadraticCurveTo((a.x+b.x)*w/2,(a.y+b.y)*h/2-40,b.x*w,b.y*h).stroke({color:0xb68b45,alpha:.14+.12*Math.sin(this.time*2),width:1.5})}}
  for(const [id,v] of this.visuals){if(!o.pieces.some(p=>p.id===id)){v.group.destroy({children:true});v.texture.destroy(true);this.visuals.delete(id)}}
  o.pieces.forEach((p,i)=>{
   const source=this.sources.get(p.kiti)!;let v=this.visuals.get(p.id);
   if(!v){const c=canvas(source.image.width,source.image.height),tex=Texture.from(c),group=new Container(),sprite=new Sprite(tex),effects=new Graphics(),outline=new Graphics();sprite.anchor.set(.5);group.addChild(sprite,effects,outline);this.actorsLayer.addChild(group);v={group,sprite,effects,outline,canvas:c,texture:tex,frame:null,strokes:null};this.visuals.set(p.id,v)}
   this.actorsLayer.setChildIndex(v.group,i);
   const active=live&&!p.still, mood=s.intention, power=(s.intensity/100)*(mood==='Apaiser'?.46:mood==='Libérer'?1.5:1), t=this.time*(.25+s.speed*.018)*(mood==='Apaiser'?.65:1),phase=p.id*.739+(s.chance/100)*1.3*Math.sin(t*.43+p.id)*Math.sin(t*.19+p.id*2),u=t+phase, wave=Math.sin(u),osc=Math.sin(u*.75),reveal=Math.min(1,this.time*2),amp=active?power*reveal:0;
   const cw=v.canvas.width,ch=v.canvas.height,unit=Math.min(w*.29,h*.27)/Math.max(cw,ch)*p.scale;
   let dx=0,dy=0,rot=0,sx=1,sy=1,opacity=1,frame=source.image;const g=v.effects;g.clear();
   if(active){
    switch(p.kiti){
      case 'eye': frame=(mood==='Explorer'?this.look[gazeFrame(Math.cos(u)*45,Math.sin(u*.68)*35)]:this.blink[blinkFrame(t+p.id*.19)]);break;
      case 'compass':rot=wave*.26*amp;break;
      case 'cloud':dx=wave*24*amp;dy=osc*6*amp;opacity=1-(.5+.5*wave)*.13*amp;for(let j=0;j<7;j++){const f=(t*.55+j/7)%1,x=(j/6-.5)*cw*.78;g.moveTo(x,ch*.32+f*ch*.42).lineTo(x-3,ch*.32+f*ch*.42+13).stroke({color:0x719bad,width:2,alpha:(1-f)*amp*.55})}break;
      case 'door':sx=1-.14*(.5+.5*wave)*amp;g.ellipse(cw*.12,ch*.28,cw*.25*(.5+.5*wave),ch*.12).fill({color:0xe6b65c,alpha:amp*.15});break;
      case 'thread':rot=wave*.09*amp;g.moveTo(cw*.14,ch*.34).bezierCurveTo(cw*.35,ch*.65,cw*.72*(.4+wave*.5),ch*.8,cw*.68+wave*30,ch*.48).stroke({color:0x49453f,width:2.5,alpha:.65*amp});break;
      case 'boat':dy=wave*14*amp;dx=osc*22*amp;rot=wave*.15*amp;break;
      case 'butterfly':sx=1-(.5+.5*Math.sin(u*6))*.47*amp;dx=wave*23*amp;dy=-Math.abs(osc)*32*amp;rot=wave*.14*amp;break;
      case 'sprout':sy=1+(.5+.5*wave)*.14*amp;dy=-(sy-1)*ch*unit/2;rot=wave*.07*amp;break;
      case 'hand':rot=osc*.15*amp;sy=1+wave*.035*amp;break;
      case 'stone':if(mood==='Libérer'||mood==='Explorer'){dx=wave*8*amp;rot=osc*.035*amp}break;
      case 'feather':dx=wave*26*amp;dy=osc*20*amp;rot=wave*.35*amp;break;
      case 'hourglass':rot=(.5+.5*Math.sin(u*.4))*Math.PI*amp;break;
    }
    if(mood==='Transformer'){const pulse=1+Math.sin(u*1.6)*.12*amp;sx*=pulse;sy*=pulse}
    if(mood==='S’émerveiller'){for(let j=0;j<4;j++){const a=u*.7+j*Math.PI/2,r=Math.max(cw,ch)*.65,x=Math.cos(a)*r,y=Math.sin(a)*r;g.circle(x,y,2.4+Math.sin(a*3)).fill({color:0xd9a03c,alpha:amp*.7})}}
    if(mood==='Libérer'&&p.kiti!=='stone'){dy-=Math.abs(wave)*13*amp;dx+=osc*8*amp}
   }
   this.updateTexture(v,frame,p.strokes);
   v.group.position.set(p.x*w+dx,p.y*h+dy);v.group.rotation=p.rotation*Math.PI/180+rot;v.group.scale.set(unit*Math.max(.2,sx),unit*Math.max(.2,sy));v.sprite.alpha=opacity;
   v.outline.clear();if(o.selected===p.id&&o.step==='compose'){v.outline.roundRect(-cw/2-7,-ch/2-7,cw+14,ch+14,9).stroke({color:0x7d8c47,width:2,alpha:.9})}
  });
 }
 dispose(){this.disposed=true;if(this.ready)this.app.destroy(true,{children:true})}
}
