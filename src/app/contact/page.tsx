import Link from "next/link";
import { Metadata } from "next";
import { OPEN_TO_WORK } from "@/app/(home)/profile";
import { Brackets, Readouts, TitleStrip } from "@/shared/components/ui/tech";
import contacts from "@/shared/data/contact.json";
import { OG_IMAGES, openGraphBase, twitterBase } from "@/shared/seo/site";
import { contactPageStructuredData, JsonLd } from "@/shared/seo/structured-data";
import { ContactForm } from "./contact-form";

const description = "Get in touch with LEAT Sophat. I'm always open to discussing new projects, creative ideas or opportunities to be part of your vision.";

export const metadata: Metadata = {
    title: "Contact",
    description,
    alternates: { canonical: "/contact", types: { "text/markdown": "/contact/llms.txt" } },
    openGraph: {
        ...openGraphBase,
        title: "Contact LEAT Sophat",
        description,
        url: "/contact",
        images: [OG_IMAGES.contact],
    },
    twitter: {
        ...twitterBase,
        title: "Contact LEAT Sophat",
        description,
        images: [{ url: OG_IMAGES.contact.url, alt: OG_IMAGES.contact.alt }],
    },
};

const pad2 = (n: number) => String(n).padStart(2, "0");

/** How a channel reads in the list: the address for email, else host/handle without the scheme. */
function channelLabel(href: string, handle: string): string {
    if (href.startsWith("mailto:")) return href.slice("mailto:".length);
    try {
        const url = new URL(href);
        return `${url.host.replace(/^www\./, "")}${url.pathname}`.replace(/\/$/, "");
    } catch {
        return handle;
    }
}

/** Contact is one sheet: who and how to reach me on the left, the message form on the right. */
export default function Contact() {
    const email = contacts.find((c) => c.href.startsWith("mailto:"))?.href.slice("mailto:".length) ?? "info.sophat@gmail.com";
    // email first, then the profiles in the file's order
    const channels = [...contacts].sort((a, b) => Number(b.href.startsWith("mailto:")) - Number(a.href.startsWith("mailto:")));

    return (
        <>
            <JsonLd data={contactPageStructuredData(description)} />
            <main className="mx-auto w-full max-w-7xl px-4 pb-16 sm:px-6">
            <nav aria-label="Breadcrumb" className="mt-6 font-mono text-xs text-muted-foreground sm:mt-10">
                <Link href="/" className="text-muted-foreground hover:text-foreground">home</Link>
                {" / "}
                <span className="text-foreground" aria-current="page">contact</span>
            </nav>

            <div className="relative mt-4 border bg-background bg-dot-grid">
                <Brackets size={10} />
                <TitleStrip
                    cells={[["dwg", "ctc-000"], ["title", "get in touch"], ["based", "phnom penh · utc+7"]]}
                    status={OPEN_TO_WORK ? "open to work" : undefined}
                />

                <div className="grid gap-10 p-6 sm:p-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] lg:gap-12">
                    {/* who and how */}
                    <div className="flex min-w-0 flex-col gap-6">
                        <p className="font-mono text-[13px] text-primary">{"// contact · inbox"}</p>
                        <h1 className="font-display text-5xl uppercase leading-[1.05] sm:text-7xl">
                            Get in <span className="text-primary">touch.</span>
                        </h1>
                        <p className="max-w-md text-base leading-relaxed text-foreground/80 sm:text-[17px]">
                            I&apos;m always open to discussing new projects, creative ideas or opportunities to be part of your vision.
                        </p>
                        <Readouts
                            size="md"
                            className="max-w-md"
                            items={[
                                { label: "status", value: <span className="text-primary">{OPEN_TO_WORK ? "open to work" : "busy"}</span> },
                                { label: "based", value: "phnom penh" },
                                { label: "time", value: "utc+7" },
                                { label: "channels", value: pad2(channels.length) },
                            ]}
                        />

                        <div className="max-w-md">
                            <p className="border-b border-foreground pb-2.5 font-mono text-xs text-muted-foreground">{"// elsewhere"}</p>
                            <ul aria-label="Channels" className="font-mono text-sm">
                                {channels.map((channel, i) => {
                                    const mail = channel.href.startsWith("mailto:");
                                    return (
                                        <li key={channel.href}>
                                            <a
                                                href={channel.href}
                                                {...(mail ? {} : { target: "_blank", rel: "noopener noreferrer" })}
                                                className="group flex items-center gap-3 border-b border-dashed border-border py-3 text-muted-foreground transition-colors hover:text-foreground"
                                            >
                                                <span className="tabular-nums text-xs text-primary">{pad2(i + 1)}</span>
                                                <span className="w-20 shrink-0 lowercase text-foreground">{channel.title}</span>
                                                <span className="min-w-0 flex-1 truncate text-xs">{channelLabel(channel.href, channel.handle)}</span>
                                                <span aria-hidden="true" className="transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5">{mail ? "→" : "↗"}</span>
                                            </a>
                                        </li>
                                    );
                                })}
                            </ul>
                        </div>
                    </div>

                    {/* the message panel */}
                    <div className="min-w-0 self-start">
                        <ContactForm email={email} />
                    </div>
                </div>
            </div>
        </main>
        </>
    );
}
