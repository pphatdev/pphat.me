/**
 * A brand logo from `getSkill().icon`: a symbol in the shared sprite, drawn in the text colour, or
 * a full-colour logo in a file of its own. Decorative: put the name beside it. Size it with `className`.
 */
export function BrandIcon({ icon, className }: { icon: string; className?: string }) {
    if (!icon.includes("#")) {
        // eslint-disable-next-line @next/next/no-img-element -- a tiny SVG, nothing to optimise
        return <img src={icon} alt="" loading="lazy" className={className} />;
    }
    return (
        <svg aria-hidden="true" className={className}>
            <use href={icon} />
        </svg>
    );
}
