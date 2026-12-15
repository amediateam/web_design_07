import { BudgetPreview } from '../components/budget/BudgetPreview';
import { Features } from '../components/sections/Features';
import { Faq } from '../components/sections/Faq';
import { Pricing } from '../components/sections/Pricing';
import { links } from '../config/links';
// TODO: inferred from build — independent reconstruction, not original JSX.
export default function Home(){return <main><section className="hero"><p className="eyebrow">Budget planning · independent recovery preview</p><h1>Make a plan for your money.</h1><p>Organize everyday spending, savings and shared projects.</p><a className="button" href={links.signUp}>Get started</a><BudgetPreview/></section><Features/><Faq/><Pricing/></main>}
