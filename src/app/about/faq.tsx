import Link from "next/link";
import { Brackets, GroupHeading } from "@/shared/components/ui/tech";
import type { FaqItem } from "@/shared/seo/structured-data";
import { FaqRails } from "./faq-rails";

const pad2 = (n: number) => String(n).padStart(2, "0");

/**
 * Visible FAQ sheet on /about: server-rendered <details> rows sharing the exact data
 * serialized into the page's FAQPage JSON-LD, so crawlers and visitors see identical answers.
 * From `lg`, rails on the section's two sides carry scroll-driven rulers and the questions in vertical type (faq-rails.tsx).
 */
export function SectionFaq({ items }: { items: FaqItem[] }) {
    if (!items.length) return null;

    return (
        <section id="faq" aria-labelledby="faq-h" className="scroll-mt-24 pt-16 sm:pt-20">
            <FaqRails names={items.map((item) => item.question)}>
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
                        <ol className="divide-y divide-border">
                            {items.map((item, i) => (
                                <li key={item.question}>
                                    <details open={i === 0} className="group">
                                        <summary className="flex cursor-pointer list-none items-center gap-4 px-5 py-4 transition-colors hover:bg-muted/25 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-primary sm:px-6 sm:py-5 [&::-webkit-details-marker]:hidden">
                                            <span aria-hidden="true" className="font-mono text-xs tabular-nums text-primary">
                                                {pad2(i + 1)}
                                            </span>
                                            <h3 className="min-w-0 flex-1 text-base font-semibold leading-snug text-foreground sm:text-[17px]">
                                                {item.question}
                                            </h3>
                                            <span
                                                aria-hidden="true"
                                                className="flex size-7 shrink-0 items-center justify-center border border-border font-mono text-sm leading-none text-muted-foreground transition-colors group-hover:border-primary/50 group-hover:text-foreground"
                                            >
                                                <span className="transition-transform duration-200 group-open:rotate-45">+</span>
                                            </span>
                                        </summary>

                                        <div className="border-t border-dashed border-border bg-muted/10 px-5 py-4 sm:px-6 sm:py-5 sm:pl-14">
                                            <p className="max-w-3xl text-sm leading-relaxed text-foreground/80 sm:text-base">
                                                {item.answer}
                                            </p>
                                            {item.links?.length ? (
                                                <ul className="mt-4 flex flex-wrap items-center gap-2 font-mono text-xs">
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
                    </div>
                </div>
            </FaqRails>
        </section>
    );
}
