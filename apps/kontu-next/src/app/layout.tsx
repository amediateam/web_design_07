import type { Metadata } from 'next';
import { Header } from '../components/layout/Header';
import { Footer } from '../components/layout/Footer';
import '../styles/global.css';
import '../styles/tokens.css';
import '../styles/geometry-v31.css';
import '../styles/mockups-v32.css';
export const metadata: Metadata = {title:'Budget planning — recovery preview', description:'Independent non-production recovery preview.',robots:{index:false,follow:false}};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="en"><body><Header/>{children}<Footer/></body></html>}
