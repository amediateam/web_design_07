import { HeroMockup } from '../components/budget/HeroMockup';
import { Features } from '../components/sections/Features';
import { Faq } from '../components/sections/Faq';
import { Pricing } from '../components/sections/Pricing';
import { CtaLink } from '../components/layout/CtaLink';
import { links } from '../config/links';
// Independent reconstruction from observed section count and Flight exports. Closing order inferred.
export default function Home(){return <main><section className="hero"><p className="eyebrow">Budget planning · independent recovery preview</p><h1>Make a plan for your money.</h1><p>Organize everyday spending, savings and shared projects.</p><CtaLink href={links.signUp}>Get started</CtaLink><HeroMockup/></section><Features/><Faq/><Pricing/><section className="section closing"><h2>Start planning</h2><CtaLink href={links.signUp}>View live service</CtaLink></section></main>}
