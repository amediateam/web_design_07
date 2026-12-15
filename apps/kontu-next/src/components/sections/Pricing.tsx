'use client';
import { links } from '../../config/links';
import { useBilling,type Period } from '../../hooks/useBilling';
const periods:Period[]=['monthly','yearly','lifetime'];
// TODO: inferred from build — non-monthly amounts and checkout URLs unverified.
export function Pricing(){const [period,setPeriod]=useBilling();return <section className="section" id="pricing"><div className="wide-inner"><div className="section-copy"><h2>Choose a plan</h2></div><div className="pricing-grid"><article><h3>Free</h3><strong>$0</strong><p>Two active budgets and planning tools.</p><a className="button" href={links.signUp}>Get started</a></article><article><h3>Premium</h3><fieldset><legend>Billing period</legend>{periods.map(p=><label className="billing-choice" key={p}><input name="period" type="radio" value={p} checked={p===period} onChange={()=>setPeriod(p)}/><span>{p}</span></label>)}</fieldset><strong>{period==='monthly'?'$2.69 / month':'Price not verified'}</strong><p>More budgets, collaboration and scheduling.</p><a className="button" href={period==='monthly'?links.monthly:links.signUp}>View live service</a></article></div></div></section>}
