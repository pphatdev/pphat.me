'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { useTheme } from 'next-themes';
import { ArrowUpRight, BookOpen, ChevronRight, LayoutDashboard, Loader2, LogOut, Monitor, Moon, Sun } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/shared/components/ui/avatar';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/shared/components/ui/dropdown-menu';
import { signOut, useReader } from '@/shared/hooks/use-reader';
import { cn } from '@/shared/libs/utils';
import { ADMIN_URL } from '@/shared/libs/constants';

function initials(name: string | null, email: string | null): string {
    const source = (name || email || '?').trim();
    return source.split(/\s+/).slice(0, 2).map((p) => p[0]).join('').toUpperCase();
}

/** Square avatar in a hairline frame: the photo, or mono initials on a primary tint. */
function ReaderAvatar({ src, fallback, className, textClass }: { src: string | null; fallback: string; className?: string; textClass?: string }) {
    return (
        <Avatar className={cn('rounded-none border border-border', className)}>
            {src && <AvatarImage src={src} alt="" referrerPolicy="no-referrer" className="object-cover grayscale-[35%]" />}
            <AvatarFallback className={cn('rounded-none bg-primary/10 font-mono font-bold tracking-wider text-primary', textClass)}>{fallback}</AvatarFallback>
        </Avatar>
    );
}

/**
 * "Sign in" link, or the signed-in reader's avatar with a profile menu drawn like the rest of
 * the sheet: square, hairlines, mono labels. `index` prefixes the trigger with a rail number
 * (`07`), as on the dock. `rail` marks the dock's turned rail: the avatar is turned back
 * upright and the menu opens beside the rail instead of below it.
 */
export function AccountMenu({ className, index, rail = false }: { className?: string; index?: string; rail?: boolean }) {
    const { status, reader } = useReader();
    const pathname = usePathname();
    const [signingOut, setSigningOut] = useState(false);
    const onAuth = pathname === '/login' || pathname === '/register';

    if (status === 'loading') return <span className={cn('inline-flex items-center', className)} aria-hidden><span className="size-6 border border-border bg-foreground/5" /></span>;

    if (!reader) {
        const next = pathname && !onAuth ? `?next=${encodeURIComponent(pathname)}` : '';
        return (
            <Link
                href={`/login${next}`}
                className={cn('pointer-events-auto whitespace-nowrap inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm hover:bg-foreground/5', className)}
            >
                {index && <span className={cn('text-[9px] tabular-nums', onAuth ? 'text-primary' : 'text-muted-foreground/50')}>{index}</span>}
                Sign in
            </Link>
        );
    }

    const isAdmin = reader.role === 'admin';
    const fallback = initials(reader.name, reader.email);

    return (
        <DropdownMenu>
            <DropdownMenuTrigger
                className={cn('group pointer-events-auto inline-flex items-center gap-1.5 outline-none', className)}
                aria-label={`Account menu, ${reader.name || reader.email || 'reader'}`}
            >
                {index && <span className="text-[9px] tabular-nums text-muted-foreground/50 group-data-[state=open]:text-primary">{index}</span>}
                <ReaderAvatar
                    src={reader.avatar}
                    fallback={fallback}
                    textClass="text-[10px]"
                    className={cn(
                        'size-7 transition-colors group-hover:border-primary/60 group-focus-visible:border-primary group-data-[state=open]:border-primary',
                        rail && '-rotate-90',
                    )}
                />
            </DropdownMenuTrigger>

            <DropdownMenuContent
                side={rail ? 'left' : 'bottom'}
                align={rail ? 'start' : 'end'}
                sideOffset={10}
                className="w-72 rounded-none border border-border bg-popover p-0 font-mono shadow-xl shadow-black/10 backdrop-blur-none dark:shadow-black/40"
            >
                {/* title strip, as on the sheets */}
                <div className="flex h-8 items-center justify-between border-b border-dashed border-border px-3 text-[10px] uppercase tracking-widest text-muted-foreground">
                    <span><span className="text-primary">{'//'}</span> reader</span>
                    <span
                        className={cn(
                            'border px-1.5 py-px text-[9px] font-bold',
                            isAdmin ? 'border-primary/50 text-primary' : 'border-border text-muted-foreground',
                        )}
                    >
                        {isAdmin ? 'admin' : 'reader'}
                    </span>
                </div>

                {/* who */}
                <div className="flex items-center gap-3 p-3">
                    <ReaderAvatar src={reader.avatar} fallback={fallback} className="size-12" textClass="text-sm" />
                    <div className="min-w-0">
                        <p className="truncate font-sans text-sm font-semibold text-foreground">{reader.name || 'Reader'}</p>
                        {reader.email && <p className="truncate text-[11px] text-muted-foreground">{reader.email}</p>}
                    </div>
                </div>

                <DropdownMenuSeparator className="mx-0 my-0" />

                <div className="py-1">
                    <DropdownMenuItem asChild className={itemClass}>
                        <Link href="/posts">
                            <IconTile><BookOpen /></IconTile>
                            Read posts
                            <ChevronRight className="ml-auto size-3.5 text-muted-foreground/60" />
                        </Link>
                    </DropdownMenuItem>
                    {isAdmin && (
                        <DropdownMenuItem asChild className={itemClass}>
                            <a href={ADMIN_URL} target="_blank" rel="noopener noreferrer">
                                <IconTile><LayoutDashboard /></IconTile>
                                Dashboard
                                <ArrowUpRight className="ml-auto size-3.5 text-muted-foreground/60" />
                            </a>
                        </DropdownMenuItem>
                    )}
                    <ThemeRow />
                </div>

                <DropdownMenuSeparator className="mx-0 my-0" />

                <DropdownMenuItem
                    variant="destructive"
                    disabled={signingOut}
                    className="cursor-pointer justify-center gap-2 rounded-none px-3 py-2.5 text-[11px] font-bold uppercase tracking-widest"
                    onSelect={(e) => {
                        e.preventDefault(); // keep the menu open to show progress
                        setSigningOut(true);
                        void signOut().finally(() => setSigningOut(false));
                    }}
                >
                    {signingOut ? <Loader2 className="animate-spin" /> : <LogOut />}
                    {signingOut ? 'Signing out…' : 'Sign out'}
                </DropdownMenuItem>
            </DropdownMenuContent>
        </DropdownMenu>
    );
}

const itemClass = 'cursor-pointer gap-3 rounded-none px-3 py-1.5 text-[11px] uppercase tracking-widest';

function IconTile({ children }: { children: React.ReactNode }) {
    return (
        <span className="flex size-7 shrink-0 items-center justify-center border border-border [&_svg]:size-3.5 [&_svg]:text-muted-foreground">
            {children}
        </span>
    );
}

const THEMES = [
    { value: 'light', label: 'Light', Icon: Sun },
    { value: 'dark', label: 'Dark', Icon: Moon },
    { value: 'system', label: 'System', Icon: Monitor },
] as const;

/** Theme picker; each segment is a menu item, so arrow keys reach it and the menu stays open. */
function ThemeRow() {
    const { theme, setTheme } = useTheme();
    return (
        <div className="flex items-center gap-3 px-3 py-1.5 text-[11px] uppercase tracking-widest">
            <IconTile><Sun className="dark:hidden" /><Moon className="hidden dark:block" /></IconTile>
            Theme
            <div role="group" aria-label="Theme" className="ml-auto flex gap-px border border-border bg-border">
                {THEMES.map(({ value, label, Icon }) => (
                    <DropdownMenuItem
                        key={value}
                        aria-label={label}
                        aria-pressed={theme === value}
                        title={label}
                        onSelect={(e) => {
                            e.preventDefault();
                            setTheme(value);
                        }}
                        className={cn(
                            'cursor-pointer rounded-none bg-popover p-1.5',
                            theme === value ? 'text-foreground [&_svg]:text-primary!' : 'focus:bg-muted',
                        )}
                    >
                        <Icon className="size-3.5!" />
                    </DropdownMenuItem>
                ))}
            </div>
        </div>
    );
}
