import { IconApi, IconBinaryTree2, IconBolt, IconCode, IconDevices, IconFileText, IconLayout, IconRobot, IconRocket, IconZoomCheck, type Icon } from "@tabler/icons-react";

interface Detail {
    icon: Icon;
    /** One line for the tile at the top of the page. */
    pitch: string;
    /** When this is the service to pick. */
    when: string[];
    /** What the work covers, in the order it is done. */
    parts: { icon: Icon; name: string; text: string }[];
    /** [name, brand file] for a tool with a logo, else just its name. */
    tools: [name: string, file?: string][];
}

/** What the services page says about each service, by its id (SERVICES, (home)/services.tsx). */
export const DETAILS: Record<string, Detail> = {
    website: {
        icon: IconCode,
        pitch: "You need a new site, or a better one.",
        when: ["You don't have a website yet", "Yours looks dated, or breaks on phones", "You have a design that needs building"],
        parts: [
            { icon: IconLayout, name: "UI/UX design", text: "Layout, type and components that fit your brand, agreed before any code is written." },
            { icon: IconCode, name: "Front-end", text: "Built by hand with React, Next.js and TypeScript, so it stays quick and easy to change." },
            { icon: IconDevices, name: "Every screen", text: "Checked from small phones to wide desktops, in light and dark." },
            { icon: IconApi, name: "Content & API", text: "A blog, a CMS, forms, or data from the systems you already use." },
            { icon: IconRocket, name: "Launch", text: "Hosting, domain and automatic deploys set up, so publishing a change is one step." },
        ],
        tools: [["Figma", "figma"], ["React", "react"], ["Next.js", "nextjs"], ["TypeScript", "typescript"], ["Tailwind CSS", "tailwindcss"], ["Cloudflare", "cloudflare"]],
    },
    seo: {
        icon: IconZoomCheck,
        pitch: "You have a site, but too few people find it.",
        when: ["Your pages don't show up when people search", "Links to your site look bare when shared", "Pages are slow to open"],
        parts: [
            { icon: IconZoomCheck, name: "Site audit", text: "A list of what holds each page back, with the fixes that matter most first." },
            { icon: IconFileText, name: "On-page", text: "Titles, descriptions and headings that say what each page is about." },
            { icon: IconBinaryTree2, name: "Structured data", text: "Schema.org markup and social previews, so a link shows more than its address." },
            { icon: IconRobot, name: "Indexing", text: "Sitemap, robots.txt and llms.txt, so search engines and AI assistants reach the right pages." },
            { icon: IconBolt, name: "Speed", text: "Images, fonts and scripts trimmed until Core Web Vitals are in good shape." },
        ],
        tools: [["schema.org"], ["open graph"], ["sitemap.xml"], ["robots.txt"], ["llms.txt"], ["core web vitals"]],
    },
};

/** How a job goes, whichever service it is. */
export const STEPS: [name: string, text: string][] = [
    ["talk", "You tell me what you need, who it is for, and what you have today."],
    ["plan", "I write down what will be done and in which order, so we both know before work starts."],
    ["build", "You see the work as it grows, and can steer it along the way."],
    ["launch", "It goes live, we check it together, and you know how to look after it."],
];
