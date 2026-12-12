import React from "react";

/**
 * HUD-style corner brackets for a `relative` parent; neutral unless `color` is given.
 * The wrapper is `display: contents` so it never takes a slot in a grid/flex parent.
 */
export function Brackets({ color, size = 10, inset = -1 }: { color?: string; size?: number; inset?: number }) {
    const base = "absolute pointer-events-none border-current";
    const st = (pos: React.CSSProperties): React.CSSProperties => ({ width: size, height: size, ...pos });
    return (
        <span aria-hidden className={`contents ${color ? "" : "text-muted-foreground/45"}`} style={color ? { color } : undefined}>
            <span className={`${base} border-t border-l`} style={st({ top: inset, left: inset })} />
            <span className={`${base} border-t border-r`} style={st({ top: inset, right: inset })} />
            <span className={`${base} border-b border-l`} style={st({ bottom: inset, left: inset })} />
            <span className={`${base} border-b border-r`} style={st({ bottom: inset, right: inset })} />
        </span>
    );
}
