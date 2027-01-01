import test from 'node:test';
import assert from 'node:assert/strict';
import {blinkFrame,sleepFrame,gazeFrame,duplicate,initial} from '../src/model.ts';
test('blink frame range and rest',()=>{assert.equal(blinkFrame(0),0);assert.equal(blinkFrame(3.5)>0,true);for(let t=0;t<20;t+=.01)assert.ok(blinkFrame(t)>=0&&blinkFrame(t)<=8)});
test('sleep holds closed eye',()=>{assert.equal(sleepFrame(2),4);assert.equal(sleepFrame(6),0)});
test('look directions',()=>{assert.equal(gazeFrame(0,0),4);assert.equal(gazeFrame(100,-100),2);assert.equal(gazeFrame(-100,100),6)});
test('duplicate is independent and in bounds',()=>{const p=duplicate({...initial,x:.95,y:.95},2);assert.equal(p.id,2);assert.ok(p.x<=.92&&p.y<=.92);assert.equal(initial.id,1)});
