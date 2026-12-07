import type { Metadata } from 'next';
import { Caveat, Gochi_Hand, Nunito, Patrick_Hand } from 'next/font/google';

import { SvgFilters } from '@/components/ui/svg-filters';

import './globals.css';

const caveat = Caveat({ subsets: ['latin'], variable: '--font-caveat' });
const patrickHand = Patrick_Hand({
  subsets: ['latin'],
  weight: '400',
  variable: '--font-patrick-hand',
});
const gochiHand = Gochi_Hand({ subsets: ['latin'], weight: '400', variable: '--font-gochi-hand' });
const nunito = Nunito({ subsets: ['latin'], variable: '--font-nunito' });

export const metadata: Metadata = {
  title: 'Journey',
  description: 'A sunny meadow scrapbook for gratitude & gentle reframing.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${caveat.variable} ${patrickHand.variable} ${gochiHand.variable} ${nunito.variable}`}
    >
      <body className="min-h-dvh antialiased">
        <SvgFilters />
        {children}
      </body>
    </html>
  );
}
