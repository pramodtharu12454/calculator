import type { Metadata, Viewport } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: {
    default: 'Free Online Calculator | Pramod Calculator',
    template: '%s | Pramod Calculator',
  },
  description: 'Use Pramod Calculator free online for quick arithmetic and scientific calculations. Switch between standard and scientific modes, view calculation history, and install it for offline use.',
  applicationName: 'Pramod Calculator',
  keywords: ['calculator', 'online calculator', 'free calculator', 'scientific calculator', 'standard calculator'],
  category: 'education',
  robots: { index: true, follow: true },
  openGraph: {
    type: 'website',
    title: 'Free Online Calculator | Pramod Calculator',
    description: 'A free online calculator for everyday arithmetic and scientific calculations.',
    siteName: 'Pramod Calculator',
    locale: 'en_US',
  },
  twitter: {
    card: 'summary',
    title: 'Free Online Calculator | Pramod Calculator',
    description: 'A free online calculator for everyday arithmetic and scientific calculations.',
  },
  manifest: '/manifest.webmanifest',
  appleWebApp: { capable: true, statusBarStyle: 'black-translucent', title: 'Pramod Calculator' },
  icons: { icon: '/icons/icon.svg', apple: '/icons/icon-192.png' },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#090b12',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
