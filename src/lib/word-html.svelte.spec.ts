import { describe, expect, it } from 'vitest';
import { cleanWordHtml, plainTextToHtml } from './word-html';

const item = (level: number, marker: string, text: string) =>
	`<p class="MsoListParagraph" style="text-indent:-.25in;mso-list:l0 level${level} lfo1">` +
	`<!--[if !supportLists]--><span style="mso-list:Ignore">${marker}<span>&nbsp;&nbsp; </span></span><!--[endif]-->${text}<o:p></o:p></p>`;

describe('cleanWordHtml', () => {
	it('strips Word styles, comments and empty paragraphs', () => {
		const html = `<html xmlns:o="urn:schemas-microsoft-com:office:office"><head>
			<style>p.MsoNormal { margin:0in; }</style></head><body lang=EN-US><!--StartFragment-->
			<p class="MsoNormal"><span style="font-family:Calibri">Hello
			<b>tree</b> <i>lovers</i><o:p></o:p></span></p>
			<p class="MsoNormal"><o:p>&nbsp;</o:p></p><!--EndFragment--></body></html>`;

		expect(cleanWordHtml(html)).toBe('<p>Hello <strong>tree</strong> <em>lovers</em></p>');
	});

	it('rebuilds nested bulleted lists', () => {
		const html = item(1, '·', 'Saws') + item(2, 'o', 'Small') + item(1, '·', 'Twine');

		expect(cleanWordHtml(html)).toBe('<ul><li>Saws<ul><li>Small</li></ul></li><li>Twine</li></ul>');
	});

	it('detects numbered lists', () => {
		expect(cleanWordHtml(item(1, '1.', 'Park') + item(1, '2.', 'Cut'))).toBe(
			'<ol><li>Park</li><li>Cut</li></ol>'
		);
	});

	it('keeps safe links and drops unsafe ones and scripts', () => {
		const html =
			'<p><a href="https://example.com">Book</a> <a href="javascript:alert(1)">no</a></p><script>x()</script>';

		expect(cleanWordHtml(html)).toBe('<p><a href="https://example.com">Book</a> no</p>');
	});

	it('turns headings and table rows into paragraphs', () => {
		const html = '<h1>Hours</h1><table><tr><td><p>Sat</p></td><td><p>9 to 4</p></td></tr></table>';

		expect(cleanWordHtml(html)).toBe('<p><strong>Hours</strong></p><p>Sat | 9 to 4</p>');
	});

	it('escapes plain text', () => {
		expect(plainTextToHtml('a < b\n\nc')).toBe('<p>a &lt; b</p><p>c</p>');
	});
});
