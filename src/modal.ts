import { App, Modal, setIcon } from 'obsidian';
import type { HeadingNode } from './tree';

/**
 * Centered pop-up that drills through a note's heading tree one level at a
 * time. A row with children opens its children; a row without children (or
 * the row's jump button, or Mod+Enter) jumps to that heading.
 */
export class HeadingJumpModal extends Modal {
	/** Headings from the root down to the level being shown. Empty = top level. */
	private path: HeadingNode[] = [];
	private selected = 0;
	private breadcrumbEl!: HTMLElement;
	private listEl!: HTMLElement;

	constructor(
		app: App,
		private readonly title: string,
		private readonly roots: HeadingNode[],
		private readonly onJump: (node: HeadingNode) => void,
	) {
		super(app);
	}

	onOpen(): void {
		this.modalEl.addClass('jth-modal');
		this.breadcrumbEl = this.contentEl.createDiv({ cls: 'jth-breadcrumb' });
		this.listEl = this.contentEl.createDiv({ cls: 'jth-list' });

		this.scope.register([], 'ArrowDown', () => this.move(1));
		this.scope.register([], 'ArrowUp', () => this.move(-1));
		this.scope.register([], 'ArrowRight', () => this.activate(this.current()));
		this.scope.register([], 'Enter', () => this.activate(this.current()));
		this.scope.register(['Mod'], 'Enter', () => this.jump(this.current()));
		this.scope.register([], 'ArrowLeft', () => this.up());
		this.scope.register([], 'Backspace', () => this.up());
		for (let n = 1; n <= 9; n++) {
			this.scope.register([], String(n), () => this.activate(this.items()[n - 1]));
		}

		this.render();
	}

	onClose(): void {
		this.contentEl.empty();
	}

	private items(): HeadingNode[] {
		const last = this.path[this.path.length - 1];
		return last ? last.children : this.roots;
	}

	private current(): HeadingNode | undefined {
		return this.items()[this.selected];
	}

	/** Returning false tells Obsidian the key was handled (no default action). */
	private move(delta: number): false {
		const count = this.items().length;
		if (count > 0) {
			this.selected = (this.selected + delta + count) % count;
			this.renderSelection();
		}
		return false;
	}

	private activate(node: HeadingNode | undefined): false {
		if (!node) return false;
		if (node.children.length > 0) {
			this.path.push(node);
			this.selected = 0;
			this.render();
		} else {
			this.jump(node);
		}
		return false;
	}

	private jump(node: HeadingNode | undefined): false {
		if (!node) return false;
		this.close();
		this.onJump(node);
		return false;
	}

	private up(): false {
		this.goTo(this.path.length - 1);
		return false;
	}

	/** Shows the level under path[depth - 1]; depth 0 is the top level. */
	private goTo(depth: number): void {
		if (depth < 0 || depth >= this.path.length) return;
		const leaving = this.path[depth];
		this.path = this.path.slice(0, depth);
		// Keep the heading we came out of selected, so going up doesn't lose your place.
		this.selected = Math.max(0, leaving ? this.items().indexOf(leaving) : 0);
		this.render();
	}

	private render(): void {
		this.renderBreadcrumb();
		this.listEl.empty();

		this.items().forEach((node, i) => {
			const row = this.listEl.createDiv({ cls: 'jth-row' });
			if (i < 9) row.createSpan({ cls: 'jth-key', text: String(i + 1) });
			row.createSpan({ cls: 'jth-text', text: node.heading });

			if (node.children.length > 0) {
				row.createSpan({ cls: 'jth-count', text: String(node.children.length) });
				const btn = row.createEl('button', {
					cls: 'jth-jump clickable-icon',
					attr: { 'aria-label': 'Jump to this heading' },
				});
				setIcon(btn, 'corner-down-right');
				btn.addEventListener('click', (evt) => {
					evt.stopPropagation();
					this.jump(node);
				});
			}

			row.addEventListener('click', () => this.activate(node));
			row.addEventListener('mousemove', () => {
				if (this.selected !== i) {
					this.selected = i;
					this.renderSelection();
				}
			});
		});

		this.renderSelection();
	}

	private renderBreadcrumb(): void {
		this.breadcrumbEl.empty();
		const crumbs = [this.title, ...this.path.map((n) => n.heading)];
		crumbs.forEach((text, depth) => {
			if (depth > 0) this.breadcrumbEl.createSpan({ cls: 'jth-sep', text: '›' });
			const crumb = this.breadcrumbEl.createSpan({ cls: 'jth-crumb', text });
			if (depth < this.path.length) {
				crumb.addClass('is-link');
				crumb.addEventListener('click', () => this.goTo(depth));
			}
		});
	}

	private renderSelection(): void {
		Array.from(this.listEl.children).forEach((el, i) => {
			el.toggleClass('is-selected', i === this.selected);
			if (i === this.selected) el.scrollIntoView({ block: 'nearest' });
		});
	}
}
