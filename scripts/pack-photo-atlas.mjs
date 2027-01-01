// Usage: node scripts/pack-photo-atlas.mjs fragment path/to/generated.gif
// Requires ImageMagick 7. Uses one fixed grid and keeps alpha and registration.
import {spawnSync} from 'node:child_process';
import {mkdtempSync,readFileSync,writeFileSync,mkdirSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
const [id,source]=process.argv.slice(2);
const ids=['compass','cloud','door','thread','boat','butterfly','hand','stone','feather','hourglass'];
if(!ids.includes(id)||!source)throw Error('Usage: fragment source.gif');
const out='public/kiti/uncertainty/animations',tmp=mkdtempSync(join(tmpdir(),'kiti-'));
function magick(...args){const r=spawnSync('magick',args,{encoding:'utf8'});if(r.status!==0)throw Error(r.stderr||'ImageMagick failed');return r.stdout.trim()}
try{
 mkdirSync(out,{recursive:true});
 const delays=magick('identify','-format','%T\n',source).split(/\s+/).map(Number);
 const count=delays.length,cols=Math.ceil(Math.sqrt(count)),rows=Math.ceil(count/cols),width=320,height=320;
 if(count<2||count>16)throw Error('Expected 2–16 frames');
 const frameMs=Math.max(20,Math.round(delays.reduce((a,b)=>a+b,0)/count)*10);
 magick(source,'-coalesce','-resize',width+'x'+height,'-background','none','-gravity','center','-extent',width+'x'+height,'+repage',join(tmp,'frame-%02d.png'));
 const frames=Array.from({length:count},(_,i)=>join(tmp,'frame-'+String(i).padStart(2,'0')+'.png'));
 const boundsStr=magick(frames[0],'-alpha','extract','-threshold','10%','-format','%@','info:');
 const match=boundsStr.match(/^(\d+)x(\d+)\+(\d+)\+(\d+)$/);
 if(!match)throw Error('Cannot determine alpha bounds: '+boundsStr);
 const [,bw,bh,x,y]=match.map(Number);
 for(const frame of frames){const alpha=Number(magick(frame,'-alpha','extract','-format','%[fx:mean]','info:'));if(alpha<=.005||alpha>=.98)throw Error('Invalid transparency '+frame+' '+alpha)}
 const file=id+'.webp',gif=id+'.gif';
 magick('montage',...frames,'-tile',cols+'x'+rows,'-geometry',width+'x'+height+'+0+0','-background','none','-alpha','on','-quality','83',join(out,file));
 // Standalone animated GIF remains available; deterministic WebP atlas powers playback.
 magick(source,'-coalesce','-resize',width+'x'+height,'-background','none','-gravity','center','-extent',width+'x'+height,'+repage','-colors','128','-layers','Optimize','-loop','0',join(out,gif));
 let manifest={};try{manifest=JSON.parse(readFileSync(join(out,'manifest.json'),'utf8'))}catch{}
 manifest[id]={file,gif,cols,rows,count,width,height,bounds:[x,y,bw,bh],frameMs};
 writeFileSync(join(out,'manifest.json'),JSON.stringify(Object.fromEntries(ids.filter(k=>manifest[k]).map(k=>[k,manifest[k]])),null,2)+'\n');
 console.log(id,JSON.stringify(manifest[id]));
}finally{rmSync(tmp,{recursive:true,force:true})}
