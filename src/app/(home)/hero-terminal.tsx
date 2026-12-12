"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { Brackets } from "@/shared/components/tech/Brackets";

export type TerminalPost = { title: string; slug: string; date: string | null };

type Entry = { id: number; cmd: string; out: React.ReactNode };

const LIST_SIZE = 3;
const MAX_ENTRIES = 40;
const MAX_INPUT = 80;
/** What the empty prompt suggests, in turn (a ghost hint, every SUGGEST_MS). */
const SUGGEST = ["help", "posts", "whoami", "stack", "contact"] as const;
const SUGGEST_MS = 2600;
const HINT_STAGGER_MS = 40;
const THEMES = ["light", "dark", "system"] as const;
const pad = (n: number, w = 2) => String(n).padStart(w, "0");

const COMMANDS: [name: string, args: string, about: string][] = [
    ["help", "", "this list"],
    ["whoami", "", "who runs this site"],
    ["posts", "[n]", "latest posts from the journal"],
    ["open", "<n>", "open post n from the list"],
    ["stack", "", "agents & tools I work with"],
    ["projects", "", "go to projects"],
    ["about", "", "go to about"],
    ["contact", "", "go to contact"],
    ["theme", "[light|dark]", "show or switch the theme"],
    ["date", "", "my local time"],
    ["clear", "", "clear the screen"],
];
const NAMES = [...COMMANDS.map(([n]) => n), "ls", "sudo", "echo", "exit"];

// Phnom Penh local time, ticking each minute on the client (none on the server).
const clock = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Phnom_Penh", hour: "2-digit", minute: "2-digit", hour12: false });
const subscribeClock = (fn: () => void) => {
    const t = setInterval(fn, 15_000);
    return () => clearInterval(t);
};
const readClock = () => clock.format(new Date());
const noClock = () => null;

const Muted = ({ children }: { children: React.ReactNode }) => <span className="text-muted-foreground">{children}</span>;
const Err = ({ children }: { children: React.ReactNode }) => <p className="text-muted-foreground"><span className="text-destructive">✗</span> {children}</p>;

function Prompt() {
    return (
        <span aria-hidden="true" className="shrink-0 select-none pr-[1ch]">
            <span className="text-primary">pphat</span>
            <Muted>@</Muted>
            <span className="text-foreground">me</span>{" "}
            <span className="text-sky-600 dark:text-sky-400">~</span>{" "}
            <span className="text-primary">❯</span>
        </span>
    );
}

function PostList({ posts, n }: { posts: TerminalPost[]; n: number }) {
    if (!posts.length) {
        return <Err>the journal is offline right now. <Link href="/posts" className="text-sky-600 dark:text-sky-400 hover:underline">retry →</Link></Err>;
    }
    return (
        <ol className="flex flex-col">
            {posts.slice(0, n).map((post, i) => (
                <li key={post.slug}>
                    <Link
                        href={`/posts/${encodeURIComponent(post.slug)}`}
                        className="group grid grid-cols-[2.25rem_minmax(0,1fr)_auto] items-baseline gap-2 py-1"
                    >
                        <span className="tabular-nums text-muted-foreground">[{pad(i + 1)}]</span>
                        <span className="truncate transition-colors group-hover:text-primary">{post.title}</span>
                        <span className="text-[10px] uppercase tracking-widest text-muted-foreground">{post.date ?? ""}</span>
                    </Link>
                </li>
            ))}
        </ol>
    );
}

/**
 * One line of text that never wraps: when it is wider than its cell it slides left to show
 * the end, holds, then slides back (`scroll-line` keyframe, globals.css), and pauses on hover.
 * The distance and duration are measured, and re-measured when the cell resizes; text that
 * fits doesn't move. Reduced motion: no animation, the line scrolls by hand instead.
 */
function ScrollLine({ children, className = "" }: { children: React.ReactNode; className?: string }) {
    const outer = useRef<HTMLSpanElement>(null);
    const inner = useRef<HTMLSpanElement>(null);
    useEffect(() => {
        const box = outer.current;
        const text = inner.current;
        if (!box || !text) return;
        const measure = () => {
            const over = Math.ceil(text.scrollWidth - box.clientWidth);
            if (over > 0) {
                text.style.setProperty("--scroll-x", `-${over}px`);
                // ~30px/s each way, plus the holds at both ends (35% of the cycle)
                text.style.animationDuration = `${Math.max(4, (over / 30) * 2 / 0.65)}s`;
                text.classList.add("scroll-line");
            } else {
                text.classList.remove("scroll-line");
            }
        };
        measure();
        const ro = new ResizeObserver(measure);
        ro.observe(box);
        return () => ro.disconnect();
    }, []);
    return (
        <span ref={outer} className={`scroll-line-box block overflow-hidden whitespace-nowrap ${className}`}>
            <span ref={inner} className="inline-block">{children}</span>
        </span>
    );
}

function Whoami({ name, role }: { name: string; role: string }) {
    return (
        <dl className="grid grid-cols-[4.5rem_minmax(0,1fr)] gap-x-3">
            <dt className="text-muted-foreground">name</dt><dd className="min-w-0"><ScrollLine className="text-foreground">{name}</ScrollLine></dd>
            <dt className="text-muted-foreground">role</dt><dd className="min-w-0"><ScrollLine>{role}</ScrollLine></dd>
            <dt className="text-muted-foreground">based</dt><dd className="min-w-0"><ScrollLine>phnom penh · utc+7</ScrollLine></dd>
            <dt className="text-muted-foreground">status</dt><dd className="min-w-0"><ScrollLine className="text-primary">
                {/* a status dot with a ping ring, like a live indicator; still under reduced motion */}
                <span aria-hidden="true" className="relative mr-2 inline-flex size-2 align-middle">
                    <span className="absolute inline-flex size-full animate-ping rounded-full bg-primary opacity-75 motion-reduce:animate-none" />
                    <span className="relative inline-flex size-2 rounded-full bg-primary" />
                </span>
                open to work
            </ScrollLine></dd>
        </dl>
    );
}

/**
 * Fig. 1 on the home hero: a small interactive shell. The intro (`whoami`, the latest posts)
 * is the same on the server and the client, so it renders without JS and never flashes;
 * after that a visitor can type commands. The prompt shows a ghost suggestion, fish-style:
 * the rest of the best matching command as they type, or a rotating hint when it's empty;
 * Tab or → accepts it (the `tab` key at the end of the line does too, for touch). ↑/↓ walk
 * the history. On a desktop the prompt takes focus on load, unless something else has it.
 * Themed with the site tokens, so it follows light and dark mode: grey (muted) panels in light,
 * the card colour in dark.
 * Output is React nodes only: input is never parsed as markup.
 */
export function HeroTerminal({ posts, totalPosts, name, role, agents, stack }: {
    posts: TerminalPost[];
    totalPosts: number;
    name: string;
    /** "senior frontend developer @ company" */
    role: string;
    agents: string[];
    stack: string[];
}) {
    const router = useRouter();
    const { resolvedTheme, setTheme } = useTheme();
    const time = useSyncExternalStore(subscribeClock, readClock, noClock);
    const [entries, setEntries] = useState<Entry[]>(() => [
        { id: 0, cmd: "whoami", out: <Whoami name={name} role={role} /> },
        { id: 1, cmd: `posts ${LIST_SIZE}`, out: <PostList posts={posts} n={LIST_SIZE} /> },
    ]);
    const [input, setInput] = useState("");
    const [focused, setFocused] = useState(false);
    const nextId = useRef(2);
    const history = useRef<string[]>([]);
    const cursor = useRef(-1);
    const interacted = useRef(false);
    const logRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);
    const [tick, setTick] = useState(0);

    // the empty prompt's hint changes every few seconds
    useEffect(() => {
        const t = setInterval(() => setTick((n) => n + 1), SUGGEST_MS);
        return () => clearInterval(t);
    }, []);

    // focus the prompt on load, on desktops only (a phone would pop its keyboard), and not
    // when the visitor already focused something or has scrolled away from the hero
    useEffect(() => {
        if (!window.matchMedia("(pointer: fine)").matches || window.scrollY > 80) return;
        if (document.activeElement && document.activeElement !== document.body) return;
        inputRef.current?.focus({ preventScroll: true });
    }, []);

    // ghost suggestion: the whole command the prompt would complete to
    const lower = input.toLowerCase();
    const suggestion = !input
        ? SUGGEST[tick % SUGGEST.length]
        : !lower.includes(" ")
            ? NAMES.find((n) => n.startsWith(lower) && n !== lower)
            : lower.startsWith("theme ") && !lower.slice(6).includes(" ")
                ? THEMES.map((t) => `theme ${t}`).find((t) => t.startsWith(lower) && t !== lower)
                : undefined;
    const ghost = suggestion ? suggestion.slice(input.length) : "";
    const accept = () => {
        if (!suggestion) return false;
        setInput(suggestion);
        return true;
    };

    // keep the newest output in view, once the visitor has run something
    useEffect(() => {
        const log = logRef.current;
        if (log && interacted.current) log.scrollTop = log.scrollHeight;
    }, [entries]);

    const go = (href: string) => {
        router.push(href);
        return <Muted>→ opening {href}…</Muted>;
    };

    const respond = (cmd: string, args: string[]): React.ReactNode => {
        switch (cmd) {
            case "help":
                return (
                    <dl className="grid grid-cols-[minmax(0,auto)_minmax(0,1fr)] gap-x-4">
                        {COMMANDS.map(([n, a, about]) => (
                            <div key={n} className="contents">
                                <dt><span className="text-foreground">{n}</span> <Muted>{a}</Muted></dt>
                                <dd className="truncate text-muted-foreground">{about}</dd>
                            </div>
                        ))}
                    </dl>
                );
            case "whoami":
                return <Whoami name={name} role={role} />;
            case "ls":
            case "posts": {
                const n = Math.min(Math.max(Number.parseInt(args[0] ?? "", 10) || LIST_SIZE, 1), posts.length || LIST_SIZE);
                return <PostList posts={posts} n={n} />;
            }
            case "open": {
                const n = Number.parseInt(args[0] ?? "", 10);
                const post = posts[n - 1];
                if (!post) return <Err>usage: open &lt;n&gt;, where n is 1–{posts.length || 0}. run <b>posts</b> first.</Err>;
                return go(`/posts/${encodeURIComponent(post.slug)}`);
            }
            case "stack":
                return (
                    <div className="flex flex-col gap-1">
                        <p><Muted>agents ·</Muted> {agents.join(" · ").toLowerCase()}</p>
                        <p><Muted>stack ·</Muted> {stack.join(" · ").toLowerCase()}</p>
                    </div>
                );
            case "projects":
            case "about":
            case "contact":
                return go(`/${cmd}`);
            case "theme": {
                const want = args[0]?.toLowerCase();
                if (!want) return <p>theme: <span className="text-foreground">{resolvedTheme ?? "system"}</span></p>;
                if (want !== "light" && want !== "dark" && want !== "system") return <Err>theme: use light, dark or system</Err>;
                setTheme(want);
                return <p><span className="text-primary">✓</span> theme set to {want}</p>;
            }
            case "date":
                return <p>{readClock()} ict <Muted>· phnom penh, utc+7</Muted></p>;
            case "echo":
                return <p>{args.join(" ")}</p>;
            case "sudo":
                return <Err>pphat is not in the sudoers file. this incident will be reported… to my inbox: <Link href="/contact" className="text-sky-600 dark:text-sky-400 hover:underline">contact →</Link></Err>;
            case "exit":
                return <p className="text-muted-foreground">there is no exit. try <b className="text-foreground">contact</b>.</p>;
            default:
                return <Err>command not found: {cmd}. try <b className="text-foreground">help</b>.</Err>;
        }
    };

    const run = (raw: string) => {
        const line = raw.trim().slice(0, MAX_INPUT);
        interacted.current = true;
        setInput("");
        cursor.current = -1;
        if (!line) return;
        history.current = [line, ...history.current.filter((h) => h !== line)].slice(0, 20);
        const [head, ...args] = line.split(/\s+/);
        const cmd = head.toLowerCase();
        if (cmd === "clear") {
            setEntries([]);
            return;
        }
        const out = respond(cmd, args);
        setEntries((list) => [...list, { id: nextId.current++, cmd: line, out }].slice(-MAX_ENTRIES));
    };

    const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === "Enter") {
            e.preventDefault();
            run(input);
        } else if (e.key === "ArrowUp" || e.key === "ArrowDown") {
            e.preventDefault();
            const h = history.current;
            cursor.current = e.key === "ArrowUp" ? Math.min(cursor.current + 1, h.length - 1) : Math.max(cursor.current - 1, -1);
            setInput(cursor.current < 0 ? "" : h[cursor.current] ?? "");
        } else if (e.key === "Tab" && ghost) {
            e.preventDefault();
            accept();
        } else if (e.key === "ArrowRight" && ghost && e.currentTarget.selectionStart === input.length) {
            e.preventDefault();
            accept();
        } else if (e.key === "l" && e.ctrlKey) {
            e.preventDefault();
            setEntries([]);
        }
    };

    // a click on the screen focuses the prompt, unless it was a link or a text selection
    const onScreenClick = (e: React.MouseEvent) => {
        if ((e.target as HTMLElement).closest("a, button") || window.getSelection()?.toString()) return;
        inputRef.current?.focus({ preventScroll: true });
    };

    return (
        // On lg the figure matches the headline column: `h-0` keeps its content out of the row's
        // height, `min-h-full` then stretches it to that height, so its top meets the `//` label
        // and its bottom the buttons. The screen takes what's left and scrolls.
        <figure className="relative flex min-w-0 flex-col border border-border bg-muted font-mono dark:bg-card text-[13px] text-foreground lg:h-0 lg:min-h-full">
            <Brackets size={10} />

            {/* title bar, lettered like the hero's labels */}
            <figcaption className="flex h-10 shrink-0 items-center gap-3 border-b border-border bg-border/70 dark:bg-muted/40 px-4 text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
                <span aria-hidden="true" className="flex gap-1">
                    <i className="size-1.5 bg-muted-foreground/40" />
                    <i className="size-1.5 bg-muted-foreground/40" />
                    <i className="size-1.5 bg-primary" />
                </span>
                <span><span className="text-primary">{"//"}</span> <b className="font-normal text-foreground">fig. 1</b> · terminal</span>
                <span className="ml-auto hidden normal-case tracking-normal sm:inline">~/pphat.me — zsh</span>
            </figcaption>

            {/* screen */}
            <div
                ref={logRef}
                onClick={onScreenClick}
                className="h-60 cursor-text overflow-y-auto px-4 py-4 lg:h-auto lg:min-h-0 lg:flex-1 [scrollbar-color:var(--color-border)_transparent] [scrollbar-width:thin] sm:px-5"
            >
                <div role="log" aria-live="polite" aria-label="Terminal output" className="flex flex-col gap-3">
                    {entries.length === 0 && <Muted>screen cleared. type <b className="text-foreground">help</b>.</Muted>}
                    {entries.map((entry) => (
                        <div key={entry.id} className="flex flex-col gap-1">
                            <p className="flex min-w-0"><Prompt /><span className="truncate">{entry.cmd}</span></p>
                            <div className="pl-3 text-foreground/90 [border-left:1px_dashed_var(--color-border)]">{entry.out}</div>
                        </div>
                    ))}
                </div>

                <div className="mt-3 flex min-w-0 items-center">
                <label className="flex min-w-0 flex-1 items-center">
                    <Prompt />
                    <span className="sr-only">Terminal command</span>
                    <span className="relative flex min-w-0 flex-1">
                    {/* ghost: the typed text, invisible, then the suggested rest in muted ink */}
                    <span aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden whitespace-pre">
                        <span className="invisible">{input}</span>
                        {/* a rotating hint (empty prompt) drops in from above letter by letter each time it
                            changes (HINT_STAGGER_MS apart); completions while typing don't move */}
                        {input ? (
                            <span className="text-muted-foreground/60">{ghost}</span>
                        ) : (
                            <span key={ghost} className="text-muted-foreground/60">
                                {[...ghost].map((ch, i) => (
                                    <span key={i} className="hint-drop inline-block" style={{ animationDelay: `${i * HINT_STAGGER_MS}ms` }}>{ch}</span>
                                ))}
                            </span>
                        )}
                    </span>
                    <input
                        ref={inputRef}
                        value={input}
                        onChange={(e) => setInput(e.target.value.slice(0, MAX_INPUT))}
                        onKeyDown={onKeyDown}
                        onFocus={() => setFocused(true)}
                        onBlur={() => setFocused(false)}
                        maxLength={MAX_INPUT}
                        spellCheck={false}
                        autoCapitalize="off"
                        autoComplete="off"
                        autoCorrect="off"
                        enterKeyHint="go"
                        aria-describedby={ghost ? "terminal-hint" : undefined}
                        className="relative min-w-0 flex-1 bg-transparent caret-primary outline-none"
                    />
                    </span>
                </label>
                {ghost && (
                    <button
                        type="button"
                        id="terminal-hint"
                        onClick={() => {
                            accept();
                            inputRef.current?.focus({ preventScroll: true });
                        }}
                        aria-label={`Complete to ${suggestion}`}
                        className="ml-2 shrink-0 border border-border px-1.5 text-[10px] uppercase tracking-widest text-muted-foreground transition-colors hover:border-primary hover:text-primary"
                    >
                        tab ↹
                    </button>
                )}
                </div>
            </div>

            {/* status line, tmux-style */}
            <div className="flex h-7 shrink-0 items-stretch border-t border-border bg-border/70 dark:bg-muted/40 text-[10px] uppercase tracking-widest text-muted-foreground">
                <span className={`flex items-center px-2.5 font-bold transition-colors ${focused ? "bg-primary text-primary-foreground" : "bg-muted-foreground/20 text-foreground dark:bg-muted"}`}>
                    {focused ? "insert" : "normal"}
                </span>
                <span className="flex items-center px-2.5 normal-case tracking-normal">zsh</span>
                <span className="ml-auto flex items-center gap-3 px-3 tabular-nums">
                    <Link href="/posts" className="transition-colors hover:text-foreground">posts {pad(Math.min(posts.length, LIST_SIZE))}/{pad(totalPosts)} →</Link>
                    <span className="hidden sm:inline">utf-8</span>
                    <span suppressHydrationWarning>{time ? `${time} ict` : "--:-- ict"}</span>
                </span>
            </div>
        </figure>
    );
}
