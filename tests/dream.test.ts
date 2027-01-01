import test from 'node:test';
import assert from 'node:assert/strict';
import {dreamPalettes,autoPalette,placement,focalOrder,camera,pigment,detailMask,sheet} from '../src/dream.ts';
import {demo,intentions,kit} from '../src/kitModel.ts';
test('composition has constant A4 geometry and unchanged actor poses',()=>{const p=demo(0),r=sheet(360,640);assert.ok(Math.abs(r.width/r.height-210/297)<.00001);const baseline=p.map(x=>placement(x,360,640,384,256));for(let t=0;t<=30;t++){camera(t,focalOrder(p),360,640,1);assert.deepEqual(p.map(x=>placement(x,360,640,384,256)),baseline)}});
test('camera visits details but returns to framing, no motion at zero intensity',()=>{const d=focalOrder(demo(0));assert.equal(d[0].kiti,'eye');assert.equal(camera(7,d,360,640,1).zoom,2.55);for(const t of [0,30]){const c=camera(t,d,360,640,1);assert.equal(c.zoom,1);assert.equal(c.x,180);assert.equal(c.y,320)}assert.equal(camera(15,d,360,640,0,1).zoom,1)});
test('localized pigment and five palettes',()=>{assert.equal(Object.keys(dreamPalettes).length,5);for(const i of intentions)assert.ok(dreamPalettes[autoPalette[i]]);for(const k of kit){assert.ok(detailMask(k.id,0,0)<.15);assert.ok(detailMask(k.id,.5,.5)>=0)}assert.equal(pigment(0,0,5),0);assert.equal(pigment(10,4,5),0);assert.equal(pigment(30,0,5),0)});
