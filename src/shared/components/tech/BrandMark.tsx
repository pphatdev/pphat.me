import React from "react";

/**
 * The ស glyph as a dot matrix: the original traced glyph sampled on a 12-row grid
 * (`H` the hook, `x` the body). In the wordmark it sits at the font's cap height, followed by
 * `./PPHAT` set in Bitcount Grid Double. public/logo.svg, public/mark.svg and the icons use the same grid.
 */
export const GLYPH_GRID = [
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

const U = 10; // one dot cell in viewBox units
const R = 4.5; // dot radius
const COLS = GLYPH_GRID[0].length;
const ROWS = GLYPH_GRID.length;
const DOTS = GLYPH_GRID.flatMap((row, y) => [...row].flatMap((ch, x) => (ch === "." ? [] : [{ x, y, ch }])));
/** viewBox height ÷ dot ink height, to size the glyph by its visible dots. */
const INK_TO_BOX = (ROWS * U) / (ROWS * U - 2 * (U / 2 - R));

type Props = {
    className?: string;
    style?: React.CSSProperties;
    /** Classes for the glyph body and its hook. Defaults follow the theme. */
    body?: string;
    accent?: string;
    title?: string;
};

/** The dot-matrix ស glyph as inline SVG. Set its height with `className` or `style`. */
export function BrandGlyph({ className = "", style, body = "fill-foreground", accent = "fill-primary", title }: Props) {
    return (
        <svg viewBox={`0 0 ${COLS * U} ${ROWS * U}`} className={className} style={style} role={title ? "img" : undefined} aria-label={title} aria-hidden={title ? undefined : true}>
            {DOTS.map(({ x, y, ch }) => (
                <circle key={`${x}-${y}`} cx={x * U + U / 2} cy={y * U + U / 2} r={R} className={ch === "H" ? accent : body} />
            ))}
        </svg>
    );
}

/**
 * `ស./PPHAT`: the dot glyph at the font's cap height (≈ 0.598em), then `./PPHAT` in
 * Bitcount Grid Double (`font-display`) with the period in the accent colour.
 * Size it with the parent's font size; `textClassName` styles the letters, `period` the dot.
 */
export function BrandWordmark({ className = "", textClassName = "", period = "text-primary", body, accent }: Omit<Props, "style" | "title"> & { textClassName?: string; period?: string }) {
    return (
        <span className={`whitespace-nowrap font-display font-normal ${className}`}>
            <BrandGlyph body={body} accent={accent} className="inline-block shrink-0 align-baseline" style={{ height: `${0.598 * INK_TO_BOX}em`, marginRight: "0.02em" }} />
            {/* CSS content, not text: the wordmark is only used as a faint watermark (footer) */}
            <span className={`${textClassName} after:content-['/PPHAT']`}>
                <span className={`${period} before:content-['.']`} />
            </span>
        </span>
    );
}
