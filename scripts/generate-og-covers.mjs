#!/usr/bin/env node
/**
 * Generates crisp 1200×630 v2.0 blueprint-styled Open Graph / Twitter cover PNGs
 * and blueprint fallback placeholders using rsvg-convert + ImageMagick.
 *
 * Usage: node scripts/generate-og-covers.mjs
 */
import { execFileSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, unlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const COVER_DIR = join(process.cwd(), "public/assets/cover");
const PLACEHOLDER_DIR = join(process.cwd(), "public/assets/placeholder");
const AVATAR_WEBP = join(process.cwd(), "public/assets/gallery/WEBP/IMG_1915.webp");
const LOGO_DIR = join(process.cwd(), "public/logo");

mkdirSync(COVER_DIR, { recursive: true });
mkdirSync(PLACEHOLDER_DIR, { recursive: true });

const W = 1200;
const H = 630;

// Exact smooth ស brand paths from public/logo/default/*.svg (512×512 viewBox)
const LOGO_ACCENT_PATH =
    "M80.0 193.1L101.5 212.9C101.5 212.9 104.7 209.9 108.4 207.9C112.0 205.9 118.0 202.9 123.4 200.9C128.7 198.9 135.9 196.9 140.4 195.9C144.9 194.9 148.6 195.3 150.5 194.9C152.4 194.4 151.9 193.2 151.9 193.2L145.1 186.2C145.1 186.2 145.1 179.8 146.0 177.8C146.9 175.7 131.1 174.6 150.4 173.9C169.6 173.1 261.4 173.2 261.4 173.2L262.1 114.6C262.1 114.6 149.5 113.9 124.8 114.0C100.0 114.1 117.2 114.6 113.9 115.2C110.5 115.9 107.6 116.8 104.6 118.1C101.7 119.4 98.5 121.4 96.1 123.1C93.7 124.9 92.1 126.5 90.2 128.8C88.4 131.0 86.6 133.9 85.2 136.5C83.9 139.1 83.1 140.6 82.2 144.5C81.4 148.4 80.4 151.8 80.0 159.9C79.6 168.0 80.0 193.1 80.0 193.1Z";
const LOGO_MAIN_PATH =
    "M441.9 114.4C441.9 114.4 401.0 113.7 390.0 114.0C379.0 114.3 380.0 115.1 376.1 116.1C372.2 117.1 369.1 118.8 366.5 120.1C363.9 121.5 362.7 122.5 360.8 124.2C358.8 126.0 356.7 128.1 355.0 130.5C353.3 132.9 351.5 136.4 350.4 138.9C349.2 141.4 348.8 142.2 348.1 145.5C347.4 148.8 346.6 150.1 346.2 158.6C345.9 167.1 346.1 196.4 346.1 196.4C346.1 196.4 353.8 202.3 355.9 204.5C358.0 206.7 358.0 207.2 358.9 209.5C359.7 211.8 360.5 201.4 360.9 218.5C361.2 235.6 361.5 294.1 361.0 312.0C360.5 329.9 359.1 322.6 358.0 325.9C356.9 329.1 355.9 329.8 354.4 331.6C352.8 333.5 351.9 335.2 348.8 336.9C345.6 338.6 340.4 341.0 335.8 341.9C331.1 342.7 325.5 342.7 320.9 342.0C316.3 341.3 311.7 339.9 308.2 337.9C304.8 335.9 301.9 332.3 300.0 330.1C298.1 328.0 298.0 327.2 297.1 325.0C296.3 322.8 295.3 325.8 294.9 316.6C294.4 307.5 295.0 281.2 294.4 270.1C293.7 259.1 292.2 255.5 290.9 250.4C289.6 245.3 288.2 243.0 286.5 239.6C284.8 236.3 284.4 234.5 280.8 230.2C277.1 226.0 268.9 217.9 264.4 214.0C259.9 210.1 257.2 209.1 253.6 207.1C250.1 205.2 249.0 204.2 243.1 202.2C237.3 200.3 228.1 196.9 218.6 195.2C209.2 193.6 197.6 192.3 186.4 192.1C175.2 191.9 161.9 192.5 151.4 194.0C140.9 195.5 131.5 198.0 123.4 201.0C115.2 204.0 108.6 207.7 102.4 212.0C96.2 216.3 90.1 222.5 86.2 226.8C82.4 231.0 81.0 234.1 79.1 237.2C77.3 240.4 76.6 241.7 75.2 245.5C73.9 249.3 72.1 255.7 71.2 260.2C70.4 264.8 70.2 254.9 70.0 272.8C69.8 290.6 69.8 350.4 70.0 367.1C70.2 383.9 70.4 371.3 71.1 373.4C71.8 375.4 72.4 377.3 74.1 379.5C75.9 381.7 78.4 384.7 81.5 386.8C84.6 388.8 88.8 390.6 92.9 391.9C97.0 393.2 100.3 394.0 106.2 394.6C112.2 395.3 122.2 395.8 128.4 395.8C134.6 395.7 139.0 395.2 143.5 394.5C148.0 393.8 151.7 393.0 155.4 391.8C159.0 390.5 162.4 388.9 165.4 386.8C168.4 384.6 171.4 381.5 173.5 378.9C175.6 376.2 176.7 374.0 177.9 370.9C179.0 367.8 180.2 365.1 180.5 360.1C180.8 355.1 180.4 345.5 179.8 340.8C179.1 336.0 178.3 334.6 176.6 331.5C175.0 328.4 172.5 324.8 169.8 322.2C167.0 319.7 163.5 317.6 159.9 316.0C156.3 314.4 148.1 312.5 148.1 312.5C148.1 312.5 147.7 283.3 148.0 275.4C148.3 267.4 148.8 268.0 150.1 264.8C151.5 261.5 153.4 258.5 156.1 255.9C158.9 253.2 162.6 250.6 166.5 249.0C170.4 247.4 175.5 246.9 179.4 246.5C183.2 246.1 186.5 246.4 189.6 246.9C192.8 247.3 195.4 247.8 198.4 249.1C201.4 250.5 205.3 253.1 207.8 255.1C210.2 257.2 211.4 258.3 212.9 261.5C214.3 264.7 215.7 264.2 216.4 274.4C217.1 284.6 216.0 311.2 217.0 322.8C218.0 334.3 220.2 338.3 222.1 343.9C224.0 349.5 225.9 352.3 228.4 356.2C230.9 360.2 234.0 364.1 237.0 367.4C240.0 370.6 243.1 373.3 246.5 375.9C249.9 378.4 252.8 380.4 257.2 382.8C261.8 385.1 267.6 387.8 273.5 389.8C279.4 391.8 286.8 393.6 292.9 394.8C298.9 395.9 302.6 396.4 309.8 396.9C316.9 397.3 328.0 397.6 335.8 397.4C343.5 397.2 349.5 396.7 356.1 395.8C362.7 394.8 369.4 393.4 375.4 391.8C381.3 390.1 386.5 388.2 391.9 385.8C397.2 383.2 402.6 380.2 407.4 376.8C412.2 373.2 417.2 368.4 420.6 364.8C424.0 361.1 425.4 359.1 427.8 355.0C430.1 350.9 433.0 344.9 434.6 340.4C436.3 335.9 437.0 332.7 437.8 328.0C438.5 323.3 439.0 330.7 439.1 312.2C439.3 293.8 439.2 234.5 438.8 217.1C438.3 199.7 437.5 210.5 436.5 207.8C435.5 205.0 434.5 203.1 432.5 200.6C430.5 198.2 427.8 195.4 424.4 193.1C421.0 190.8 412.0 186.9 412.0 186.9C412.0 186.9 411.3 183.1 411.5 181.2C411.7 179.4 412.1 177.2 413.0 175.9C413.9 174.5 412.2 173.6 417.0 173.0C421.8 172.4 441.9 172.4 441.9 172.4L441.9 114.4ZM138.6 337.6C139.9 337.7 142.7 338.1 144.4 338.9C146.1 339.6 147.6 340.9 148.8 342.1C149.9 343.4 150.5 344.2 151.0 346.4C151.5 348.5 152.0 352.5 152.0 355.0C152.0 357.5 151.5 359.6 150.9 361.5C150.2 363.4 149.1 364.9 148.0 366.1C146.9 367.4 145.7 368.2 144.0 368.9C142.3 369.5 137.9 370.0 137.9 370.0L137.0 369.4L137.0 338.5C137.0 338.5 137.4 337.6 138.6 337.6Z";

const PALETTE = {
    bg: "#0c1014",
    card: "#12171d",
    muted: "#192028",
    border: "#252e37",
    borderStrong: "#35414d",
    fg: "#f3f6f8",
    fgMuted: "#98a4b0",
    fgDim: "#667482",
    primary: "#34d399",
    primaryDeep: "#0e9f6e",
    sky: "#38bdf8",
};

const FONT_MONO = "'JetBrains Mono', 'Kantumruy Pro', 'DejaVu Sans Mono', monospace";
const FONT_SANS = "'Plus Jakarta Sans', 'Adwaita Sans', 'Kantumruy Pro', 'DejaVu Sans', sans-serif";

function esc(s) {
    return String(s)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
}

function brackets(x, y, w, h, size = 14, stroke = PALETTE.primary, sw = 2) {
    return `
      <g stroke="${stroke}" stroke-width="${sw}" fill="none">
        <path d="M${x} ${y + size}V${y}H${x + size}" />
        <path d="M${x + w - size} ${y}H${x + w}V${y + size}" />
        <path d="M${x} ${y + h - size}V${y + h}H${x + size}" />
        <path d="M${x + w - size} ${y + h}H${x + w}V${y + h - size}" />
      </g>`;
}

function sideRulers() {
    let out = `<g opacity="0.45">`;
    for (let y = 36; y <= H - 36; y += 24) {
        const major = (y - 36) % 96 === 0;
        const len = major ? 12 : 6;
        out += `<line x1="0" y1="${y}" x2="${len}" y2="${y}" stroke="${PALETTE.fgDim}" stroke-width="1" />`;
        out += `<line x1="${W - len}" y1="${y}" x2="${W}" y2="${y}" stroke="${PALETTE.fgDim}" stroke-width="1" />`;
        if (major) {
            const lbl = String(y - 36).padStart(4, "0");
            out += `<text x="16" y="${y + 3}" font-family="${FONT_MONO}" font-size="9" fill="${PALETTE.fgDim}">${lbl}</text>`;
            out += `<text x="${W - 16}" y="${y + 3}" text-anchor="end" font-family="${FONT_MONO}" font-size="9" fill="${PALETTE.fgDim}">${lbl}</text>`;
        }
    }
    for (let x = 48; x <= W - 48; x += 24) {
        const major = (x - 48) % 96 === 0;
        const len = major ? 10 : 5;
        out += `<line x1="${x}" y1="0" x2="${x}" y2="${len}" stroke="${PALETTE.fgDim}" stroke-width="1" />`;
        out += `<line x1="${x}" y1="${H - len}" x2="${x}" y2="${H}" stroke="${PALETTE.fgDim}" stroke-width="1" />`;
    }
    out += `</g>`;
    return out;
}

function brandMark(x, y, size, accentColor = PALETTE.primary, mainColor = PALETTE.fg) {
    const scale = size / 512;
    return `
      <g transform="translate(${x}, ${y}) scale(${scale})">
        <path fill="${accentColor}" fill-rule="evenodd" d="${LOGO_ACCENT_PATH}" />
        <path fill="${mainColor}" fill-rule="evenodd" d="${LOGO_MAIN_PATH}" />
      </g>`;
}

/** Shared outer v2.0 blueprint frame + title strip + status footer */
function renderBlueprintCard({ dwg, title, metaRight, status, route, eyebrow, headlineLines, subtitle, chips = [], rightPanel }) {
    const fx = 56;
    const fy = 40;
    const fw = W - 112; // 1088
    const fh = H - 80; // 550
    const stripH = 44;
    const footH = 44;

    const headlineSvg = headlineLines
        .map((line, idx) => {
            const y = 216 + idx * 66;
            const parts = Array.isArray(line) ? line : [{ text: line, accent: false }];
            const tspans = parts
                .map((p, pIdx) => `<tspan${pIdx > 0 ? ' dx="16"' : ""} fill="${p.accent ? PALETTE.primary : PALETTE.fg}">${esc(p.text.trim())}</tspan>`)
                .join("");
            return `<text x="104" y="${y}" font-family="${FONT_MONO}" font-weight="800" font-size="54" letter-spacing="-1.5">${tspans}</text>`;
        })
        .join("\n");

    const subtitleY = 216 + headlineLines.length * 66 + 8;
    const subtitleSvg = subtitle
        .map(
            (line, i) =>
                `<text x="104" y="${subtitleY + i * 28}" font-family="${FONT_SANS}" font-size="18.5" fill="${PALETTE.fgMuted}">${esc(line)}</text>`,
        )
        .join("\n");

    let chipX = 104;
    const chipY = subtitleY + subtitle.length * 28 + 26;
    const chipsSvg = chips
        .map((chip) => {
            const cw = Math.max(76, chip.length * 9.5 + 28);
            const g = `
              <g transform="translate(${chipX}, ${chipY})">
                <rect width="${cw}" height="32" fill="${PALETTE.card}" stroke="${PALETTE.borderStrong}" stroke-width="1" />
                <text x="${cw / 2}" y="20" text-anchor="middle" font-family="${FONT_MONO}" font-size="12" font-weight="600" fill="${PALETTE.fg}">${esc(chip)}</text>
              </g>`;
            chipX += cw + 10;
            return g;
        })
        .join("\n");

    return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <defs>
    <pattern id="dotgrid" width="22" height="22" patternUnits="userSpaceOnUse">
      <circle cx="2" cy="2" r="1.15" fill="${PALETTE.fg}" fill-opacity="0.09" />
    </pattern>
    <radialGradient id="glow-tr" cx="85%" cy="18%" r="55%">
      <stop offset="0%" stop-color="${PALETTE.primary}" stop-opacity="0.16" />
      <stop offset="65%" stop-color="${PALETTE.primary}" stop-opacity="0.03" />
      <stop offset="100%" stop-color="${PALETTE.primary}" stop-opacity="0" />
    </radialGradient>
    <radialGradient id="glow-bl" cx="12%" cy="88%" r="48%">
      <stop offset="0%" stop-color="${PALETTE.sky}" stop-opacity="0.09" />
      <stop offset="100%" stop-color="${PALETTE.sky}" stop-opacity="0" />
    </radialGradient>
    <clipPath id="frame-clip">
      <rect x="${fx}" y="${fy}" width="${fw}" height="${fh}" />
    </clipPath>
  </defs>

  <!-- Canvas -->
  <rect width="${W}" height="${H}" fill="${PALETTE.bg}" />
  ${sideRulers()}

  <!-- Main blueprint sheet -->
  <g clip-path="url(#frame-clip)">
    <rect x="${fx}" y="${fy}" width="${fw}" height="${fh}" fill="${PALETTE.bg}" />
    <rect x="${fx}" y="${fy + stripH}" width="${fw}" height="${fh - stripH - footH}" fill="url(#dotgrid)" />
    <rect x="${fx}" y="${fy}" width="${fw}" height="${fh}" fill="url(#glow-tr)" />
    <rect x="${fx}" y="${fy}" width="${fw}" height="${fh}" fill="url(#glow-bl)" />

    <!-- Subtle oversized ស watermark -->
    <g opacity="0.035">
      ${brandMark(W - 390, 95, 420, PALETTE.primary, PALETTE.fg)}
    </g>

    <!-- TitleStrip -->
    <rect x="${fx}" y="${fy}" width="${fw}" height="${stripH}" fill="${PALETTE.card}" />
    <line x1="${fx}" y1="${fy + stripH}" x2="${fx + fw}" y2="${fy + stripH}" stroke="${PALETTE.border}" stroke-width="1" />

    <!-- TitleStrip cells -->
    <text x="${fx + 22}" y="${fy + 27}" font-family="${FONT_MONO}" font-size="12" letter-spacing="1.8">
      <tspan fill="${PALETTE.fgDim}">DWG</tspan><tspan dx="10" fill="${PALETTE.fg}" font-weight="700">${esc(dwg)}</tspan>
    </text>
    <line x1="${fx + 168}" y1="${fy}" x2="${fx + 168}" y2="${fy + stripH}" stroke="${PALETTE.border}" stroke-width="1" stroke-dasharray="3 3" />

    <text x="${fx + 190}" y="${fy + 27}" font-family="${FONT_MONO}" font-size="12" letter-spacing="1.8">
      <tspan fill="${PALETTE.fgDim}">TITLE</tspan><tspan dx="10" fill="${PALETTE.fg}" font-weight="700">${esc(title)}</tspan>
    </text>
    <line x1="${fx + 498}" y1="${fy}" x2="${fx + 498}" y2="${fy + stripH}" stroke="${PALETTE.border}" stroke-width="1" stroke-dasharray="3 3" />

    <text x="${fx + 520}" y="${fy + 27}" font-family="${FONT_MONO}" font-size="12" letter-spacing="1.8">
      <tspan fill="${PALETTE.fgDim}">LOC</tspan><tspan dx="10" fill="${PALETTE.fgMuted}">${esc(metaRight)}</tspan>
    </text>

    <!-- Status indicator -->
    <circle cx="${fx + fw - 172}" cy="${fy + 22}" r="4.2" fill="${PALETTE.primary}" />
    <circle cx="${fx + fw - 172}" cy="${fy + 22}" r="8" fill="${PALETTE.primary}" opacity="0.22" />
    <text x="${fx + fw - 158}" y="${fy + 27}" font-family="${FONT_MONO}" font-size="11.5" font-weight="700" letter-spacing="1.8" fill="${PALETTE.primary}">${esc(status)}</text>

    <!-- Left Content -->
    <text x="104" y="144" font-family="${FONT_MONO}" font-size="14" font-weight="600" letter-spacing="2">
      <tspan fill="${PALETTE.primary}">//</tspan><tspan dx="8" fill="${PALETTE.fgMuted}">${esc(eyebrow)}</tspan>
    </text>
    ${headlineSvg}
    ${subtitleSvg}
    ${chipsSvg}

    <!-- Right Visual Module -->
    ${rightPanel}

    <!-- Footer Status Strip -->
    <rect x="${fx}" y="${fy + fh - footH}" width="${fw}" height="${footH}" fill="${PALETTE.card}" />
    <line x1="${fx}" y1="${fy + fh - footH}" x2="${fx + fw}" y2="${fy + fh - footH}" stroke="${PALETTE.border}" stroke-width="1" stroke-dasharray="4 4" />

    ${brandMark(fx + 20, fy + fh - footH + 8, 28, PALETTE.primary, PALETTE.fg)}
    <text x="${fx + 56}" y="${fy + fh - footH + 27}" font-family="${FONT_MONO}" font-size="14" font-weight="700">
      <tspan fill="${PALETTE.primary}">.</tspan><tspan fill="${PALETTE.fg}">/PPHAT</tspan>
    </text>

    <text x="${fx + 180}" y="${fy + fh - footH + 27}" font-family="${FONT_MONO}" font-size="12" letter-spacing="1.5" fill="${PALETTE.fgDim}">
      REV <tspan fill="${PALETTE.fgMuted}">V2.0</tspan>   ·   BASED <tspan fill="${PALETTE.fgMuted}">PHNOM PENH, KH</tspan>
    </text>

    <text x="${fx + fw - 24}" y="${fy + fh - footH + 27}" text-anchor="end" font-family="${FONT_MONO}" font-size="13" font-weight="600" letter-spacing="0.5">
      <tspan fill="${PALETTE.fgMuted}">https://pphat.me</tspan><tspan fill="${PALETTE.primary}">${esc(route)}</tspan>
    </text>
  </g>

  <!-- Outer border + emerald corner brackets -->
  <rect x="${fx}" y="${fy}" width="${fw}" height="${fh}" fill="none" stroke="${PALETTE.border}" stroke-width="1.25" />
  ${brackets(fx - 1, fy - 1, fw + 2, fh + 2, 16, PALETTE.primary, 2.25)}
</svg>`;
}

function homeRightPanel() {
    const x = 716;
    const y = 122;
    const w = 384;
    const h = 382;
    return `
      <g>
        <rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${PALETTE.card}" stroke="${PALETTE.borderStrong}" stroke-width="1.2" />
        ${brackets(x - 1, y - 1, w + 2, h + 2, 10, PALETTE.primary, 1.8)}
        <!-- Titlebar -->
        <rect x="${x}" y="${y}" width="${w}" height="38" fill="${PALETTE.muted}" />
        <line x1="${x}" y1="${y + 38}" x2="${x + w}" y2="${y + 38}" stroke="${PALETTE.border}" stroke-width="1" />
        <rect x="${x + 16}" y="${y + 16}" width="6" height="6" fill="${PALETTE.fgDim}" />
        <rect x="${x + 28}" y="${y + 16}" width="6" height="6" fill="${PALETTE.fgDim}" />
        <rect x="${x + 40}" y="${y + 16}" width="6" height="6" fill="${PALETTE.primary}" />
        <text x="${x + 58}" y="${y + 23}" font-family="${FONT_MONO}" font-size="11" letter-spacing="1.6">
          <tspan fill="${PALETTE.primary}">//</tspan><tspan dx="6" fill="${PALETTE.fg}">FIG. 1</tspan><tspan dx="8" fill="${PALETTE.fgDim}">· TERMINAL</tspan>
        </text>
        <text x="${x + w - 16}" y="${y + 23}" text-anchor="end" font-family="${FONT_MONO}" font-size="10.5" fill="${PALETTE.fgDim}">~/pphat.me</text>

        <!-- Prompt 1: whoami -->
        <text x="${x + 20}" y="${y + 70}" font-family="${FONT_MONO}" font-size="13">
          <tspan fill="${PALETTE.primary}">pphat</tspan><tspan fill="${PALETTE.fgDim}">@</tspan><tspan fill="${PALETTE.fg}">me</tspan><tspan dx="7" fill="${PALETTE.sky}">~</tspan><tspan dx="7" fill="${PALETTE.primary}">❯</tspan><tspan dx="7" fill="${PALETTE.fg}">whoami</tspan>
        </text>
        <line x1="${x + 24}" y1="${y + 82}" x2="${x + 24}" y2="${y + 186}" stroke="${PALETTE.borderStrong}" stroke-width="1" stroke-dasharray="3 3" />

        <g font-family="${FONT_MONO}" font-size="12.5">
          <text x="${x + 38}" y="${y + 100}" fill="${PALETTE.fgDim}">name</text>
          <text x="${x + 104}" y="${y + 100}" fill="${PALETTE.fg}" font-weight="600">leat sophat</text>
          <text x="${x + 38}" y="${y + 124}" fill="${PALETTE.fgDim}">role</text>
          <text x="${x + 104}" y="${y + 124}" fill="${PALETTE.fgMuted}">senior front-end · ui/ux</text>
          <text x="${x + 38}" y="${y + 148}" fill="${PALETTE.fgDim}">based</text>
          <text x="${x + 104}" y="${y + 148}" fill="${PALETTE.fgMuted}">phnom penh · utc+7</text>
          <text x="${x + 38}" y="${y + 172}" fill="${PALETTE.fgDim}">status</text>
          <circle cx="${x + 109}" cy="${y + 168}" r="3.5" fill="${PALETTE.primary}" />
          <text x="${x + 120}" y="${y + 172}" fill="${PALETTE.primary}" font-weight="700">open to work</text>
        </g>

        <!-- Prompt 2: stack -->
        <text x="${x + 20}" y="${y + 216}" font-family="${FONT_MONO}" font-size="13">
          <tspan fill="${PALETTE.primary}">pphat</tspan><tspan fill="${PALETTE.fgDim}">@</tspan><tspan fill="${PALETTE.fg}">me</tspan><tspan dx="7" fill="${PALETTE.sky}">~</tspan><tspan dx="7" fill="${PALETTE.primary}">❯</tspan><tspan dx="7" fill="${PALETTE.fg}">stack --core</tspan>
        </text>
        <line x1="${x + 24}" y1="${y + 228}" x2="${x + 24}" y2="${y + 292}" stroke="${PALETTE.borderStrong}" stroke-width="1" stroke-dasharray="3 3" />
        <text x="${x + 38}" y="${y + 248}" font-family="${FONT_MONO}" font-size="12" fill="${PALETTE.fgMuted}">react · next.js · typescript</text>
        <text x="${x + 38}" y="${y + 270}" font-family="${FONT_MONO}" font-size="12" fill="${PALETTE.fgMuted}">tailwind css · laravel · figma</text>
        <text x="${x + 38}" y="${y + 292}" font-family="${FONT_MONO}" font-size="12" fill="${PALETTE.fgDim}">6+ yrs figma → production</text>

        <!-- Active cursor line -->
        <text x="${x + 20}" y="${y + 328}" font-family="${FONT_MONO}" font-size="13">
          <tspan fill="${PALETTE.primary}">pphat</tspan><tspan fill="${PALETTE.fgDim}">@</tspan><tspan fill="${PALETTE.fg}">me</tspan><tspan dx="7" fill="${PALETTE.sky}">~</tspan><tspan dx="7" fill="${PALETTE.primary}">❯</tspan><tspan dx="7" fill="${PALETTE.fgDim}">posts</tspan>
        </text>
        <rect x="${x + 162}" y="${y + 315}" width="8" height="16" fill="${PALETTE.primary}" opacity="0.85" />

        <!-- Tmux bar -->
        <rect x="${x}" y="${y + h - 30}" width="${w}" height="30" fill="${PALETTE.muted}" />
        <line x1="${x}" y1="${y + h - 30}" x2="${x + w}" y2="${y + h - 30}" stroke="${PALETTE.border}" stroke-width="1" />
        <rect x="${x}" y="${y + h - 30}" width="76" height="30" fill="${PALETTE.primary}" />
        <text x="${x + 38}" y="${y + h - 11}" text-anchor="middle" font-family="${FONT_MONO}" font-size="10.5" font-weight="800" letter-spacing="1" fill="${PALETTE.bg}">INSERT</text>
        <text x="${x + 92}" y="${y + h - 11}" font-family="${FONT_MONO}" font-size="10.5" fill="${PALETTE.fgMuted}">zsh</text>
        <text x="${x + w - 16}" y="${y + h - 11}" text-anchor="end" font-family="${FONT_MONO}" font-size="10.5" fill="${PALETTE.fgDim}">UTF-8 · ICT</text>
      </g>`;
}

function postsRightPanel() {
    const x = 716;
    const y = 122;
    const w = 384;
    const h = 382;
    const entries = [
        { num: "01", tag: "#next.js", title: "App Router & Edge Caching", meta: "6 MIN READ" },
        { num: "02", tag: "#design-sys", title: "Blueprint UI Architecture", meta: "5 MIN READ" },
        { num: "03", tag: "#typescript", title: "Strict Patterns in React 19", meta: "7 MIN READ" },
    ];
    const rows = entries
        .map((e, i) => {
            const ry = y + 54 + i * 102;
            return `
              <g>
                ${i > 0 ? `<line x1="${x}" y1="${ry - 10}" x2="${x + w}" y2="${ry - 10}" stroke="${PALETTE.border}" stroke-width="1" stroke-dasharray="4 4" />` : ""}
                <rect x="${x}" y="${ry - 10}" width="3" height="92" fill="${i === 0 ? PALETTE.primary : "transparent"}" />
                <text x="${x + 22}" y="${ry + 18}" font-family="${FONT_MONO}" font-size="11" letter-spacing="1.4">
                  <tspan fill="${PALETTE.primary}" font-weight="700">${e.num}</tspan>
                  <tspan fill="${PALETTE.fgDim}">  ·  </tspan>
                  <tspan fill="${PALETTE.fgMuted}">${esc(e.tag)}</tspan>
                </text>
                <text x="${x + w - 22}" y="${ry + 18}" text-anchor="end" font-family="${FONT_MONO}" font-size="10.5" fill="${PALETTE.fgDim}">${e.meta}</text>
                <text x="${x + 22}" y="${ry + 48}" font-family="${FONT_SANS}" font-size="18" font-weight="700" fill="${PALETTE.fg}">${esc(e.title)}</text>
                <rect x="${x + 22}" y="${ry + 62}" width="${240 - i * 24}" height="6" fill="${PALETTE.borderStrong}" rx="1" />
                <rect x="${x + 22}" y="${ry + 74}" width="${165 + i * 18}" height="5" fill="${PALETTE.border}" rx="1" />
              </g>`;
        })
        .join("\n");

    return `
      <g>
        <rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${PALETTE.card}" stroke="${PALETTE.borderStrong}" stroke-width="1.2" />
        ${brackets(x - 1, y - 1, w + 2, h + 2, 10, PALETTE.primary, 1.8)}
        <rect x="${x}" y="${y}" width="${w}" height="38" fill="${PALETTE.muted}" />
        <line x1="${x}" y1="${y + 38}" x2="${x + w}" y2="${y + 38}" stroke="${PALETTE.border}" stroke-width="1" />
        <text x="${x + 18}" y="${y + 23}" font-family="${FONT_MONO}" font-size="11" letter-spacing="1.6">
          <tspan fill="${PALETTE.primary}">//</tspan><tspan dx="6" fill="${PALETTE.fg}">LATEST ENTRIES</tspan>
        </text>
        <text x="${x + w - 18}" y="${y + 23}" text-anchor="end" font-family="${FONT_MONO}" font-size="10.5" fill="${PALETTE.primary}">RSS / ATOM</text>
        ${rows}
        <rect x="${x}" y="${y + h - 30}" width="${w}" height="30" fill="${PALETTE.muted}" />
        <line x1="${x}" y1="${y + h - 30}" x2="${x + w}" y2="${y + h - 30}" stroke="${PALETTE.border}" stroke-width="1" />
        <text x="${x + 18}" y="${y + h - 11}" font-family="${FONT_MONO}" font-size="10.5" fill="${PALETTE.fgDim}">MDX · CODE · NOTES</text>
        <text x="${x + w - 18}" y="${y + h - 11}" text-anchor="end" font-family="${FONT_MONO}" font-size="10.5" fill="${PALETTE.fgMuted}">READ ARCHIVE →</text>
      </g>`;
}

function projectsRightPanel() {
    const x = 716;
    const y = 122;
    const w = 384;
    const h = 382;
    return `
      <g>
        <rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${PALETTE.card}" stroke="${PALETTE.borderStrong}" stroke-width="1.2" />
        ${brackets(x - 1, y - 1, w + 2, h + 2, 10, PALETTE.primary, 1.8)}
        <rect x="${x}" y="${y}" width="${w}" height="38" fill="${PALETTE.muted}" />
        <line x1="${x}" y1="${y + 38}" x2="${x + w}" y2="${y + 38}" stroke="${PALETTE.border}" stroke-width="1" />
        <text x="${x + 18}" y="${y + 23}" font-family="${FONT_MONO}" font-size="11" letter-spacing="1.6">
          <tspan fill="${PALETTE.primary}">//</tspan><tspan dx="6" fill="${PALETTE.fg}">CASE STUDIES</tspan>
        </text>
        <text x="${x + w - 18}" y="${y + 23}" text-anchor="end" font-family="${FONT_MONO}" font-size="10.5" fill="${PALETTE.primary}">SHIPPED</text>

        <!-- Featured wireframe tile -->
        <rect x="${x + 18}" y="${y + 54}" width="${w - 36}" height="156" fill="${PALETTE.bg}" stroke="${PALETTE.borderStrong}" stroke-width="1" />
        <rect x="${x + 18}" y="${y + 54}" width="${w - 36}" height="82" fill="${PALETTE.muted}" />
        <!-- Mini UI wireframe lines inside featured cover -->
        <rect x="${x + 34}" y="${y + 68}" width="64" height="16" fill="${PALETTE.bg}" stroke="${PALETTE.primary}" stroke-width="1" />
        <text x="${x + 66}" y="${y + 80}" text-anchor="middle" font-family="${FONT_MONO}" font-size="9" font-weight="700" fill="${PALETTE.primary}">FEATURED</text>
        <rect x="${x + 34}" y="${y + 96}" width="180" height="8" fill="${PALETTE.borderStrong}" rx="1" />
        <rect x="${x + 34}" y="${y + 112}" width="120" height="6" fill="${PALETTE.border}" rx="1" />
        <circle cx="${x + w - 58}" cy="${y + 95}" r="22" fill="none" stroke="${PALETTE.primary}" stroke-width="1.5" opacity="0.6" />
        <circle cx="${x + w - 58}" cy="${y + 95}" r="8" fill="${PALETTE.primary}" opacity="0.3" />
        <text x="${x + 32}" y="${y + 160}" font-family="${FONT_MONO}" font-size="10.5" fill="${PALETTE.primary}">01 · FULL-STACK WEB</text>
        <text x="${x + 32}" y="${y + 184}" font-family="${FONT_SANS}" font-size="16" font-weight="700" fill="${PALETTE.fg}">Design Systems &amp; Platforms</text>
        <text x="${x + 32}" y="${y + 201}" font-family="${FONT_MONO}" font-size="10" fill="${PALETTE.fgDim}">NEXT.JS · TYPESCRIPT · TAILWIND</text>

        <!-- Two secondary tiles -->
        <rect x="${x + 18}" y="${y + 224}" width="168" height="114" fill="${PALETTE.bg}" stroke="${PALETTE.border}" stroke-width="1" />
        <rect x="${x + 18}" y="${y + 224}" width="168" height="48" fill="${PALETTE.muted}" />
        <path d="M${x + 34} ${y + 258}L${x + 64} ${y + 240}L${x + 92} ${y + 252}L${x + 126} ${y + 236}L${x + 168} ${y + 250}" fill="none" stroke="${PALETTE.primary}" stroke-width="1.6" />
        <text x="${x + 30}" y="${y + 292}" font-family="${FONT_MONO}" font-size="10" fill="${PALETTE.fgDim}">02 · TOOLS</text>
        <text x="${x + 30}" y="${y + 312}" font-family="${FONT_SANS}" font-size="13.5" font-weight="700" fill="${PALETTE.fg}">CLI &amp; Packages</text>
        <text x="${x + 30}" y="${y + 328}" font-family="${FONT_MONO}" font-size="9.5" fill="${PALETTE.primary}">OPEN SOURCE →</text>

        <rect x="${x + 198}" y="${y + 224}" width="168" height="114" fill="${PALETTE.bg}" stroke="${PALETTE.border}" stroke-width="1" />
        <rect x="${x + 198}" y="${y + 224}" width="168" height="48" fill="${PALETTE.muted}" />
        <rect x="${x + 214}" y="${y + 236}" width="54" height="24" fill="none" stroke="${PALETTE.sky}" stroke-width="1.2" opacity="0.8" />
        <rect x="${x + 278}" y="${y + 236}" width="72" height="24" fill="${PALETTE.primary}" opacity="0.2" stroke="${PALETTE.primary}" stroke-width="1" />
        <text x="${x + 210}" y="${y + 292}" font-family="${FONT_MONO}" font-size="10" fill="${PALETTE.fgDim}">03 · UI / UX</text>
        <text x="${x + 210}" y="${y + 312}" font-family="${FONT_SANS}" font-size="13.5" font-weight="700" fill="${PALETTE.fg}">Product Interfaces</text>
        <text x="${x + 210}" y="${y + 328}" font-family="${FONT_MONO}" font-size="9.5" fill="${PALETTE.primary}">CASE STUDY →</text>

        <rect x="${x}" y="${y + h - 30}" width="${w}" height="30" fill="${PALETTE.muted}" />
        <line x1="${x}" y1="${y + h - 30}" x2="${x + w}" y2="${y + h - 30}" stroke="${PALETTE.border}" stroke-width="1" />
        <text x="${x + 18}" y="${y + h - 11}" font-family="${FONT_MONO}" font-size="10.5" fill="${PALETTE.fgDim}">LIVE DEMOS · SOURCE CODE</text>
        <text x="${x + w - 18}" y="${y + h - 11}" text-anchor="end" font-family="${FONT_MONO}" font-size="10.5" fill="${PALETTE.fgMuted}">EXPLORE →</text>
      </g>`;
}

function aboutRightPanel(portraitDataUri) {
    const x = 746;
    const y = 114;
    const w = 344;
    const h = 398;
    return `
      <g>
        <rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${PALETTE.card}" stroke="${PALETTE.borderStrong}" stroke-width="1.2" />
        ${brackets(x - 1, y - 1, w + 2, h + 2, 12, PALETTE.primary, 2)}

        <!-- Portrait stage -->
        <defs>
          <clipPath id="portrait-clip">
            <rect x="${x + 14}" y="${y + 14}" width="${w - 28}" height="320" />
          </clipPath>
        </defs>
        <rect x="${x + 14}" y="${y + 14}" width="${w - 28}" height="320" fill="${PALETTE.bg}" />
        <rect x="${x + 14}" y="${y + 14}" width="${w - 28}" height="320" fill="url(#dotgrid)" />
        <image
          href="${portraitDataUri}"
          x="${x + 14}"
          y="${y + 14}"
          width="${w - 28}"
          height="320"
          preserveAspectRatio="xMidYMid slice"
          clip-path="url(#portrait-clip)"
        />
        <!-- Subtle inner edge vignette so full-bleed photo sits cleanly in the dark blueprint frame -->
        <rect x="${x + 14}" y="${y + 14}" width="${w - 28}" height="320" fill="${PALETTE.bg}" opacity="0.12" />
        <rect x="${x + 14}" y="${y + 14}" width="${w - 28}" height="320" fill="none" stroke="${PALETTE.borderStrong}" stroke-width="1" />

        <!-- Figure caption -->
        <line x1="${x}" y1="${y + 348}" x2="${x + w}" y2="${y + 348}" stroke="${PALETTE.border}" stroke-width="1" stroke-dasharray="3 3" />
        <text x="${x + 18}" y="${y + 378}" font-family="${FONT_MONO}" font-size="11.5" letter-spacing="1.5">
          <tspan fill="${PALETTE.primary}" font-weight="700">FIG 01</tspan>
          <tspan fill="${PALETTE.fgDim}">  ·  </tspan>
          <tspan fill="${PALETTE.fgMuted}">LEAT SOPHAT</tspan>
        </text>
        <text x="${x + w - 18}" y="${y + 378}" text-anchor="end" font-family="${FONT_MONO}" font-size="11" fill="${PALETTE.fgDim}">SINCE 2020</text>
      </g>`;
}

function contactRightPanel() {
    const x = 716;
    const y = 122;
    const w = 384;
    const h = 382;
    const channels = [
        { n: "01", name: "email", handle: "info.sophat@gmail.com", arrow: "→" },
        { n: "02", name: "github", handle: "github.com/pphatdev", arrow: "↗" },
        { n: "03", name: "linkedin", handle: "linkedin.com/in/pphatdev", arrow: "↗" },
        { n: "04", name: "x", handle: "x.com/pphatdev", arrow: "↗" },
    ];
    const rows = channels
        .map((c, i) => {
            const ry = y + 72 + i * 68;
            return `
              <g>
                ${i > 0 ? `<line x1="${x + 20}" y1="${ry - 24}" x2="${x + w - 20}" y2="${ry - 24}" stroke="${PALETTE.border}" stroke-width="1" stroke-dasharray="3 3" />` : ""}
                <text x="${x + 22}" y="${ry + 6}" font-family="${FONT_MONO}" font-size="12" font-weight="700" fill="${PALETTE.primary}">${c.n}</text>
                <text x="${x + 56}" y="${ry + 6}" font-family="${FONT_MONO}" font-size="13" font-weight="700" fill="${PALETTE.fg}">${c.name}</text>
                <text x="${x + 136}" y="${ry + 6}" font-family="${FONT_MONO}" font-size="11.5" fill="${PALETTE.fgMuted}">${esc(c.handle)}</text>
                <text x="${x + w - 22}" y="${ry + 6}" text-anchor="end" font-family="${FONT_MONO}" font-size="14" fill="${PALETTE.primary}">${c.arrow}</text>
              </g>`;
        })
        .join("\n");

    return `
      <g>
        <rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${PALETTE.card}" stroke="${PALETTE.borderStrong}" stroke-width="1.2" />
        ${brackets(x - 1, y - 1, w + 2, h + 2, 10, PALETTE.primary, 1.8)}
        <rect x="${x}" y="${y}" width="${w}" height="38" fill="${PALETTE.muted}" />
        <line x1="${x}" y1="${y + 38}" x2="${x + w}" y2="${y + 38}" stroke="${PALETTE.border}" stroke-width="1" />
        <text x="${x + 18}" y="${y + 23}" font-family="${FONT_MONO}" font-size="11" letter-spacing="1.6">
          <tspan fill="${PALETTE.primary}">//</tspan><tspan dx="6" fill="${PALETTE.fg}">CHANNELS</tspan>
        </text>
        <text x="${x + w - 18}" y="${y + 23}" text-anchor="end" font-family="${FONT_MONO}" font-size="10.5" fill="${PALETTE.primary}">UTC+7</text>
        ${rows}
        <rect x="${x}" y="${y + h - 42}" width="${w}" height="42" fill="${PALETTE.muted}" />
        <line x1="${x}" y1="${y + h - 42}" x2="${x + w}" y2="${y + h - 42}" stroke="${PALETTE.border}" stroke-width="1" />
        <circle cx="${x + 26}" cy="${y + h - 21}" r="4" fill="${PALETTE.primary}" />
        <text x="${x + 40}" y="${y + h - 17}" font-family="${FONT_MONO}" font-size="11.5" fill="${PALETTE.fg}">AVAILABLE FOR PROJECTS &amp; CONSULTING</text>
      </g>`;
}

function svgFileDataUri(relPath) {
    const raw = readFileSync(join(LOGO_DIR, relPath), "utf8");
    return `data:image/svg+xml;base64,${Buffer.from(raw, "utf8").toString("base64")}`;
}

function dotMatrixGlyph(x, y, width) {
    const grid = [
        ".HHHHHHH.....xxx",
        "HHHHHHHH....xxxx",
        "HHHHHHHH....xxxx",
        ".HHxxxx.....xxxx",
        ".xxxxxxxx...xxxx",
        "xxxxxxxxx....xxx",
        "xxxx..xxxx...xxx",
        "xxx...xxxx...xxx",
        "xxxx..xxxx..xxxx",
        "xxxxx.xxxxx.xxxx",
        "xxxxx..xxxxxxxx.",
        "xxxx....xxxxxx..",
    ];
    const scale = width / 160;
    const circles = [];
    for (let ry = 0; ry < grid.length; ry++) {
        for (let rx = 0; rx < grid[ry].length; rx++) {
            const ch = grid[ry][rx];
            if (ch === ".") continue;
            const fill = ch === "H" ? PALETTE.primary : PALETTE.fg;
            circles.push(`<circle cx="${rx * 10 + 5}" cy="${ry * 10 + 5}" r="4.5" fill="${fill}" />`);
        }
    }
    return `<g transform="translate(${x}, ${y}) scale(${scale})">${circles.join("")}</g>`;
}

function cornerTicks(x, y, w, h, color, size = 6, inset = 7) {
    return `
      <g stroke="${color}" stroke-width="1" fill="none">
        <path d="M${x + inset} ${y + inset + size}V${y + inset}H${x + inset + size}" />
        <path d="M${x + w - inset - size} ${y + inset}H${x + w - inset}V${y + inset + size}" />
        <path d="M${x + inset} ${y + h - inset - size}V${y + h - inset}H${x + inset + size}" />
        <path d="M${x + w - inset - size} ${y + h - inset}H${x + w - inset}V${y + h - inset - size}" />
      </g>`;
}

function brandRightPanel() {
    const x = 646;
    const y = 114;
    const w = 454;
    const h = 398;

    const lightUri = svgFileDataUri("default/light.svg");
    const darkUri = svgFileDataUri("default/dark.svg");
    const seasonal = [
        { code: "KNY", tag: "APR", uri: svgFileDataUri("khmer-new-year/dark.svg") },
        { code: "PCHUM", tag: "OCT", uri: svgFileDataUri("pchum-ben/dark.svg") },
        { code: "OM TOUK", tag: "NOV", uri: svgFileDataUri("om-touk/dark.svg") },
        { code: "XMAS", tag: "DEC", uri: svgFileDataUri("christmas/dark.svg") },
    ];

    // Row 1: 3 primary plates (3 * 134 + 2 * 10 = 422px)
    const r1Y = y + 50; // 164
    const r1W = 134;
    const r1StageH = 112;
    const r1FootH = 26;
    const r1H = r1StageH + r1FootH; // 138

    const primaryTiles = [
        {
            num: "01",
            label: "LIGHT INK",
            bg: "#fafdfc",
            tick: "rgba(12,16,20,0.22)",
            stroke: PALETTE.borderStrong,
            art: (tx) => `<image href="${lightUri}" x="${tx + 27}" y="${r1Y + 16}" width="80" height="80" />`,
        },
        {
            num: "02",
            label: "DARK INK",
            bg: PALETTE.bg,
            tick: "rgba(52,211,153,0.38)",
            stroke: PALETTE.primary,
            art: (tx) => `<image href="${darkUri}" x="${tx + 27}" y="${r1Y + 16}" width="80" height="80" />`,
        },
        {
            num: "03",
            label: "DOT MATRIX",
            bg: PALETTE.bg,
            tick: "rgba(243,246,248,0.2)",
            stroke: PALETTE.borderStrong,
            art: (tx) => dotMatrixGlyph(tx + 29, r1Y + 28, 76),
        },
    ]
        .map((t, i) => {
            const tx = x + 16 + i * (r1W + 10);
            return `
              <g>
                <rect x="${tx}" y="${r1Y}" width="${r1W}" height="${r1StageH}" fill="${t.bg}" />
                ${t.bg === PALETTE.bg ? `<rect x="${tx}" y="${r1Y}" width="${r1W}" height="${r1StageH}" fill="url(#dotgrid)" />` : ""}
                ${cornerTicks(tx, r1Y, r1W, r1StageH, t.tick)}
                ${t.art(tx)}
                <rect x="${tx}" y="${r1Y + r1StageH}" width="${r1W}" height="${r1FootH}" fill="${PALETTE.muted}" />
                <line x1="${tx}" y1="${r1Y + r1StageH}" x2="${tx + r1W}" y2="${r1Y + r1StageH}" stroke="${PALETTE.border}" stroke-width="1" />
                <rect x="${tx}" y="${r1Y}" width="${r1W}" height="${r1H}" fill="none" stroke="${t.stroke}" stroke-width="1" />
                <text x="${tx + 10}" y="${r1Y + r1StageH + 17}" font-family="${FONT_MONO}" font-size="9.5" letter-spacing="1">
                  <tspan fill="${PALETTE.primary}" font-weight="700">${t.num}</tspan>
                  <tspan dx="5" fill="${PALETTE.fg}">${t.label}</tspan>
                </text>
              </g>`;
        })
        .join("\n");

    // Row 2: 4 seasonal event plates (4 * 98 + 3 * 10 = 422px)
    const r2Y = r1Y + r1H + 12; // 314
    const r2W = 98;
    const r2StageH = 126;
    const r2FootH = 26;
    const r2H = r2StageH + r2FootH; // 152

    const seasonalTiles = seasonal
        .map((s, i) => {
            const tx = x + 16 + i * (r2W + 10);
            return `
              <g>
                <rect x="${tx}" y="${r2Y}" width="${r2W}" height="${r2StageH}" fill="${PALETTE.bg}" />
                <rect x="${tx}" y="${r2Y}" width="${r2W}" height="${r2StageH}" fill="url(#dotgrid)" />
                ${cornerTicks(tx, r2Y, r2W, r2StageH, "rgba(243,246,248,0.16)", 5, 6)}
                <image href="${s.uri}" x="${tx + 7}" y="${r2Y + 21}" width="84" height="84" />
                <rect x="${tx}" y="${r2Y + r2StageH}" width="${r2W}" height="${r2FootH}" fill="${PALETTE.muted}" />
                <line x1="${tx}" y1="${r2Y + r2StageH}" x2="${tx + r2W}" y2="${r2Y + r2StageH}" stroke="${PALETTE.border}" stroke-width="1" />
                <rect x="${tx}" y="${r2Y}" width="${r2W}" height="${r2H}" fill="none" stroke="${PALETTE.borderStrong}" stroke-width="1" />
                <text x="${tx + 8}" y="${r2Y + r2StageH + 17}" font-family="${FONT_MONO}" font-size="9" font-weight="700" letter-spacing="0.6" fill="${PALETTE.fg}">${s.code}</text>
                <text x="${tx + r2W - 8}" y="${r2Y + r2StageH + 17}" text-anchor="end" font-family="${FONT_MONO}" font-size="8.5" fill="${PALETTE.primary}">${s.tag}</text>
              </g>`;
        })
        .join("\n");

    return `
      <g>
        <rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${PALETTE.card}" stroke="${PALETTE.borderStrong}" stroke-width="1.2" />
        ${brackets(x - 1, y - 1, w + 2, h + 2, 10, PALETTE.primary, 1.8)}
        <!-- Header bar -->
        <rect x="${x}" y="${y}" width="${w}" height="36" fill="${PALETTE.muted}" />
        <line x1="${x}" y1="${y + 36}" x2="${x + w}" y2="${y + 36}" stroke="${PALETTE.border}" stroke-width="1" />
        <text x="${x + 16}" y="${y + 23}" font-family="${FONT_MONO}" font-size="11" letter-spacing="1.6">
          <tspan fill="${PALETTE.primary}">//</tspan><tspan dx="6" fill="${PALETTE.fg}">LOGO SPECIMENS</tspan><tspan dx="8" fill="${PALETTE.fgDim}">· 07 PLATES</tspan>
        </text>
        <text x="${x + w - 16}" y="${y + 23}" text-anchor="end" font-family="${FONT_MONO}" font-size="10.5" fill="${PALETTE.primary}">15 FILES</text>

        ${primaryTiles}
        ${seasonalTiles}

        <!-- Bottom bar -->
        <rect x="${x}" y="${y + h - 30}" width="${w}" height="30" fill="${PALETTE.muted}" />
        <line x1="${x}" y1="${y + h - 30}" x2="${x + w}" y2="${y + h - 30}" stroke="${PALETTE.border}" stroke-width="1" />
        <text x="${x + 16}" y="${y + h - 11}" font-family="${FONT_MONO}" font-size="10" fill="${PALETTE.fgMuted}">
          <tspan fill="${PALETTE.primary}" font-weight="700">ល</tspan> = លាត (LEAT)   ·   <tspan fill="${PALETTE.fg}" font-weight="700">ស</tspan> = សុផាត (SOPHAT)
        </text>
        <text x="${x + w - 16}" y="${y + h - 11}" text-anchor="end" font-family="${FONT_MONO}" font-size="10" fill="${PALETTE.primary}">SVG · PNG →</text>
      </g>`;
}

/** Crisp blueprint fallback placeholder SVG (dark-surface friendly, 1200×630) */
function blueprintPlaceholderSvg() {
    return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <defs>
    <pattern id="p-dots" width="24" height="24" patternUnits="userSpaceOnUse">
      <circle cx="2" cy="2" r="1.2" fill="${PALETTE.fg}" fill-opacity="0.09" />
    </pattern>
    <pattern id="p-hatch" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
      <line x1="0" y1="0" x2="0" y2="12" stroke="${PALETTE.fg}" stroke-opacity="0.045" stroke-width="1" />
    </pattern>
    <radialGradient id="p-glow" cx="50%" cy="50%" r="55%">
      <stop offset="0%" stop-color="${PALETTE.primary}" stop-opacity="0.14" />
      <stop offset="100%" stop-color="${PALETTE.primary}" stop-opacity="0" />
    </radialGradient>
  </defs>
  <rect width="${W}" height="${H}" fill="${PALETTE.bg}" />
  <rect width="${W}" height="${H}" fill="url(#p-hatch)" />
  <rect x="48" y="40" width="${W - 96}" height="${H - 80}" fill="${PALETTE.card}" stroke="${PALETTE.border}" stroke-width="1.25" />
  <rect x="48" y="40" width="${W - 96}" height="${H - 80}" fill="url(#p-dots)" />
  <rect x="48" y="40" width="${W - 96}" height="${H - 80}" fill="url(#p-glow)" />
  ${brackets(47, 39, W - 94, H - 78, 16, PALETTE.primary, 2)}
  <!-- Crosshairs -->
  <line x1="48" y1="${H / 2}" x2="${W - 48}" y2="${H / 2}" stroke="${PALETTE.border}" stroke-width="1" stroke-dasharray="4 6" />
  <line x1="${W / 2}" y1="40" x2="${W / 2}" y2="${H - 40}" stroke="${PALETTE.border}" stroke-width="1" stroke-dasharray="4 6" />
  <!-- Center emblem -->
  <rect x="${W / 2 - 96}" y="${H / 2 - 96}" width="192" height="192" fill="${PALETTE.bg}" stroke="${PALETTE.borderStrong}" stroke-width="1.25" />
  ${brackets(W / 2 - 97, H / 2 - 97, 194, 194, 12, PALETTE.primary, 2)}
  ${brandMark(W / 2 - 64, H / 2 - 68, 128, PALETTE.primary, PALETTE.fg)}
  <text x="${W / 2}" y="${H / 2 + 136}" text-anchor="middle" font-family="${FONT_MONO}" font-size="14" letter-spacing="3" fill="${PALETTE.fgMuted}">
    <tspan fill="${PALETTE.primary}">//</tspan><tspan dx="8">PPHAT.ME · COVER</tspan>
  </text>
</svg>`;
}

function hasCommand(cmd) {
    try {
        execFileSync("which", [cmd], { stdio: "ignore" });
        return true;
    } catch {
        return false;
    }
}

const USE_RSVG = hasCommand("rsvg-convert");
const USE_MAGICK = hasCommand("magick");

function embeddedNextFontCss() {
    const chunksDir = join(process.cwd(), ".next/static/chunks");
    const mediaDir = join(process.cwd(), ".next/static/media");
    if (!existsSync(chunksDir) || !existsSync(mediaDir)) return "";
    const cssFiles = readdirSync(chunksDir).filter((f) => f.endsWith(".css"));
    for (const file of cssFiles) {
        const css = readFileSync(join(chunksDir, file), "utf8");
        if (!css.includes("JetBrains Mono")) continue;
        const blocks = css.match(/@font-face\{[^}]+\}/g) ?? [];
        return blocks
            .filter((b) => /font-family:(JetBrains Mono|Plus Jakarta Sans|Kantumruy Pro)\b/.test(b))
            .map((b) =>
                b.replace(/url\(\.\.\/media\/([^)]+)\)/g, (m, mediaFile) => {
                    const p = join(mediaDir, mediaFile);
                    if (!existsSync(p)) return m;
                    return `url(data:font/woff2;base64,${readFileSync(p).toString("base64")})`;
                }),
            )
            .join("\n");
    }
    return "";
}

const EMBEDDED_FONT_CSS = embeddedNextFontCss();

function renderSvgToPng(svgContent, outPath) {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    if (USE_RSVG) {
        const tmpSvg = join(tmpdir(), `pphat-og-${id}.svg`);
        try {
            writeFileSync(tmpSvg, svgContent, "utf8");
            execFileSync("rsvg-convert", ["-w", String(W), "-h", String(H), "-o", outPath, tmpSvg]);
            return;
        } finally {
            try { unlinkSync(tmpSvg); } catch {}
        }
    }

    const tmpHtml = join(tmpdir(), `pphat-og-${id}.html`);
    try {
        writeFileSync(
            tmpHtml,
            `<!doctype html><html><head><meta charset="utf-8"><style>${EMBEDDED_FONT_CSS}\n*{margin:0;padding:0;box-sizing:border-box}html,body{width:${W}px;height:${H}px;overflow:hidden;background:${PALETTE.bg}}svg{display:block;width:${W}px;height:${H}px}</style></head><body>${svgContent}</body></html>`,
            "utf8",
        );
        execFileSync(
            "google-chrome",
            [
                "--headless",
                "--disable-gpu",
                "--no-sandbox",
                "--hide-scrollbars",
                "--force-device-scale-factor=1",
                `--window-size=${W},${H}`,
                `--screenshot=${outPath}`,
                `file://${tmpHtml}`,
            ],
            { stdio: "ignore" },
        );
    } finally {
        try { unlinkSync(tmpHtml); } catch {}
    }
}

function webpToBase64Png(inputPath) {
    if (!USE_MAGICK) {
        return `data:image/webp;base64,${readFileSync(inputPath).toString("base64")}`;
    }
    const tmpPng = join(tmpdir(), `pphat-portrait-${Date.now()}.png`);
    try {
        execFileSync("magick", [inputPath, "-resize", "600x600>", tmpPng]);
        const buf = readFileSync(tmpPng);
        return `data:image/png;base64,${buf.toString("base64")}`;
    } finally {
        try { unlinkSync(tmpPng); } catch {}
    }
}

const onlyArg = process.argv.find((a) => a.startsWith("--only="))?.slice("--only=".length);
const portraitUri = !onlyArg || onlyArg === "og-about.png" ? webpToBase64Png(AVATAR_WEBP) : "";

const cards = [
    {
        file: "og-home.png",
        svg: renderBlueprintCard({
            dwg: "PPH-000",
            title: "PORTFOLIO & JOURNAL",
            metaRight: "PHNOM PENH · KH",
            status: "OPEN TO WORK",
            route: "/",
            eyebrow: "LEAT SOPHAT · FRONT-END & UI/UX",
            headlineLines: [
                [{ text: "DESIGN IT.", accent: false }],
                [{ text: "BUILD IT.", accent: false }],
                [{ text: "SHIP IT.", accent: true }],
            ],
            subtitle: [
                "Senior Front-end Developer & UI/UX Designer.",
                "Taking products from Figma to production.",
            ],
            chips: ["React", "Next.js", "TypeScript", "UI / UX"],
            rightPanel: homeRightPanel(),
        }),
    },
    {
        file: "og-posts.png",
        svg: renderBlueprintCard({
            dwg: "PST-000",
            title: "JOURNAL INDEX",
            metaRight: "ARTICLES & NOTES",
            status: "PUBLISHED",
            route: "/posts",
            eyebrow: "WRITING · ENGINEERING JOURNAL",
            headlineLines: [
                [{ text: "JOURNAL", accent: false }],
                [{ text: "& ", accent: false }, { text: "NOTES.", accent: true }],
            ],
            subtitle: [
                "Deep dives, tutorials, and lessons learned",
                "building modern web interfaces & design systems.",
            ],
            chips: ["React", "Next.js", "TypeScript", "CSS"],
            rightPanel: postsRightPanel(),
        }),
    },
    {
        file: "og-projects.png",
        svg: renderBlueprintCard({
            dwg: "PRJ-000",
            title: "PROJECT INDEX",
            metaRight: "CASE STUDIES",
            status: "SHIPPED",
            route: "/projects",
            eyebrow: "WORK · SELECTED PROJECTS",
            headlineLines: [
                [{ text: "THINGS I'VE", accent: false }],
                [{ text: "SHIPPED.", accent: true }],
            ],
            subtitle: [
                "Web applications, platforms, developer CLIs,",
                "and design systems with full case studies.",
            ],
            chips: ["Apps", "Design Systems", "Open Source"],
            rightPanel: projectsRightPanel(),
        }),
    },
    {
        file: "og-about.png",
        svg: renderBlueprintCard({
            dwg: "AUT-000",
            title: "ABOUT ME · PROFILE",
            metaRight: "PHNOM PENH · KH",
            status: "OPEN TO WORK",
            route: "/about",
            eyebrow: "PROFILE · LEAT SOPHAT (PPHAT)",
            headlineLines: [
                [{ text: "LEAT", accent: false }],
                [{ text: "SOPHAT.", accent: true }],
            ],
            subtitle: [
                "Senior Front-end Developer at TURBOTECH &",
                "Freelance UI/UX Designer based in Cambodia.",
            ],
            chips: ["Front-end", "UI/UX", "TURBOTECH", "6+ Yrs"],
            rightPanel: aboutRightPanel(portraitUri),
        }),
    },
    {
        file: "og-contact.png",
        svg: renderBlueprintCard({
            dwg: "CTC-000",
            title: "CONTACT · INBOX",
            metaRight: "PHNOM PENH · UTC+7",
            status: "OPEN TO WORK",
            route: "/contact",
            eyebrow: "COLLABORATE · SAY HI",
            headlineLines: [
                [{ text: "GET IN", accent: false }],
                [{ text: "TOUCH.", accent: true }],
            ],
            subtitle: [
                "Have a project, product idea, or role in mind?",
                "Let's build something crisp and fast together.",
            ],
            chips: ["Email", "GitHub", "LinkedIn", "X"],
            rightPanel: contactRightPanel(),
        }),
    },
    {
        file: "og-brand.png",
        svg: renderBlueprintCard({
            dwg: "BRD-001",
            title: "BRAND & LOGOS",
            metaRight: "PHNOM PENH · KH",
            status: "OFFICIAL",
            route: "/brand",
            eyebrow: "IDENTITY · KHMER LO SOR (ល+ស)",
            headlineLines: [
                [{ text: "BRAND", accent: false }],
                [{ text: "&", accent: false }, { text: "LOGOS.", accent: true }],
            ],
            subtitle: [
                "ល for លាត (LEAT) + ស for សុផាត (Sophat),",
                "dot-matrix glyph & seasonal event logos.",
            ],
            chips: ["SVG · PNG", "Light & Dark", "5 Editions"],
            rightPanel: brandRightPanel(),
        }),
    },
];

for (const card of cards) {
    if (onlyArg && card.file !== onlyArg) continue;
    const out = join(COVER_DIR, card.file);
    renderSvgToPng(card.svg, out);
    console.log(`✓ generated ${out}`);
}

if (!onlyArg) {
    // Keep public/assets/cover/home.png refreshed to the new v2.0 cover for any external links
    copyFileSync(join(COVER_DIR, "og-home.png"), join(COVER_DIR, "home.png"));
    console.log(`✓ updated ${join(COVER_DIR, "home.png")}`);

    // Generate crisp blueprint cover placeholders (SVG + 1200×630 PNG)
    const placeholderSvg = blueprintPlaceholderSvg();
    writeFileSync(join(PLACEHOLDER_DIR, "placeholder.svg"), placeholderSvg, "utf8");
    renderSvgToPng(placeholderSvg, join(PLACEHOLDER_DIR, "rectangle.png"));
    console.log(`✓ updated ${join(PLACEHOLDER_DIR, "placeholder.svg")} & rectangle.png`);
}
