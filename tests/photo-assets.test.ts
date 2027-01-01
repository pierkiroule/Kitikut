import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,statSync} from 'node:fs';
import {photoIds,validPhotoMeta,type PhotoManifest} from '../src/photoAtlases.ts';
const root=new URL('../public/kiti/uncertainty/animations/',import.meta.url);
test('all ten photographic loops ship standalone GIFs and correctly sized WebP atlases',()=>{
 const manifest:PhotoManifest=JSON.parse(readFileSync(new URL('manifest.json',root),'utf8'));
 assert.deepEqual(Object.keys(manifest).sort(),[...photoIds].sort());
 for(const id of photoIds){
  const m=manifest[id]!;
  assert.ok(validPhotoMeta(m),id);
  const gif=readFileSync(new URL(m.gif,root)),webp=readFileSync(new URL(m.file,root));
  assert.equal(gif.subarray(0,3).toString(),'GIF');
  assert.equal(webp.subarray(0,4).toString(),'RIFF');
  assert.equal(webp.subarray(8,12).toString(),'WEBP');
  assert.equal(webp.subarray(12,16).toString(),'VP8X');
  assert.ok(webp[20]&0x10,id+' WebP has no alpha channel');
  assert.equal(webp.readUIntLE(24,3)+1,m.width*m.cols);
  assert.equal(webp.readUIntLE(27,3)+1,m.height*m.rows);
  assert.equal(gif.readUInt16LE(6),m.width);
  assert.equal(gif.readUInt16LE(8),m.height);
  assert.ok(webp.length<gif.length,id+' atlas is larger than its GIF');
  assert.ok(statSync(new URL(m.file,root)).size<350_000,id+' mobile texture budget exceeded');
 }
});
