/*
  App root layout for the Next.js App Router.
  - Imports global CSS and wraps all pages with React Query Providers (client-only) for data fetching state.
  - Renders a simple top navigation bar with the main tabs.
  - Mobile-optimized with proper viewport and meta tags.
*/
import "./globals.css";
import { Providers } from "./providers";
import { Nav } from "../components/Nav";
import { ServiceWorkerRegistration } from "../components/ServiceWorkerRegistration";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        {/* Mobile viewport configuration */}
        <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        <meta name="apple-mobile-web-app-title" content="Fridge to MealPrep" />
        <meta name="theme-color" content="#000000" />
        <meta name="msapplication-TileColor" content="#000000" />
        <meta name="msapplication-navbutton-color" content="#000000" />
        
        {/* PWA Manifest */}
        <link rel="manifest" href="/manifest.json" />
        
        {/* Mobile-specific meta tags */}
        <meta name="format-detection" content="telephone=no" />
        <meta name="apple-touch-fullscreen" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        
        {/* Preconnect to improve performance */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      </head>
      {/* Global page chrome + client-side providers */}
      <body className="bg-white text-neutral-900" suppressHydrationWarning={true}>
        <Providers>
          {/* Primary navigation tabs */}
          <Nav />
          <div className="pb-16">
            {children}
          </div>
          <ServiceWorkerRegistration />
        </Providers>
      </body>
    </html>
  );
}


