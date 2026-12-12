import type { CSSProperties } from "react";

/**
 * A `.reveal` piece's turn in its section's opening (steps of 110ms, see `Reveal`). Kept out of
 * reveal.tsx so server components can call it (that file is a client module).
 */
export const at = (n: number) => ({ "--at": n }) as CSSProperties;
