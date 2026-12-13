import { Suspense } from 'react';
import "../shared/styles/globals.css"
import { NameShim, ThemeProvider } from '@/shared/extension/next-theme-provider';
import { bitcount, jetbrainsMono, kantumruyPro, kdamThmorPro, plusJakarta } from "@/shared/libs/fonts";
import { cn } from "@/shared/libs/utils";
import ProgressBarProvider from '@/shared/extension/progress-bar-provider';
import DefaultHead from '@/shared/seo/head';
import Header from "@/shared/components/tech/Header";
import RightDock from "@/shared/components/tech/RightDock";
import ScrollToTop from "@/shared/components/tech/ScrollToTop";
import Footer from "@/shared/components/layouts/footer";
import { Metadata, Viewport } from "next";
import {
    SITE_DESCRIPTION, SITE_KEYWORDS, SITE_NAME, SITE_OG_IMAGE, SITE_TITLE, SITE_URL, twitterBase,
} from "@/shared/seo/site";
import { SiteStructuredData } from "@/shared/seo/structured-data";

export const viewport: Viewport = {
    width: 'device-width',
    initialScale: 1,
    colorScheme: 'light dark',
    themeColor: [
        { media: '(prefers-color-scheme: light)', color: '#fafdfc' },
        { media: '(prefers-color-scheme: dark)', color: '#0c1014' },
    ],
};

// Site-wide defaults. Pages override title/description/canonical as needed;
// a page's `title: "Projects"` renders as "Projects | LEAT Sophat".
export const metadata: Metadata = {
    metadataBase: new URL(SITE_URL),
    title: {
        default: SITE_TITLE,
        template: `%s | ${SITE_NAME}`,
    },
    description: SITE_DESCRIPTION,
    keywords: SITE_KEYWORDS,
    applicationName: SITE_NAME,
    category: 'technology',
    authors: [{ name: SITE_NAME, url: SITE_URL }],
    creator: SITE_NAME,
    publisher: SITE_NAME,
    formatDetection: {
        email: false,
        address: false,
        telephone: false,
    },
    // No `alternates.canonical` / `openGraph.url` here: children inherit them,
    // which would mark every page as a duplicate of "/". Each page sets its own.
    openGraph: {
        type: 'website',
        locale: 'en_US',
        siteName: SITE_NAME,
        title: SITE_TITLE,
        description: SITE_DESCRIPTION,
        images: [SITE_OG_IMAGE],
    },
    // No twitter title/description: pages inherit this object as-is, which would
    // give every page the home title. X falls back to each page's og:title.
    twitter: {
        ...twitterBase,
        images: [{ url: SITE_OG_IMAGE.url, alt: SITE_OG_IMAGE.alt }],
    },
    robots: {
        index: true,
        follow: true,
        googleBot: {
            index: true,
            follow: true,
            'max-snippet': -1,
            'max-image-preview': 'large',
            'max-video-preview': -1,
        },
    },
    verification: {
        google: 'googleff785c31669eafd5',
    },
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode; }>) {
    return (
        <html lang="en" suppressHydrationWarning className="h-full scroll-smooth scroll-pt-20 motion-reduce:scroll-auto" data-scroll-behavior="smooth">
            <head>
                {/* Must precede the theme-init script; see NameShim. */}
                <NameShim />
                <DefaultHead />
                <SiteStructuredData />
            </head>
            <body className={cn(plusJakarta.variable, jetbrainsMono.variable, bitcount.variable, kantumruyPro.variable, kdamThmorPro.variable, 'relative m-0 flex min-h-full flex-col p-0 font-sans antialiased dock:px-12 sm:dock:px-18')} style={{ overflowX: 'hidden' }}>
                <ThemeProvider
                    attribute="class"
                    enableSystem
                    defaultTheme="system"
                    disableTransitionOnChange
                >
                    <ProgressBarProvider>
                        <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-20 h-full w-full bg-[linear-gradient(to_bottom,transparent_0%,hsl(var(--background))_90%),radial-gradient(ellipse_at_center,transparent_50%,hsl(var(--primary)/0.05)_100%)]" />
                        <Suspense fallback={null}>
                            <Header />
                            <RightDock />
                        </Suspense>
                        <div className="relative flex flex-1 flex-col pt-20 md:pt-24 dock:pt-0">{children}</div>
                        <Footer />
                        <ScrollToTop />
                    </ProgressBarProvider>
                </ThemeProvider>
            </body>
        </html>
    );
}