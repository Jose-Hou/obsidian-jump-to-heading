import { MarkdownView } from 'obsidian';
import { foldedRanges, unfoldEffect } from '@codemirror/language';
import type { StateEffect } from '@codemirror/state';
import type { EditorView } from '@codemirror/view';

/**
 * Moves the view to a heading's line (0-based): cursor on the line, the line
 * scrolled to the center, and any folds hiding it opened.
 */
export function jumpToLine(view: MarkdownView, line: number): void {
	if (view.getMode() === 'preview') {
		// Reading mode has no editor; scroll the rendered preview instead.
		view.previewMode.applyScroll(line);
		return;
	}

	const editor = view.editor;
	unfoldAround(editor, line);
	const pos = { line, ch: 0 };
	editor.setCursor(pos);
	editor.scrollIntoView({ from: pos, to: pos }, true);
	editor.focus();
}

/**
 * Opens the folds that hide the target line or that fold the heading itself.
 *
 * Obsidian's public API has no unfold call, so this goes through the
 * CodeMirror 6 view that Obsidian exposes as `editor.cm` (not part of the
 * typed API). If that ever disappears, the jump still works, just without
 * unfolding.
 */
function unfoldAround(editor: MarkdownView['editor'], line: number): void {
	const cm = (editor as unknown as { cm?: EditorView }).cm;
	if (!cm) return;

	const state = cm.state;
	if (line + 1 > state.doc.lines) return;
	const target = state.doc.line(line + 1);

	const effects: StateEffect<unknown>[] = [];
	foldedRanges(state).between(0, state.doc.length, (from, to) => {
		const hidesTarget = from < target.from && to >= target.from;
		const foldsHeading = from >= target.from && from <= target.to;
		if (hidesTarget || foldsHeading) {
			effects.push(unfoldEffect.of({ from, to }));
		}
	});
	if (effects.length > 0) cm.dispatch({ effects });
}
