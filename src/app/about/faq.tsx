import Link from "next/link";
import { Brackets, GroupHeading } from "@/shared/components/ui/tech";
import type { FaqItem } from "@/shared/seo/structured-data";
import { FaqScroller } from "./faq-scroller";

const pad2 = (n: number) => String(n).padStart(2, "0");

/**
 * Visible FAQ sheet on /about: server-rendered <details> rows sharing the exact data
 * serialized into the page's FAQPage JSON-LD, so crawlers and visitors see identical answers.
 * From `md` the answers scroll inside a box between two rulers that read its scroll position,
 * with a question index on the left from `lg` (faq-scroller.tsx).
 */
export function SectionFaq({ items }: { items: FaqItem[] }) {
    if (!items.length) return null;

    return (
        <section id="faq" aria-labelledby="faq-h" className="scroll-mt-24 pt-16 sm:pt-20">
            <div className="flex flex-col gap-8">
                <div className="flex flex-col gap-4">
                    <GroupHeading id="faq-h" label="faq" count={items.length} className="mb-0" />
                    <div className="flex max-w-2xl flex-col gap-2">
                        <p className="font-display text-[clamp(1.75rem,4.5vw,2.5rem)] uppercase leading-[1.05] text-foreground">
                            Common <span className="text-primary">questions.</span>
                        </p>
                        <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
                            Quick answers about my work, stack, services, and how to get in touch.
                        </p>
                    </div>
                </div>

                <div className="relative border border-border bg-background">
                    <Brackets size={10} inset={-1} />

                    {/* title strip */}
                    <div className="flex h-9 items-stretch overflow-x-auto border-b border-dashed border-border font-mono text-[10px] uppercase tracking-widest text-muted-foreground [scrollbar-width:none]">
                        {([["sheet", "faq-001"], ["entries", pad2(items.length)], ["format", "q / a"]] as const).map(([label, value], i) => (
                            <span key={label} className={`flex shrink-0 items-center gap-2 px-4 ${i ? "border-l border-dashed border-border" : ""}`}>
                                <span>{label}</span>
                                <span className="text-foreground">{value}</span>
                            </span>
                        ))}
                        <span className="ml-auto flex shrink-0 items-center gap-2 px-4">
                            <span aria-hidden="true" className="size-1.5 bg-primary" />
                            answered
                        </span>
                    </div>

                    <FaqScroller questions={items.map((item) => item.question)}>
                        <ol className="divide-y divide-border">
                            {items.map((item, i) => (
                                <li key={item.question} id={`faq-${pad2(i + 1)}`} className="scroll-mt-24">
                                    <details open={i === 0} className="group relative">
                                        {/* accent bar on the row's edge: hover, and while open */}
                                        <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-0 w-px bg-transparent transition-colors group-open:bg-primary group-hover:bg-primary/60" />
                                        <summary className="flex cursor-pointer list-none items-center gap-4 px-5 py-4 transition-colors hover:bg-muted/25 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-primary sm:px-6 sm:py-5 [&::-webkit-details-marker]:hidden">
                                            <span
                                                aria-hidden="true"
                                                className="flex size-7 shrink-0 items-center justify-center border border-border font-mono text-[11px] tabular-nums text-muted-foreground transition-colors group-open:border-primary group-open:text-primary"
                                            >
                                                {pad2(i + 1)}
                                            </span>
                                            <h3 className="min-w-0 flex-1 text-base font-semibold leading-snug text-foreground sm:text-[17px]">
                                                {item.question}
                                            </h3>
                                            <span
                                                aria-hidden="true"
                                                className="flex size-7 shrink-0 items-center justify-center border border-border font-mono text-sm leading-none text-muted-foreground transition-colors group-hover:border-primary/50 group-hover:text-foreground"
                                            >
                                                <span className="transition-transform duration-200 group-open:rotate-45 motion-reduce:transition-none">+</span>
                                            </span>
                                        </summary>

                                        <div className="relative overflow-hidden border-t border-dashed border-border bg-muted/10 px-5 py-4 sm:px-6 sm:py-5 sm:pl-[4.25rem]">
                                            {/* huge faint index numeral, decoration only */}
                                            <span
                                                aria-hidden="true"
                                                data-label={pad2(i + 1)}
                                                className="pointer-events-none absolute -bottom-3 right-4 select-none font-display text-7xl leading-none text-foreground/10 before:content-[attr(data-label)] sm:text-8xl"
                                            />
                                            <p className="relative max-w-3xl text-sm leading-relaxed text-foreground/80 sm:text-base">
                                                {item.answer}
                                            </p>
                                            {item.links?.length ? (
                                                <ul className="relative mt-4 flex flex-wrap items-center gap-2 font-mono text-xs">
                                                    {item.links.map((link) => {
                                                        const external = /^https?:\/\//i.test(link.href);
                                                        const mail = link.href.startsWith("mailto:");
                                                        const cls = "inline-flex items-center gap-1.5 border border-border bg-background px-3 py-1.5 text-muted-foreground transition-colors hover:border-primary/60 hover:text-foreground";
                                                        return (
                                                            <li key={link.href}>
                                                                {external || mail ? (
                                                                    <a
                                                                        href={link.href}
                                                                        {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                                                                        className={cls}
                                                                    >
                                                                        {link.label}
                                                                        <span aria-hidden="true">{mail ? "→" : "↗"}</span>
                                                                    </a>
                                                                ) : (
                                                                    <Link href={link.href} className={cls}>
                                                                        {link.label}
                                                                        <span aria-hidden="true">→</span>
                                                                    </Link>
                                                                )}
                                                            </li>
                                                        );
                                                    })}
                                                </ul>
                                            ) : null}
                                        </div>
                                    </details>
                                </li>
                            ))}
                        </ol>
                    </FaqScroller>
                </div>
            </div>
        </section>
    );
}
