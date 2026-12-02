import type { Metadata } from 'next'
import localFont from 'next/font/local'
import { profile } from '../data/profile'
import './globals.css'

const sans = localFont({ src: './fonts/manrope-latin.woff2', weight: '200 800', variable: '--font-sans', display: 'swap' })
const mono = localFont({ src: './fonts/ibm-plex-mono-latin.woff2', weight: '400', variable: '--font-mono', display: 'swap' })

const title = `${profile.handle} — ${profile.role}`
const description = 'Independent IT solutions architect in Melbourne. Business systems integration, workflow automation, websites and mobile apps for small businesses and founders.'

export const metadata: Metadata = {
  title,
  description,
  metadataBase: new URL('https://jake177.github.io/Portfolio/'),
  openGraph: {
    title,
    description,
    images: [{ url: 'images/portfolio-share.png', width: 1200, height: 630, alt: 'Jake177 — IT Solutions Architect, Melbourne. Sydney Opera House in pink particles.' }],
    type: 'website',
    locale: 'en_AU',
  },
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className={`${sans.variable} ${mono.variable}`}>{children}</body>
    </html>
  )
}
