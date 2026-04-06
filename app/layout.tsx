import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'

const inter = Inter({ subsets: ['latin', 'cyrillic'], weight: ['400', '600', '800', '900'] })

export const metadata: Metadata = {
  title: 'Battle Pass — Мир Танков',
  description: 'Прогресс боевого пропуска сезона 19',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru">
      <body className={inter.className}>{children}</body>
    </html>
  )
}
