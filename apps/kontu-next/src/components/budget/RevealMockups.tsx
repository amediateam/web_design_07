'use client';
import { useEffect } from 'react';
// Independent reveal; dynamic motion preference and route cleanup, not original choreography.
export function RevealMockups(){
  useEffect(()=>{
    const preference=window.matchMedia('(prefers-reduced-motion: reduce)');
    const panels=[...document.querySelectorAll('.feature-stage .demo-panel')];
    let observer:IntersectionObserver|null=null;
    const stop=()=>{observer?.disconnect();observer=null;};
    const sync=()=>{
      stop();
      if(preference.matches){panels.forEach(node=>node.classList.remove('demo-entered'));return;}
      if(!('IntersectionObserver' in window))return;
      observer=new IntersectionObserver(entries=>{
        for(const entry of entries)if(entry.isIntersecting&&!preference.matches){
          entry.target.classList.add('demo-entered');observer?.unobserve(entry.target);
        }
      },{threshold:.15});
      panels.filter(node=>!node.classList.contains('demo-entered')).forEach(node=>observer?.observe(node));
    };
    sync();
    preference.addEventListener('change',sync);
    return()=>{stop();preference.removeEventListener('change',sync);panels.forEach(node=>node.classList.remove('demo-entered'));};
  },[]);
  return null;
}
