import { MarkdownView, Notice, Plugin } from 'obsidian';
import { jumpToLine } from './jump';
import { HeadingJumpModal } from './modal';
import { buildHeadingTree } from './tree';

export default class JumpToHeadingPlugin extends Plugin {
	async onload() {
		this.addCommand({
			id: 'open',
			name: 'Open heading navigator',
			callback: () => this.open(),
		});
	}

	private open(): void {
		const view = this.app.workspace.getActiveViewOfType(MarkdownView);
		const file = view?.file;
		if (!view || !file) {
			new Notice('Open a Markdown note first.');
			return;
		}

		const headings = this.app.metadataCache.getFileCache(file)?.headings ?? [];
		if (headings.length === 0) {
			new Notice('No headings in this note.');
			return;
		}

		const roots = buildHeadingTree(
			headings.map((h) => ({
				heading: h.heading,
				level: h.level,
				line: h.position.start.line,
			})),
		);

		new HeadingJumpModal(this.app, file.basename, roots, (node) => {
			jumpToLine(view, node.line);
		}).open();
	}
}
