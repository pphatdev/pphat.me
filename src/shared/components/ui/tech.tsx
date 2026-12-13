import React from "react";
import { cn } from "@/shared/libs/utils";
import { Brackets } from "@/shared/components/tech/Brackets";

/*
 * Sheet parts in the skills.pphat.me "technical drawing" style: square hairline
 * frames, neutral corner brackets, a dashed title strip of labelled cells and
 * lettered readout blocks. Server-safe, no client JS.
 */

export { Brackets };

/**
 * Dashed strip across the top of a sheet: `dwg pph-001 · title … · rev …`, then a
 * status square on the right. Scrolls sideways on narrow screens instead of wrapping.
 */
export function TitleStrip({ cells, status, pulse = true, className }: {
    cells: [label: string, value: React.ReactNode][];
    status?: React.ReactNode;
    pulse?: boolean;
    className?: string;
}) {
    return (
        <div className={cn("relative z-10 border-b border-dashed border-border bg-background/70 font-mono text-[10px] uppercase tracking-widest text-muted-foreground backdrop-blur-sm", className)}>
            <div className="mx-auto flex h-9 max-w-7xl items-stretch overflow-x-auto px-4 [scrollbar-width:none] sm:px-6">
                {cells.map(([label, value], i) => (
                    <span key={label} className={cn("flex shrink-0 items-center gap-2 px-3", i ? "border-l border-dashed border-border" : "pl-0")}>
                        <span className="text-muted-foreground/60">{label}</span>
                        <span className="text-foreground">{value}</span>
                    </span>
                ))}
                {status && (
                    <span className="ml-auto flex shrink-0 items-center gap-2 pl-3">
                        <span className={cn("size-1.5 bg-primary", pulse && "animate-pulse motion-reduce:animate-none")} aria-hidden="true" />
                        {status}
                    </span>
                )}
            </div>
        </div>
    );
}

export interface Readout {
    label: string;
    value: React.ReactNode;
    note?: string;
}

/** Drawing title block: lettered cells with a large display value and a small note. */
export function Readouts({ items, columns = 2, size = "lg", className }: {
    items: Readout[];
    columns?: 2 | 3 | 4;
    /** lg: display face (the default); md: compact mono, for a side panel; sm: sans. */
    size?: "lg" | "md" | "sm";
    className?: string;
}) {
    const grid = { 2: "grid-cols-2", 3: "grid-cols-3", 4: "grid-cols-2 sm:grid-cols-4" }[columns];
    return (
        <dl className={cn("relative grid border border-border bg-background/70 font-mono backdrop-blur-sm", grid, className)}>
            <Brackets size={8} inset={-1} />
            {items.map((item, i) => (
                <div
                    key={item.label}
                    className={cn(
                        "flex min-w-0 flex-col gap-0.5 px-4 py-3",
                        i % columns !== 0 && "border-l border-border",
                        i >= columns && "border-t border-border",
                        columns === 4 && i === 2 && "max-sm:border-l-0",
                        columns === 4 && i >= 2 && "max-sm:border-t",
                    )}
                >
                    <dt className="flex items-center justify-between text-[9px] uppercase tracking-widest text-muted-foreground">
                        {item.label}
                        <span className="tabular-nums text-muted-foreground/50">{String.fromCharCode(65 + i)}</span>
                    </dt>
                    <dd className={cn("tabular-nums text-foreground", { lg: "font-display text-3xl", md: "font-mono text-[15px] font-medium", sm: "font-sans text-base font-semibold" }[size])}>
                        {item.value}
                    </dd>
                    {item.note && <dd className="truncate text-[10px] text-muted-foreground/70">{item.note}</dd>}
                </div>
            ))}
        </dl>
    );
}

/** 11px mono label in the author-sheet style: `// author · profile`. */
export const LABEL = "font-mono text-[11px] uppercase tracking-[0.2em] text-muted-foreground";

const pad2 = (n: number) => String(n).padStart(2, "0");

/** Group heading on the author sheet: `// react ──────── 03`. */
export function GroupHeading({ id, label, count, className }: { id: string; label: string; count?: number; className?: string }) {
    return (
        <h2 id={id} className={cn("mb-3 flex items-center gap-3", LABEL, className)}>
            <span className="text-primary">{"//"}</span>
            {label}
            <span className="h-px flex-1 bg-border" />
            {count !== undefined && <span className="tabular-nums text-muted-foreground/60">{pad2(count)}</span>}
        </h2>
    );
}

/** Small bordered mono tag: `NEXT.JS`. */
export function Tag({ children, className }: { children: React.ReactNode; className?: string }) {
    return (
        <span className={cn("inline-block border border-border px-1.5 font-mono text-[10px] uppercase tracking-widest text-muted-foreground", className)}>
            {children}
        </span>
    );
}
