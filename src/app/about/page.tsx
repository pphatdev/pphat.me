import Image from "next/image";
import Link from "next/link";
import { Metadata } from "next";
import { SectionExperience } from "@/app/(home)/experience";
import { experiencesData } from "@/app/(home)/experience-data";
import { OPEN_TO_WORK } from "@/app/(home)/profile";
import { Brackets, Readouts, TitleStrip } from "@/shared/components/ui/tech";
import { faqData } from "@/shared/data";
import { OG_IMAGES, openGraphBase, twitterBase } from "@/shared/seo/site";
import { JsonLd, profilePageStructuredData, SPEAKABLE } from "@/shared/seo/structured-data";
import { SectionFaq } from "./faq";

const description = "I am Leat Sophat (LEAT Sophat, PPhat), a Senior Front-end Developer and Freelance UI/UX Designer from Phnom Penh, Cambodia. Learn more about my journey, skills, and experience.";

export const metadata: Metadata = {
    title: "About",
    description,
    alternates: { canonical: "/about", types: { "text/markdown": "/about/llms.txt" } },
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

/** About is a profile sheet: who, where and since when, a strip of photos, then the road so far. */
export default function About() {
    const works = experiencesData.flatMap((company) => company.works.map((work) => ({ ...work, company: company.title })));
    // the current role: the newest "… - Present" entry in the work log
    const current = works
        .filter((work) => /present/i.test(work.date))
        .sort((a, b) => Date.parse(b.date.split(" - ")[0]) - Date.parse(a.date.split(" - ")[0]))[0];
    // the first year in the work log
    const since = works
        .map((work) => new Date(work.date.split(" - ")[0]).getFullYear())
        .filter((year) => !Number.isNaN(year))
        .reduce((a, b) => Math.min(a, b), Infinity);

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

            <header className="relative mt-4 border bg-background bg-dot-grid">
                <Brackets size={10} />
                <TitleStrip
                    cells={[["dwg", "aut-000"], ["title", "about me"], ["based", "phnom penh"]]}
                    status={OPEN_TO_WORK ? "open to work" : undefined}
                />

                {/* who on the left; on lg a spec panel on the right: readouts, then the actions */}
                <div className="grid gap-10 p-6 sm:p-10 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-12">
                    <div className="flex min-w-0 flex-col gap-5">
                        <p className="font-mono text-[13px] text-primary">{"// about · profile"}</p>
                        <h1 className="font-display text-5xl uppercase leading-[1.05] sm:text-7xl">
                            About <span className="text-primary">me.</span>
                        </h1>
                        <p className="font-mono text-xs lowercase tracking-wide text-muted-foreground">
                            leat sophat <span aria-hidden="true" className="text-muted-foreground">·</span> pphat
                        </p>
                        <div className={`${SPEAKABLE.summary} flex max-w-2xl flex-col gap-4 text-base leading-relaxed text-foreground/80 sm:text-[17px]`}>
                            <p>
                                I&apos;m <b className="font-semibold text-foreground">Leat Sophat</b>, known online as{" "}
                                <b className="font-semibold text-foreground">PPhat</b>: a senior front-end developer at{" "}
                                <a href="https://turbotech.com.kh/" target="_blank" rel="noopener noreferrer" className="text-foreground underline decoration-primary/50 underline-offset-4 hover:decoration-primary">TURBOTECH</a>{" "}
                                and a freelance UI/UX designer, from{" "}
                                <a href="https://en.wikipedia.org/wiki/Phnom_Penh" target="_blank" rel="noopener noreferrer" className="text-foreground underline decoration-primary/50 underline-offset-4 hover:decoration-primary">Phnom Penh, Cambodia</a>.
                            </p>
                            <p>
                                I like building interfaces that are both beautiful and useful, learning something new every day, and
                                contributing to open source. Sharing what I learn is half the job, so I write it up in the journal.
                            </p>
                        </div>
                    </div>

                    <div className="flex flex-col gap-3 self-end">
                        <Readouts
                            size="md"
                            items={[
                                { label: "role", value: current ? current.title.toLowerCase() : "—" },
                                { label: "at", value: current ? current.company.toLowerCase().replace(/ co\., ltd$/, "") : "—" },
                                { label: "based", value: "phnom penh" },
                                { label: "since", value: Number.isFinite(since) ? since : "—" },
                            ]}
                        />
                        <div className="grid grid-cols-2 gap-2 font-mono text-xs uppercase tracking-widest">
                            <Link href="/contact" className="flex h-10 items-center justify-between gap-2 bg-foreground px-3.5 text-background transition-opacity hover:opacity-85">
                                get in touch <span aria-hidden="true">→</span>
                            </Link>
                            <Link href="/posts" className="group relative flex h-10 items-center justify-between gap-2 overflow-hidden border border-border bg-background px-3.5 text-foreground transition-colors duration-300 hover:border-foreground hover:text-background focus-visible:border-foreground focus-visible:text-background">
                                <span aria-hidden="true" className="absolute inset-0 origin-left scale-x-0 bg-foreground transition-transform duration-300 ease-out group-hover:scale-x-100 group-focus-visible:scale-x-100 motion-reduce:transition-none" />
                                <span className="relative">journal</span>
                                <span aria-hidden="true" className="relative transition-transform duration-300 group-hover:translate-x-0.5">→</span>
                            </Link>
                        </div>
                    </div>
                </div>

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
                                    <span className="tabular-nums text-muted-foreground">fig {pad2(i + 1)}</span>
                                    <span className="truncate">{photo.place}</span>
                                </figcaption>
                            </figure>
                        </li>
                    ))}
                </ul>
            </header>

            <SectionExperience experiences={experiencesData} />
            <SectionFaq items={faqs} />
        </main>
        </>
    );
}
