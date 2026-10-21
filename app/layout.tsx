import type { Metadata } from 'next';
import './globals.css';
export const metadata:Metadata={title:'IReady — Practice with purpose',description:'A friendly interview practice partner for students and recent graduates.',icons:{icon:'/favicon.svg'}};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="en"><body>{children}</body></html>;}
