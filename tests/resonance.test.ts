import test from 'node:test';
import assert from 'node:assert/strict';
import {planEmergences,emergenceAt,placeEmergence,RESONANCE_OPACITY} from '../src/resonanceModel.ts';
import {motifs,doodlePaths} from '../src/resonanceArt.ts';
import {readFileSync} from 'node:fs';
import {kit,makePiece,demo,intentions} from '../src/kitModel.ts';
import {focalOrder} from '../src/dream.ts';
test('every one of the twelve families receives licensed SVG motifs; a composition schedules only one at a time',()=>{
 const all=kit.map((k,i)=>makePiece(i+1,k.id,i));
 for(const p of all)for(const intention of intentions){
   const plan=planEmergences([p],[p],intention);assert.ok(plan.length>=1);
   assert.ok(plan.every(e=>e.anchor===p.id&&motifs[e.id].parts.length>0));
 }
 const pieces=demo(1),order=focalOrder(pieces),plan=planEmergences(pieces,order,'Transformer');
 assert.ok(plan.some(e=>e.id==='flyingFish'));assert.equal(new Set(plan.map(e=>e.id)).size,plan.length);
 for(let i=1;i<plan.length;i++)assert.ok(plan[i-1].end<plan[i].start);
 assert.deepEqual(plan,planEmergences(pieces,order,'Transformer'));
 assert.notDeepEqual(plan,planEmergences(pieces,order,'Apaiser'));
});
test('opacity is full during drawing; user stillness is respected',()=>{
 const pieces=demo(1),plan=planEmergences(pieces,focalOrder(pieces),'Habiter');
 for(let t=0;t<=30;t+=.1){const s=emergenceAt(plan,t,1);if(s){assert.ok(s.alpha<=RESONANCE_OPACITY);assert.ok(s.reveal>=0&&s.reveal<=1)}}
 assert.equal(emergenceAt(plan,0,1),null);assert.equal(emergenceAt(plan,5,.25)?.alpha,1);assert.ok(emergenceAt(plan,5,.25)!.reveal<1);assert.equal(emergenceAt(plan,30,1),null);assert.equal(emergenceAt(plan,5,0),null);
 assert.deepEqual(planEmergences(pieces.map(p=>({...p,still:true})),pieces,'Habiter'),[]);
 assert.ok(planEmergences(pieces,pieces,'Habiter',{[pieces[0].id]:'Immobile'}).every(e=>e.anchor!==pieces[0].id&&e.partner!==pieces[0].id));
});
test('motifs are sized and placed within the viewport and avoid active words',()=>{
 const e=planEmergences(demo(1),demo(1),'Explorer')[0],a={id:e.anchor,x:150,y:240,rx:75,ry:55};
 const p=placeEmergence(e,a,[a],360,640,.5,128)!;assert.ok(p.x>0&&p.x<360&&p.y>0&&p.y<640);assert.ok(p.size<=360*.30);assert.ok(p.crowd<=1);
 assert.equal(placeEmergence(e,{...a,x:-300},[],360,640,.5,null),null);
});

test('anchored motifs attach to the relevant side of their photographic host',()=>{
 const base={id:'sailWings' as const,anchor:1,side:1 as const,start:3,end:10},a={id:1,x:180,y:300,rx:75,ry:55};
 const sail=placeEmergence(base,a,[a],360,640,.5,null)!;assert.ok(Math.abs(sail.x-a.x)<25&&sail.y<a.y);
 const roots=placeEmergence({...base,id:'rootLeaves'},a,[a],360,640,.5,null)!;assert.ok(roots.y>a.y+a.ry);
});

test('all paths are verbatim licensed SVG paths, and no watercolor data is present',()=>{
 for(const id of Object.keys(doodlePaths) as (keyof typeof doodlePaths)[]){
   const source=readFileSync(new URL('../src/vendor/oreo/'+id+'.svg',import.meta.url),'utf8');
   for(const path of doodlePaths[id])assert.ok(source.includes('d="'+path+'"'));
 }
 for(const motif of Object.values(motifs))for(const p of motif.parts)assert.ok(doodlePaths[p.icon].length>0);
});
