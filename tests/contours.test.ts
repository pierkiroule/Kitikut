import test from 'node:test';
import assert from 'node:assert/strict';
import {contourMap,contourMood,edgeGrain,filmPatina,contourGrainLimit} from '../src/contourModel.ts';
const w=60,h=60,alpha=new Uint8Array(w*h);
for(let y=18;y<42;y++)for(let x=19;x<41;x++)alpha[y*w+x]=255;
test('halo and dissolution are tied to the actual silhouette, including outward normals',()=>{
 const {wash,rim,points}=contourMap(alpha,w,h);
 assert.ok(points.length>60);assert.ok(wash[30*w+17]>wash[30*w+4]);
 assert.equal(wash[30*w+30],0);assert.equal(rim[30*w+30],0);
 assert.ok(rim[30*w+19]>0);
 const left=points.find(p=>p.x===19&&p.y===30)!;
 assert.ok(left&&left.nx<-.7);assert.ok(Math.abs(left.ny)<.1);
 assert.ok(points.every(p=>Number.isFinite(p.nx)&&Number.isFinite(p.ny)));
});
test('transparent images produce no contour and invalid masks are rejected',()=>{
 const blank=contourMap(new Uint8Array(25),5,5);
 assert.equal(blank.points.length,0);assert.ok(blank.wash.every(v=>v===0));assert.throws(()=>contourMap(new Uint8Array(10),5,5));
});
test('contour effects respect still actors and are shaped by intentions',()=>{
 const act={mode:'Grandir' as const,power:.8,elapsed:4};
 const base=contourMood(15,act,'Transformer',.8,.7,.5,.1,2);
 const calm=contourMood(15,act,'Apaiser',.8,.7,.5,.1,2);
 assert.ok(base.dissolve>calm.dissolve);
 const stopped=contourMood(15,{...act,mode:'Immobile'},'Transformer',.8,.7,.5,.1,2);
 assert.equal(stopped.halo,0);assert.equal(stopped.rim,0);assert.equal(stopped.dissolve,0);
 const g=edgeGrain({x:10,y:15,nx:-1,ny:0},15,4,2,1,1);
 assert.equal(g.x<10,true);assert.ok(g.alpha>=0&&g.alpha<=1);assert.deepEqual(g,edgeGrain({x:10,y:15,nx:-1,ny:0},15,4,2,1,1));
});
test('patina is bounded, deterministic, and does not drift or scratch at zero intensity',()=>{
 for(let t=0;t<=30;t+=.25){const p=filmPatina(t,1,1);assert.ok(p.veil<=.03&&p.scratch<=.18&&p.vignette<=.54);assert.deepEqual(p,filmPatina(t,1,1))}
 const idle=filmPatina(6,0,0);assert.equal(idle.scratch,0);assert.equal(idle.veil,0);assert.equal(Math.abs(idle.driftX),0);assert.equal(Math.abs(idle.driftY),0);
});

test('restrained optical treatment has a shared edge budget and a low halo ceiling',()=>{
 for(const count of [1,5,12,30]){assert.ok(contourGrainLimit(count,false)*count<=36);assert.ok(contourGrainLimit(count,true)*count<=24)}
 const mood=contourMood(18,{mode:'Grandir',power:1,elapsed:4},'Transformer',1,1,1,1,2);assert.ok(mood.halo<=.32&&mood.rim<=.42&&mood.dissolve<=.65);
});
