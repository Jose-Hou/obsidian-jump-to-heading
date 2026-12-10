import { App, Modal, prepareFuzzySearch, renderMatches, setIcon } from 'obsidian';
import { ancestorsOf, flattenTree, HeadingMatch, searchHeadings } from './search';
import type { HeadingNode } from './tree';

/**
 * Centered pop-up over a note's heading tree.
 *
 * Browsing: the list shows one level. Clicking a row (or Enter) jumps to that
 * heading; a row with sub-headings has an expand button on the right (or
 * Mod+Enter / →) that shows them in the same pop-up.
 *
 * Searching: typing in the box fuzzy-matches every heading in the note,
 * whatever level is being shown. Clearing the box goes back to that level.
 */
export class HeadingJumpModal extends Modal {
	/** Headings from the root down to the level being shown. Empty = top level. */
	private path: HeadingNode[] = [];
	private selected = 0;
	private query = '';
	private results: HeadingMatch[] = [];
	private readonly all: HeadingNode[];
	private inputEl!: HTMLInputElement;
	private breadcrumbEl!: HTMLElement;
	private listEl!: HTMLElement;

	constructor(
		app: App,
		private readonly title: string,
		private readonly roots: HeadingNode[],
		private readonly onJump: (node: HeadingNode) => void,
	) {
		super(app);
		this.all = flattenTree(roots);
	}

	onOpen(): void {
		this.modalEl.addClass('jth-modal');
		this.inputEl = this.contentEl.createEl('input', {
			type: 'text',
			cls: 'jth-search',
			attr: { placeholder: 'Search headings…', spellcheck: 'false' },
		});
		this.breadcrumbEl = this.contentEl.createDiv({ cls: 'jth-breadcrumb' });
		this.listEl = this.contentEl.createDiv({ cls: 'jth-list' });

		this.inputEl.addEventListener('input', () => this.setQuery(this.inputEl.value));

		// A handler returning false means "handled, no default action"; returning
		// true lets the key reach the search box (to edit the text).
		this.scope.register([], 'ArrowDown', () => this.move(1));
		this.scope.register([], 'ArrowUp', () => this.move(-1));
		this.scope.register([], 'Enter', () => this.jump(this.current()));
		this.scope.register(['Mod'], 'Enter', () => this.drill(this.current()));
		this.scope.register([], 'ArrowRight', () => (this.query ? true : this.drill(this.current())));
		this.scope.register([], 'ArrowLeft', () => (this.query ? true : this.up()));
		this.scope.register([], 'Backspace', () => (this.query ? true : this.up()));

		this.render();
		this.inputEl.focus();
	}

	onClose(): void {
		this.contentEl.empty();
	}

	private searching(): boolean {
		return this.query.trim().length > 0;
	}

	private items(): HeadingNode[] {
		if (this.searching()) return this.results.map((r) => r.node);
		const last = this.path[this.path.length - 1];
		return last ? last.children : this.roots;
	}

	private current(): HeadingNode | undefined {
		return this.items()[this.selected];
	}

	private setQuery(query: string): void {
		this.query = query;
		this.results = this.searching() ? searchHeadings(this.all, prepareFuzzySearch(query.trim())) : [];
		this.selected = 0;
		this.render();
	}

	private move(delta: number): false {
		const count = this.items().length;
		if (count > 0) {
			this.selected = (this.selected + delta + count) % count;
			this.renderSelection();
		}
		return false;
	}

	/**
	 * Shows the node's sub-headings. From search results this also clears the
	 * search and puts the node's ancestors in the breadcrumb.
	 */
	private drill(node: HeadingNode | undefined): false {
		if (!node || node.children.length === 0) return false;
		this.path = [...ancestorsOf(node), node];
		this.clearQuery();
		this.selected = 0;
		this.render();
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
		this.clearQuery();
		// Keep the heading we came out of selected, so going up doesn't lose your place.
		this.selected = Math.max(0, leaving ? this.items().indexOf(leaving) : 0);
		this.render();
	}

	private clearQuery(): void {
		this.query = '';
		this.results = [];
		this.inputEl.value = '';
	}

	private render(): void {
		this.renderBreadcrumb();
		this.listEl.empty();

		const items = this.items();
		if (items.length === 0) {
			this.listEl.createDiv({ cls: 'jth-empty', text: 'No matching headings' });
			return;
		}

		items.forEach((node, i) => {
			const row = this.listEl.createDiv({ cls: 'jth-row' });
			const textEl = row.createDiv({ cls: 'jth-text' });

			if (this.searching()) {
				renderMatches(textEl.createSpan(), node.heading, this.results[i]?.matches ?? null);
				const trail = ancestorsOf(node).map((n) => n.heading);
				if (trail.length > 0) {
					textEl.createSpan({ cls: 'jth-path', text: trail.join(' › ') });
				}
			} else {
				textEl.setText(node.heading);
			}

			if (node.children.length > 0) {
				// A div, not a <button>: Enter on a focused button would click it
				// (expand) instead of reaching our Enter handler (jump).
				const btn = row.createDiv({
					cls: 'jth-expand',
					attr: { role: 'button', 'aria-label': 'Show sub-headings' },
				});
				btn.createSpan({ cls: 'jth-count', text: String(node.children.length) });
				setIcon(btn.createSpan({ cls: 'jth-chevron' }), 'chevron-right');
				btn.addEventListener('click', (evt) => {
					evt.stopPropagation();
					this.drill(node);
					this.inputEl.focus();
				});
			}

			row.addEventListener('click', () => this.jump(node));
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

		if (this.searching()) {
			const n = this.results.length;
			this.breadcrumbEl.createSpan({
				cls: 'jth-crumb',
				text: `${this.title} · ${n} ${n === 1 ? 'match' : 'matches'}`,
			});
			return;
		}

		const crumbs = [this.title, ...this.path.map((n) => n.heading)];
		crumbs.forEach((text, depth) => {
			if (depth > 0) this.breadcrumbEl.createSpan({ cls: 'jth-sep', text: '›' });
			const crumb = this.breadcrumbEl.createSpan({ cls: 'jth-crumb', text });
			if (depth < this.path.length) {
				crumb.addClass('is-link');
				crumb.addEventListener('click', () => {
					this.goTo(depth);
					this.inputEl.focus();
				});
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
