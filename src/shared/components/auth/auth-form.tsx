'use client';

import { useEffect, useId, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Brackets } from '@/shared/components/ui/tech';
import { setReader, type Reader } from '@/shared/hooks/use-reader';
import { cn } from '@/shared/libs/utils';
import { OAuthButtons } from './oauth-buttons';
import { safeReturnPath } from './return-path';

type Mode = 'login' | 'register';
const MIN_PASSWORD = 8;

async function post<T>(url: string, body: unknown): Promise<{ ok: boolean; data: T & { error?: string } }> {
    const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const data = (await res.json().catch(() => ({}))) as T & { error?: string };
    return { ok: res.ok, data };
}

const FIELD =
    'h-11 w-full border border-border bg-background px-3.5 text-[15px] text-foreground outline-none transition-colors placeholder:text-muted-foreground/60 focus-visible:border-primary disabled:opacity-60 aria-[invalid=true]:border-destructive';
const LABEL = 'flex items-center gap-2 font-mono text-[10px] uppercase tracking-widest text-muted-foreground';
const SUBMIT =
    'flex h-11 w-full items-center justify-between gap-3 bg-foreground px-5 font-mono text-xs font-bold uppercase tracking-widest text-background transition-opacity hover:opacity-85 disabled:cursor-not-allowed disabled:opacity-50 aria-busy:cursor-wait';

/**
 * Advisory strength of a new password, 0–4: 8+ characters, 12+, mixed case, a digit or symbol.
 * Under the minimum it is `short` whatever else it has. The API's only rule is the minimum.
 */
const STRENGTH = ['weak', 'weak', 'fair', 'good', 'strong'] as const;
function strength(pw: string): { score: number; label: 'short' | (typeof STRENGTH)[number] } {
    if (pw.length < MIN_PASSWORD) return { score: 0, label: 'short' };
    const score = 1 + Number(pw.length >= 12) + Number(/[a-z]/.test(pw) && /[A-Z]/.test(pw)) + Number(/[\d\W_]/.test(pw));
    return { score, label: STRENGTH[score] };
}

/** Four hairline cells that fill with the score; the accent once it is good. Text carries the meaning. */
function StrengthMeter({ id, password }: { id: string; password: string }) {
    const { score, label } = strength(password);
    const fill = label === 'short' ? 'bg-destructive' : score >= 3 ? 'bg-primary' : 'bg-foreground/60';
    const filled = label === 'short' ? 1 : score;
    return (
        <div className="flex items-center gap-3">
            <div aria-hidden className="grid flex-1 grid-cols-4 gap-1">
                {[0, 1, 2, 3].map((i) => (
                    <span key={i} className={cn('h-1 transition-colors duration-200', i < filled ? fill : 'bg-border')} />
                ))}
            </div>
            <p id={id} aria-live="polite" className="w-28 shrink-0 text-right font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
                strength <span className={label === 'short' ? 'text-destructive' : score >= 3 ? 'text-primary' : 'text-foreground'}>{label}</span>
            </p>
        </div>
    );
}

/** A numbered mono label, as on the contact form. */
function FieldLabel({ htmlFor, n, children, aside }: { htmlFor: string; n: number; children: React.ReactNode; aside?: React.ReactNode }) {
    return (
        <label htmlFor={htmlFor} className={LABEL}>
            <span className="tabular-nums text-muted-foreground/50">{String(n).padStart(2, '0')}</span>
            {children}
            {aside && <span className="ml-auto normal-case tracking-normal text-muted-foreground/60">{aside}</span>}
        </label>
    );
}

/**
 * The auth panel: GitHub / Google, or email and password, then the emailed 6-digit code
 * step (new accounts, and sign-ins that still need verifying). Framed like the contact form.
 */
export function AuthForm({ mode, next }: { mode: Mode; next?: string }) {
    const id = useId();
    const router = useRouter();
    const returnTo = safeReturnPath(next);
    const [step, setStep] = useState<'form' | 'code'>('form');
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [reveal, setReveal] = useState(false);
    const [code, setCode] = useState('');
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [notice, setNotice] = useState<string | null>(null);
    const alertRef = useRef<HTMLParagraphElement>(null);

    // Move focus to a new error so it is read out and in view.
    useEffect(() => {
        if (error) alertRef.current?.focus();
    }, [error]);

    const signedIn = (user: Reader) => {
        setReader(user);
        router.replace(returnTo);
        router.refresh();
    };

    const submit = async (event: React.FormEvent) => {
        event.preventDefault();
        setError(null);
        if (mode === 'register') {
            if (!name.trim()) return setError('Enter your name.');
            if (password.length < MIN_PASSWORD) return setError(`Password must be at least ${MIN_PASSWORD} characters.`);
        }
        setBusy(true);
        try {
            if (mode === 'register') {
                const { ok, data } = await post('/api/auth/register', { name, email, password });
                if (!ok) return setError(data.error ?? 'Could not create the account.');
                setNotice(`We sent a 6-digit code to ${email}.`);
                setStep('code');
                return;
            }
            const { ok, data } = await post<{ user: Reader }>('/api/auth/login', { email, password });
            if (ok) return signedIn(data.user);
            if (/verif|otp|code/i.test(data.error ?? '')) {
                setNotice(`Verify your email first: enter the code sent to ${email}.`);
                setStep('code');
                return;
            }
            setError(data.error ?? 'Sign-in failed.');
        } finally {
            setBusy(false);
        }
    };

    const verify = async (event: React.FormEvent) => {
        event.preventDefault();
        setError(null);
        setBusy(true);
        try {
            const { ok, data } = await post<{ user: Reader }>('/api/auth/verify', { email, otp: code });
            if (ok) return signedIn(data.user);
            setError(data.error ?? 'Verification failed.');
        } finally {
            setBusy(false);
        }
    };

    const back = () => {
        setError(null);
        setCode('');
        setStep('form');
    };

    const other = mode === 'register' ? { href: '/login', label: 'sign in', prompt: 'have an account?' } : { href: '/register', label: 'create one', prompt: 'new here?' };
    const nextQuery = returnTo !== '/' ? `?next=${encodeURIComponent(returnTo)}` : '';
    const n = mode === 'register' ? 1 : 0; // field numbers shift past the name field
    const heading = step === 'code' ? 'verify' : mode === 'register' ? 'create account' : 'sign in';

    return (
        <section aria-labelledby={`${id}-h`} className="relative border border-border bg-background">
            <Brackets size={8} inset={-1} />
            <div className="flex h-10 items-center justify-between border-b border-dashed border-border px-5 font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
                <h2 id={`${id}-h`}><span className="text-primary">{'//'}</span> {heading}</h2>
                <span className="tabular-nums text-muted-foreground/60">step {step === 'code' ? '02' : '01'} / 02</span>
            </div>

            <div className="flex flex-col gap-5 p-6 sm:p-8">
                {error && (
                    <p ref={alertRef} tabIndex={-1} role="alert" className="border border-destructive/40 bg-destructive/5 p-4 font-mono text-xs text-destructive outline-none">
                        error: {error}
                    </p>
                )}

                {step === 'form' ? (
                    <>
                        <OAuthButtons returnTo={returnTo} />
                        <p className="flex items-center gap-3 font-mono text-[10px] uppercase tracking-widest text-muted-foreground/70">
                            <span aria-hidden className="h-px flex-1 border-t border-dashed border-border" />
                            or with email
                            <span aria-hidden className="h-px flex-1 border-t border-dashed border-border" />
                        </p>

                        <form onSubmit={submit} noValidate aria-busy={busy} className="flex flex-col gap-5">
                            {mode === 'register' && (
                                <div className="flex flex-col gap-2">
                                    <FieldLabel htmlFor={`${id}-name`} n={1}>name</FieldLabel>
                                    <input id={`${id}-name`} autoComplete="name" placeholder="Jane Doe" value={name} disabled={busy} onChange={(e) => setName(e.target.value)} className={FIELD} />
                                </div>
                            )}
                            <div className="flex flex-col gap-2">
                                <FieldLabel htmlFor={`${id}-email`} n={n + 1}>email</FieldLabel>
                                <input id={`${id}-email`} type="email" autoComplete="email" placeholder="jane@example.com" required value={email} disabled={busy} onChange={(e) => setEmail(e.target.value)} className={FIELD} />
                            </div>
                            <div className="flex flex-col gap-2">
                                <FieldLabel htmlFor={`${id}-password`} n={n + 2} aside={mode === 'register' ? `min ${MIN_PASSWORD} chars` : undefined}>password</FieldLabel>
                                {/* show / hide sits inside the field's right edge */}
                                <div className="relative">
                                    <input
                                        id={`${id}-password`}
                                        type={reveal ? 'text' : 'password'}
                                        autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                                        required
                                        value={password}
                                        disabled={busy}
                                        onChange={(e) => setPassword(e.target.value)}
                                        aria-describedby={mode === 'register' && password ? `${id}-strength` : undefined}
                                        className={cn(FIELD, 'pr-16')}
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setReveal((r) => !r)}
                                        aria-pressed={reveal}
                                        aria-controls={`${id}-password`}
                                        className="absolute inset-y-0 right-0 flex w-14 items-center justify-center border-l border-border font-mono text-[10px] uppercase tracking-widest text-muted-foreground transition-colors hover:text-foreground"
                                    >
                                        {reveal ? 'hide' : 'show'}
                                        <span className="sr-only"> password</span>
                                    </button>
                                </div>
                                {mode === 'register' && password && <StrengthMeter id={`${id}-strength`} password={password} />}
                            </div>
                            <button type="submit" disabled={busy || !email || !password} aria-busy={busy} className={SUBMIT}>
                                {busy ? (mode === 'register' ? 'creating…' : 'signing in…') : mode === 'register' ? 'create account' : 'sign in'}
                                <span aria-hidden>→</span>
                            </button>
                        </form>

                        <p className="flex flex-wrap items-center justify-between gap-2 border-t border-dashed border-border pt-5 font-mono text-[10px] uppercase tracking-widest text-muted-foreground/70">
                            {other.prompt}
                            <Link href={`${other.href}${nextQuery}`} className="group flex items-center gap-2 text-foreground underline decoration-primary/50 underline-offset-4 hover:decoration-primary">
                                {other.label}
                                <span aria-hidden className="transition-transform group-hover:translate-x-0.5">→</span>
                            </Link>
                        </p>
                    </>
                ) : (
                    <form onSubmit={verify} aria-busy={busy} className="flex flex-col gap-5">
                        <div className="flex flex-col gap-3" role="status">
                            <p className="font-mono text-xs text-primary">✉ code sent</p>
                            <p className="font-display text-3xl uppercase leading-[1.05]">Check your <span className="text-primary">email.</span></p>
                            <p className="text-[15px] leading-relaxed text-muted-foreground">{notice}</p>
                        </div>
                        <div className="flex flex-col gap-2">
                            <FieldLabel htmlFor={`${id}-code`} n={1} aside={`${code.length} / 6`}>6-digit code</FieldLabel>
                            <input
                                id={`${id}-code`}
                                inputMode="numeric"
                                autoComplete="one-time-code"
                                maxLength={6}
                                placeholder="••••••"
                                value={code}
                                disabled={busy}
                                onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
                                className={cn(FIELD, 'h-14 text-center font-mono text-2xl tracking-[0.5em] placeholder:tracking-[0.5em]')}
                                autoFocus
                            />
                        </div>
                        <button type="submit" disabled={busy || code.length !== 6} aria-busy={busy} className={SUBMIT}>
                            {busy ? 'verifying…' : 'verify & continue'}
                            <span aria-hidden>→</span>
                        </button>
                        <button
                            type="button"
                            onClick={back}
                            className="self-start font-mono text-[10px] uppercase tracking-widest text-muted-foreground transition-colors hover:text-foreground"
                        >
                            <span aria-hidden>← </span>back
                        </button>
                    </form>
                )}
            </div>
        </section>
    );
}
