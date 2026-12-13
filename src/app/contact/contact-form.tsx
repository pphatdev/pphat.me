"use client";

import { useCallback, useId, useRef, useState, type FormEvent } from "react";
import { Brackets } from "@/shared/components/ui/tech";
import { cn } from "@/shared/libs/utils";

type Field = "name" | "email" | "subject" | "message";
type Values = Record<Field, string>;

/** The same caps `/api/contact` enforces, so the form never sends what the route would refuse. */
const LIMITS: Record<Field, number> = { name: 100, email: 254, subject: 200, message: 5_000 };
const MIN_MESSAGE = 10;
const EMPTY: Values = { name: "", email: "", subject: "", message: "" };

function validate(values: Values): Partial<Record<Field, string>> {
    const errors: Partial<Record<Field, string>> = {};
    if (!values.name.trim()) errors.name = "name is required";
    if (!values.email.trim()) errors.email = "email is required";
    else if (!/\S+@\S+\.\S+/.test(values.email)) errors.email = "that email doesn't look right";
    if (!values.subject.trim()) errors.subject = "subject is required";
    if (!values.message.trim()) errors.message = "message is required";
    else if (values.message.trim().length < MIN_MESSAGE) errors.message = `at least ${MIN_MESSAGE} characters`;
    return errors;
}

const FIELD = "w-full border bg-background px-3.5 text-[15px] text-foreground outline-none transition-colors placeholder:text-muted-foreground/60 focus-visible:border-primary disabled:opacity-60";

/** The message panel: a framed form that posts to `/api/contact`, then a sent state. */
export function ContactForm({ email }: { email: string }) {
    const id = useId();
    const [values, setValues] = useState<Values>(EMPTY);
    const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
    const [sending, setSending] = useState(false);
    const [sent, setSent] = useState(false);
    const [failure, setFailure] = useState<string | null>(null);
    const alertRef = useRef<HTMLParagraphElement>(null);
    const formRef = useRef<HTMLFormElement>(null);

    const onChange = useCallback((e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const name = e.target.name as Field;
        setValues((prev) => ({ ...prev, [name]: e.target.value }));
        setErrors((prev) => (prev[name] ? { ...prev, [name]: undefined } : prev));
    }, []);

    const onSubmit = async (e: FormEvent) => {
        e.preventDefault();
        const found = validate(values);
        setErrors(found);
        const first = (Object.keys(found) as Field[])[0];
        if (first) {
            formRef.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
            return;
        }

        setSending(true);
        setFailure(null);
        try {
            const response = await fetch("/api/contact", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(values),
            });
            const data = (await response.json().catch(() => ({}))) as { error?: string };
            if (!response.ok) throw new Error(data.error || "Something went wrong. Please try again.");
            setSent(true);
            setValues(EMPTY);
        } catch (err: unknown) {
            setFailure(err instanceof Error ? err.message : "Failed to send the message. Please try again later.");
            // move focus to the error so it is read out and in view
            requestAnimationFrame(() => alertRef.current?.focus());
        } finally {
            setSending(false);
        }
    };

    const field = (name: Field, label: string, index: number, input: (props: {
        id: string;
        name: Field;
        value: string;
        maxLength: number;
        disabled: boolean;
        "aria-invalid": boolean;
        "aria-describedby"?: string;
        onChange: typeof onChange;
        className: string;
    }) => React.ReactNode) => {
        const fieldId = `${id}-${name}`;
        const errorId = `${fieldId}-error`;
        return (
            <div className="flex flex-col gap-2">
                <label htmlFor={fieldId} className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
                    <span className="tabular-nums text-muted-foreground/50">{String(index).padStart(2, "0")}</span>
                    {label}
                    {name === "message" && (
                        <span className="ml-auto tabular-nums text-muted-foreground/60" aria-hidden="true">
                            {values.message.length} / {LIMITS.message}
                        </span>
                    )}
                </label>
                {input({
                    id: fieldId,
                    name,
                    value: values[name],
                    maxLength: LIMITS[name],
                    disabled: sending,
                    "aria-invalid": Boolean(errors[name]),
                    "aria-describedby": errors[name] ? errorId : undefined,
                    onChange,
                    className: cn(FIELD, errors[name] ? "border-destructive" : "border-border"),
                })}
                {errors[name] && (
                    <p id={errorId} className="font-mono text-[11px] text-destructive">
                        <span aria-hidden="true">✗ </span>{errors[name]}
                    </p>
                )}
            </div>
        );
    };

    return (
        <section aria-labelledby={`${id}-h`} className="relative border border-border bg-background">
            <Brackets size={8} inset={-1} />
            <div className="flex h-10 items-center justify-between border-b border-dashed border-border px-5 font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
                <h2 id={`${id}-h`}><span className="text-primary">{"//"}</span> message</h2>
                <span className="tabular-nums text-muted-foreground/60">{sent ? "sent" : "fields 04"}</span>
            </div>

            {sent ? (
                <div className="flex flex-col items-start gap-4 p-6 sm:p-8" role="status">
                    <p className="font-mono text-xs text-primary">✓ delivered</p>
                    <p className="font-display text-3xl uppercase leading-[1.05]">Message <span className="text-primary">sent.</span></p>
                    <p className="max-w-md text-[15px] leading-relaxed text-muted-foreground">
                        Thanks for reaching out. It went to <span className="text-foreground">{email}</span>, and I&apos;ll get back to you as soon as I can.
                    </p>
                    <button
                        type="button"
                        onClick={() => setSent(false)}
                        className="group relative mt-2 flex h-10 items-center gap-3 overflow-hidden border border-border px-4 font-mono text-xs uppercase tracking-widest text-foreground transition-colors duration-300 hover:border-foreground hover:text-background focus-visible:border-foreground focus-visible:text-background"
                    >
                        <span aria-hidden="true" className="absolute inset-0 origin-left scale-x-0 bg-foreground transition-transform duration-300 ease-out group-hover:scale-x-100 group-focus-visible:scale-x-100 motion-reduce:transition-none" />
                        <span className="relative">send another</span>
                        <span aria-hidden="true" className="relative">→</span>
                    </button>
                </div>
            ) : (
                <form ref={formRef} onSubmit={onSubmit} noValidate aria-busy={sending} className="flex flex-col gap-5 p-6 sm:p-8">
                    {failure && (
                        <p ref={alertRef} tabIndex={-1} role="alert" className="border border-destructive/40 bg-destructive/5 p-4 font-mono text-xs text-destructive outline-none">
                            error: {failure}
                        </p>
                    )}
                    <div className="grid gap-5 sm:grid-cols-2">
                        {field("name", "name", 1, (p) => <input {...p} type="text" autoComplete="name" placeholder="Jane Doe" className={cn(p.className, "h-11")} />)}
                        {field("email", "email", 2, (p) => <input {...p} type="email" autoComplete="email" placeholder="jane@example.com" className={cn(p.className, "h-11")} />)}
                    </div>
                    {field("subject", "subject", 3, (p) => <input {...p} type="text" placeholder="Project inquiry" className={cn(p.className, "h-11")} />)}
                    {field("message", "message", 4, (p) => <textarea {...p} rows={7} placeholder="Hi PPhat, I'd like to talk about…" className={cn(p.className, "resize-y py-3 leading-relaxed")} />)}

                    <div className="flex flex-wrap items-center justify-between gap-4 border-t border-dashed border-border pt-5">
                        <p className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground/70">
                            or write to <a href={`mailto:${email}`} className="normal-case tracking-normal text-foreground underline decoration-primary/50 underline-offset-4 hover:decoration-primary">{email}</a>
                        </p>
                        <button
                            type="submit"
                            disabled={sending}
                            className="flex h-11 items-center gap-3 bg-foreground px-5 font-mono text-xs font-bold uppercase tracking-widest text-background transition-opacity hover:opacity-85 disabled:cursor-wait disabled:opacity-60"
                        >
                            {sending ? "sending…" : "send message"}
                            <span aria-hidden="true">→</span>
                        </button>
                    </div>
                </form>
            )}
        </section>
    );
}
