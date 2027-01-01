import test from 'node:test';
import assert from 'node:assert/strict';
import {sampleParticles,particleBudget,activeLinks,type Field,type ParticlePoint,type ParticleSink} from '../src/particleField.ts';
const actors:ParticlePoint[]=[
 {id:1,kiti:'cloud',x:160,y:120,radius:55,act:{mode:'Pleuvoir',power:.8,elapsed:4}},
 {id:2,kiti:'sprout',x:210,y:430,radius:46,act:{mode:'Grandir',power:.8,elapsed:4}},
 {id:3,kiti:'butterfly',x:270,y:240,radius:45,act:{mode:'Battre des ailes',power:.8,elapsed:4}},
];
const links=activeLinks(actors,[{from:1,to:2,kind:'rain',start:9,end:20}],[1,2,3],14,.8);
const base:Field={time:14,width:390,height:700,budget:particleBudget(390,700),energy:.8,atmos:.8,climax:.8,fusion:.8,transition:.3,intention:'Habiter',actors,links,focal:{x:190,y:280},signal:{bass:0,mid:0,high:0,beat:0}};
function collect(f:Field){const points:Parameters<ParticleSink>[]=[];sampleParticles(f,(...p)=>points.push(p));return points}
test('particle budget is bounded, device-scaled and produces an airy field',()=>{
 assert.ok(particleBudget(390,700,true)<particleBudget(390,700));
 assert.ok(particleBudget(900,900)>particleBudget(390,700));
 assert.ok(particleBudget(900,900)<=144);
 for(const budget of [0,20,320,480,720]){
  const pts=collect({...base,budget});
  assert.ok(pts.length<=budget);
  if(budget>=320)assert.ok(pts.length>budget*.3);
  for(const [layer,shape,color,x,y,size,stretch,rotation,alpha] of pts){assert.ok([0,1].includes(layer));assert.ok(shape>=0&&shape<=3);assert.ok(color>=0&&color<=2);assert.ok([x,y,size,stretch,rotation,alpha].every(Number.isFinite));assert.ok(size>0&&alpha>0&&alpha<=.36)}
 }
});
test('scrubbing is deterministic; cinematic envelopes and zero intensity are respected',()=>{
 assert.deepEqual(collect(base),collect(base));
 assert.notDeepEqual(collect(base),collect({...base,time:15}));
 assert.deepEqual(collect({...base,energy:0}),[]);
 assert.deepEqual(collect({...base,atmos:0}),[]);
 assert.notDeepEqual(collect({...base,intention:'Apaiser'}),collect({...base,intention:'Libérer'}));
});
test('semantic links, depth and multiple particle shapes remain present',()=>{
 assert.ok(links.some(l=>l.kind==='rain'));
 const pts=collect(base);assert.equal(new Set(pts.map(p=>p[0])).size,2);assert.ok(new Set(pts.map(p=>p[1])).size>=3);
 assert.notDeepEqual(pts,collect({...base,links:[]}));
 assert.notDeepEqual(pts,collect({...base,signal:{bass:.8,mid:.4,high:.7,beat:.9}}));
 assert.ok(collect({...base,actors:[],links:[]}).length>0);
});
