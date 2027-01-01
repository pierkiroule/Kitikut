export type Signal={bass:number;mid:number;high:number;beat:number};
export class AudioTrack{
 audio=new Audio();context:AudioContext|null=null;analyser:AnalyserNode|null=null;destination:MediaStreamAudioDestinationNode|null=null;source:MediaElementAudioSourceNode|null=null;gain:GainNode|null=null;url='';data=new Uint8Array(0);bass=0;beat=0;
 async load(file:File){this.audio.pause();if(this.url)URL.revokeObjectURL(this.url);this.url=URL.createObjectURL(file);this.audio.src=this.url;this.audio.preload='auto';this.bass=0;this.beat=0;await new Promise<void>((res,rej)=>{const done=()=>{cleanup();res()},fail=()=>{cleanup();rej(Error('Format audio non reconnu'))},cleanup=()=>{this.audio.removeEventListener('loadedmetadata',done);this.audio.removeEventListener('error',fail)};this.audio.addEventListener('loadedmetadata',done);this.audio.addEventListener('error',fail);this.audio.load()})}
 async prepare(){if(!this.url)return;if(!this.context){this.context=new AudioContext();this.source=this.context.createMediaElementSource(this.audio);this.analyser=this.context.createAnalyser();this.analyser.fftSize=512;this.analyser.smoothingTimeConstant=.72;this.gain=this.context.createGain();this.gain.gain.value=.8;this.destination=this.context.createMediaStreamDestination();this.source.connect(this.analyser);this.analyser.connect(this.gain);this.gain.connect(this.context.destination);this.gain.connect(this.destination);this.data=new Uint8Array(this.analyser.frequencyBinCount)}await this.context.resume()}
 async play(t:number){if(!this.url)return;await this.prepare();this.seek(t);if(t<this.audio.duration)await this.audio.play()}
 seek(t:number){if(this.url&&Number.isFinite(this.audio.duration))this.audio.currentTime=Math.max(0,Math.min(t,this.audio.duration));this.fade(t)}
 fade(t:number){if(this.gain)this.gain.gain.value=.8*Math.max(0,Math.min(1,(30-t)/2))}
 pause(){this.audio.pause()}
 signal():Signal{if(!this.analyser||this.audio.paused||this.audio.ended)return {bass:0,mid:0,high:0,beat:0};this.analyser.getByteFrequencyData(this.data);const avg=(a:number,b:number)=>{let sum=0;for(let i=a;i<b;i++)sum+=this.data[i]||0;return sum/(Math.max(1,b-a)*255)};const bass=avg(1,7),mid=avg(7,40),high=avg(40,128);this.beat=Math.max(this.beat*.87,Math.max(0,bass-this.bass)*2.8);this.bass=this.bass*.75+bass*.25;return {bass,mid,high,beat:Math.min(1,this.beat)}}
 clear(){this.pause();this.audio.removeAttribute('src');this.audio.load();if(this.url)URL.revokeObjectURL(this.url);this.url=''}
 dispose(){this.clear();this.context?.close().catch(()=>{})}
}
