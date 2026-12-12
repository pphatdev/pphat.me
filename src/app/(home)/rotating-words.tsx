"use client";

import { useEffect, useState } from "react";

const HOLD_MS = 2800;       // how long each word stays before the next one takes over
const STAGGER_MS = 45;      // delay between letters as a word drops in / out

/**
 * One headline phrase that cycles through `words`, letter by letter: the outgoing word's
 * letters drop away and fade (`word-out`), the incoming word's drop in from above
 * (`word-in`), each letter STAGGER_MS after the one before (globals.css).
 *
 * Every word is stacked in one grid cell (invisible but for the current and outgoing ones),
 * so the phrase is as wide as its longest word and the lines below never shift. The words are
 * decorative here (aria-hidden): the heading carries them as sr-only text. The server render
 * and reduced motion show the first word, still.
 */
export function RotatingWords({ words, className = "" }: { words: string[]; className?: string }) {
    const [state, setState] = useState({ index: 0, prev: -1 });

    useEffect(() => {
        if (words.length < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
        const t = setInterval(() => setState((s) => ({ index: (s.index + 1) % words.length, prev: s.index })), HOLD_MS);
        return () => clearInterval(t);
    }, [words.length]);

    return (
        <span aria-hidden="true" className={`inline-grid ${className}`}>
            {words.map((word, i) => {
                const current = i === state.index;
                const leaving = i === state.prev;
                // the first paint (and the server) shows the first word as is, without animating it in
                const animate = state.prev >= 0;
                return (
                    <span
                        key={current ? `${word}-in-${state.index}` : leaving ? `${word}-out-${state.prev}` : word}
                        className={`col-start-1 row-start-1 whitespace-nowrap ${current || leaving ? "" : "invisible"}`}
                    >
                        {[...word].map((ch, c) => (
                            <span
                                key={c}
                                className={`inline-block whitespace-pre ${animate && current ? "word-in" : ""} ${animate && leaving ? "word-out" : ""}`}
                                style={animate && (current || leaving) ? { animationDelay: `${c * STAGGER_MS}ms` } : undefined}
                            >
                                {ch}
                            </span>
                        ))}
                    </span>
                );
            })}
        </span>
    );
}
