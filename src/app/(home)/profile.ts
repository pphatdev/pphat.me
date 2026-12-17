import { experiencesData } from "./experience-data";

/** Looking for work: the status reads "open to work" and the portrait frame animates. */
export const OPEN_TO_WORK = true;

export interface CurrentRole {
    title: string;
    company: string;
    /** As written in the work log, e.g. "Oct 2022". */
    since: string;
}

/** The current role: the newest "… - Present" entry in the work log. */
export function currentRole(): CurrentRole | undefined {
    return experiencesData
        .flatMap((company) => company.works
            .filter((work) => /present/i.test(work.date))
            .map((work) => ({ title: work.title, company: company.title, since: work.date.split(" - ")[0] })))
        .sort((a, b) => Date.parse(b.since) - Date.parse(a.since))[0];
}

/** The first year in the work log. */
export function careerStart(): number | undefined {
    const years = experiencesData
        .flatMap((company) => company.works.map((work) => new Date(work.date.split(" - ")[0]).getFullYear()))
        .filter((year) => !Number.isNaN(year));
    return years.length ? Math.min(...years) : undefined;
}
