import test from 'node:test';
import assert from 'node:assert/strict';
import {kit,makePiece,demo,intentions,initialSettings} from '../src/kitModel.ts';
test('twelve unique fragments and seven intentions',()=>{assert.equal(kit.length,12);assert.equal(new Set(kit.map(p=>p.id)).size,12);assert.equal(intentions.length,7);assert.ok(intentions.includes(initialSettings.intention))});
test('demo follows the five fragment limit',()=>{const d=demo(10);assert.equal(d.length,5);assert.equal(new Set(d.map(p=>p.id)).size,5);for(const p of d){assert.ok(p.x>0&&p.x<1&&p.y>0&&p.y<1);assert.deepEqual(p.strokes,[])}});
test('pieces start static and uncolored',()=>{const a=makePiece(1,'eye',0);assert.equal(a.rotation,0);assert.equal(a.scale,1);assert.deepEqual(a.strokes,[])});
