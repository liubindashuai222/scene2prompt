import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'Scene2Prompt',
  description: '3D storyboard editor for controllable video prompts.',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  )
}
