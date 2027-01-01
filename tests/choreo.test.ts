import test from 'node:test';
import assert from 'node:assert/strict';
import {shot,wordAt,nearestPair,presets,clockText} from '../src/choreo.ts';
import {demo,intentions} from '../src/kitModel.ts';
test('seven curated intentions',()=>{for(const i of intentions){assert.ok(presets[i]);assert.equal(presets[i].words.length,3)}});
test('cinematic arc, bounded effects and return to origin',()=>{assert.equal(shot(0).recognize,1);assert.equal(shot(13).fusion,1);assert.equal(shot(21).climax,1);for(let t=0;t<=30;t+=.2){for(const k of ['drift','fusion','night','climax','color','finish'] as const){assert.ok(shot(t)[k]>=0&&shot(t)[k]<=1)}}assert.equal(shot(30).finish,1);assert.equal(shot(30).night,0);assert.equal(clockText(30),'0:30')});
test('words editable, including silence',()=>{assert.equal(wordAt(7,['Hello','','']).text,'Hello');assert.equal(wordAt(15,['Hello','','']).alpha,0);assert.equal(wordAt(0,['Hello','','']).text,'')});
test('nearest pair is deterministic and handles single actors',()=>{const d=demo(0);assert.equal(nearestPair([]),null);assert.equal(nearestPair(d.slice(0,1)),null);assert.deepEqual(nearestPair(d),nearestPair(d));});
