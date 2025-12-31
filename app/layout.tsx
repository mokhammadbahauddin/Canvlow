import { Toaster } from "sonner"
import type React from "react"
import type { Metadata, Viewport } from "next"
import { Inter, Geist, Space_Grotesk } from "next/font/google"
import { Analytics } from "@vercel/analytics/next"
import { ThemeProvider } from "@/components/theme-provider"
import { PageProgress } from "@/components/ui/page-progress"
import { Suspense } from "react"
import "./globals.css"

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" })
const geist = Geist({ subsets: ["latin"] })
const spaceGrotesk = Space_Grotesk({ subsets: ["latin"], variable: "--font-space" })

export const metadata: Metadata = {
  title: "Infinite Ideas - Creative Canvas",
  description: "A modern infinite canvas for sketching and ideation",
  generator: "v0.app",
  icons: {
    icon: [
      {
        url: "/icon-light-32x32.png",
        media: "(prefers-color-scheme: light)",
      },
      {
        url: "/icon-dark-32x32.png",
        media: "(prefers-color-scheme: dark)",
      },
      {
        url: "/icon.svg",
        type: "image/svg+xml",
      },
    ],
    apple: "/apple-icon.png",
  },
}

export const viewport: Viewport = {
  themeColor: "#f3f3f1",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
}

import { ClerkProvider } from "@clerk/nextjs" // [NEW] Import ClerkProvider
import { dark } from "@clerk/themes" // [NEW] Import dark theme

// ... existing imports

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <ClerkProvider
      appearance={{
        baseTheme: dark,
        variables: { colorPrimary: '#00e5ff' }, // Electric Blue
        elements: {
          card: "bg-background border border-white/10 shadow-2xl backdrop-blur-md",
          headerTitle: "font-sans font-bold text-2xl tracking-tight",
          headerSubtitle: "text-muted-foreground",
          socialButtonsBlockButton: "bg-white/5 border-white/10 hover:bg-white/10 text-white",
          formButtonPrimary: "bg-[#00e5ff] hover:bg-[#00cce6] text-black font-bold",
          footerActionLink: "text-[#00e5ff] hover:text-[#00cce6]"
        }
      }}
    >
      <html lang="en" suppressHydrationWarning>
        <head>
          {/* PWA Meta Tags */}
          <link rel="manifest" href="/manifest.json" />
          <meta name="application-name" content="Infinite Ideas" />
          <meta name="apple-mobile-web-app-capable" content="yes" />
          <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
          <meta name="apple-mobile-web-app-title" content="Infinite Ideas" />
          <meta name="mobile-web-app-capable" content="yes" />
          <meta name="msapplication-TileColor" content="#1c1c1f" />
          <meta name="theme-color" content="#1c1c1f" media="(prefers-color-scheme: dark)" />
          <meta name="theme-color" content="#ffffff" media="(prefers-color-scheme: light)" />
        </head>
        <body className={`${geist.className} ${inter.variable} ${spaceGrotesk.variable} antialiased`}>
          <ThemeProvider
            attribute="class"
            defaultTheme="dark"
            enableSystem
            disableTransitionOnChange
          >
            <Suspense fallback={null}>
              <PageProgress />
            </Suspense>
            {children}
            <Analytics />
            <Toaster />
          </ThemeProvider>
        </body>
      </html>
    </ClerkProvider>
  )
}
