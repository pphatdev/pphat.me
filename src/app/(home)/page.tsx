import type { Metadata } from "next";
import { OG_IMAGES, openGraphBase, SITE_DESCRIPTION, SITE_TITLE, twitterBase } from "@/shared/seo/site";
import { JsonLd, organizationStructuredData } from "@/shared/seo/structured-data";
import { ContentRulers } from "@/shared/components/tech/ContentRulers";
import { HeroSection } from "./hero";
import { SectionAbout } from "./about";
import { SectionServices } from "./services";
import { SectionWorkflow } from "./workflow";
import { SectionStack } from "./stack";
import { groupByTopic, SectionTopics } from "./topics";
import { SectionProjects } from "./projects";
import { SectionExperience } from "./experience";
import { experiencesData } from "./experience-data";
import { getSkill } from "@/shared/libs/brands";
import type { StackItem } from "@/shared/components/tech/StackMarquee";
import { getFeaturedProjects, getLatestPosts } from "./latest-post";

/**
 * Render on request, not at build: Workers Builds has no API key, so a build-time render bakes
 * an empty journal and project list into the page cache until it revalidates. The API data is
 * still cached for an hour by each fetch's `revalidate`.
 */
export const dynamic = "force-dynamic";

/** Home is the author's profile sheet (after skills.pphat.me's `/authors/[login]`). */
export default async function Home() {
    const [posts, projects] = await Promise.all([getLatestPosts(24), getFeaturedProjects(9)]);
    const groups = groupByTopic(posts.items);

    // Current role: the newest "… - Present" entry in the work log.
    const role = experiencesData
        .flatMap((company) => company.works.filter((work) => /present/i.test(work.date)).map((work) => ({ title: work.title, company: company.title, since: work.date.split(" - ")[0] })))
        .sort((a, b) => Date.parse(b.since) - Date.parse(a.since))[0];

    // The stack for the hero's scrolling rows: every skill in the work log once, office apps left out.
    const stackItems = [
        ...new Map(
            experiencesData
                .flatMap((company) => company.works.flatMap((work) => work.skills))
                .filter((skill) => !/^ms\./i.test(skill.title))
                .map((skill) => [skill.title.toLowerCase(), skill] as const),
        ).values(),
    ];

    // The hero's first stack row: agents skills.pphat.me installs into, in its order. Logos are
    // Simple Icons (CC0) in public/assets/brands/ai (openai.svg from v15: v16 dropped it;
    // amp.svg is the wordmark from ampcode.com/favicon.svg); agents with
    // no published mark get a monogram.
    const agents: StackItem[] = (
        [
            ["Claude Code", "claudecode"],
            ["Cursor", "cursor"],
            ["GitHub Copilot", "githubcopilot"],
            ["Codex", "openai"],
            ["Gemini CLI", "googlegemini"],
            ["Cline", "cline"],
            ["OpenCode", "opencode"],
            ["Zed", "zedindustries"],
            ["Amp", "amp"],
        ] as const
    ).map(([title, mark]) => (mark.length === 2 ? { title, monogram: mark } : getSkill(title, mark)));

    return (
        <>
            <JsonLd data={organizationStructuredData()} />
            <main className="relative flex-1">
                <HeroSection posts={posts.items} totalPosts={posts.total} role={role} agents={agents} stack={stackItems} />
                <SectionWorkflow agents={agents} />
                <SectionStack agents={agents} />
                <SectionAbout totalPosts={posts.total} topics={groups.map(([topic]) => topic)} role={role} />
                <SectionServices />
                <article className="relative mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 sm:py-16">
                    <ContentRulers />
                    <div id="journal" className="scroll-mt-20">
                        <SectionTopics posts={posts.items} total={posts.total} />
                    </div>
                </article>
                <SectionProjects projects={projects.items} total={projects.total} />
                {/* top padding is small: SectionExperience brings its own pt-10. No rulers here: the
                    roadmap breaks out past the column into their space. */}
                <article className="relative mx-auto w-full max-w-7xl px-4 pb-12 pt-2 sm:px-6 sm:pb-16 sm:pt-6">
                    <SectionExperience experiences={experiencesData} />
                </article>
            </main>
        </>
    );
}

// Home uses the layout's default title/description; it sets its own canonical,
// llms.txt alternate, Open Graph, and Twitter card metadata explicitly.
export const metadata: Metadata = {
    alternates: {
        canonical: "/",
        types: { "text/markdown": "/llms.txt" },
    },
    openGraph: {
        ...openGraphBase,
        title: SITE_TITLE,
        description: SITE_DESCRIPTION,
        url: "/",
        images: [OG_IMAGES.home],
    },
    twitter: {
        ...twitterBase,
        title: SITE_TITLE,
        description: SITE_DESCRIPTION,
        images: [{ url: OG_IMAGES.home.url, alt: OG_IMAGES.home.alt }],
    },
};
