'use client';
import { useState } from 'react';
import { remaining,formatMoney } from '../../utils/budget';
const demo={income:4200,expenses:2500,allocations:900};
// TODO: inferred from build — independent synthetic interactive demo; original state transitions unknown.
export function BudgetPreview(){const [allocations,setAllocations]=useState(demo.allocations);const budget={...demo,allocations};return <article className="budget"><div className="budget-title"><h2>Personal budget</h2><span>Example data</span></div><div className="metrics">{(['income','expenses','allocations'] as const).map(key=><div key={key}><span>{key}</span><strong>{formatMoney(budget[key])}</strong></div>)}</div><label htmlFor="allocation">Adjust savings allocation</label><input id="allocation" type="range" min={0} max={1700} step={50} value={allocations} onChange={e=>setAllocations(Number(e.currentTarget.value))}/><p aria-live="polite" className="balance">{formatMoney(remaining(budget))} available</p></article>}
