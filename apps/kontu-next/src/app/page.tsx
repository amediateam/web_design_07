import { RevealMockups } from '../components/budget/RevealMockups';
import { HeroMockup } from '../components/budget/HeroMockup';
import { Features } from '../components/sections/Features';
import { Faq } from '../components/sections/Faq';
import { Pricing } from '../components/sections/Pricing';
import { CtaLink } from '../components/layout/CtaLink';
import { links } from '../config/links';
// Measured section split; independent copy and internal behavior.
export default function Home(){return <main><RevealMockups/><section className="intro"><div className="intro-inner"><h1><span>Make a plan for your money.</span><span>Know where it goes.</span></h1><p>Organize everyday spending, savings and shared projects.</p><CtaLink href={links.signUp}>Get started</CtaLink></div></section><section className="hero-stage" aria-label="Budget demonstration"><div className="hero-stage-inner"><HeroMockup/></div></section><Features/><Faq/><Pricing/></main>}
