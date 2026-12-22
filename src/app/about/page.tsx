import Image from "next/image";
import Link from "next/link";
import { Metadata } from "next";
import { SectionExperience } from "@/app/(home)/experience";
import { experiencesData } from "@/app/(home)/experience-data";
import { careerStart, currentRole } from "@/app/(home)/profile";
import { EventLogoMark } from "@/shared/components/tech/EventLogo";
import { Brackets } from "@/shared/components/ui/tech";
import { faqData } from "@/shared/data";
import { LOGO_EVENTS } from "@/shared/libs/event-logo";
import { BRAND_LOGOS } from "@/shared/seo/logos";
import { OG_IMAGES, openGraphBase, twitterBase } from "@/shared/seo/site";
import { JsonLd, profilePageStructuredData } from "@/shared/seo/structured-data";
import { SectionFaq } from "./faq";
import { AboutProfile } from "./profile";

const description = "I am Leat Sophat (LEAT Sophat, PPhat), a Senior Front-end Developer and Freelance UI/UX Designer from Phnom Penh, Cambodia. Learn more about my journey, skills, and experience.";

export const metadata: Metadata = {
    title: "About",
    description,
    alternates: { canonical: "/about", types: { "text/markdown": "/about.md" } },
    openGraph: {
        ...openGraphBase,
        title: "About LEAT Sophat",
        description,
        url: "/about",
        type: "profile",
        images: [OG_IMAGES.about],
    },
    twitter: {
        ...twitterBase,
        title: "About LEAT Sophat",
        description,
        images: [{ url: OG_IMAGES.about.url, alt: OG_IMAGES.about.alt }],
    },
};

/** Photos along the foot of the sheet, as numbered figures. */
const PHOTOS = [
    { src: "/assets/avatars/krate-1.webp", alt: "Personal photo at Krate", place: "krate", position: "object-center" },
    // a tall shot: hold the crop a third of the way down, where the face is
    { src: "/assets/avatars/rom-lech.webp", alt: "Personal photo at Rom Lech", place: "rom lech", position: "object-[50%_32%]" },
    { src: "/assets/avatars/kampot-2.webp", alt: "Personal photo at Kampot", place: "kampot", position: "object-center" },
];

const pad2 = (n: number) => String(n).padStart(2, "0");

/** About is the author profile sheet with a strip of photos along its foot, then the road so far and the FAQ. */
export default function About() {
    const faqs = faqData.en_US;

    return (
        <>
            <JsonLd data={profilePageStructuredData(description, faqs)} />
            <main className="mx-auto w-full max-w-7xl px-4 pb-16 sm:px-6">
            <nav aria-label="Breadcrumb" className="mt-6 font-mono text-xs text-muted-foreground sm:mt-10">
                <Link href="/" className="text-muted-foreground hover:text-foreground">home</Link>
                {" / "}
                <span className="text-foreground" aria-current="page">about</span>
            </nav>

            <AboutProfile role={currentRole()} since={careerStart()}>
                {/* photos as numbered figures along the foot; grayscale until hovered */}
                <ul aria-label="Photos" className="grid grid-cols-3 gap-px border-t border-border bg-border">
                    {PHOTOS.map((photo, i) => (
                        <li key={photo.src} className="group bg-background">
                            <figure>
                                <div className="relative aspect-[4/5] overflow-hidden bg-muted sm:aspect-[4/3]">
                                    <Image
                                        src={photo.src}
                                        alt={photo.alt}
                                        fill
                                        sizes="(min-width: 1152px) 384px, 33vw"
                                        className={`object-cover ${photo.position} grayscale transition-[filter,transform] duration-500 group-hover:scale-[1.02] group-hover:grayscale-0 motion-reduce:transition-none`}
                                    />
                                </div>
                                <figcaption className="flex h-9 items-center gap-2 border-t border-dashed border-border px-3 font-mono text-[10px] uppercase tracking-widest text-muted-foreground sm:px-4">
                                    <span className="tabular-nums text-muted-foreground">fig {pad2(i + 2)}</span>
                                    <span className="truncate">{photo.place}</span>
                                </figcaption>
                            </figure>
                        </li>
                    ))}
                </ul>
            </AboutProfile>

            {/* compact blueprint bridge to /brand showcasing all 5 primary & seasonal marks */}
            <section aria-labelledby="about-brand-h" className="relative mt-6 border border-border bg-background">
                <Brackets size={8} inset={-1} />
                <Link
                    href="/brand"
                    aria-label="Official PPhat brand marks and Cambodia seasonal event logos — inspect brand sheet"
                    className="group flex flex-col justify-between gap-4 p-5 transition-colors hover:bg-muted/25 sm:flex-row sm:items-center sm:px-6"
                >
                    <div className="flex flex-col gap-1">
                        <span id="about-brand-h" className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
                            <span className="text-primary">{"//"}</span> brand &amp; logos · {pad2(BRAND_LOGOS.length)} assets
                        </span>
                        <span className="text-sm font-bold text-foreground sm:text-base">
                            Official PPhat <span lang="km">ល+ស</span> marks &amp; Cambodia seasonal event logos
                        </span>
                    </div>
                    <div className="flex items-center justify-between gap-4 sm:justify-end">
                        <span className="flex items-center gap-2">
                            {LOGO_EVENTS.map((event) => (
                                <span
                                    key={event}
                                    className="flex size-9 items-center justify-center border border-border bg-card p-1.5 transition-colors group-hover:border-primary/40"
                                >
                                    <EventLogoMark event={event} className="size-6" />
                                </span>
                            ))}
                        </span>
                        <span className="font-mono text-xs uppercase tracking-widest text-primary transition-transform group-hover:translate-x-0.5">
                            inspect sheet <span aria-hidden="true">→</span>
                        </span>
                    </div>
                </Link>
            </section>

            <SectionExperience experiences={experiencesData} />
            <SectionFaq items={faqs} />
        </main>
        </>
    );
}
