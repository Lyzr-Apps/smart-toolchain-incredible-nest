import type { Metadata } from 'next'
import './globals.css'
import { IframeLoggerInit } from '@/components/IframeLoggerInit'

export const metadata: Metadata = {
  title: 'Internal Tooling Ecosystem',
  description: 'Internal Tooling Ecosystem Platform - Manage, discover, and release tools',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" className="dark">
      <body style={{ fontFamily: '"Roboto Condensed", "Arial Narrow", system-ui, -apple-system, sans-serif', fontWeight: 400, letterSpacing: '0em', lineHeight: 1.3 }}>
        <IframeLoggerInit />
        {children}
      </body>
    </html>
  )
}
