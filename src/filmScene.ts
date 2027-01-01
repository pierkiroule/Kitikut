import {Application,Container,Graphics,Sprite,Texture} from 'pixi.js';
import {asset,Piece,KitiId} from './kitModel';
import {blinkFrame} from './model';
import {DURATION,FilmSettings,shot,presets,envelope,paletteMix,wordAt,mix} from './choreo';
import {dreamPalettes,autoPalette,camera,focalOrder,placement,pigment,detailMask} from './dream';
type ImageSet={normal:Texture;pigment:Texture;blur:Texture;radial:Texture;w:number;h:number};
type Wing={layer:Container;image:Sprite;tint:Sprite;blur:Sprite;radial:Sprite;images:ImageSet;side:number};
type Actor={localFx?:Graphics;plant?:{canvas:HTMLCanvasElement;source:HTMLCanvasElement;texture:Texture;root:Graphics};wings?:Wing[];piece:Piece;layer:Container;image:Sprite;tint:Sprite;blur:Sprite;radial:Sprite;images:ImageSet};
type Signal={bass:number;mid:number;high:number;beat:number};
const silent={bass:0,mid:0,high:0,beat:0};
const cvs=(w:number,h:number)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
const seeded=(i:number)=>{const x=Math.sin(i*12.9898+78.233)*43758.5453;return x-Math.floor(x)};
const css=(n:number)=>'#'+n.toString(16).padStart(6,'0');
function loadImage(src:string){return new Promise<HTMLImageElement>((resolve,reject)=>{const i=new Image();i.onload=()=>resolve(i);i.onerror=()=>reject(Error('Image inaccessible'));i.src=src})}
function imageSet(image:CanvasImageSource,w:number,h:number,id:KitiId):ImageSet{
 const c=cvs(w,h),ctx=c.getContext('2d',{willReadFrequently:true})!;ctx.drawImage(image,0,0,w,h);
 // Only a small, curated area of each photograph receives pigment. Preserve texture and alpha.
 const p=cvs(w,h),pc=p.getContext('2d')!,im=ctx.getImageData(0,0,w,h);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const k=(y*w+x)*4,v=im.data[k]*.2126+im.data[k+1]*.7152+im.data[k+2]*.0722;const g=Math.min(255,Math.round(v*.69+81));im.data[k]=im.data[k+1]=im.data[k+2]=g;im.data[k+3]*=detailMask(id,x/w,y/h)}
 pc.putImageData(im,0,0);
 const b=cvs(w,h),bc=b.getContext('2d')!;bc.filter='blur('+Math.max(1.5,w*.012)+'px)';bc.drawImage(c,0,0);bc.filter='none';bc.globalCompositeOperation='destination-in';bc.drawImage(c,0,0);
 const r=cvs(w,h),rc=r.getContext('2d')!;for(let i=0;i<8;i++){const z=1+i*.012;rc.globalAlpha=.22;rc.drawImage(c,(1-z)*w/2,(1-z)*h/2,w*z,h*z)}rc.globalAlpha=1;rc.globalCompositeOperation='destination-in';rc.drawImage(c,0,0);
 return {normal:Texture.from(c),pigment:Texture.from(p),blur:Texture.from(b),radial:Texture.from(r),w,h}
}
function noiseTexture(){const c=cvs(256,256),ctx=c.getContext('2d')!,im=ctx.createImageData(256,256);let v=1701;for(let i=0;i<im.data.length;i+=4){v=(Math.imul(v,1664525)+1013904223)|0;const k=(v>>>24)&255;im.data[i]=im.data[i+1]=im.data[i+2]=k;im.data[i+3]=44}ctx.putImageData(im,0,0);return Texture.from(c)}
function vignetteTexture(){const c=cvs(256,256),ctx=c.getContext('2d')!,g=ctx.createRadialGradient(128,128,45,128,128,176);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(.55,'rgba(0,0,0,0.06)');g.addColorStop(1,'rgba(0,0,0,.62)');ctx.fillStyle=g;ctx.fillRect(0,0,256,256);return Texture.from(c)}
function fogTexture(){const c=cvs(512,256),ctx=c.getContext('2d')!;for(let i=0;i<32;i++){const x=512*(.15+.7*seeded(i+23)),y=256*(.25+.5*seeded(i+71)),r=55+seeded(i+48)*90,g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'rgba(255,255,255,.16)');g.addColorStop(.55,'rgba(255,255,255,.07)');g.addColorStop(1,'rgba(255,255,255,0)');ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2)}return Texture.from(c)}
function glowTexture(){const c=cvs(256,256),ctx=c.getContext('2d')!,g=ctx.createRadialGradient(128,128,0,128,128,128);g.addColorStop(0,'rgba(255,255,255,.9)');g.addColorStop(.13,'rgba(255,255,255,.45)');g.addColorStop(.5,'rgba(255,255,255,.12)');g.addColorStop(1,'rgba(255,255,255,0)');ctx.fillStyle=g;ctx.fillRect(0,0,256,256);return Texture.from(c)}
export class FilmScene{
 app=new Application();ready=false;disposed=false;playing=false;time=0;settings:FilmSettings;actors:Actor[]=[];textures:ImageSet[]=[];blink:ImageSet[]=[];
 world=new Container();back=new Graphics();dust=new Graphics();light=new Graphics();fog:Sprite[]=[];glows:Sprite[]=[];grain:Sprite|null=null;vignette:Sprite|null=null;
 wordCanvas=cvs(1000,320);wordTexture=Texture.from(this.wordCanvas);word=new Sprite(this.wordTexture);wordEcho=new Sprite(this.wordTexture);wordKey='';
 order:Piece[];signal:()=>Signal=()=>silent;last=0;private fxTextures:Texture[]=[];private dirty=true;private renderedW=0;private renderedH=0;
 constructor(private host:HTMLElement,private pieces:Piece[],settings:FilmSettings,private tick:(time:number)=>void,private ended:()=>void){this.settings=settings;this.order=focalOrder(pieces)}
 async init(){
  await this.app.init({resizeTo:this.host,backgroundColor:0xf2eee3,antialias:true,resolution:Math.min(devicePixelRatio,1.8),autoDensity:true,preference:'webgl',preserveDrawingBuffer:true,autoStart:false});
  if(this.disposed){this.app.destroy(true,{children:true});return}this.host.appendChild(this.app.canvas);
  this.app.stage.addChild(this.back,this.world);
  const loaded=await Promise.all(this.pieces.map(async piece=>({piece,im:await loadImage(asset(piece.kiti))})));
  if(this.disposed)return;
  for(const {piece,im} of loaded){const images=imageSet(im,im.width,im.height,piece.kiti);this.textures.push(images);
   const layer=new Container(),image=new Sprite(images.normal),blur=new Sprite(images.blur),radial=new Sprite(images.radial),tint=new Sprite(images.pigment);
   for(const sp of [image,blur,radial,tint])sp.anchor.set(.5);
   layer.addChild(image,blur,radial,tint);this.world.addChild(layer);const actor:Actor={piece,layer,image,tint,blur,radial,images};this.actors.push(actor);actor.localFx=new Graphics();layer.addChild(actor.localFx);
   if(piece.kiti==='sprout'){const source=cvs(im.width,im.height),canvas=cvs(im.width,im.height);source.getContext('2d')!.drawImage(im,0,0);canvas.getContext('2d')!.drawImage(source,0,0);const texture=Texture.from(canvas),root=new Graphics();layer.addChildAt(root,0);actor.plant={source,canvas,texture,root};}
   if(piece.kiti==='butterfly'){actor.wings=[];const w=im.width,h=im.height,mid=Math.round(w*.5),body=Math.max(2,Math.round(w*.035));for(const side of [-1,0,1]){const x=side<0?0:side>0?mid+body:mid-body,end=side<0?mid-body:side>0?w:mid+body,c=cvs(w,h);c.getContext('2d')!.drawImage(im,x,0,end-x,h,x,0,end-x,h);const wi=imageSet(c,w,h,'butterfly');this.textures.push(wi);const wl=new Container(),normal=new Sprite(wi.normal),pig=new Sprite(wi.pigment),bl=new Sprite(wi.blur),rad=new Sprite(wi.radial);for(const sp of [normal,bl,rad,pig])sp.anchor.set(.5);wl.addChild(normal,bl,rad,pig);layer.addChild(wl);actor.wings.push({layer:wl,image:normal,tint:pig,blur:bl,radial:rad,images:wi,side})}image.visible=blur.visible=radial.visible=tint.visible=false;}}
  if(this.pieces.some(p=>p.kiti==='eye')){
   const path=asset('eye').replace('print.png','');const [im,meta]=await Promise.all([loadImage(path+'blink.png'),fetch(path+'blink.json').then(r=>r.json())]);
   this.blink=Object.values(meta.frames).map(f=>{const {x,y,w,h}=(f as {frame:{x:number;y:number;w:number;h:number}}).frame,c=cvs(w,h);c.getContext('2d')!.drawImage(im,x,y,w,h,0,0,w,h);return imageSet(c,w,h,'eye')})
  }
  if(this.disposed)return;
  const ft=fogTexture(),gt=glowTexture(),nt=noiseTexture(),vt=vignetteTexture();this.fxTextures.push(ft,gt,nt,vt);
  for(let i=0;i<3;i++){const sp=new Sprite(ft);sp.anchor.set(.5);this.fog.push(sp);this.app.stage.addChild(sp)}
  for(let i=0;i<2;i++){const sp=new Sprite(gt);sp.anchor.set(.5);this.glows.push(sp);this.app.stage.addChild(sp)}
  this.grain=new Sprite(nt);this.vignette=new Sprite(vt);this.grain.blendMode='multiply';
  this.app.stage.addChild(this.light,this.dust,this.grain,this.vignette,this.wordEcho,this.word);
  this.word.anchor.set(.5);this.wordEcho.anchor.set(.5);this.ready=true;this.render();
  this.app.ticker.maxFPS=45;this.app.ticker.add(t=>{if(this.playing){this.time=Math.min(DURATION,this.time+Math.min(t.deltaMS,100)/1000);if(this.time>=DURATION){this.playing=false;this.ended()}if(this.time-this.last>.09||this.time===DURATION){this.last=this.time;this.tick(this.time)}this.dirty=true}if(this.dirty||this.renderedW!==this.app.screen.width||this.renderedH!==this.app.screen.height)this.render()});this.app.start()
 }
 play(){if(this.time>=DURATION)this.seek(0);this.playing=true}
 pause(){this.playing=false}
 seek(t:number){this.time=Math.max(0,Math.min(DURATION,t));this.last=this.time;this.tick(this.time);if(this.ready)this.render()}
 update(settings:FilmSettings){this.settings=settings;this.dirty=true}
 render(){
  if(!this.ready)return;this.dirty=false;this.renderedW=this.app.screen.width;this.renderedH=this.app.screen.height;
  const s=this.settings,t=this.time,q=shot(t),w=this.app.screen.width,h=this.app.screen.height,scale=Math.min(w,h),sig=s.soundReactive?this.signal():silent;
  const energy=Math.min(1,s.intensity/100*presets[s.intention].energy),palette=dreamPalettes[s.palette==='Auto'?autoPalette[s.intention]:s.palette];
  const cam=camera(t,this.order,w,h,energy,sig.beat),atmos=q.drift*energy;
  const paper=paletteMix(0xfffef9,palette.paper,q.color*.9);
  this.back.clear().rect(0,0,w,h).fill(paper);
  this.world.pivot.set(cam.x,cam.y);this.world.position.set(w/2,h/2);this.world.scale.set(cam.zoom);
  // One common camera transform. Actor position, angle, scale and z-order never change.
  const projected=new Map<number,{x:number;y:number}>();
  for(const a of this.actors){
   const p=a.piece,pose=placement(p,w,h,a.images.w,a.images.h),rank=this.order.findIndex(x=>x.id===p.id),fade=pigment(t,rank,this.order.length)*energy;
   a.layer.position.set(pose.x,pose.y);a.layer.rotation=pose.rotation;a.layer.scale.set(pose.scale);
   if(p.kiti==='boat'&&!p.still){const life=Math.min(1,atmos*1.6),f=.65+energy*.55;const wave=t*Math.PI*2*f;const drift=Math.sin(t*.72+rank)*life; a.layer.rotation+=life*(.075*Math.sin(wave)+.025*Math.sin(wave*1.7));a.layer.position.y+=pose.scale*a.images.h*life*(.035*Math.sin(wave+.9)+.012*sig.bass);a.layer.position.x+=pose.scale*a.images.w*.045*drift;}
   const life=p.still?0:Math.min(1,atmos*1.6),phase=t*(.65+energy*.7),aw=a.images.w,ah=a.images.h,fx=a.localFx!;fx.clear();
   if(p.kiti==='compass')a.layer.rotation+=life*(.14*Math.sin(phase*2)+.04*Math.sin(phase*5));
   if(p.kiti==='cloud'){a.layer.position.x+=pose.scale*aw*.12*life*Math.sin(phase*.6);for(let j=0;j<20;j++){const f=(seeded(j)+phase*.45)%1,x=aw*(seeded(j+40)-.5)*.8,y=ah*(.18+f*.9);fx.moveTo(x,y).lineTo(x-aw*.012,y+ah*.045).stroke({color:palette.secondary,width:Math.max(1,aw*.004),alpha:life*Math.sin(f*Math.PI)*.45});}}
   if(p.kiti==='door'){for(let j=0;j<12;j++){const f=(seeded(j)+phase*.2)%1;fx.circle(aw*(seeded(j+50)-.5)*f,ah*(seeded(j+90)-.5)*f,aw*(.004+.008*f)).fill({color:palette.light,alpha:life*(1-f)*.65});}}
   if(p.kiti==='thread'){let x=0,y=ah*.25;for(let j=1;j<=48;j++){const f=j/48,nx=aw*f*.8*life,ny=ah*(.25+.22*Math.sin(f*12-phase)*f*life);fx.moveTo(x,y).lineTo(nx,ny).stroke({color:palette.accent,width:Math.max(1,aw*.006),alpha:life*.8});x=nx;y=ny;}}
   if(p.kiti==='hand'){a.layer.rotation+=life*.09*Math.sin(phase);a.layer.scale.y*=1+life*.025*Math.sin(phase*1.7);}
   if(p.kiti==='stone'){a.layer.position.y-=pose.scale*ah*.18*life*(.5+.5*Math.sin(phase));a.layer.rotation+=life*.035*Math.sin(phase*3);}
   if(p.kiti==='feather'){a.layer.rotation+=life*.24*Math.sin(phase);a.layer.position.x+=pose.scale*aw*.15*life*Math.sin(phase*.7);a.layer.position.y+=pose.scale*ah*.10*life*Math.cos(phase);}
   if(p.kiti==='hourglass')a.layer.rotation+=life*Math.PI*(.5-.5*Math.cos(phase*.5));
   projected.set(p.id,{x:(a.layer.position.x-cam.x)*cam.zoom+w/2,y:(a.layer.position.y-cam.y)*cam.zoom+h/2});
   const im=p.kiti==='eye'&&!p.still&&this.blink.length&&atmos>.10?this.blink[blinkFrame(t*.72)]:a.images;
   a.image.texture=im.normal;a.tint.texture=im.pigment;a.blur.texture=im.blur;a.radial.texture=im.radial;
   if(a.plant){const {canvas,source,texture,root}=a.plant,ctx=canvas.getContext('2d')!,pw=canvas.width,ph=canvas.height,life=p.still?0:Math.min(1,atmos*1.6),growth=life*(.5+.5*q.climax);ctx.clearRect(0,0,pw,ph);for(let y=0;y<ph;y+=2){const u=y/ph,upper=Math.max(0,1-u/.61),lower=Math.max(0,(u-.59)/.41),dx=pw*life*(.065*upper*upper*Math.sin(t*1.7+u*5)+.018*lower*Math.sin(t*2.2+u*14));const stretch=1+life*.035*upper*Math.sin(t*2.1+u*4);const dy=-ph*.045*growth*upper;ctx.drawImage(source,0,y,pw,Math.min(2,ph-y),(pw-pw*stretch)/2+dx,y+dy,pw*stretch,Math.min(2,ph-y)+.5);}texture.source.update();a.image.texture=texture;root.clear();for(let j=0;j<9;j++){const spread=(j-4)/4,reach=growth*(.09+.13*seeded(j+32)),startX=pw*spread*.12,startY=ph*.23;let x=startX,y=startY;for(let k=1;k<=12;k++){const f=k/12,nx=startX+pw*spread*reach*f+pw*.018*Math.sin(f*9+j+t*.7)*f*growth,ny=startY+ph*reach*f;root.moveTo(x,y).lineTo(nx,ny).stroke({color:palette.secondary,alpha:growth*(1-f)*.52,width:Math.max(.35,1.5*(1-f))});x=nx;y=ny;}}}
   const focused=p.id===cam.focus;
   a.blur.alpha=(focused?.02:.72)*atmos*(.35+.65*Math.min(1,cam.zoom-1));
   a.radial.alpha=cam.transition*atmos*(focused?.12:.40);
   a.tint.tint=rank%3===2?palette.secondary:palette.accent;
   a.tint.alpha=Math.min(1,fade*(.80+.20*Math.sin(t*.8+rank)+sig.mid*.08));if(a.plant){a.tint.alpha*=.35;a.blur.alpha*=.4;a.radial.alpha*=.4;}
   if(a.wings){const activity=p.still?0:Math.min(1,atmos*1.7),frequency=.9+energy*1.8+sig.mid*.5;const beat=.5-.5*Math.cos(t*frequency*Math.PI*2);const pulse=activity*(.25+.75*beat);for(const wing of a.wings){wing.layer.scale.x=wing.side===0?1:1-.86*pulse;wing.layer.skew.y=wing.side*.16*pulse;wing.image.tint=paletteMix(0xffffff,0x999999,pulse*.45);wing.tint.tint=a.tint.tint;wing.tint.alpha=a.tint.alpha;wing.blur.alpha=a.blur.alpha;wing.radial.alpha=a.radial.alpha;}}
  }
  // Wisps and defocused light pass over the page, without rearranging it.
  for(let i=0;i<this.fog.length;i++){const sp=this.fog[i];sp.position.set(w*(.48+.38*Math.sin(t*.13+i*2.7)),h*(.27+i*.24+.09*Math.sin(t*.18+i)));sp.width=w*(1.60+i*.20);sp.height=h*(.26+i*.04);sp.rotation=-.25+i*.19;sp.tint=i===1?palette.light:0xffffff;sp.alpha=atmos*(.14+.09*q.fusion)}
  const focal=projected.get(cam.focus??-1)??{x:w/2,y:h/2};
  for(let i=0;i<this.glows.length;i++){const sp=this.glows[i];sp.position.set(i? w*.12+Math.sin(t*.19)*w*.16:focal.x,i?h*.13:focal.y);sp.width=w*(i?1.8:.94);sp.height=sp.width;sp.tint=palette.light;sp.alpha=atmos*(i?.19:.14+q.climax*.16+sig.bass*.09)}
  // Pigment dust travels from one static fragment to the next, following the selected camera order.
  this.dust.clear();this.light.clear();
  const links=Math.max(0,this.order.length-1);
  for(let i=0;i<links;i++){const a=projected.get(this.order[i].id)!,b=projected.get(this.order[i+1].id)!,start=5+i*(13/Math.max(1,links));
   const flow=envelope(t,start,start+1.2,start+3.1,start+5.0)*energy;
   if(flow<.004)continue;
   for(let j=0;j<32;j++){const f=(t*.42+seeded(j+i*71))%1,spread=Math.sin(f*Math.PI),jx=Math.sin(f*7+t*.7+j*2)*scale*.042*spread,jy=(seeded(j+90)-.5)*scale*.12*spread;
    const x=mix(a.x,b.x,f)+jx,y=mix(a.y,b.y,f)+jy,r=(.55+seeded(j+47)*1.5)*(1+sig.high*.7);
    this.dust.circle(x,y,r).fill({color:j%4?palette.accent:palette.secondary,alpha:flow*spread*(.2+.65*seeded(j+12))})}
  }
  for(let i=0;i<58;i++){const f=(seeded(i+40)+t*(.018+seeded(i+92)*.031))%1,x=w*(seeded(i)*1.16-.08)+Math.sin(t*.51+i)*scale*.026,y=h*(1.08-f*1.16),r=.55+seeded(i+72)*1.45;
   this.dust.circle(x,y,r*(1+sig.high*.6)).fill({color:i%3===0?palette.secondary:palette.accent,alpha:atmos*Math.sin(f*Math.PI)*(.09+seeded(i+4)*.36)})}
  // Radial optical streaks: barely present, only during camera moves.
  const streak=cam.transition*atmos;
  for(let i=0;i<24;i++){const angle=seeded(i+220)*Math.PI*2,dist=w*(.5+seeded(i+100)*.70),len=w*(.035+seeded(i+110)*.12);this.light.moveTo(focal.x+Math.cos(angle)*dist,focal.y+Math.sin(angle)*dist).lineTo(focal.x+Math.cos(angle)*(dist+len),focal.y+Math.sin(angle)*(dist+len)).stroke({color:palette.light,alpha:streak*.13,width:1+seeded(i+10)*1.5})}
  if(this.grain){this.grain.width=w;this.grain.height=h;this.grain.alpha=.14+atmos*.13}
  if(this.vignette){this.vignette.width=w;this.vignette.height=h;this.vignette.alpha=.07+atmos*.20}
  // Oversized, readable typography: ink outline, saturated pigment, a soft cinematic shadow.
  const current=wordAt(t,s.words),key=current.text+'|'+s.palette+'|'+s.intention+'|'+current.index;
  if(this.wordKey!==key){this.wordKey=key;const ctx=this.wordCanvas.getContext('2d')!;ctx.clearRect(0,0,1000,320);
   const chars=Array.from(current.text),size=chars.length>24?94:chars.length>15?116:156;
   ctx.font=(current.index===1?'bold ':'italic ')+size+'px Georgia, serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineJoin='round';
   ctx.shadowColor='rgba(25,20,20,.25)';ctx.shadowBlur=14;ctx.shadowOffsetY=6;ctx.strokeStyle='rgba(255,253,245,.94)';ctx.lineWidth=7;ctx.strokeText(current.text,500,160,905);ctx.shadowBlur=0;ctx.shadowOffsetY=0;ctx.fillStyle=css(current.index===1?palette.secondary:palette.accent);ctx.fillText(current.text,500,160,905);this.wordTexture.source.update()}
  const wy=current.index===0?h*.78:current.index===1?h*.2:h*.78;
  this.word.position.set(w/2,wy+(1-current.progress)*24);this.word.alpha=current.alpha;this.word.scale.set(w*.98/1000*(.92+current.progress*.08));
  this.wordEcho.position.set(w/2+6*(1-current.progress),wy+8);this.wordEcho.scale.copyFrom(this.word.scale);this.wordEcho.tint=palette.accent;this.wordEcho.alpha=current.alpha*(1-current.progress)*.15;
 }
 dispose(){this.disposed=true;this.playing=false;if(this.ready){this.app.destroy(true,{children:true});for(const im of [...this.textures,...this.blink])for(const tx of [im.normal,im.pigment,im.blur,im.radial])tx.destroy(true);for(const actor of this.actors)actor.plant?.texture.destroy(true);for(const tx of this.fxTextures)tx.destroy(true);this.wordTexture.destroy(true)}}
}
