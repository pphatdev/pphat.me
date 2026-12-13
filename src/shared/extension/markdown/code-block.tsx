"use client";

import React from 'react';
import { cn } from '@/shared/libs/utils';
import { CopyIcon, CopyIconHandle } from '@/shared/components/icons/copy';

interface MarkdownCodeBlockProps {
    code: string;
    language?: string;
    className?: string;
    children: React.ReactNode;
}

export function MarkdownCodeBlock({ code, language, className, children }: MarkdownCodeBlockProps) {
    const [copied, setCopied] = React.useState(false);
    const copyRef = React.useRef<CopyIconHandle>(null);

    const handleCopy = async () => {
        try {
            await navigator.clipboard.writeText(code);
            setCopied(true);
            copyRef.current?.startAnimation();
            window.setTimeout(() => {
                setCopied(false);
                copyRef.current?.stopAnimation();
            }, 1500);
        } catch {
            setCopied(false);
        }
    };

    return (
        <figure className="not-prose group/code-block my-7 border border-code-border bg-code text-sm text-code-foreground scheme-dark">
            <figcaption className="flex items-center justify-between border-b border-code-border bg-code-header px-3.5 py-2 font-mono text-[11px] text-code-muted">
                <span><span className="text-code-accent">{'//'}</span> {(language || 'code').toLowerCase()}</span>
                <button
                    type="button"
                    onClick={handleCopy}
                    aria-label="Copy code"
                    className={cn(
                        'flex cursor-pointer items-center gap-1.5 text-code-foreground/80 transition-colors hover:text-code-foreground',
                        copied && 'text-primary!'
                    )}
                >
                    <CopyIcon ref={copyRef} size={12} isAnimated />
                    {copied ? 'copied' : 'copy'}
                </button>
            </figcaption>
            <pre className="overflow-x-auto">
                <code className={cn('block p-4 font-mono text-[13.5px] leading-relaxed', className)}>
                    {children}
                </code>
            </pre>
        </figure>
    );
}
