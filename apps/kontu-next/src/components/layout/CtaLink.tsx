import type { ReactNode } from 'react';
// Export name observed in Flight; no original analytics or click handler recovered.
export function CtaLink({href,children}:{href:string;children:ReactNode}){return <a className="button" href={href}>{children}</a>}
