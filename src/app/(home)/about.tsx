import { Suspense } from "react";
import { SideRulers } from "@/shared/components/tech/SideRulers";
import { GroupHeading } from "@/shared/components/ui/tech";
import { ReleaseLogs } from "./release-logs";
import { ProfileHeader, type CurrentRole } from "./profile";
import { Reveal } from "./reveal";
import { at } from "./reveal-at";

/**
 * About me, its own full-width band after agents & stack, on plain paper:
 * the heading and headline, then the author profile sheet at full width. On wide screens the
 * packages' release history runs down both margins.
 */
export function SectionAbout({ totalPosts, topics, role }: {
    totalPosts: number;
    topics: string[];
    role?: CurrentRole;
}) {
    return (
        <section aria-labelledby="about-h" className="relative border-b border-border dock:-mx-12 sm:dock:-mx-18">
            <SideRulers edges="top" follow />
            <Suspense fallback={null}>
                <ReleaseLogs />
            </Suspense>
            <div className="dock:px-12 sm:dock:px-18">
                <Reveal className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-12 sm:px-6 sm:py-16">
                    <header className="flex flex-col gap-4">
                        <GroupHeading id="about-h" label="about me" className="reveal reveal-wipe mb-0" />
                        <p className="reveal reveal-wipe font-display text-[clamp(1.75rem,4.5vw,2.5rem)] uppercase leading-[1.05] text-foreground" style={at(1)}>
                            Designs it, <span className="text-primary">then ships it.</span>
                        </p>
                    </header>

                    <div className="reveal min-w-0" style={at(2)}>
                        <ProfileHeader totalPosts={totalPosts} topics={topics} role={role} />
                    </div>
                </Reveal>
            </div>
        </section>
    );
}
