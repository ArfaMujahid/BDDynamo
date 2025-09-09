import type React from "react"
import type { Metadata } from "next"
import { Inter, Poppins } from "next/font/google"
import "./globals.css"
import { ThemeProvider } from "@/components/theme-provider"

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
})

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-poppins",
})

export const metadata: Metadata = {
  title: "BDDynamo - Intelligent BDD Test Automation",
  description: "Transform JIRA tickets into comprehensive BDD test cases with AI-powered analysis and automation",
  keywords: ["BDD", "Test Automation", "JIRA", "AI", "Testing", "Quality Assurance", "BDDynamo"],
  generator: 'v0.dev',
  icons: {
    icon: '/logo.svg',
    apple: '/logo.svg',
  },
  openGraph: {
    title: "BDDynamo - Intelligent BDD Test Automation",
    description: "Transform JIRA tickets into comprehensive BDD test cases with AI-powered analysis and automation",
    images: ['/logo.svg'],
  },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${inter.variable} ${poppins.variable} font-sans antialiased`}>
        <ThemeProvider attribute="class" defaultTheme="light" enableSystem={true} disableTransitionOnChange={false}>
          {children}
        </ThemeProvider>
      </body>
    </html>
  )
}
