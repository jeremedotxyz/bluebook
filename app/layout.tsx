import './globals.css';
import type { Metadata } from 'next';
import { Special_Elite, IBM_Plex_Mono, Crimson_Pro } from 'next/font/google';

const specialElite = Special_Elite({
  weight: '400',
  subsets: ['latin'],
  variable: '--font-typewriter',
  display: 'swap',
});

const plexMono = IBM_Plex_Mono({
  weight: ['400', '500', '600'],
  subsets: ['latin'],
  variable: '--font-mono',
  display: 'swap',
});

const crimson = Crimson_Pro({
  weight: ['400', '600'],
  subsets: ['latin'],
  variable: '--font-serif',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'bluebook — anomalous phenomena archive',
  description: 'field reports of unidentified anomalous phenomena, declassified and searchable.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${specialElite.variable} ${plexMono.variable} ${crimson.variable}`}>
      <body>{children}</body>
    </html>
  );
}
