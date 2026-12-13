import { Bitcount_Grid_Double, JetBrains_Mono, Kantumruy_Pro, Kdam_Thmor_Pro, Plus_Jakarta_Sans } from "next/font/google";

/** Body and UI text. */
export const plusJakarta = Plus_Jakarta_Sans({
    variable: "--font-jakarta",
    subsets: ["latin"],
    display: "swap",
    preload: true,
});

/** Labels, readouts and code. */
export const jetbrainsMono = JetBrains_Mono({
    variable: "--font-jetbrains",
    subsets: ["latin"],
    display: "swap",
    preload: true,
});

/** Dot-matrix display face: large uppercase type only (text-4xl and up). */
export const bitcount = Bitcount_Grid_Double({
    variable: "--font-bitcount",
    weight: "400",
    subsets: ["latin"],
    display: "swap",
    preload: true,
    // next/font has no metrics for this face, so it can't build a size-adjusted fallback
    // (it warns "Failed to find font override values"). Skip it: --font-display falls back
    // to JetBrains Mono, and the display type is short uppercase lines, so a swap barely shifts.
    adjustFontFallback: false,
    // No generic fallback here: it would sit before the Khmer face in --font-display and could
    // catch Khmer before Kdam Thmor Pro. globals.css ends that stack in monospace instead.
    fallback: [],
});

/** Khmer fallback for the sans stack (names, the ស mark). */
export const kantumruyPro = Kantumruy_Pro({
    variable: "--font-kantumruy",
    subsets: ["khmer"],
    display: "swap",
    preload: false,
});

/** Khmer fallback for the display stack: Bitcount has no Khmer; Kdam Thmor Pro's geometric monoline is its closest match. */
export const kdamThmorPro = Kdam_Thmor_Pro({
    variable: "--font-kdam-thmor",
    weight: "400",
    subsets: ["khmer"],
    display: "swap",
    preload: false,
});
