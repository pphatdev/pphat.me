/**
 * Seasonal event logo schedule evaluated in Cambodia time (`Asia/Phnom_Penh`).
 *
 * Each event maps to static SVG assets in `public/logo/<event>/{light,dark}.svg`
 * (`light.svg` uses dark ink for light surfaces; `dark.svg` uses light ink for dark surfaces).
 */
export type LogoEvent =
    | "default"
    | "christmas"
    | "khmer-new-year"
    | "pchum-ben"
    | "om-touk";

export interface EventLogoMeta {
    event: LogoEvent;
    label: string;
    alt: string;
    greeting?: string;
    lightSrc: string;
    darkSrc: string;
}

export const LOGO_EVENTS: readonly LogoEvent[] = [
    "default",
    "khmer-new-year",
    "pchum-ben",
    "om-touk",
    "christmas",
] as const;

export const EVENT_LOGOS: Record<LogoEvent, EventLogoMeta> = {
    default: {
        event: "default",
        label: "PPhat — Home",
        alt: "PPhat (LEAT Sophat) Khmer Lo Sor (ល+ស) brand logo",
        lightSrc: "/logo/default/light.svg",
        darkSrc: "/logo/default/dark.svg",
    },
    "khmer-new-year": {
        event: "khmer-new-year",
        label: "Happy Khmer New Year (សួស្តីឆ្នាំថ្មី)",
        alt: "PPhat Khmer New Year seasonal logo (សួស្តីឆ្នាំថ្មី)",
        greeting: "សួស្តីឆ្នាំថ្មី",
        lightSrc: "/logo/khmer-new-year/light.svg",
        darkSrc: "/logo/khmer-new-year/dark.svg",
    },
    "pchum-ben": {
        event: "pchum-ben",
        label: "Pchum Ben Festival (បុណ្យភ្ជុំបិណ្ឌ)",
        alt: "PPhat Pchum Ben Festival seasonal logo (បុណ្យភ្ជុំបិណ្ឌ)",
        greeting: "បុណ្យភ្ជុំបិណ្ឌ",
        lightSrc: "/logo/pchum-ben/light.svg",
        darkSrc: "/logo/pchum-ben/dark.svg",
    },
    "om-touk": {
        event: "om-touk",
        label: "Bon Om Touk Water Festival (បុណ្យអុំទូក)",
        alt: "PPhat Bon Om Touk Water Festival seasonal logo (បុណ្យអុំទូក)",
        greeting: "បុណ្យអុំទូក",
        lightSrc: "/logo/om-touk/light.svg",
        darkSrc: "/logo/om-touk/dark.svg",
    },
    christmas: {
        event: "christmas",
        label: "Merry Christmas",
        alt: "PPhat Merry Christmas seasonal logo",
        greeting: "Merry Christmas",
        lightSrc: "/logo/christmas/light.svg",
        darkSrc: "/logo/christmas/dark.svg",
    },
};

const ALIASES: Record<string, LogoEvent> = {
    default: "default",
    none: "default",
    normal: "default",
    christmas: "christmas",
    xmas: "christmas",
    "khmer-new-year": "khmer-new-year",
    kny: "khmer-new-year",
    "new-year": "khmer-new-year",
    "pchum-ben": "pchum-ben",
    pchum: "pchum-ben",
    pb: "pchum-ben",
    "om-touk": "om-touk",
    "bon-om-touk": "om-touk",
    "water-festival": "om-touk",
    ot: "om-touk",
};

/** Inclusive `[startMMDD, endMMDD]` window within a Gregorian calendar year. */
type DateWindow = readonly [start: number, end: number];

/** Fixed solar festival windows (MMDD). */
const KHMER_NEW_YEAR_WINDOW: DateWindow = [410, 418]; // Apr 10 – Apr 18
const CHRISTMAS_WINDOW: DateWindow = [1201, 1226]; // Dec 1 – Dec 26

/**
 * Khmer lunar calendar festival windows (Kan Ben 1 through day after Pchum Ben).
 * Official 3-day Pchum Ben dates follow the 14th–15th waning day of Phutrabot.
 */
const PCHUM_BEN_WINDOWS: Readonly<Record<number, DateWindow>> = {
    2025: [908, 924],
    2026: [927, 1013],
    2027: [916, 1002],
    2028: [904, 920],
    2029: [923, 1009],
    2030: [912, 928],
    2031: [1001, 1017],
    2032: [920, 1006],
};
const PCHUM_BEN_FALLBACK: DateWindow = [920, 1010];

/**
 * Khmer lunar calendar Bon Om Touk (Water Festival) windows:
 * 4 days before through 2 days after the 3-day Kadeuk full-moon festival (capped at Nov 30).
 */
const OM_TOUK_WINDOWS: Readonly<Record<number, DateWindow>> = {
    2025: [1101, 1108],
    2026: [1119, 1127],
    2027: [1108, 1116],
    2028: [1027, 1104],
    2029: [1115, 1123],
    2030: [1104, 1112],
    2031: [1123, 1130],
    2032: [1112, 1120],
};
const OM_TOUK_FALLBACK: DateWindow = [1110, 1120];

const CAMBODIA_DATE_FORMAT = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Phnom_Penh",
    year: "numeric",
    month: "numeric",
    day: "numeric",
});

/** Parses a query param or env override into a valid `LogoEvent`, or `null` if unrecognised. */
export function parseLogoEvent(value: string | null | undefined): LogoEvent | null {
    if (!value) return null;
    return ALIASES[value.trim().toLowerCase()] ?? null;
}

/** Extracts calendar `{ year, month, day }` in `Asia/Phnom_Penh` (UTC+7). */
export function getCambodiaDateParts(date: Date = new Date()): { year: number; month: number; day: number } {
    const parts = CAMBODIA_DATE_FORMAT.formatToParts(date);
    let year = 0;
    let month = 0;
    let day = 0;
    for (const part of parts) {
        if (part.type === "year") year = Number(part.value);
        else if (part.type === "month") month = Number(part.value);
        else if (part.type === "day") day = Number(part.value);
    }
    return { year, month, day };
}

function inWindow(mmdd: number, [start, end]: DateWindow): boolean {
    return mmdd >= start && mmdd <= end;
}

/**
 * Resolves the active logo event for a given date in Cambodia time.
 * Precedence: explicit `override` (`?event=`) → `NEXT_PUBLIC_LOGO_EVENT` → calendar schedule.
 */
export function resolveLogoEvent(date: Date = new Date(), override?: string | null): LogoEvent {
    const fromOverride = parseLogoEvent(override);
    if (fromOverride) return fromOverride;

    const fromEnv = parseLogoEvent(process.env.NEXT_PUBLIC_LOGO_EVENT);
    if (fromEnv) return fromEnv;

    const { year, month, day } = getCambodiaDateParts(date);
    const mmdd = month * 100 + day;

    if (inWindow(mmdd, KHMER_NEW_YEAR_WINDOW)) return "khmer-new-year";
    if (inWindow(mmdd, PCHUM_BEN_WINDOWS[year] ?? PCHUM_BEN_FALLBACK)) return "pchum-ben";
    if (inWindow(mmdd, OM_TOUK_WINDOWS[year] ?? OM_TOUK_FALLBACK)) return "om-touk";
    if (inWindow(mmdd, CHRISTMAS_WINDOW)) return "christmas";

    return "default";
}

export function getEventLogo(event: LogoEvent): EventLogoMeta {
    return EVENT_LOGOS[event];
}
