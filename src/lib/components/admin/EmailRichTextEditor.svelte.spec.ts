import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { page } from 'vitest/browser';
import Editor from './EmailRichTextEditor.svelte';

function paste(html: string): ClipboardEvent {
	const data = new DataTransfer();
	data.setData('text/html', html);
	const event = new ClipboardEvent('paste', {
		clipboardData: data,
		bubbles: true,
		cancelable: true
	});
	const box = page.getByRole('textbox', { name: 'Message body' }).element() as HTMLElement;
	box.focus();
	box.dispatchEvent(event);
	return event;
}

describe('EmailRichTextEditor paste', () => {
	it('cleans Word content', async () => {
		render(Editor);
		const event = paste(
			'<p class="MsoNormal"><b><span style="color:red">Big</span></b> news</p><p class="MsoNormal">Bye</p>'
		);

		expect(event.defaultPrevented).toBe(true);
		const box = page.getByRole('textbox', { name: 'Message body' });
		await expect.element(box).toHaveTextContent('Big newsBye');
		expect(box.element().innerHTML).toBe('<p><strong>Big</strong> news</p><p>Bye</p>');
	});

	it('leaves other content to the browser', () => {
		render(Editor);

		expect(paste('<p>Plain web copy</p>').defaultPrevented).toBe(false);
	});
});
