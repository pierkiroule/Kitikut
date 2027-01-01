import React,{useEffect,useRef,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {Scene} from './scene';
import {Actor,Behavior,behaviors,initial,duplicate} from './model';
import './style.css';
const descriptions:Record<Behavior,string>={Blink:'Clignement naturel',Look:'Suit votre geste',Cry:'Une larme s’écoule',Love:'Une pupille en cœur',Sleep:'Ferme puis rouvre l’œil'};
const marks:Record<Behavior,string>={Blink:'◉',Look:'↔',Cry:'♢',Love:'♥',Sleep:'☾'};
const asset=import.meta.env.BASE_URL+'kiti/eye-001/';
function Lab(){
 const [actors,setActors]=useState<Actor[]>([{...initial}]),[selected,setSelected]=useState(1),[running,setRunning]=useState(true),[status,setStatus]=useState('Chargement du fragment…');
 const host=useRef<HTMLDivElement>(null),scene=useRef<Scene|null>(null),next=useRef(2);
 const actor=actors.find(a=>a.id===selected)||actors[0];
 const change=(patch:Partial<Actor>)=>setActors(old=>old.map(a=>a.id===selected?{...a,...patch}:a));
 useEffect(()=>{const s=new Scene(host.current!,setSelected,(id,x,y)=>setActors(old=>old.map(a=>a.id===id?{...a,x,y}:a)));scene.current=s;s.init().then(()=>{if(!s.disposed)setStatus('Prêt')}).catch(e=>{console.error(e);setStatus('Rendu indisponible : vérifiez WebGL.')});return()=>s.dispose()},[]);
 useEffect(()=>scene.current?.sync(actors,selected,running),[actors,selected,running]);
 const choose=(behavior:Behavior)=>{change({behavior,restart:scene.current?.time||0});setRunning(true)};
 const add=()=>{if(actors.length>=12)return;const id=next.current++;setActors(a=>[...a,duplicate(actor,id)]);setSelected(id)};
 const remove=()=>{if(actors.length<2)return;const left=actors.filter(a=>a.id!==selected);setActors(left);setSelected(left[left.length-1].id)};
 const front=()=>setActors(a=>[...a.filter(x=>x.id!==selected),actor]);
 const back=()=>setActors(a=>[actor,...a.filter(x=>x.id!==selected)]);
 const reset=()=>{setActors([{...initial,restart:scene.current?.time||0}]);setSelected(1);setRunning(true)};
 return <main className="lab"><header><a className="brand" href="./" aria-label="KitiKut Lab">kiti<span>Kut</span><em>•°</em></a><span className="labtag">LAB / 01</span><span className="live"><i/> {status}</span></header>
 <section className="intro"><div><p className="eyebrow">LE FRAGMENT VIVANT</p><h1>Un œil.<br/><em>Cinq vies.</em></h1></div><p>Manipulez le fragment puis explorez ses comportements. Chaque œil conserve sa propre animation.</p></section>
 <div className="workspace"><section className="stage-panel"><div className="stage-bar"><span>Composition</span><span>{actors.length} fragment{actors.length>1?'s':''}</span><button onClick={()=>setRunning(v=>!v)}>{running?'Ⅱ Pause':'▶ Reprendre'}</button></div><div className="stage" ref={host} aria-label="Scène tactile de collage"/><div className="stage-bottom"><span>Glissez un œil pour le déplacer</span><button onClick={reset}>Réinitialiser</button></div></section>
 <aside className="controls"><div className="selected"><img src={asset+'print.png'} alt="Œil réaliste noir et blanc"/><div><h2>Œil {String(actor.id).padStart(2,'0')}</h2><p>Fragment Kiti · {actor.behavior}</p></div></div><h3>Comportement</h3><div className="behaviors">{behaviors.map(b=><button key={b} aria-pressed={actor.behavior===b} className={actor.behavior===b?'active':''} onClick={()=>choose(b)}><span className="mark">{marks[b]}</span><span><b>{b}</b><small>{descriptions[b]}</small></span></button>)}</div><h3>Transformer</h3><label>Échelle <output>{Math.round(actor.scale*100)} %</output><input aria-label="Échelle" type="range" min=".25" max="1.8" step=".05" value={actor.scale} onChange={e=>change({scale:+e.target.value})}/></label><label>Rotation <output>{actor.rotation}°</output><input aria-label="Rotation" type="range" min="-180" max="180" value={actor.rotation} onChange={e=>change({rotation:+e.target.value})}/></label><div className="action-row"><button onClick={front}>↑ Avant</button><button onClick={back}>↓ Arrière</button></div><div className="action-row"><button className="primary" onClick={add} disabled={actors.length>=12}>+ Dupliquer</button><button onClick={remove} disabled={actors.length===1}>Supprimer</button></div><div className="layer-list" aria-label="Fragments">{actors.map(a=><button key={a.id} aria-pressed={selected===a.id} onClick={()=>setSelected(a.id)}>{String(a.id).padStart(2,'0')} · {a.behavior}</button>)}</div></aside></div>
 <footer><span>KitiKut Lab · Prototype 01</span><a href={asset+'kiti.json'} target="_blank" rel="noreferrer">Métadonnées KitiPack ↗</a><a href={asset+'print.png'} download="kiti-eye-001.png">Fragment PNG ↓</a></footer></main>
}
createRoot(document.getElementById('root')!).render(<Lab/>);
if(import.meta.env.PROD&&'serviceWorker'in navigator)navigator.serviceWorker.register(new URL('./sw.js',location.href)).catch(console.error);
