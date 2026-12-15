'use client';
import Link from 'next/link';
import { useRef } from 'react';
import { links } from '../../config/links';
// Flight Header export and original dialog are observed; interaction implementation independent.
export function Header(){const menu=useRef<HTMLDialogElement>(null);const close=()=>menu.current?.close();return <header className="header"><div className="header-inner"><Link className="brand" href="/">Budget preview</Link><nav className="desktop-nav" aria-label="Main"><Link href="/#features">Features</Link><Link href="/#pricing">Pricing</Link><a href={links.signIn}>Log in</a><a className="button" href={links.signUp}>Sign up</a></nav><button type="button" className="menu-toggle" onClick={()=>menu.current?.showModal()} aria-haspopup="dialog" aria-controls="mobile-menu">Menu</button><dialog id="mobile-menu" ref={menu} aria-label="Mobile navigation"><button type="button" onClick={close}>Close</button><nav aria-label="Mobile"><Link onClick={close} href="/#features">Features</Link><Link onClick={close} href="/#pricing">Pricing</Link><a href={links.signIn}>Log in</a><a href={links.signUp}>Sign up</a></nav></dialog></div></header>}
