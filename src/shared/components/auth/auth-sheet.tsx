import Link from 'next/link';
import { Brackets, Readouts, TitleStrip, type Readout } from '@/shared/components/ui/tech';
import { AuthForm } from './auth-form';

type Mode = 'login' | 'register';

type Row = { label: string; note: string };
type Copy = {
    crumb: string;
    dwg: string;
    title: string;
    headline: [string, string];
    intro: string;
    readouts: Readout[];
    /** The numbered list under the readouts: its caption and rows. */
    list: { caption: string; rows: Row[] };
};

/** What an account is for: the two things a signed-in reader can do on a post. */
const PERKS: Row[] = [
    { label: 'react', note: 'leave a reaction on any post' },
    { label: 'comment', note: 'join the thread under a post' },
];

/** Signing up with email, start to finish (GitHub / Google skip step 02). */
const STEPS: Row[] = [
    { label: 'details', note: 'your name, email and a password' },
    { label: 'verify', note: 'a 6-digit code to your inbox' },
    { label: 'join in', note: 'react and comment on any post' },
];

const FREE = { label: 'cost', value: <span className="text-primary">free</span> };

const COPY: Record<Mode, Copy> = {
    login: {
        crumb: 'sign in',
        dwg: 'acc-001',
        title: 'sign in',
        headline: ['Sign', 'in.'],
        intro: 'Welcome back. Sign in to react to posts and join the conversation in the comments.',
        readouts: [
            { label: 'access', value: 'readers' },
            { label: 'methods', value: '03' },
            { label: 'verify', value: '6-digit code' },
            FREE,
        ],
        list: { caption: '// with an account', rows: PERKS },
    },
    register: {
        crumb: 'create account',
        dwg: 'acc-002',
        title: 'new reader',
        headline: ['Join', 'in.'],
        intro: 'One account to react to posts and join the conversation in the comments. GitHub or Google sets it up in one step.',
        readouts: [
            { label: 'steps', value: '02' },
            { label: 'verify', value: 'email code' },
            { label: 'oauth', value: '1 step' },
            FREE,
        ],
        list: { caption: '// how it works', rows: STEPS },
    },
};

/**
 * Sign in and create account are one sheet: why and how on the left, the auth panel on the right.
 * The copy changes with `mode`; the panel is the shared `AuthForm`.
 */
export function AuthSheet({ mode, next }: { mode: Mode; next?: string }) {
    const copy = COPY[mode];
    return (
        <main className="mx-auto w-full max-w-7xl px-4 pb-16 sm:px-6">
            <nav aria-label="Breadcrumb" className="mt-6 font-mono text-xs text-muted-foreground sm:mt-10">
                <Link href="/" className="text-muted-foreground hover:text-foreground">home</Link>
                {' / '}
                <span className="text-foreground" aria-current="page">{copy.crumb}</span>
            </nav>

            <div className="relative mt-4 border bg-background bg-dot-grid">
                <Brackets size={10} />
                <TitleStrip cells={[['dwg', copy.dwg], ['title', copy.title], ['access', 'readers']]} status="secure" pulse={false} />

                {/* Source order is intro, panel, details, so on a phone the panel comes right after the intro;
                    from lg the panel takes the right column across both rows. */}
                <div className="grid gap-10 p-6 sm:p-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] lg:grid-rows-[auto_1fr] lg:gap-x-12 lg:gap-y-6">
                    {/* why */}
                    <div className="flex min-w-0 flex-col gap-6">
                        <p className="font-mono text-[13px] text-primary">{'// account · reader'}</p>
                        <h1 className="font-display text-5xl uppercase leading-[1.05] sm:text-7xl">
                            {copy.headline[0]} <span className="text-primary">{copy.headline[1]}</span>
                        </h1>
                        <p className="max-w-md text-base leading-relaxed text-foreground/80 sm:text-[17px]">{copy.intro}</p>
                    </div>

                    {/* the auth panel */}
                    <div className="min-w-0 self-start lg:col-start-2 lg:row-span-2 lg:row-start-1">
                        <AuthForm mode={mode} next={next} />
                    </div>

                    {/* how */}
                    <div className="flex min-w-0 flex-col gap-6">
                        <Readouts size="md" className="max-w-md" items={copy.readouts} />

                        <div className="max-w-md">
                            <p className="border-b border-foreground pb-2.5 font-mono text-xs text-muted-foreground">{copy.list.caption}</p>
                            <ol className="font-mono text-sm">
                                {copy.list.rows.map((row, i) => (
                                    <li key={row.label} className="flex items-center gap-3 border-b border-dashed border-border py-3 text-muted-foreground">
                                        <span className="tabular-nums text-xs text-primary">{String(i + 1).padStart(2, '0')}</span>
                                        <span className="w-20 shrink-0 text-foreground">{row.label}</span>
                                        <span className="min-w-0 flex-1 text-xs">{row.note}</span>
                                    </li>
                                ))}
                            </ol>
                        </div>
                    </div>
                </div>
            </div>
        </main>
    );
}
