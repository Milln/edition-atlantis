/**
 * A robust, lightweight Markdown-to-HTML parser for publication descriptions and author bios.
 * Supports headings (#–###), paragraphs, blockquotes (>), unordered/ordered lists,
 * bold, italic, links, and explicit line breaks (trailing two spaces or backslash).
 */
function formatInline(text: string): string {
    return text
        // Markdown links [label](url)
        .replace(
            /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g,
            '<a href="$2" target="_blank" rel="noopener noreferrer" class="text-primary underline decoration-primary/40 hover:text-accent hover:decoration-accent transition-colors">$1</a>'
        )
        // Bare URLs (not already inside an href attribute)
        .replace(
            /(^|[\s(])(https?:\/\/[^\s<)]+)/g,
            '$1<a href="$2" target="_blank" rel="noopener noreferrer" class="text-primary underline decoration-primary/40 hover:text-accent hover:decoration-accent transition-colors break-all">$2</a>'
        )
        // Bold
        .replace(/\*\*([^*]+?)\*\*/g, '<strong class="font-semibold text-gray-900">$1</strong>')
        .replace(/(^|[^\w])__([^_]+?)__(?=[^\w]|$)/g, '$1<strong class="font-semibold text-gray-900">$2</strong>')
        // Italic
        .replace(/\*([^*\n]+?)\*/g, '<em>$1</em>')
        .replace(/(^|[^\w])_([^_\n]+?)_(?=[^\w]|$)/g, '$1<em>$2</em>');
}

function joinLinesWithBreaks(lines: string[]): string {
    const parts: string[] = [];
    for (let i = 0; i < lines.length; i++) {
        const raw = lines[i];
        const hasHardBreak = /\s{2,}$/.test(raw) || /\\$/.test(raw);
        const cleaned = raw.replace(/\\$/, '').trim();
        if (!cleaned) continue;
        parts.push(formatInline(cleaned));
        if (i < lines.length - 1) {
            parts.push(hasHardBreak ? '<br />' : ' ');
        }
    }
    return parts.join('').trim();
}

export function stripMarkdown(md: string): string {
    if (!md) return '';
    return md
        .replace(/\r\n/g, '\n')
        .replace(/^#{1,6}\s+/gm, '')
        .replace(/^>\s?/gm, '')
        .replace(/^\s*[-*+]\s+/gm, '')
        .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
        .replace(/\*\*(.*?)\*\*/g, '$1')
        .replace(/__(.*?)__/g, '$1')
        .replace(/\*(.*?)\*/g, '$1')
        .replace(/\s+/g, ' ')
        .trim();
}

export function parseMarkdown(md: string): string {
    if (!md) return '';

    const lines = md.replace(/\r\n/g, '\n').split('\n');
    const result: string[] = [];
    let currentParagraph: string[] = [];
    let listType: 'ul' | 'ol' | null = null;
    let blockquoteLines: string[] = [];

    const flushParagraph = () => {
        if (currentParagraph.length > 0) {
            const pText = joinLinesWithBreaks(currentParagraph);
            if (pText) {
                result.push(`<p class="mb-4 last:mb-0">${pText}</p>`);
            }
            currentParagraph = [];
        }
    };

    const flushList = () => {
        if (listType) {
            result.push(`</${listType}>`);
            listType = null;
        }
    };

    const flushBlockquote = () => {
        if (blockquoteLines.length > 0) {
            const bqParas: string[] = [];
            let cur: string[] = [];
            for (const bLine of blockquoteLines) {
                if (bLine.trim() === '') {
                    if (cur.length > 0) {
                        bqParas.push(`<p>${joinLinesWithBreaks(cur)}</p>`);
                        cur = [];
                    }
                } else {
                    cur.push(bLine);
                }
            }
            if (cur.length > 0) {
                bqParas.push(`<p>${joinLinesWithBreaks(cur)}</p>`);
            }
            if (bqParas.length > 0) {
                result.push(
                    `<blockquote class="border-l-4 border-primary/25 bg-primary/[0.03] pl-4 pr-4 py-3 my-6 rounded-r-md text-gray-700 italic space-y-3">${bqParas.join('')}</blockquote>`
                );
            }
            blockquoteLines = [];
        }
    };

    const headingClasses: Record<number, string> = {
        1: 'font-serif text-2xl sm:text-3xl font-bold text-primary mt-8 mb-3 first:mt-0',
        2: 'font-serif text-xl sm:text-2xl font-bold text-primary mt-8 mb-3 first:mt-0',
        3: 'font-serif text-lg sm:text-xl font-bold text-primary mt-6 mb-2.5 first:mt-0',
    };

    for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        const trimmedLine = line.trim();

        // 1. Blockquote check
        const bqMatch = line.match(/^>\s?(.*)$/);
        if (bqMatch) {
            flushParagraph();
            flushList();
            blockquoteLines.push(bqMatch[1]);
            continue;
        } else if (blockquoteLines.length > 0) {
            flushBlockquote();
        }

        // 2. Heading check (# to ###)
        const headingMatch = line.match(/^(#{1,3})\s+(.*)$/);
        if (headingMatch) {
            flushParagraph();
            flushList();
            const level = headingMatch[1].length;
            result.push(`<h${level} class="${headingClasses[level]}">${formatInline(headingMatch[2].trim())}</h${level}>`);
            continue;
        }

        // 3. Unordered list check
        const ulMatch = line.match(/^(\s*[-*+])\s+(.*)$/);
        if (ulMatch) {
            flushParagraph();
            if (listType !== 'ul') {
                flushList();
                result.push('<ul class="list-disc pl-6 my-5 space-y-2">');
                listType = 'ul';
            }
            result.push(`<li>${formatInline(ulMatch[2].trim())}</li>`);
            continue;
        }

        // 4. Ordered list check
        const olMatch = line.match(/^\s*(\d+)\.\s+(.*)$/);
        if (olMatch) {
            flushParagraph();
            if (listType !== 'ol') {
                flushList();
                result.push('<ol class="list-decimal pl-6 my-5 space-y-2">');
                listType = 'ol';
            }
            result.push(`<li>${formatInline(olMatch[2].trim())}</li>`);
            continue;
        }

        // 5. Blank line check
        if (trimmedLine === '') {
            flushParagraph();
            flushList();
            continue;
        }

        // 6. Content line
        if (listType) {
            if (line.startsWith('    ') || line.startsWith('\t')) {
                const lastIdx = result.length - 1;
                result[lastIdx] = result[lastIdx].replace(/<\/li>$/, ` ${formatInline(trimmedLine)}</li>`);
                continue;
            } else {
                flushList();
            }
        }

        currentParagraph.push(line);
    }

    flushParagraph();
    flushList();
    flushBlockquote();

    return result.join('\n');
}
