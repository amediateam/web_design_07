'use client';
import { useEffect } from 'react';
// Independent reveal, not the original motion choreography. No timer or retained observer.
export function RevealMockups(){useEffect(()=>{if(matchMedia('(prefers-reduced-motion: reduce)').matches||!('IntersectionObserver' in window))return;const observer=new IntersectionObserver(entries=>{for(const entry of entries)if(entry.isIntersecting){entry.target.classList.add('demo-entered');observer.unobserve(entry.target)}},{threshold:.15});document.querySelectorAll('.feature-stage .demo-panel').forEach(node=>observer.observe(node));return()=>observer.disconnect()},[]);return null}
