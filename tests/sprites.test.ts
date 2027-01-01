import test from 'node:test';
import assert from 'node:assert/strict';
import {repertoire,relations,performance,localPose,sproutFrame} from '../src/sprites.ts';
import {demo,kit,intentions,makePiece} from '../src/kitModel.ts';
test('every fragment has multiple modes and every intention selects a valid mode',()=>{for(const k of kit){assert.ok(repertoire[k.id].length>=3);const p=makePiece(1,k.id,0);for(const i of intentions)for(const t of [5,14,24]){const a=performance(p,t,i,[]);assert.ok((repertoire[k.id] as readonly string[]).includes(a.mode));assert.ok(a.power>=0&&a.power<=1)}}});
test('rain elicits growth on existing plant and eye targets cloud',()=>{const p=demo(10),cloud=p.find(x=>x.kiti==='cloud')!,sprout=p.find(x=>x.kiti==='sprout')!,eye=p.find(x=>x.kiti==='eye')!,r=relations(p,'Habiter');assert.ok(r.find(x=>x.from===cloud.id&&x.to===sprout.id&&x.kind==='rain'));assert.equal(performance(cloud,13,'Habiter',r).mode,'Pleuvoir');assert.equal(performance(sprout,14,'Habiter',r).mode,'Grandir');assert.equal(performance(sprout,17,'Habiter',r).mode,'Éclore');assert.equal(performance(eye,7,'Habiter',r).target,cloud.id)});
test('manual override and frozen pose disable adaptive interaction',()=>{const p=demo(10),cloud=p[0],r=relations(p,'Habiter',{[cloud.id]:'Immobile'});assert.ok(!r.some(x=>x.from===cloud.id));assert.equal(performance(cloud,14,'Habiter',r,{[cloud.id]:'Immobile'}).power,0);assert.equal(performance(cloud,14,'Habiter',r,{[cloud.id]:'Respirer'}).mode,'Respirer');for(const t of [0,30]){const a=performance(cloud,t,'Habiter',r);assert.deepEqual(localPose(cloud.kiti,a,t),{sx:1,sy:1,rotation:0,shiftY:0,glow:0})}});
test('pousse atlas frames are bounded, progressive, and static at rest',()=>{for(const mode of ['Grandir','Éclore'] as const){const first=sproutFrame({mode,power:1,elapsed:0})!,last=sproutFrame({mode,power:1,elapsed:9})!;assert.ok(first>=0&&last<=15&&last>first);assert.equal(sproutFrame({mode,power:0,elapsed:5}),null)}});

import {photoIds,photoFrame,validPhotoMeta} from '../src/photoAtlases.ts';
test('photographic loops cover ten fragments and keep deterministic bounded frame indices',()=>{
 assert.equal(photoIds.length,10);
 for(const id of photoIds)for(const mode of repertoire[id])for(const elapsed of [0,.14,1.3,25]){
  const act={mode,power:1,elapsed};const i=photoFrame(id,act,9,140)!;
  assert.ok(Number.isInteger(i)&&i>=0&&i<9);
  assert.equal(photoFrame(id,{...act,power:0},9,140),null);
 }
 assert.equal(photoFrame('hourglass',{mode:'Suspendre',power:1,elapsed:9},9,140),0);
 assert.equal(photoFrame('door',{mode:'Se refermer',power:1,elapsed:.14},9,140),8);
});
test('photo atlas metadata validates geometry and safe local paths',()=>{
 const m={file:'cloud.webp',gif:'cloud.gif',cols:3,rows:3,count:9,width:320,height:320,bounds:[10,20,300,280] as [number,number,number,number],frameMs:140};
 assert.ok(validPhotoMeta(m));assert.ok(!validPhotoMeta({...m,count:10}));assert.ok(!validPhotoMeta({...m,file:'../bad.webp'}));assert.ok(!validPhotoMeta({...m,bounds:[20,20,320,280]}));
});
