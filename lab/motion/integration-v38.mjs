import {sampleTrack} from './endpoint-v37.mjs';
export function createIntegrationController(element,track){
 let animation=null,disposed=false;
 const f=v=>track.property==='transform'?{transform:track.kind+'('+v+track.unit+')'}:{[track.property]:String(v)+track.unit};
 function stop(){animation?.cancel();animation=null;}
 function seek(ms){if(disposed)throw Error('disposed');stop();Object.assign(element.style,f(sampleTrack(track,ms)));return sampleTrack(track,ms);}
 function play(reduced=false){if(disposed)throw Error('disposed');stop();if(reduced){seek(track.delay+track.duration);return;}animation=element.animate([{...f(track.from),easing:track.frameEasing},f(track.to)],{duration:track.duration,delay:track.delay,easing:track.easing,fill:'both'});}
 return {seek,play,stop,dispose(){if(disposed)return;stop();Object.assign(element.style,f(track.from));disposed=true;},get active(){return animation!==null;}};
}
