/**
 * Turn clipboard HTML from Word (or Docs, Outlook, a web page) into the small set
 * of tags the email sanitizer keeps: p, br, strong, em, u, a, ul, ol, li.
 *
 * Browser only (uses DOMParser).
 */

type Marks = { bold: boolean; italic: boolean; underline: boolean; href: string | null };
type Run = Marks & { text: string };
type Block =
	| { type: 'p'; runs: Run[] }
	| { type: 'li'; runs: Run[]; level: number; ordered: boolean };

const SKIP_TAGS = new Set(['HEAD', 'STYLE', 'SCRIPT', 'TITLE', 'XML', 'TEMPLATE', 'IMG', 'SVG']);
const BLOCK_TAGS = new Set([
	'ADDRESS',
	'ARTICLE',
	'ASIDE',
	'BLOCKQUOTE',
	'CENTER',
	'DIV',
	'FOOTER',
	'H1',
	'H2',
	'H3',
	'H4',
	'H5',
	'H6',
	'HEADER',
	'MAIN',
	'P',
	'PRE',
	'SECTION',
	'TABLE',
	'TR'
]);

const NO_MARKS: Marks = { bold: false, italic: false, underline: false, href: null };

function escapeHtml(value: string): string {
	return value
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;');
}

function safeHref(raw: string | null): string | null {
	const href = raw?.trim() ?? '';
	if (/^(https?:\/\/|mailto:)/i.test(href)) return href;
	if (/^www\./i.test(href)) return `https://${href}`;
	return null;
}

/** Read the raw attribute: the CSSOM drops Word's `mso-*` properties. */
function styleOf(el: Element): string {
	return (el.getAttribute('style') ?? '').toLowerCase();
}

function marksFor(el: Element, marks: Marks): Marks {
	const tag = el.tagName;
	const style = styleOf(el);
	const next = { ...marks };

	if (tag === 'B' || tag === 'STRONG' || /^H[1-6]$/.test(tag)) next.bold = true;
	if (tag === 'I' || tag === 'EM') next.italic = true;
	if (tag === 'U') next.underline = true;
	if (tag === 'A') next.href = safeHref(el.getAttribute('href'));

	// Inline styles win over the tag (Google Docs wraps everything in a non-bold <b>).
	if (/font-weight:\s*(bold|[6-9]00)/.test(style)) next.bold = true;
	if (/font-weight:\s*(normal|400)/.test(style)) next.bold = false;
	if (/font-style:\s*italic/.test(style)) next.italic = true;
	if (/text-decoration[^;]*underline/.test(style)) next.underline = true;

	return next;
}

function isHidden(el: Element): boolean {
	const style = styleOf(el);
	return /display:\s*none|mso-list:\s*ignore/.test(style);
}

/** Word writes list items as paragraphs tagged `mso-list:l0 level2 lfo1`. */
function wordListInfo(el: Element): { level: number; ordered: boolean } | null {
	const match = styleOf(el).match(/mso-list:\s*l\d+\s+level(\d+)/);
	if (!match) return null;

	const marker = Array.from(el.querySelectorAll('[style]')).find((child) =>
		/mso-list:\s*ignore/.test(styleOf(child))
	);
	const ordered = /^\s*\(?(\d+|[a-z]{1,4})[.)]/i.test(marker?.textContent ?? '');

	return { level: Number(match[1]), ordered };
}

function parseBlocks(root: Node): Block[] {
	const blocks: Block[] = [];
	let current: Block = { type: 'p', runs: [] };

	function flush(next: Block = { type: 'p', runs: [] }) {
		if (current.runs.some((run) => run.text.trim())) blocks.push(current);
		current = next;
	}

	function push(text: string, marks: Marks) {
		current.runs.push({ ...marks, text });
	}

	/** `contained` is true inside a list item or table row, where nested blocks stay inline. */
	function walk(node: Node, marks: Marks, listDepth: number, contained: boolean) {
		if (node.nodeType === Node.TEXT_NODE) {
			// Source line wrapping is not meaningful; non-breaking spaces are left alone.
			push((node.textContent ?? '').replace(/[ \t\r\n]+/g, ' '), marks);
			return;
		}
		if (!(node instanceof Element)) return;

		const tag = node.tagName.toUpperCase();
		if (SKIP_TAGS.has(tag) || isHidden(node)) return;
		if (tag === 'BR') {
			push('\n', marks);
			return;
		}

		const childMarks = marksFor(node, marks);
		const children = (depth: number, inside: boolean) => {
			node.childNodes.forEach((child) => walk(child, childMarks, depth, inside));
		};

		if (tag === 'UL' || tag === 'OL') {
			flush();
			children(listDepth + 1, false);
			flush();
			return;
		}

		if (tag === 'LI') {
			const ordered = node.parentElement?.tagName === 'OL';
			flush({ type: 'li', runs: [], level: Math.max(listDepth, 1), ordered });
			children(listDepth, true);
			flush();
			return;
		}

		const wordList = wordListInfo(node);
		if (wordList) {
			flush({ type: 'li', runs: [], ...wordList });
			children(listDepth, true);
			flush();
			return;
		}

		if (tag === 'TD' || tag === 'TH') {
			if (current.runs.some((run) => run.text.trim())) push(' | ', NO_MARKS);
			children(listDepth, true);
			return;
		}

		if (BLOCK_TAGS.has(tag) && !contained) {
			flush();
			children(listDepth, tag === 'TR');
			flush();
			return;
		}

		if (BLOCK_TAGS.has(tag)) push(' ', NO_MARKS);
		children(listDepth, contained);
	}

	walk(root, NO_MARKS, 0, false);
	flush();
	return blocks;
}

function renderRuns(runs: Run[]): string {
	// Merge neighbours with identical formatting so Word's many spans collapse.
	const merged: Run[] = [];
	for (const run of runs) {
		const last = merged.at(-1);
		if (
			last &&
			last.bold === run.bold &&
			last.italic === run.italic &&
			last.underline === run.underline &&
			last.href === run.href
		) {
			last.text += run.text;
		} else {
			merged.push({ ...run });
		}
	}

	return merged
		.map((run) => {
			let html = escapeHtml(run.text.replace(/ /g, ' ').replace(/ {2,}/g, ' '));
			if (run.text.trim()) {
				if (run.underline && !run.href) html = `<u>${html}</u>`;
				if (run.italic) html = `<em>${html}</em>`;
				if (run.bold) html = `<strong>${html}</strong>`;
				if (run.href) html = `<a href="${escapeHtml(run.href)}">${html}</a>`;
			}
			return html.replace(/\n/g, '<br>');
		})
		.join('')
		.trim()
		.replace(/^(<br>)+|(<br>)+$/g, '');
}

function renderBlocks(blocks: Block[]): string {
	let html = '';
	const open: ('ul' | 'ol')[] = [];

	function closeTo(depth: number) {
		while (open.length > depth) html += `</li></${open.pop()}>`;
	}

	for (const block of blocks) {
		if (block.type === 'p') {
			closeTo(0);
			html += `<p>${renderRuns(block.runs)}</p>`;
			continue;
		}

		const tag = block.ordered ? 'ol' : 'ul';
		closeTo(block.level);

		if (open.length === block.level) {
			if (open.at(-1) === tag) {
				html += '</li>';
			} else {
				html += `</li></${open.pop()}><${tag}>`;
				open.push(tag);
			}
		} else {
			// Skipped levels are flattened to one step deeper than the parent.
			html += `<${tag}>`;
			open.push(tag);
		}

		html += `<li>${renderRuns(block.runs)}`;
	}

	closeTo(0);
	return html;
}

/** True for HTML copied from Word or Outlook. */
export function isWordHtml(html: string): boolean {
	return /urn:schemas-microsoft-com|class=["']?Mso|style=["'][^"'>]*\bmso-/i.test(html);
}

export function cleanWordHtml(html: string): string {
	const doc = new DOMParser().parseFromString(html, 'text/html');
	return renderBlocks(parseBlocks(doc.body));
}

/** Fallback for a clipboard that only holds plain text. */
export function plainTextToHtml(text: string): string {
	return text
		.split(/\r?\n/)
		.map((line) => line.trim())
		.filter(Boolean)
		.map((line) => `<p>${escapeHtml(line)}</p>`)
		.join('');
}
