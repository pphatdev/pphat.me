import React from 'react';
import ReactMarkdown from 'react-markdown';
import type { Components } from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeRaw from 'rehype-raw';
import rehypeSanitize, { defaultSchema, type Options as SanitizeSchema } from 'rehype-sanitize';
import rehypeHighlight from 'rehype-highlight';
import { cn } from '@/shared/libs/utils';
import { MarkdownCodeBlock } from './code-block';
import { MarkdownImage } from './image';
import { MarkdownGallery } from './gallery';

interface MarkdownRendererProps {
    content: string;
    className?: string;
}

const DEFAULT_HEADING_ID = 'heading';

/*
 * Article HTML comes from the API and can be written by non-admin authors
 * and contributors, so raw HTML is sanitized before rendering. The schema is
 * GitHub's default (no scripts, event handlers, iframes, styles or
 * `javascript:` URLs) plus what our markdown extensions need: class names for
 * layout and the gallery's `data-*` options.
 */
const SANITIZE_SCHEMA: SanitizeSchema = {
    ...defaultSchema,
    attributes: {
        ...defaultSchema.attributes,
        div: [
            ...(defaultSchema.attributes?.div ?? []),
            'className',
            'dataColumns',
            'dataCaptions',
            'dataLayout',
        ],
        span: [...(defaultSchema.attributes?.span ?? []), 'className'],
        p: [...(defaultSchema.attributes?.p ?? []), 'className'],
        figure: ['className'],
        figcaption: ['className'],
        img: [...(defaultSchema.attributes?.img ?? []), 'className'],
    },
    tagNames: [...(defaultSchema.tagNames ?? []), 'figure', 'figcaption'],
    protocols: {
        ...defaultSchema.protocols,
        src: [...(defaultSchema.protocols?.src ?? []), 'data'],
    },
};

function extractText(node: React.ReactNode): string {
    if (typeof node === 'string' || typeof node === 'number') {
        return String(node);
    }

    if (Array.isArray(node)) {
        return node.map(extractText).join('');
    }

    if (React.isValidElement<{ children?: React.ReactNode }>(node)) {
        return extractText(node.props.children);
    }

    return '';
}

function createHeadingId(text: string): string {
    const slug = text
        .trim()
        .toLowerCase()
        .normalize('NFKD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9\s-]/g, '')
        .replace(/\s+/g, '-')
        .replace(/-+/g, '-')
        .replace(/^-|-$/g, '');

    return slug || DEFAULT_HEADING_ID;
}

export interface MarkdownHeading {
    id: string;
    text: string;
}

/**
 * The `##` headings (or those of `level`) of a markdown document with the ids
 * the renderer gives them, for a table of contents. Ids are counted across every heading level,
 * as the renderer does, so duplicates get the same `-2`, `-3` suffixes.
 * Headings written as raw HTML are not listed.
 */
export function getMarkdownHeadings(markdown: string, level = 2): MarkdownHeading[] {
    const counts = new Map<string, number>();
    const headings: MarkdownHeading[] = [];
    let fence: string | null = null;

    for (const line of markdown.split(/\r?\n/)) {
        const fenceMatch = /^\s{0,3}(`{3,}|~{3,})/.exec(line);
        if (fenceMatch) {
            const marker = fenceMatch[1][0];
            if (fence === null) fence = marker;
            else if (fence === marker) fence = null;
            continue;
        }
        if (fence !== null) continue;

        const match = /^\s{0,3}(#{1,6})\s+(.+?)\s*#*\s*$/.exec(line);
        if (!match) continue;

        const text = match[2]
            .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
            .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
            .replace(/<[^>]+>/g, '')
            .replace(/[*~`]/g, '')
            .trim();
        const baseId = createHeadingId(text);
        const count = counts.get(baseId) ?? 0;
        counts.set(baseId, count + 1);

        if (match[1].length === level) {
            headings.push({ id: count === 0 ? baseId : `${baseId}-${count + 1}`, text });
        }
    }

    return headings;
}

function createMarkdownComponents(): Components {
    const headingCounts = new Map<string, number>();

    type HeadingTag = 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6';

    const withHeadingId =
        (Tag: HeadingTag) =>
            function HeadingWithId({ id, children, ...props }: React.HTMLAttributes<HTMLHeadingElement>) {
                const text = extractText(children).trim();
                const baseId = typeof id === 'string' && id.length > 0 ? id : createHeadingId(text);
                const count = headingCounts.get(baseId) ?? 0;
                headingCounts.set(baseId, count + 1);

                const uniqueId = count === 0 ? baseId : `${baseId}-${count + 1}`;

                return React.createElement(Tag, { ...props, id: uniqueId }, children);
            };

    return {
        pre({ children }) {
            return <>{children}</>;
        },
        code({ className, children, ...props }) {
            const languageMatch = /language-([a-z0-9-]+)/i.exec(className || '');
            const codeText = extractText(children).replace(/\n$/, '');
            const isBlock = Boolean(languageMatch) || codeText.includes('\n');

            if (!isBlock) {
                return (
                    <code
                        className={cn('font-mono', className)}
                        {...props}
                    >
                        {children}
                    </code>
                );
            }

            return (
                <MarkdownCodeBlock
                    code={codeText}
                    language={languageMatch?.[1]}
                    className={className}
                >
                    {children}
                </MarkdownCodeBlock>
            );
        },
        h1: withHeadingId('h1'),
        h2: withHeadingId('h2'),
        h3: withHeadingId('h3'),
        h4: withHeadingId('h4'),
        h5: withHeadingId('h5'),
        h6: withHeadingId('h6'),
        // tables sit in a square hairline frame and scroll sideways rather than overflow
        table({ children, ...props }) {
            return (
                <div className='my-8 overflow-x-auto border border-border'>
                    <table {...props} className='my-0! w-full text-[15px]'>{children}</table>
                </div>
            );
        },
        img({ src, alt, className, ...props }) {
            const safeSrc = typeof src === 'string' ? src : undefined;
            return <MarkdownImage src={safeSrc} alt={alt} className={className} {...props} />;
        },
        div({ className, children, ...props }) {
            const classValue = typeof className === 'string' ? className : '';
            const isGallery = classValue.includes('blog-gallery') || classValue.includes('md-gallery');

            if (isGallery) {
                const galleryProps = props as React.HTMLAttributes<HTMLDivElement> & {
                    'data-columns'?: string;
                    'data-captions'?: string;
                    'data-layout'?: string;
                };

                return (
                    <MarkdownGallery
                        className={className}
                        data-columns={galleryProps['data-columns']}
                        data-captions={galleryProps['data-captions']}
                        layout={galleryProps['data-layout']}
                    >
                        {children}
                    </MarkdownGallery>
                );
            }

            return (
                <div className={className} {...props}>
                    {children}
                </div>
            );
        }
    };
}

export function MarkdownRenderer({ content, className }: MarkdownRendererProps) {
    const markdownComponents = createMarkdownComponents();

    return (
        <div
            className={cn(
                'post-body prose dark:prose-invert max-w-none text-base leading-[1.7] text-foreground/80 sm:text-[17px]',
                'prose-headings:font-bold prose-headings:tracking-[-0.02em] prose-headings:text-foreground prose-headings:scroll-mt-24 prose-headings:[text-wrap:balance]',
                // project write-ups section with `#`, posts with `##`: both read as section heads
                'prose-h1:mt-10 prose-h1:mb-4 prose-h1:font-display prose-h1:font-normal prose-h1:uppercase prose-h1:tracking-normal prose-h1:text-[22px] prose-h1:leading-[1.15] sm:prose-h1:text-[26px]',
                'prose-h2:mt-10 prose-h2:mb-4 prose-h2:font-display prose-h2:font-normal prose-h2:uppercase prose-h2:tracking-normal prose-h2:text-[22px] prose-h2:leading-[1.15] sm:prose-h2:text-[26px]',
                // sub-heads read as mono labels; lists in mono, like the site's spec lists; paragraphs stay sans
                'prose-h3:mt-9 prose-h3:mb-3 prose-h3:font-mono prose-h3:text-sm prose-h3:font-semibold prose-h3:uppercase prose-h3:tracking-[0.12em] prose-h3:leading-snug',
                'prose-h4:mt-6 prose-h4:mb-2 prose-h4:font-mono prose-h4:text-sm prose-h4:font-semibold',
                'prose-h5:mt-5 prose-h5:mb-2 prose-h5:font-mono prose-h5:text-[13px] prose-h5:font-semibold',
                'prose-h6:mt-4 prose-h6:mb-2 prose-h6:font-mono prose-h6:text-xs prose-h6:font-semibold prose-h6:uppercase prose-h6:tracking-widest prose-h6:text-muted-foreground',
                'prose-p:my-4 prose-p:text-inherit prose-p:[text-wrap:pretty] prose-li:text-inherit prose-strong:font-semibold prose-strong:text-foreground',
                'prose-a:text-primary prose-a:underline prose-a:underline-offset-3 prose-a:decoration-primary/40 hover:prose-a:decoration-primary',
                'prose-blockquote:border-l-2 prose-blockquote:border-foreground prose-blockquote:pl-6 prose-blockquote:not-italic prose-blockquote:text-xl prose-blockquote:font-semibold prose-blockquote:text-foreground',
                'prose-code:border prose-code:bg-muted prose-code:px-1.5 prose-code:py-px prose-code:text-[0.85em] prose-code:font-normal prose-code:font-mono prose-code:before:content-none prose-code:after:content-none',
                'prose-pre:m-0 prose-pre:bg-transparent prose-pre:p-0 prose-pre:shadow-none prose-pre:ring-0 prose-pre:rounded-none prose-pre:text-inherit prose-pre:overflow-visible',
                'prose-pre:before:content-none prose-pre:after:content-none',
                'prose-img:rounded-none prose-img:border',
                'prose-hr:my-12 prose-hr:border-dashed prose-hr:border-border',
                'prose-th:bg-muted/40 prose-th:px-3 prose-th:py-2 prose-th:font-mono prose-th:text-[10px] prose-th:font-normal prose-th:uppercase prose-th:tracking-widest prose-th:text-muted-foreground',
                'prose-td:px-3 prose-td:py-2 prose-tr:border-dashed prose-thead:border-border',
                'prose-ul:my-4 prose-ul:list-[square] prose-ul:pl-5 prose-ol:my-4 prose-ol:list-decimal prose-ol:pl-6 prose-li:marker:text-primary prose-ol:marker:text-sm',
                'prose-ul:font-mono prose-ol:font-mono prose-ul:text-[14px] prose-ol:text-[14px] sm:prose-ul:text-[15px] sm:prose-ol:text-[15px] prose-li:leading-relaxed',
                'prose-li:my-1 prose-li:pl-1.5 [&_li>ul]:my-1.5 [&_li>ol]:my-1.5 [&_li>p]:my-1',
                className
            )}
        >
            <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                rehypePlugins={[rehypeRaw, [rehypeSanitize, SANITIZE_SCHEMA], rehypeHighlight]}
                components={markdownComponents}
            >
                {content}
            </ReactMarkdown>
        </div>
    );
}
