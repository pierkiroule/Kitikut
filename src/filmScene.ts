import {Application,Container,Graphics,MeshPlane,Sprite,Text,Texture} from 'pixi.js';
import {asset,Piece} from './kitModel';
import {blinkFrame,gazeFrame} from './model';
import {DURATION,FilmSettings,shot,nearestPair,presets,mix,ramp,envelope,paletteMix,wordAt,clamp01} from './choreo';
type ImageSet={normal:Texture;inverse:Texture;w:number;h:number};
type Actor={piece:Piece;layer:Container;mesh:MeshPlane;negative:MeshPlane;echo:Sprite;echo2:Sprite;base:Float32Array;images:ImageSet;fx:Graphics};
type Signal={bass:number;mid:number;high:number;beat:number};
const silent={bass:0,mid:0,high:0,beat:0};
const cvs=(w:number,h:number)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
function loadImage(src:string){return new Promise<HTMLImageElement>((resolve,reject)=>{const i=new Image();i.onload=()=>resolve(i);i.onerror=()=>reject(Error('Image inaccessible'));i.src=src})}
function imageSet(image:CanvasImageSource,w:number,h:number):ImageSet{
 const c=cvs(w,h),ctx=c.getContext('2d')!;ctx.drawImage(image,0,0,w,h);
 const n=cvs(w,h),nc=n.getContext('2d')!;nc.filter='invert(1)';nc.drawImage(c,0,0);nc.filter='none';
 return {normal:Texture.from(c),inverse:Texture.from(n),w,h}
}
function noiseTexture(){const c=cvs(256,256),ctx=c.getContext('2d')!,im=ctx.createImageData(256,256);let v=1701;for(let i=0;i<im.data.length;i+=4){v=(Math.imul(v,1664525)+1013904223)|0;const k=(v>>>24)&255;im.data[i]=im.data[i+1]=im.data[i+2]=k;im.data[i+3]=28}ctx.putImageData(im,0,0);return Texture.from(c)}
function vignetteTexture(){const c=cvs(256,256),ctx=c.getContext('2d')!,g=ctx.createRadialGradient(128,128,45,128,128,176);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(.58,'rgba(0,0,0,0.07)');g.addColorStop(1,'rgba(0,0,0,.7)');ctx.fillStyle=g;ctx.fillRect(0,0,256,256);return Texture.from(c)}
function seeded(i:number){const x=Math.sin(i*12.9898+78.233)*43758.5453;return x-Math.floor(x)}
function warp(mesh:MeshPlane,base:Float32Array,w:number,h:number,piece:Piece,t:number,strength:number,merge:number){
 const b=mesh.geometry.getAttribute('aPosition').buffer,d=b.data as Float32Array;
 for(let i=0;i<base.length;i+=2){const x=base[i],y=base[i+1],nx=x/w-.5,ny=y/h-.5;let xx=x,yy=y;
  const edge=Math.min(1,Math.hypot(nx,ny)*2);
  xx+=Math.sin(ny*5+t*1.6+piece.id)*w*.065*strength*edge;
  yy+=Math.sin(nx*5-t*1.25+piece.id)*h*.055*strength*edge;
  if(piece.kiti==='butterfly'){xx=w/2+(x-w/2)*(1-.48*strength*(.5+.5*Math.sin(t*7)));yy+=Math.abs(nx)*Math.sin(t*7)*h*.12*strength}
  if(piece.kiti==='sprout'||piece.kiti==='feather'){xx+=Math.sin(t*2+ny*4)*w*.13*strength*(.5-ny)}
  if(piece.kiti==='door'){xx=w*.07+(xx-w*.07)*(1-.22*strength*(.5+.5*Math.sin(t*1.6)))}
  xx=mix(xx,w/2+(xx-w/2)*.74,merge*.45);yy=mix(yy,h/2+(yy-h/2)*1.12,merge*.4);
  d[i]=xx;d[i+1]=yy;
 }b.update()
}
export class FilmScene{
 app=new Application();ready=false;disposed=false;playing=false;time=0;settings:FilmSettings;actors:Actor[]=[];textures:ImageSet[]=[];blink:ImageSet[]=[];look:ImageSet[]=[];
 world=new Container();back=new Graphics();traces=new Graphics();particles=new Graphics();paperLines=new Graphics();foreground=new Graphics();ribbon=new Graphics();word=new Text({text:'',style:{fontFamily:'Georgia, serif',fontSize:42,fontStyle:'italic',fill:0xffffff,align:'center'}});echoWord=new Text({text:'',style:{fontFamily:'Georgia, serif',fontSize:42,fontStyle:'italic',fill:0xffffff,align:'center'}});grain:Sprite|null=null;vignette:Sprite|null=null;pair:[number,number]|null;focus=0;signal:()=>Signal=()=>silent;last=0;
 constructor(private host:HTMLElement,private pieces:Piece[],settings:FilmSettings,private tick:(time:number)=>void,private ended:()=>void){this.settings=settings;this.pair=nearestPair(pieces);this.focus=pieces.length?pieces.reduce((i,p,j)=>Math.hypot(p.x-.5,p.y-.5)<Math.hypot(pieces[i].x-.5,pieces[i].y-.5)?j:i,0):0}
 async init(){
  await this.app.init({resizeTo:this.host,backgroundColor:0xf7f1df,antialias:true,resolution:Math.min(devicePixelRatio,1.8),autoDensity:true,preference:'webgl',preserveDrawingBuffer:true});
  if(this.disposed){this.app.destroy(true,{children:true});return}
  this.host.appendChild(this.app.canvas);
  this.app.stage.addChild(this.back,this.world,this.foreground);
  this.world.addChild(this.paperLines,this.traces,this.ribbon);
  const loaded=await Promise.all(this.pieces.map(async piece=>({piece,im:await loadImage(asset(piece.kiti))})));
  if(this.disposed)return;
  for(const {piece,im} of loaded){const images=imageSet(im,im.width,im.height);this.textures.push(images);const layer=new Container(),mesh=new MeshPlane({texture:images.normal,verticesX:9,verticesY:9}),negative=new MeshPlane({texture:images.inverse,verticesX:9,verticesY:9});mesh.pivot.set(images.w/2,images.h/2);negative.pivot.copyFrom(mesh.pivot);
   const echo=new Sprite(images.normal),echo2=new Sprite(images.normal),fx=new Graphics();echo.anchor.set(.5);echo2.anchor.set(.5);layer.addChild(echo2,echo,mesh,negative,fx);this.world.addChild(layer);
   const base=new Float32Array(mesh.geometry.getAttribute('aPosition').buffer.data as Float32Array);this.actors.push({piece,layer,mesh,negative,echo,echo2,images,base,fx})}
  if(this.pieces.some(p=>p.kiti==='eye')){
   const frames=async(name:string)=>{const path=asset('eye').replace('print.png','');const [im,meta]=await Promise.all([loadImage(path+name+'.png'),fetch(path+name+'.json').then(r=>r.json())]);return Object.values(meta.frames).map(f=>{const {x,y,w,h}=(f as {frame:{x:number;y:number;w:number;h:number}}).frame,c=cvs(w,h);c.getContext('2d')!.drawImage(im,x,y,w,h,0,0,w,h);return imageSet(c,w,h)})};
   [this.blink,this.look]=await Promise.all([frames('blink'),frames('look')])
  }
  if(this.disposed)return;
  this.world.addChild(this.particles);this.grain=new Sprite(noiseTexture());this.vignette=new Sprite(vignetteTexture());this.grain.blendMode='multiply';this.app.stage.addChild(this.grain,this.vignette,this.echoWord,this.word);
  this.word.anchor.set(.5);this.echoWord.anchor.set(.5);this.ready=true;this.render();
  this.app.ticker.maxFPS=60;this.app.ticker.add(t=>{if(this.playing){this.time=Math.min(DURATION,this.time+Math.min(t.deltaMS,100)/1000);if(this.time>=DURATION){this.playing=false;this.ended()}if(this.time-this.last>.09||this.time===DURATION){this.last=this.time;this.tick(this.time)}}this.render()})
 }
 play(){if(this.time>=DURATION)this.seek(0);this.playing=true}
 pause(){this.playing=false}
 seek(t:number){this.time=Math.max(0,Math.min(DURATION,t));this.last=this.time;this.tick(this.time);if(this.ready)this.render()}
 update(settings:FilmSettings){this.settings=settings}
 render(){
  if(!this.ready)return;
  const s=this.settings,preset=presets[s.intention],t=this.time,q=shot(t),w=this.app.screen.width,h=this.app.screen.height,scale=Math.min(w,h*.72),sig=s.soundReactive?this.signal():silent,energy=(s.intensity/100)*preset.energy,level=Math.min(1,energy*(.7+sig.bass*.35)),merge=q.fusion*preset.merge*energy;
  const ink=paletteMix(0xf8f2e3,preset.night,q.night),accent=preset.accent,secondary=preset.secondary;
  this.back.clear().rect(0,0,w,h).fill(ink);
  // A soft field of layered light, visible only in the animated portion.
  const haloX=w*(.5+.13*Math.sin(t*.23)),haloY=h*(.52+.1*Math.cos(t*.17));
  for(let i=5;i>=1;i--)this.back.ellipse(haloX,haloY,w*i*.14,h*i*.12).fill({color:q.night>.5?secondary:accent,alpha:q.color*.014+q.climax*.009});
  // The camera is driven by the geometry of the actual composition.
  const focus=this.pieces[this.focus],other=this.pieces[(this.focus+1)%Math.max(1,this.pieces.length)];
  const panA=envelope(t,2,6,9,12),panB=envelope(t,16,20,23,27);
  const z=1+(.60*panA+.44*q.fusion+.36*panB)*energy+sig.bass*.06*q.climax;
  const fx=focus?.x??.5,fy=focus?.y??.5,ox=other?.x??.5,oy=other?.y??.5;
  this.world.pivot.set(w/2,h/2);this.world.position.set(w/2+(w*(.5-fx)*panA+w*(.5-ox)*panB)*.74*energy,h/2+(h*(.5-fy)*panA+h*(.5-oy)*panB)*.56*energy);
  this.world.scale.set(z);this.world.rotation=Math.sin(t*.45)*.045*q.drift*energy;
  const position=(p:Piece)=>({x:w*p.x,y:h*(.10+.80*p.y)});
  const pair=this.pair&&this.pieces.filter(p=>this.pair!.includes(p.id));const midpoint=pair&&pair.length===2?{x:(position(pair[0]).x+position(pair[1]).x)/2,y:(position(pair[0]).y+position(pair[1]).y)/2}:{x:w*.5,y:h*.5};
  const pos=new Map<number,{x:number;y:number}>();
  for(let i=0;i<this.actors.length;i++){
   const a=this.actors[i],p=a.piece,base=position(p),ph=i*1.93,u=t*(.92+energy*.4)+ph,osc=Math.sin(u),osc2=Math.cos(u*.75),active=p.still?0:1,ev=q.drift*level*active;
   let dx=osc*scale*.075*ev,dy=osc2*scale*.07*ev,rot=osc*.15*ev,sz=1+Math.sin(u*.8)*.055*ev;
   if(p.kiti==='stone'){dx*=.1;dy*=.1;rot*=.1}
   if(p.kiti==='boat'){dy+=Math.sin(u*1.9)*scale*.04*ev;rot*=1.6}
   if(p.kiti==='feather'||p.kiti==='butterfly'){dx+=Math.sin(u*.6)*scale*.11*ev;dy-=Math.abs(Math.sin(u*.6))*scale*.15*ev}
   if(p.kiti==='sprout'){sz+=q.climax*.25*ev}
   if(p.kiti==='hourglass'){rot+=Math.sin(u*.35)*Math.PI*.33*ev}
   const joining=pair?.some(x=>x.id===p.id)?merge*.78*active:0;
   let x=mix(base.x+dx,midpoint.x,joining),y=mix(base.y+dy,midpoint.y,joining);
   const spread=q.climax*energy*active*(s.intention==='Libérer'?1.25:.72);x+=(base.x-w/2)*spread*.25;y+=(base.y-h/2)*spread*.17;
   pos.set(p.id,{x,y});
   const im=p.kiti==='eye'&&this.blink.length&&ev>.05?(q.fusion>.35&&this.look.length?this.look[gazeFrame(Math.cos(u)*45,Math.sin(u*.68)*35)]:this.blink[blinkFrame(t*.82)]):a.images;
   if(a.mesh.texture!==im.normal){a.mesh.texture=im.normal;a.negative.texture=im.inverse}
   const unit=scale*.35/Math.max(a.images.w,a.images.h)*p.scale*sz*(1+joining*.25+sig.beat*.08*ev);
   a.layer.position.set(x,y);a.layer.rotation=p.rotation*Math.PI/180+rot;a.layer.scale.set(unit);
   const tint=paletteMix(0xffffff,i%2===0?accent:secondary,q.color*(.2+.65*q.climax)*energy*active);
   a.mesh.alpha=(1-q.night)*(1-joining*.20);a.mesh.tint=tint;a.mesh.blendMode=joining>.1?'multiply':'normal';
   a.negative.alpha=q.night*(.92-joining*.16);a.negative.tint=paletteMix(0xffffff,i%2?secondary:accent,.35+q.climax*.45);a.negative.blendMode='screen';
   warp(a.mesh,a.base,a.images.w,a.images.h,p,t,ev*(.55+q.fusion*.7+sig.mid*.25),joining);warp(a.negative,a.base,a.images.w,a.images.h,p,t,ev*(.55+q.fusion*.7+sig.mid*.25),joining);
   for(const [j,g] of [a.echo,a.echo2].entries()){g.texture=q.night>.5?im.inverse:im.normal;g.blendMode=q.night>.5?'screen':'multiply';g.tint=j?secondary:accent;g.alpha=(q.fusion*.12+q.climax*.11+sig.high*.04)*energy*active/(j+1);g.position.set(-Math.sin(u+.6*j)*a.images.w*.11*(j+1),Math.cos(u+.5*j)*a.images.h*.09*(j+1));g.rotation=-rot*(j+1);g.scale.set(1+.065*(j+1))}
   a.fx.clear();if(p.kiti==='cloud'&&ev>.1){for(let j=0;j<12;j++){const f=(t*.42+j*.083)%1,xx=(seeded(j)-.5)*a.images.w*.85,yy=a.images.h*.25+f*a.images.h*.61;a.fx.moveTo(xx,yy).lineTo(xx-5,yy+12).stroke({color:secondary,width:1.7,alpha:(1-f)*ev*.65})}}
  }
  // Organic bridge (smooth varying width), and hand-drawn paths between moving actors.
  this.ribbon.clear();this.traces.clear();this.paperLines.clear();
  if(pair&&pair.length===2&&merge>.005){const a=pos.get(pair[0].id)!,b=pos.get(pair[1].id)!,dx=b.x-a.x,dy=b.y-a.y,len=Math.max(1,Math.hypot(dx,dy)),nx=-dy/len,ny=dx/len,wide=scale*(.035+.035*Math.sin(t*.9))*merge+len*.05*merge;const mx=(a.x+b.x)/2,my=(a.y+b.y)/2;
    this.ribbon.moveTo(a.x+nx*wide*.35,a.y+ny*wide*.35).bezierCurveTo(mx+nx*wide*2,my+ny*wide*2,mx+nx*wide,my+ny*wide,b.x+nx*wide*.35,b.y+ny*wide*.35).bezierCurveTo(mx-nx*wide,my-ny*wide,mx-nx*wide*2,my-ny*wide*2,a.x-nx*wide*.35,a.y-ny*wide*.35).closePath().fill({color:accent,alpha:.31*merge});
    for(let i=0;i<8;i++){const f=i/7,xx=mix(a.x,b.x,f),yy=mix(a.y,b.y,f)+Math.sin(f*Math.PI*2+t*2)*wide;this.ribbon.circle(xx,yy,wide*.20*(.5+seeded(i))).fill({color:secondary,alpha:merge*.30})}
  }
  const lines=q.fusion*.36+q.climax*.74+(s.intention==='Relier'?q.drift*.32:0);
  for(let i=1;i<this.pieces.length;i++){const a=pos.get(this.pieces[i-1].id)!,b=pos.get(this.pieces[i].id)!,m=(a.x+b.x)/2,n=(a.y+b.y)/2,offset=Math.sin(t*.7+i)*scale*.15;const progress=ramp(t,7+i*.23,12+i*.22);if(progress>0&&lines*energy>.01){for(let j=0;j<2;j++){const endX=mix(a.x,b.x,progress),endY=mix(a.y,b.y,progress);this.traces.moveTo(a.x,a.y).quadraticCurveTo(m+offset*(j+1),n-offset*.8,endX,endY).stroke({color:j?secondary:accent,width:j?1:1.6+sig.mid*2,alpha:lines*energy*(j?.22:.56)})}}}
  // Fine, seeded dust travels along the visual rhythm, not random flashing.
  this.particles.clear();const dust=(q.drift*.18+q.fusion*.38+q.climax*.70)*energy;
  for(let i=0;i<78;i++){const k=seeded(i+77),f=(t*(.035+.075*k)+seeded(i+4))%1,x=w*(seeded(i)*1.12-.06)+Math.sin(t*.7+i)*scale*.035,y=h*(1.15-f*1.25),opacity=Math.sin(Math.PI*f)*dust*(.2+seeded(i+9)*.65);const r=(.55+seeded(i+20)*1.8)*(1+sig.high*.8);this.particles.circle(x,y,r).fill({color:i%3===0?secondary:accent,alpha:opacity})}
  this.foreground.clear();if(q.climax>.01){const progress=q.climax*energy;this.foreground.ellipse(w*.5,h*.48,w*.35,h*.32).stroke({color:accent,width:1,alpha:progress*.11});}
  if(this.grain){this.grain.width=w;this.grain.height=h;this.grain.alpha=.14+q.night*.24;this.grain.tint=0xffffff}
  if(this.vignette){this.vignette.width=w;this.vignette.height=h;this.vignette.alpha=.12+q.night*.38+q.climax*.16}
  const current=wordAt(t,s.words),fs=Math.min(w*.103,60);this.word.text=current.text;this.echoWord.text=current.text;this.word.style.fontSize=fs;this.echoWord.style.fontSize=fs;this.word.style.fill=q.night>.45?0xf9eed5:0x3e382a;this.echoWord.style.fill=accent;this.word.style.wordWrap=true;this.word.style.wordWrapWidth=w*.85;this.echoWord.style.wordWrap=true;this.echoWord.style.wordWrapWidth=w*.85;
  const wy=current.index===1?h*.81:current.index===2?h*.83:h*.20;this.word.position.set(w*.5,wy+(1-current.progress)*18);this.word.alpha=current.alpha;this.word.scale.set(.94+current.progress*.06);this.echoWord.position.set(w*.5+Math.sin(t*1.7)*3,wy+5);this.echoWord.alpha=current.alpha*q.night*.20;
 }
 dispose(){this.disposed=true;this.playing=false;if(this.ready){this.app.destroy(true,{children:true});for(const im of [...this.textures,...this.blink,...this.look]){im.normal.destroy(true);im.inverse.destroy(true)}}}
}
