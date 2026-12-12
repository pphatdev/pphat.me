import { CompaniesProps } from "@/shared/hooks/skills";
import { Brackets } from "@/shared/components/tech/Brackets";
import { GroupHeading } from "@/shared/components/ui/tech";

interface Role {
    company: string;
    title: string;
    date: string;
    skills: string[];
}

const SHOWN_SKILLS = 6;

/** Company → roles, oldest first, so the pipeline reads left to right like a timeline. */
function toRoles(companies: CompaniesProps[]): Role[] {
    const startYear = (date: string) => Number(/\d{4}/.exec(date)?.[0] ?? 0);
    return companies
        .flatMap((company) =>
            company.works.map((work) => ({
                company: company.title,
                title: work.title,
                date: work.date,
                skills: work.skills.map((skill) => skill.title.toLowerCase()),
            })),
        )
        .sort((a, b) => startYear(a.date) - startYear(b.date));
}

/**
 * Work history as a bracketed pipeline (after skills.pphat.me's `[01] detect → [04] lock`
 * steps): one cell per role, oldest first. Shared by the home and about pages.
 */
export function SectionExperience({ experiences }: { experiences: CompaniesProps[] }) {
    const roles = toRoles(experiences);

    return (
        <section id="experience" aria-labelledby="experience-h" className="scroll-mt-24 pt-10">
            <GroupHeading id="experience-h" label="experience" count={roles.length} />
            <ol className="relative grid grid-cols-1 border border-border sm:grid-cols-2 lg:grid-cols-4">
                <Brackets size={10} inset={-1} />
                {roles.map((role, i) => {
                    const current = /present/i.test(role.date);
                    const extra = role.skills.length - SHOWN_SKILLS;
                    return (
                        <li
                            key={`${role.company}-${role.title}`}
                            className="flex flex-col gap-3 border-border p-5 max-lg:not-last:border-b sm:max-lg:odd:border-r lg:not-last:border-r"
                        >
                            <span className="flex items-center justify-between font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
                                <span><span className="tabular-nums text-muted-foreground/60">[{String(i + 1).padStart(2, "0")}]</span> {role.date.replace(" - ", " → ")}</span>
                                {current && <span className="flex items-center gap-1.5 text-primary"><i className="size-1.5 bg-primary" aria-hidden="true" />now</span>}
                            </span>
                            <span className="flex flex-col gap-1">
                                <span className="text-[15px] font-bold leading-snug text-foreground">{role.title}</span>
                                <span className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground/70">{role.company}</span>
                            </span>
                            {role.skills.length > 0 && (
                                <ul aria-label="Skills" className="mt-auto flex flex-wrap gap-1 font-mono text-[10px] text-muted-foreground">
                                    {role.skills.slice(0, SHOWN_SKILLS).map((skill) => (
                                        <li key={skill} className="border border-border px-1.5">{skill}</li>
                                    ))}
                                    {extra > 0 && <li className="px-1.5 text-muted-foreground/60">+{extra}</li>}
                                </ul>
                            )}
                        </li>
                    );
                })}
            </ol>
        </section>
    );
}
