// Independent sampled replay. Not the original state machine.
const clamp=x=>Math.max(0,Math.min(1,x));
export function easingAt(easing,x){
 x=clamp(x);if(easing==='linear')return x;
 if(easing.startsWith('linear('))return sampledLinearAt(easing,x);
 const m=/^cubic-bezier\(\s*([-.\d]+),\s*([-.\d]+),\s*([-.\d]+),\s*([-.\d]+)\s*\)$/.exec(easing);
 if(!m)throw new Error('Unsupported easing: '+easing);
 const [a,b,c,d]=m.slice(1).map(Number);
 const bez=(t,p,q)=>3*(1-t)**2*t*p+3*(1-t)*t*t*q+t**3;
 let lo=0,hi=1;for(let n=0;n<48;n++){const t=(lo+hi)/2;if(bez(t,a,c)<x)lo=t;else hi=t;}
 return bez((lo+hi)/2,b,d);
}
export function progressAt(track,ms,reduced=false){
 if(reduced)return 1;
 const p=clamp((ms-track.delay)/track.duration);
 return easingAt(track.frameEasing,easingAt(track.easing,p));
}
export function valueAt(track,ms,reduced=false){return track.from+(track.to-track.from)*progressAt(track,ms,reduced)}
export function stateAt(profile,ms){if(!Number.isFinite(ms))throw Error('Invalid clock');let index=0;for(let i=0;i<profile.samples.length;i++)if(profile.samples[i].ms<=ms)index=i;return profile.samples[index];}
export function createMotionController({profile,tracks,render,observe,preference,clock,request,cancel}){
 let disposed=false,visible=false,started=null,frame=null,reduce=preference.matches;
 function stop(){if(frame!==null){cancel(frame);frame=null;}}
 function draw(ms){render({state:stateAt(profile,ms),values:tracks.map(t=>({id:t.id,value:valueAt(t,ms,reduce)})),reduced:reduce});}
 const end=Math.max(profile.samples.at(-1).ms,...tracks.map(t=>t.delay+t.duration));
 function tick(){frame=null;if(disposed||!visible||reduce)return;const ms=Math.max(0,clock()-started);draw(Math.min(ms,end));if(ms<end)frame=request(tick);}
 function sync(){stop();if(disposed)return;if(reduce){draw(end);return;}if(visible){started=clock();draw(0);frame=request(tick);}}
 const disconnect=observe(on=>{if(disposed||visible===on)return;visible=on;sync();});
 const change=()=>{reduce=preference.matches;sync();};
 preference.addEventListener('change',change);if(reduce)draw(end);
 return {dispose(){if(disposed)return;disposed=true;stop();disconnect();preference.removeEventListener('change',change);}};
}

 // Explicit percentage stop subset observed in KONTU, not a general CSS parser.
export function parseLinearStops(easing){
 if(!easing.startsWith('linear(')||!easing.endsWith(')'))throw Error('Invalid linear curve');
 const stops=easing.slice(7,-1).split(',').map(s=>{const m=/^\s*([-+]?(?:\d+(?:\.\d*)?|\.\d+))\s+([-+]?(?:\d+(?:\.\d*)?|\.\d+))%\s*$/.exec(s);if(!m)throw Error('Unsupported stop '+s);return {y:Number(m[1]),x:Number(m[2])/100};});
 if(stops.length<2||stops[0].x!==0||stops.at(-1).x!==1||stops.some((s,i)=>i&&s.x<stops[i-1].x))throw Error('Unsupported stop domain');
 return stops;
}
export function sampledLinearAt(easing,x){
 const stops=parseLinearStops(easing);x=clamp(x);let i=0;while(i+1<stops.length&&stops[i+1].x<=x)i++;
 const a=stops[i],b=stops[i+1];return b?a.y+(b.y-a.y)*(x-a.x)/(b.x-a.x):a.y;
}
