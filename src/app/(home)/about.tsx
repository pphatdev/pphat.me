import { SideRulers } from "@/shared/components/tech/SideRulers";
import { GroupHeading, LABEL } from "@/shared/components/ui/tech";
import { ProfileHeader, type CurrentRole } from "./profile";
import { Reveal } from "./reveal";
import { at } from "./reveal-at";

/**
 * About me, its own full-width band after agents & stack, on plain paper with a hatched rail:
 * a sticky intro column (heading, headline, the current role) beside the author profile sheet.
 */
export function SectionAbout({ totalPosts, topics, role }: {
    totalPosts: number;
    topics: string[];
    role?: CurrentRole;
}) {
    return (
        <section aria-labelledby="about-h" className="relative border-b border-border dock:-mx-12 sm:dock:-mx-18">
            <SideRulers edges="top" follow />
            <div className="dock:px-12 sm:dock:px-18">
                <Reveal className="mx-auto grid w-full max-w-7xl grid-cols-1 gap-8 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-[minmax(0,15rem)_minmax(0,1fr)] lg:gap-10">
                    <header className="flex flex-col gap-5 lg:sticky lg:top-24 lg:self-start">
                        <GroupHeading id="about-h" label="about me" className="reveal reveal-wipe mb-0" />
                        <p className="font-display text-[clamp(1.75rem,4.5vw,2.125rem)] uppercase leading-[1.05] text-foreground">
                            <span className="reveal reveal-wipe block" style={at(1)}>Designs it,</span>
                            <span className="reveal reveal-wipe block text-primary" style={at(2)}>then ships it.</span>
                        </p>
                        {role && (
                            <dl style={at(3)} className="reveal flex flex-col border-l-2 border-primary bg-hatch py-2 pl-3 font-mono text-[11px]">
                                <dt className={LABEL}>now</dt>
                                <dd className="text-foreground">{role.title.toLowerCase()}</dd>
                                <dd className="text-muted-foreground">@ {role.company.toLowerCase()} · since {role.since.toLowerCase()}</dd>
                            </dl>
                        )}
                    </header>

                    <div className="reveal min-w-0" style={at(4)}>
                        <ProfileHeader totalPosts={totalPosts} topics={topics} role={role} />
                    </div>
                </Reveal>
            </div>
        </section>
    );
}
