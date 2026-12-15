import {easingAt} from './engine-v36.mjs';
const clamp=x=>Math.max(0,Math.min(1,x));
export function endpointPair(property,from,to){
 const scalar=v=>{const m=/^([-+]?(?:\d+(?:\.\d*)?|\.\d+))(px|%)?$/.exec(String(v));return m?{n:+m[1],unit:m[2]||''}:null;};
 if(property==='transform'){
  const parse=v=>{if(v==='none')return null;const m=/^(translateX|translateY|scale|scaleX|scaleY)\(([-.\d]+)(px)?\)$/.exec(v);if(m)return {kind:m[1],n:+m[2],unit:m[3]||''};const q=/^translate\(0px,\s*([-.\d]+)px\)$/.exec(v);return q?{kind:'translateY',n:+q[1],unit:'px'}:null;};
  let a=parse(from),b=parse(to);if(!a&&from==='none'&&b)a={...b,n:b.kind.startsWith('scale')?1:0};if(!b&&to==='none'&&a)b={...a,n:a.kind.startsWith('scale')?1:0};
  return a&&b&&a.kind===b.kind&&a.unit===b.unit?{kind:a.kind,unit:a.unit,from:a.n,to:b.n}:null;
 }
 if(!['opacity','width','height','strokeDashoffset','gridTemplateRows'].includes(property))return null;
 const a=scalar(from),b=scalar(to);if(!a||!b||a.unit!==b.unit)return null;
 if(property!=='opacity'&&a.unit!=='px')return null;
 return {kind:property,unit:a.unit,from:a.n,to:b.n};
}
export function sampleTrack(t,ms){
 const p=clamp((ms-t.delay)/t.duration);
 let v=t.from+(t.to-t.from)*easingAt(t.frameEasing,easingAt(t.easing,p));
 if(t.kind==='opacity')v=clamp(v);if(['width','height','gridTemplateRows'].includes(t.kind))v=Math.max(0,v);return v;
}
export function replayState(sequence,time){if(!Number.isFinite(time))throw Error('invalid time');let s=sequence[0];for(const x of sequence){if(x.ms>time)break;s=x;}return s;}
export function createEventMachine(){
 let state='OUTSIDE',last=-Infinity;
 return {dispatch(event,time){if(!Number.isFinite(time)||time<last)throw Error('nonmonotonic event');last=time;
 if(state==='DISPOSED')return state;
 if(event==='dispose')state='DISPOSED';else if(event==='reduce')state='REDUCED';else if(event==='restore')state='OUTSIDE';else if(event==='enter'&&state==='OUTSIDE')state='PLAYING';else if(event==='finish'&&state==='PLAYING')state='SETTLED';else if(event==='leave'&&['PLAYING','SETTLED'].includes(state))state='OUTSIDE';return state;},get state(){return state;}};
}
