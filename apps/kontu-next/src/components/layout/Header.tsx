import Link from 'next/link';
import { links } from '../../config/links';
export function Header(){return <header className="header"><Link className="brand" href="/">Budget preview</Link><nav aria-label="Main"><a href="/#features">Features</a><a href="/#pricing">Pricing</a><a href={links.signIn}>Log in</a><a className="button" href={links.signUp}>Sign up</a></nav></header>}
