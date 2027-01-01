import {Application,Container,Graphics,Sprite,Texture,Rectangle} from 'pixi.js';
import {asset,Piece,KitiId} from './kitModel';
import {blinkFrame,gazeFrame,sleepFrame} from './model';
import {isPhotoId,photoFrame,validPhotoMeta,type PhotoId,type PhotoManifest,type PhotoAtlasMeta} from './photoAtlases';
import {activeLinks,particleBudget,type ParticlePoint} from './particleField';
import {ParticleRenderer} from './particleRenderer';
import {ResonanceRenderer} from './resonanceRenderer';
import {planEmergences,type Emergence,type OpticalActor} from './resonanceModel';
import {ContourBank,ContourEffect} from './contourRenderer';
import {filmPatina,noise,contourGrainLimit} from './contourModel';
import {relations,performance,localPose,sproutFrame,type Act} from './sprites';
import {DURATION,FilmSettings,shot,presets,envelope,paletteMix,wordAt,mix} from './choreo';
import {dreamPalettes,autoPalette,camera,focalOrder,placement,pigment,detailMask} from './dream';
type ImageSet={normal:Texture;pigment:Texture;blur:Texture;radial:Texture;w:number;h:number};
type Wing={layer:Container;image:Sprite;tint:Sprite;blur:Sprite;radial:Sprite;side:number};
type PhotoAtlas={atlas:Texture;frames:Texture[];meta:PhotoAtlasMeta};
type Actor={contour:ContourEffect;photo?:Sprite;photoColor?:Sprite;sprout?:Sprite;wings?:Wing[];piece:Piece;layer:Container;body:Container;fx:Graphics;image:Sprite;tint:Sprite;blur:Sprite;radial:Sprite;images:ImageSet};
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
function drawActor(g:Graphics,id:KitiId,act:Act,t:number,w:number,h:number,angle:number,accent:number,secondary:number,light:number,photo=false){
 g.clear();const a=act.power;if(a<.006)return;const u=t*2,osc=Math.sin(u),wave=.5+.5*osc;
 const glow=(x:number,y:number,r:number,color:number,opacity:number)=>{for(let i=4;i>=1;i--)g.circle(x,y,r*i/4).fill({color,alpha:opacity*a*(i===1?.4:.075)})};
 const spark=(x:number,y:number,r:number,color:number,opacity:number)=>{g.moveTo(x-r,y).lineTo(x+r,y).moveTo(x,y-r).lineTo(x,y+r).stroke({color,width:Math.max(1,w*.004),alpha:opacity*a})};
 switch(id){
 case 'eye':
  if(act.mode==='Pleurer'){for(let i=0;i<2;i++){const f=(act.elapsed*.65+i*.5)%1,x=w*(.15-.30*i)+Math.sin(f*3)*w*.015,y=h*(.20+f*.42),r=w*.024;g.moveTo(x,y-r*1.6).bezierCurveTo(x-r*.2,y-r*.6,x-r,y,x-r*.8,y+r*.7).bezierCurveTo(x-r*.35,y+r*1.4,x+r*.85,y+r*.85,x+r*.7,y).closePath().fill({color:secondary,alpha:(1-f)*a*.9}).stroke({color:0xffffff,width:1,alpha:(1-f)*a*.75})}}
  if(act.mode==='Aimer'){const r=w*.065*(1+wave*.15);g.moveTo(0,r*.8).bezierCurveTo(-r*1.9,-r*.55,-r*.8,-r*1.6,0,-r*.55).bezierCurveTo(r*.8,-r*1.6,r*1.9,-r*.55,0,r*.8).closePath().fill({color:accent,alpha:a*.88});glow(-r*.36,-r*.35,r*.45,light,.7)}
  break;
 case 'cloud':
  if(act.mode==='Pleuvoir'){for(let i=0;i<14;i++){const f=(t*.9+seeded(i+8))%1,x=(seeded(i)-.5)*w*.78,y=h*(.22+f*.65);g.moveTo(x,y).lineTo(x-w*.013,y+h*.09).stroke({color:secondary,width:Math.max(1,w*.006),alpha:a*(1-f)*.95})}}
  else if(act.mode==='S’éclaircir'){glow(w*.14,-h*.15,w*.28,light,.7);for(let i=0;i<5;i++){const x=w*(seeded(i)-.5);g.moveTo(x,0).lineTo(x+w*.07,h*.54).stroke({color:accent,width:w*.008,alpha:a*.2})}}
  break;
 case 'compass':{const theta=act.mode==='S’orienter'?angle:act.mode==='Hésiter'?Math.sin(t*2.7)*1.7:Math.sin(t*.35)*.12,r=Math.min(w,h)*.24;const x=Math.cos(theta)*r,y=Math.sin(theta)*r,px=-Math.sin(theta)*r*.18,py=Math.cos(theta)*r*.18;
  if(photo){if(act.mode==='S’orienter')spark(x,y,r*.15,accent,.8);break}
  g.moveTo(x,y).lineTo(px,py).lineTo(-x*.46,-y*.46).lineTo(-px,-py).closePath().fill({color:accent,alpha:a*.93});g.circle(0,0,r*.10).fill({color:light,alpha:a});break}
 case 'door':{const opening=act.mode==='S’entrouvrir'?wave:act.mode==='Se refermer'?1-wave:1;glow(w*.06,h*.04,w*.25,light,.85*opening);if(!photo)g.moveTo(w*.08,-h*.25).lineTo(w*.08+w*.13*opening,h*.24).stroke({color:accent,width:w*.018,alpha:a*.58*opening});break}
 case 'thread':if(act.mode!=='Vibrer'&&(!photo||act.mode==='Tisser')){const x=w*.13,y=h*.23;g.moveTo(x,y).bezierCurveTo(w*.40,h*.38,w*.35+osc*w*.13,-h*.16,w*.64+wave*w*.18,h*.17).stroke({color:accent,width:w*.009,alpha:a*.8,cap:'round'})}break;
 case 'boat':{for(let i=0;i<3;i++){const y=h*(.35+i*.09),off=Math.sin(t*2+i)*w*.045;g.moveTo(-w*.45,y).quadraticCurveTo(-w*.21,y-h*.09,w*.03+off,y).quadraticCurveTo(w*.24,y+h*.08,w*.45,y).stroke({color:secondary,width:w*.006,alpha:a*(.48-i*.09)})}if(act.mode==='Se déployer')glow(w*.06,-h*.18,w*.21,accent,.65);break}
 case 'butterfly':if(act.mode==='Rayonner'){for(let i=0;i<6;i++){const th=i*Math.PI/3+t*.9,r=w*(.35+wave*.08);spark(Math.cos(th)*r,Math.sin(th)*r,w*.018,accent,.65)}}break;
 case 'sprout':if(act.mode==='Grandir'||act.mode==='Éclore'){glow(0,-h*.29,w*.18,light,.65);if(act.mode==='Éclore'){const r=w*.04*(.7+wave*.4);for(let i=0;i<5;i++){const th=i*Math.PI*2/5;g.ellipse(Math.cos(th)*r,-h*.39+Math.sin(th)*r,r*.68,r*.55).fill({color:accent,alpha:a*.58})}g.circle(0,-h*.39,r*.42).fill({color:light,alpha:a*.9})}}break;
 case 'hand':if(act.mode==='Accueillir'||act.mode==='Tendre')glow(0,-h*.20,w*.23,accent,.55);break;
 case 'stone':if(act.mode==='S’illuminer'||act.mode==='Vibrer'){for(let i=0;i<3;i++)g.ellipse(0,h*.22,w*(.48+i*.09+wave*.05),h*(.21+i*.05)).stroke({color:accent,width:w*.004,alpha:a*(.35-i*.09)*(1-wave*.6)})}break;
 case 'feather':if(act.mode==='S’alléger'){for(let i=0;i<8;i++){const f=(t*.3+seeded(i))%1;g.circle(w*(seeded(i+5)-.5),-h*(.12+f*.32),w*.008).fill({color:accent,alpha:a*(1-f)*.7})}}break;
 case 'hourglass':{if(photo)break;const speed=act.mode==='Accélérer'?2.3:act.mode==='Suspendre'?0:.75;for(let i=0;i<11;i++){const f=(t*speed+i/11)%1,x=(seeded(i+12)-.5)*w*.055,y=h*(-.15+f*.39);g.circle(x,y,w*.007).fill({color:accent,alpha:a*(.4+.6*Math.sin(f*Math.PI))})}break}
 }
}
export class FilmScene{
 app=new Application();ready=false;disposed=false;playing=false;time=0;settings:FilmSettings;actors:Actor[]=[];textures:ImageSet[]=[];blink:ImageSet[]=[];look:ImageSet[]=[];sproutFrames:Texture[]=[];sproutAtlas:Texture|null=null;initialized=false;private photoAtlases=new Map<PhotoId,PhotoAtlas>();private photoMasks:Texture[]=[];private particles:ParticleRenderer|null=null;private contours:ContourBank|null=null;private patina=new Container();private veil:Sprite|null=null;private scratches:Sprite[]=[];private resonance:ResonanceRenderer|null=null;private emergencePlan:Emergence[]=[];
 world=new Container();back=new Graphics();dust=new Graphics();light=new Graphics();fog:Sprite[]=[];glows:Sprite[]=[];grain:Sprite|null=null;vignette:Sprite|null=null;
 wordCanvas=cvs(1000,320);wordTexture=Texture.from(this.wordCanvas);word=new Sprite(this.wordTexture);wordEcho=new Sprite(this.wordTexture);wordKey='';
 order:Piece[];signal:()=>Signal=()=>silent;last=0;private fxTextures:Texture[]=[];private dirty=true;private renderedW=0;private renderedH=0;
 constructor(private host:HTMLElement,private pieces:Piece[],settings:FilmSettings,private tick:(time:number)=>void,private ended:()=>void){this.settings=settings;this.order=focalOrder(pieces)}
 async init(){
  await this.app.init({resizeTo:this.host,backgroundColor:0xf2eee3,antialias:true,resolution:Math.min(devicePixelRatio,1.8),autoDensity:true,preference:'webgl',preserveDrawingBuffer:true,autoStart:false});
  this.initialized=true;if(this.disposed){this.app.destroy(true,{children:true});this.initialized=false;return}this.host.appendChild(this.app.canvas);
  this.particles=new ParticleRenderer();this.contours=new ContourBank();this.resonance=new ResonanceRenderer();this.emergencePlan=planEmergences(this.pieces,this.order,this.settings.intention,this.settings.overrides);this.app.stage.addChild(this.back,this.particles.back,this.world);
  const loaded=await Promise.all(this.pieces.map(async piece=>({piece,im:await loadImage(asset(piece.kiti))})));
  if(this.disposed)return;
  for(const {piece,im} of loaded){const images=imageSet(im,im.width,im.height,piece.kiti);this.textures.push(images);
   const layer=new Container(),body=new Container(),fx=new Graphics(),image=new Sprite(images.normal),blur=new Sprite(images.blur),radial=new Sprite(images.radial),tint=new Sprite(images.pigment);
   for(const sp of [image,blur,radial,tint])sp.anchor.set(.5);
   body.addChild(image,blur,radial,tint);const contour=new ContourEffect(this.contours!);layer.addChild(contour.back,body,contour.front,fx);this.world.addChild(layer);const actor:Actor={contour,piece,layer,body,fx,image,tint,blur,radial,images};this.actors.push(actor);
   if(piece.kiti==='sprout'){actor.sprout=new Sprite(Texture.EMPTY);actor.sprout.anchor.set(.5,.62);body.addChild(actor.sprout);actor.sprout.visible=false}
   if(piece.kiti==='butterfly'){actor.wings=[];const w=im.width,h=im.height,mid=Math.round(w*.5),center=Math.max(2,Math.round(w*.035));for(const side of [-1,0,1]){const x=side<0?0:side>0?mid+center:mid-center,end=side<0?mid-center:side>0?w:mid+center,c=cvs(w,h);c.getContext('2d')!.drawImage(im,x,0,end-x,h,x,0,end-x,h);const wi=imageSet(c,w,h,'butterfly');this.textures.push(wi);const wl=new Container(),normal=new Sprite(wi.normal),pig=new Sprite(wi.pigment),bl=new Sprite(wi.blur),rad=new Sprite(wi.radial);for(const sp of [normal,bl,rad,pig])sp.anchor.set(.5);wl.addChild(normal,bl,rad,pig);body.addChild(wl);actor.wings.push({layer:wl,image:normal,tint:pig,blur:bl,radial:rad,side})}image.visible=blur.visible=radial.visible=tint.visible=false;}
  }
  const photoIds=[...new Set(this.pieces.map(p=>p.kiti).filter(isPhotoId))];
  if(photoIds.length){
   const path=asset('cloud').replace('cloud.png','animations/');
   try{
    const manifest:PhotoManifest=await fetch(path+'manifest.json').then(r=>{if(!r.ok)throw Error('Manifest photographique indisponible');return r.json()});
    await Promise.all(photoIds.map(async id=>{try{
     const meta=manifest[id];if(!meta||!validPhotoMeta(meta))return;
     const im=await loadImage(path+meta.file);if(this.disposed)return;
     if(im.naturalWidth!==meta.width*meta.cols||im.naturalHeight!==meta.height*meta.rows)throw Error('Dimensions atlas invalides');
     const atlas=Texture.from(im),frames=Array.from({length:meta.count},(_,i)=>new Texture({source:atlas.source,frame:new Rectangle(i%meta.cols*meta.width,Math.floor(i/meta.cols)*meta.height,meta.width,meta.height)}));
     this.photoAtlases.set(id,{atlas,frames,meta});
     for(const actor of this.actors.filter(a=>a.piece.kiti===id)){const sprite=new Sprite(frames[0]),[x,y,bw,bh]=meta.bounds;
      sprite.anchor.set((x+bw/2)/meta.width,(y+bh/2)/meta.height);sprite.scale.set(Math.min(actor.images.w/bw,actor.images.h/bh));sprite.visible=false;actor.body.addChild(sprite);actor.photo=sprite;
      // A tiny static alpha mask retains the original local pigment without storing tinted frames.
      const c=cvs(96,96),ctx=c.getContext('2d')!,data=ctx.createImageData(96,96);
      for(let y=0;y<96;y++)for(let x=0;x<96;x++){const i=(y*96+x)*4;data.data[i]=data.data[i+1]=data.data[i+2]=255;data.data[i+3]=Math.round(255*detailMask(id,x/95,y/95))}
      ctx.putImageData(data,0,0);const maskTexture=Texture.from(c),mask=new Sprite(maskTexture),color=new Sprite(frames[0]);
      this.photoMasks.push(maskTexture);mask.anchor.set(.5);mask.width=actor.images.w;mask.height=actor.images.h;
      color.anchor.copyFrom(sprite.anchor);color.scale.copyFrom(sprite.scale);color.visible=false;
      actor.body.addChild(mask,color);color.mask=mask;actor.photoColor=color;
     }
    }catch(e){console.warn('Atlas photographique '+id+' indisponible',e)}}));
   }catch(e){console.warn('Animations photographiques indisponibles : original conservé',e)}
  }
  if(this.disposed)return;
  if(this.pieces.some(p=>p.kiti==='eye')){
   const path=asset('eye').replace('print.png','');
   const frames=async(name:string)=>{const [im,meta]=await Promise.all([loadImage(path+name+'.png'),fetch(path+name+'.json').then(r=>{if(!r.ok)throw Error('Atlas '+name+' introuvable');return r.json()})]);return Object.values(meta.frames).map(f=>{const {x,y,w,h}=(f as {frame:{x:number;y:number;w:number;h:number}}).frame,c=cvs(w,h);c.getContext('2d')!.drawImage(im,x,y,w,h,0,0,w,h);return imageSet(c,w,h,'eye')})};
   [this.blink,this.look]=await Promise.all([frames('blink'),frames('look')]);if(this.disposed){for(const im of [...this.blink,...this.look])for(const tx of [im.normal,im.pigment,im.blur,im.radial])tx.destroy(true);return}

  }
  if(this.pieces.some(p=>p.kiti==='sprout')){
   try{const atlas=await loadImage(asset('sprout').replace('sprout.png','kitikut-sprout-atlas.webp'));if(this.disposed)return;
    if(atlas.naturalWidth!==1448||atlas.naturalHeight!==1124)throw Error('Atlas de pousse invalide');
    this.sproutAtlas=Texture.from(atlas);this.sproutFrames=Array.from({length:16},(_,i)=>new Texture({source:this.sproutAtlas!.source,frame:new Rectangle(i%4*362,Math.floor(i/4)*281,362,281)}));
   }catch(e){console.warn('Atlas de pousse indisponible : animation locale utilisée',e)}
  }
  if(this.disposed)return;
  const ft=fogTexture(),gt=glowTexture(),nt=noiseTexture(),vt=vignetteTexture();this.fxTextures.push(ft,gt,nt,vt);
  for(let i=0;i<3;i++){const sp=new Sprite(ft);sp.anchor.set(.5);this.fog.push(sp);this.app.stage.addChild(sp)}
  for(let i=0;i<2;i++){const sp=new Sprite(gt);sp.anchor.set(.5);this.glows.push(sp);this.app.stage.addChild(sp)}
  this.grain=new Sprite(nt);this.vignette=new Sprite(vt);this.grain.blendMode='multiply';
  const warm=cvs(2,2),wc=warm.getContext('2d')!;wc.fillStyle='#b89564';wc.fillRect(0,0,2,2);const warmTexture=Texture.from(warm);this.fxTextures.push(warmTexture);this.veil=new Sprite(warmTexture);this.veil.visible=false;this.patina.addChild(this.veil);
  for(let i=0;i<4;i++){const c=cvs(8,256),ctx=c.getContext('2d')!,g=ctx.createLinearGradient(0,0,0,256);const color=i%2?'253,246,228':'93,81,62';g.addColorStop(0,'rgba('+color+',0)');g.addColorStop(.12,'rgba('+color+',.7)');g.addColorStop(.55,'rgba('+color+',1)');g.addColorStop(.88,'rgba('+color+',.6)');g.addColorStop(1,'rgba('+color+',0)');ctx.strokeStyle=g;ctx.lineWidth=1.6;ctx.beginPath();ctx.moveTo(4,0);ctx.quadraticCurveTo(3.2,110,4.6,256);ctx.stroke();const tx=Texture.from(c);this.fxTextures.push(tx);const sp=new Sprite(tx);sp.anchor.set(.5,0);sp.visible=false;this.patina.addChild(sp);this.scratches.push(sp)}
  this.app.stage.addChild(this.light,this.dust,this.particles!.front,this.resonance!.layer,this.patina,this.grain,this.vignette,this.wordEcho,this.word);
  // Prewarm only the assets used in this collage; the masks are small and cached by texture.
  for(const a of this.actors){this.contours!.get(a.images.normal);if(a.photo&&isPhotoId(a.piece.kiti))for(const frame of this.photoAtlases.get(a.piece.kiti)?.frames??[])this.contours!.get(frame)}
  for(const im of [...this.blink,...this.look])this.contours!.get(im.normal);for(const frame of this.sproutFrames)this.contours!.get(frame);
  this.word.anchor.set(.5);this.wordEcho.anchor.set(.5);this.app.canvas.dataset.photoAtlases=[...this.photoAtlases.keys()].join(',');this.ready=true;this.render();
  this.app.ticker.maxFPS=45;this.app.ticker.add(t=>{if(this.playing){this.time=Math.min(DURATION,this.time+Math.min(t.deltaMS,100)/1000);if(this.time>=DURATION){this.playing=false;this.ended()}if(this.time-this.last>.09||this.time===DURATION){this.last=this.time;this.tick(this.time)}this.dirty=true}if(this.dirty||this.renderedW!==this.app.screen.width||this.renderedH!==this.app.screen.height)this.render()});this.app.start()
 }
 play(){if(this.time>=DURATION)this.seek(0);this.playing=true}
 pause(){this.playing=false}
 seek(t:number){this.time=Math.max(0,Math.min(DURATION,t));this.last=this.time;this.tick(this.time);if(this.ready)this.render()}
 update(settings:FilmSettings){this.settings=settings;this.emergencePlan=planEmergences(this.pieces,this.order,settings.intention,settings.overrides);this.dirty=true}
 render(){
  if(!this.ready)return;this.dirty=false;this.renderedW=this.app.screen.width;this.renderedH=this.app.screen.height;
  const s=this.settings,t=this.time,q=shot(t),w=this.app.screen.width,h=this.app.screen.height,scale=Math.min(w,h),sig=s.soundReactive?this.signal():silent;
  const energy=Math.min(1,s.intensity/100*presets[s.intention].energy),palette=dreamPalettes[s.palette==='Auto'?autoPalette[s.intention]:s.palette];
  const cam=camera(t,this.order,w,h,energy,sig.beat),atmos=q.drift*energy,software=this.app.renderer.type===4;let contourGrains=0,contourCount=0;
  const paper=paletteMix(0xfffef9,palette.paper,q.color*.9);
  this.back.clear().rect(0,0,w,h).fill(paper);
  this.world.pivot.set(cam.x,cam.y);this.world.position.set(w/2,h/2);this.world.scale.set(cam.zoom);
  // One common camera transform. Actor position, angle, scale and z-order never change.
  const projected=new Map<number,{x:number;y:number}>(),particleActors:ParticlePoint[]=[],opticalActors:OpticalActor[]=[],linksPlan=relations(this.pieces,s.intention,s.overrides);
  for(const a of this.actors){
   const p=a.piece,pose=placement(p,w,h,a.images.w,a.images.h),rank=this.order.findIndex(x=>x.id===p.id),fade=pigment(t,rank,this.order.length)*energy;
   a.layer.position.set(pose.x,pose.y);a.layer.rotation=pose.rotation;a.layer.scale.set(pose.scale);
   projected.set(p.id,{x:(pose.x-cam.x)*cam.zoom+w/2,y:(pose.y-cam.y)*cam.zoom+h/2});
   const act=performance(p,t,s.intention,linksPlan,s.overrides,energy),motion=localPose(p.kiti,act,t,sig.beat);
   particleActors.push({id:p.id,kiti:p.kiti,...projected.get(p.id)!,radius:Math.max(a.images.w,a.images.h)*pose.scale*cam.zoom*.48,act});
   opticalActors.push({id:p.id,...projected.get(p.id)!,rx:a.images.w*pose.scale*cam.zoom*.5,ry:a.images.h*pose.scale*cam.zoom*.5});
   const target=this.pieces.find(v=>v.id===act.target),targetPose=target?placement(target,w,h,1,1):null;
   const dx=targetPose?targetPose.x-pose.x:Math.cos(t*.8)*w*.15,dy=targetPose?targetPose.y-pose.y:Math.sin(t*.6)*h*.15,angle=Math.atan2(dy,dx)-pose.rotation;
   let im=a.images;
   if(p.kiti==='eye'&&act.power>.035){if(act.mode==='Regarder'&&this.look.length){const localX=Math.cos(angle)*45,localY=Math.sin(angle)*45;im=this.look[gazeFrame(localX,localY)]??a.images}else if(act.mode==='Dormir')im=this.blink[sleepFrame(act.elapsed*.82)]??a.images;else im=this.blink[blinkFrame(act.elapsed*.88+p.id*.19)]??a.images}
   a.body.scale.set(a.wings?1:motion.sx,motion.sy);a.body.rotation=motion.rotation;a.body.y=motion.shiftY*a.images.h;
   drawActor(a.fx,a.piece.kiti,p.kiti==='sprout'&&this.sproutFrames.length&&sproutFrame(act)!==null?{...act,mode:'Frémir'}:act,t,a.images.w,a.images.h,angle,palette.accent,palette.secondary,palette.light,!!a.photo&&act.power>0);
   a.fx.alpha=.52;
   a.image.texture=im.normal;a.tint.texture=im.pigment;a.blur.texture=im.blur;a.radial.texture=im.radial;
   const focused=p.id===cam.focus;
   a.blur.alpha=(focused?.02:.34)*atmos*(.35+.65*Math.min(1,cam.zoom-1));
   a.radial.alpha=cam.transition*atmos*(focused?.08:.20);
   a.tint.tint=rank%3===2?palette.secondary:palette.accent;
   a.tint.alpha=Math.min(.48,fade*(.38+.10*Math.sin(t*.8+rank)+sig.mid*.035));
   if(a.wings){const pulse=act.power*(act.mode==='Battre des ailes'?.5-.5*Math.cos(t*10):.14*(.5+.5*Math.cos(t*3)));for(const wing of a.wings){wing.layer.scale.x=wing.side===0?1:1-.86*pulse;wing.layer.skew.y=wing.side*.12*pulse;wing.image.tint=paletteMix(0xffffff,0x999999,pulse*.35);wing.tint.tint=a.tint.tint;wing.tint.alpha=a.tint.alpha;wing.blur.alpha=a.blur.alpha;wing.radial.alpha=a.radial.alpha}}
   if(a.photo&&isPhotoId(p.kiti)){
    const photo=this.photoAtlases.get(p.kiti)!,frame=photoFrame(p.kiti,act,photo.frames.length,photo.meta.frameMs);
    const alpha=frame===null?0:Math.min(1,act.power*3.2),pigmentAlpha=a.tint.alpha;
    a.photo.visible=frame!==null;a.photo.alpha=alpha;
    a.image.alpha=1-alpha;a.tint.alpha*=1-alpha;a.blur.alpha*=1-alpha;a.radial.alpha*=1-alpha;
    if(a.wings)for(const wing of a.wings)wing.layer.alpha=1-alpha;
    if(frame!==null){a.photo.texture=photo.frames[frame];a.body.scale.set(1);a.body.y=0;}
    if(a.photoColor){a.photoColor.visible=frame!==null;a.photoColor.alpha=alpha*pigmentAlpha;a.photoColor.tint=a.tint.tint;if(frame!==null)a.photoColor.texture=photo.frames[frame]}
   }
   if(a.sprout){const frame=sproutFrame(act);const active=frame!==null&&this.sproutFrames.length===16;const alpha=active?Math.min(1,act.power*2.8):0;
    a.sprout.visible=active;a.image.alpha=1-alpha;a.tint.alpha*=1-alpha;a.blur.alpha*=1-alpha;a.radial.alpha*=1-alpha;
    if(active){a.sprout.texture=this.sproutFrames[frame!];a.sprout.alpha=alpha;a.sprout.scale.set(a.images.h/205);a.sprout.y=a.images.h*.12;a.body.scale.set(1);a.body.y=0;}
   }
   const optical=a.sprout?.visible&&a.sprout.alpha>.35?a.sprout:a.photo?.visible&&a.photo.alpha>.35?a.photo:a.image;
   contourGrains+=a.contour.draw(optical,a.body,t,act,s.intention,atmos,q.climax,q.fusion,sig.beat,p.id,palette,contourGrainLimit(this.actors.length,software),focused);
   if(a.contour.back.visible)contourCount++;
  }
  this.app.canvas.dataset.contours=String(contourCount);this.app.canvas.dataset.contourGrains=String(contourGrains);
  // Wisps and defocused light pass over the page, without rearranging it.
  for(let i=0;i<this.fog.length;i++){const sp=this.fog[i];sp.position.set(w*(.48+.38*Math.sin(t*.13+i*2.7)),h*(.27+i*.24+.09*Math.sin(t*.18+i)));sp.width=w*(1.60+i*.20);sp.height=h*(.26+i*.04);sp.rotation=-.25+i*.19;sp.tint=i===1?palette.light:0xffffff;sp.alpha=atmos*(.065+.035*q.fusion)}
  const focal=projected.get(cam.focus??-1)??{x:w/2,y:h/2};
  for(let i=0;i<this.glows.length;i++){const sp=this.glows[i];sp.position.set(i? w*.12+Math.sin(t*.19)*w*.16:focal.x,i?h*.13:focal.y);sp.width=w*(i?1.8:.94);sp.height=sp.width;sp.tint=palette.light;sp.alpha=atmos*(i?.065:.055+q.climax*.065+sig.bass*.025)}
  // Particle positions are derived from film time: seeking and video export stay deterministic.
  this.dust.clear();this.light.clear();
  const links=activeLinks(particleActors,linksPlan,this.order.map(v=>v.id),t,energy);
  for(const link of links)if(link.kind==='thread'){const a=link.from,b=link.to,mx=(a.x+b.x)/2,my=(a.y+b.y)/2+Math.sin(t*.9)*scale*.1;this.light.moveTo(a.x,a.y).quadraticCurveTo(mx,my,b.x,b.y).stroke({color:palette.accent,width:1.1,alpha:link.power*.24})}
  const count=this.particles?.draw({time:t,width:w,height:h,budget:particleBudget(w,h,software),energy,atmos,climax:q.climax,fusion:q.fusion,transition:cam.transition,intention:s.intention,actors:particleActors,links,focal,signal:sig},palette)??0;
  this.app.canvas.dataset.particles=String(count);
  // Aged 1920s–30s optical film: slow emulsion drift, a warm veil, fine wandering scratches.
  const patina=filmPatina(t,energy,atmos);
  if(this.grain){this.grain.width=w;this.grain.height=h;this.grain.alpha=patina.grain}
  if(this.vignette){this.vignette.width=w;this.vignette.height=h;this.vignette.alpha=patina.vignette}
  if(this.veil){this.veil.visible=patina.veil>.001;this.veil.width=w;this.veil.height=h;this.veil.alpha=patina.veil}
  for(let i=0;i<this.scratches.length;i++){const sp=this.scratches[i],period=5.1+i*.7,cycle=Math.floor((t+i*1.4)/period),phase=(t+i*1.4)%period,opacity=envelope(phase,.12,.52,1.3,1.85)*patina.scratch;
   sp.visible=opacity>.003;if(!sp.visible)continue;const k=cycle*47+i*151,x=w*(.04+noise(k)*.92)+patina.driftX,y=h*noise(k+4)*.36,len=h*(.25+noise(k+7)*.56);
   sp.position.set(x,y);sp.width=i===0?3.5:2.5;sp.height=len;sp.alpha=opacity;
  }
  // Oversized, readable typography: ink outline, saturated pigment, a soft cinematic shadow.
  const current=wordAt(t,s.words);
  const wordY=current.alpha>.1?(current.index===1?h*.2:h*.78):null;
  this.app.canvas.dataset.emergence=this.resonance?.draw(this.emergencePlan,opticalActors,t,energy,w,h,wordY)??'';
  const key=current.text+'|'+s.palette+'|'+s.intention+'|'+current.index;
  if(this.wordKey!==key){this.wordKey=key;const ctx=this.wordCanvas.getContext('2d')!;ctx.clearRect(0,0,1000,320);
   const chars=Array.from(current.text),size=chars.length>24?94:chars.length>15?116:156;
   ctx.font=(current.index===1?'bold ':'italic ')+size+'px Georgia, serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineJoin='round';
   ctx.shadowColor='rgba(25,20,20,.25)';ctx.shadowBlur=14;ctx.shadowOffsetY=6;ctx.strokeStyle='rgba(255,253,245,.94)';ctx.lineWidth=7;ctx.strokeText(current.text,500,160,905);ctx.shadowBlur=0;ctx.shadowOffsetY=0;ctx.fillStyle=css(current.index===1?palette.secondary:palette.accent);ctx.fillText(current.text,500,160,905);this.wordTexture.source.update()}
  const wy=current.index===0?h*.78:current.index===1?h*.2:h*.78;
  this.word.position.set(w/2,wy+(1-current.progress)*24);this.word.alpha=current.alpha;this.word.scale.set(w*.98/1000*(.92+current.progress*.08));
  this.wordEcho.position.set(w/2+6*(1-current.progress),wy+8);this.wordEcho.scale.copyFrom(this.word.scale);this.wordEcho.tint=palette.accent;this.wordEcho.alpha=current.alpha*(1-current.progress)*.15;
 }
 dispose(){this.disposed=true;this.playing=false;if(this.initialized){this.app.destroy(true,{children:true});this.initialized=false;for(const im of [...this.textures,...this.blink,...this.look])for(const tx of [im.normal,im.pigment,im.blur,im.radial])tx.destroy(true);for(const tx of this.fxTextures)tx.destroy(true);for(const tx of this.sproutFrames)tx.destroy(false);this.sproutAtlas?.destroy(true);for(const photo of this.photoAtlases.values()){for(const tx of photo.frames)tx.destroy(false);photo.atlas.destroy(true)}this.photoAtlases.clear();for(const tx of this.photoMasks)tx.destroy(true);this.photoMasks=[];this.particles?.dispose();this.particles=null;this.contours?.dispose();this.contours=null;this.resonance?.dispose();this.resonance=null;this.wordTexture.destroy(true)}}
}
