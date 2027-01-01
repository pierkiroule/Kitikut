import React,{useEffect,useRef,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {KitScene} from './kitScene';
import {asset,kit,Piece,KitiId,initialSettings,makePiece,demo} from './kitModel';
import {FilmView} from './FilmView';
import './style.css';
import {Home,PrintKit} from './PrintKit';
const emptyPaint:never[]=[];
function Composer({pieces,setPieces,selected,setSelected,add,remove,onReveal}:{pieces:Piece[];setPieces:React.Dispatch<React.SetStateAction<Piece[]>>;selected:number|null;setSelected:(v:number|null)=>void;add:(kiti:KitiId)=>void;remove:()=>void;onReveal:()=>void}){
 const [status,setStatus]=useState('Chargement…'),host=useRef<HTMLDivElement>(null),scene=useRef<KitScene|null>(null),actor=pieces.find(p=>p.id===selected);
 function patch(change:Partial<Piece>){setPieces(old=>old.map(p=>p.id===selected?{...p,...change}:p))}
 useEffect(()=>{const s=new KitScene(host.current!,setSelected,(id,x,y)=>setPieces(old=>old.map(p=>p.id===id?{...p,x,y}:p)),()=>{},()=>{});scene.current=s;s.init().then(()=>{if(!s.disposed)setStatus('Prêt')}).catch(e=>{console.error(e);setStatus('Rendu indisponible : vérifiez WebGL.')});return()=>s.dispose()},[]);
 useEffect(()=>scene.current?.sync({step:'compose',pieces,selected,settings:initialSettings,running:false,paper:emptyPaint,color:'#000000',width:0}),[pieces,selected]);
 return <div className="workspace"><section className="stage-panel"><div className="stage-bar"><span>Composition</span><span>{pieces.length}/12 fragments · {status}</span></div><div className="sheet-wrap"><div className="stage" ref={host} aria-label="Scène tactile de collage"/>{!pieces.length&&<div className="empty"><b>Et si l’incertitude était un paysage ?</b><span>Choisis un fragment pour commencer.</span></div>}</div><div className="stage-bottom"><span>Dispose librement les fragments sur la feuille.</span></div></section>
 <aside className="controls"><h2>Les fragments</h2><p className="muted">Reconstituez votre collage physique avec les 12 Kitis.</p><div className="library">{kit.map(k=><button key={k.id} disabled={pieces.length>=12||pieces.some(p=>p.kiti===k.id)} onClick={()=>add(k.id)} title={k.name}><img src={asset(k.id)} alt=""/><span>{k.name}</span></button>)}</div>
 {actor&&<div className="transform"><h3>{kit.find(k=>k.id===actor.kiti)?.name}</h3><label>Échelle <output>{Math.round(actor.scale*100)} %</output><input aria-label="Échelle" type="range" min=".25" max="2.5" step=".05" value={actor.scale} onChange={e=>patch({scale:+e.target.value})}/></label><label>Rotation <output>{actor.rotation}°</output><input aria-label="Rotation" type="range" min="-180" max="180" value={actor.rotation} onChange={e=>patch({rotation:+e.target.value})}/></label><div className="action-row"><button onClick={()=>setPieces(old=>[...old.filter(x=>x.id!==actor.id),actor])}>↑ Avant</button><button onClick={()=>setPieces(old=>[actor,...old.filter(x=>x.id!==actor.id)])}>↓ Arrière</button><button onClick={remove}>Retirer</button></div><div className="layer-list">{pieces.map(p=><button key={p.id} aria-pressed={p.id===selected} onClick={()=>setSelected(p.id)}>{kit.find(k=>k.id===p.kiti)?.name}</button>)}</div></div>}
 <button className="primary full" disabled={!pieces.length} onClick={onReveal}>Révéler mon collage →</button></aside></div>
}
function Lab(){
 const [step,setStep]=useState<'home'|'print'|'compose'|'reveal'>('home'),[pieces,setPieces]=useState<Piece[]>([]),[selected,setSelected]=useState<number|null>(null),next=useRef(1);
 function add(kiti:KitiId){if(pieces.length>=12||pieces.some(p=>p.kiti===kiti))return;const id=next.current++;setPieces(old=>[...old,makePiece(id,kiti,old.length)]);setSelected(id)}
 function reset(){setPieces([]);setSelected(null);setStep('compose')}
 function example(){const d=demo(next.current);next.current+=d.length;setPieces(d);setSelected(d[0].id);setStep('compose')}
 function remove(){const left=pieces.filter(p=>p.id!==selected);setPieces(left);setSelected(left.at(-1)?.id??null)}
 if(step==='home')return <main className="lab"><Home print={()=>setStep('print')} reveal={()=>setStep('compose')}/></main>;
 if(step==='print')return <main className="lab"><PrintKit back={()=>setStep('home')}/></main>;
 return <main className="lab"><header><a className="brand" href="./" aria-label="KitiKut Lab">kiti<span>Kut</span><em>•°</em></a><span className="labtag">KIT 01</span><button onClick={()=>setStep('home')}>Accueil</button></header>
 <section className="intro"><div><h1>Habiter <em>l’incertain.</em></h1><p>Le cinéma poïétique</p></div><div className="intro-actions"><button onClick={example}>Essayer un exemple</button><button onClick={reset}>Nouveau</button></div></section>
 <nav className="steps" aria-label="Étapes"><button className={step==='compose'?'current':''} aria-current={step==='compose'?'step':undefined} onClick={()=>setStep('compose')}>Capture simulée</button><button className={step==='reveal'?'current':''} aria-current={step==='reveal'?'step':undefined} disabled={!pieces.length} onClick={()=>setStep('reveal')}>Révéler · 30 s</button></nav>
 {step==='compose'?<Composer pieces={pieces} setPieces={setPieces} selected={selected} setSelected={setSelected} add={add} remove={remove} onReveal={()=>setStep('reveal')}/>:<FilmView pieces={pieces} onBack={()=>setStep('compose')}/>}
 <footer><span>Kitikut · Reconnaissance simulée · Aucun envoi de données</span><span>Composition et cinéma poïétique.</span></footer></main>
}
createRoot(document.getElementById('root')!).render(<Lab/>);
if(import.meta.env.PROD&&'serviceWorker'in navigator)navigator.serviceWorker.register(new URL('./sw.js',location.href)).catch(console.error);
