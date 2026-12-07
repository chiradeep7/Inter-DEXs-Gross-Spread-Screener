import type {Metadata} from 'next';
import {Plus_Jakarta_Sans, JetBrains_Mono} from 'next/font/google';
import './globals.css';

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  variable: '--font-sans',
  weight: ['400', '500', '600', '700'],
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-mono',
  weight: ['400', '500', '600'],
});

export const metadata: Metadata = {
  title: 'Polygon PoS Cross-DEX Arbitrage Scanner',
  description: 'High-performance static-typed Python arbitrage execution engine and real-time analytics console for Polygon PoS ERC-20/USDT cross-DEX liquidity pools.',
  openGraph: {
    title: 'Polygon PoS Cross-DEX Arbitrage Scanner',
    description: 'High-performance static-typed Python arbitrage execution engine and real-time analytics console for Polygon PoS ERC-20/USDT cross-DEX liquidity pools.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Polygon PoS Cross-DEX Arbitrage Scanner',
    description: 'High-performance static-typed Python arbitrage execution engine and real-time analytics console for Polygon PoS ERC-20/USDT cross-DEX liquidity pools.',
  },
};

export default function RootLayout({children}: {children: React.ReactNode}) {
  return (
    <html lang="en" className={`${plusJakarta.variable} ${jetbrainsMono.variable} dark`}>
      <body suppressHydrationWarning className="font-sans bg-[#0B0F19] text-slate-100 antialiased selection:bg-emerald-500/30 selection:text-emerald-200">
        {children}
      </body>
    </html>
  );
}
