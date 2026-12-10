import { describe, expect, it } from 'vitest';
import { ancestorsOf, flattenTree, MatchResult, searchHeadings } from '../src/search';
import { buildHeadingTree, HeadingInput } from '../src/tree';

const h = (level: number, heading: string, line: number): HeadingInput => ({ heading, level, line });

const tree = buildHeadingTree([
	h(1, 'Setup', 0),
	h(2, 'Install', 1),
	h(3, 'macOS install', 2),
	h(2, 'Config', 3),
	h(1, 'Install notes', 4),
]);

/** Stand-in for prepareFuzzySearch: case-insensitive substring, score = -index. */
const substring =
	(q: string) =>
	(text: string): MatchResult | null => {
		const i = text.toLowerCase().indexOf(q.toLowerCase());
		return i < 0 ? null : { score: -i, matches: [[i, i + q.length]] };
	};

describe('flattenTree', () => {
	it('lists every heading in document order, at every level', () => {
		expect(flattenTree(tree).map((n) => n.line)).toEqual([0, 1, 2, 3, 4]);
	});
});

describe('ancestorsOf', () => {
	it('returns the path from the root down, without the node itself', () => {
		const macos = flattenTree(tree)[2]!;
		expect(ancestorsOf(macos).map((n) => n.heading)).toEqual(['Setup', 'Install']);
		expect(ancestorsOf(tree[0]!)).toEqual([]);
	});
});

describe('searchHeadings', () => {
	it('finds matches at every depth, best score first, ties in document order', () => {
		const hits = searchHeadings(flattenTree(tree), substring('install'));
		// "Install" (score 0, line 1) and "Install notes" (score 0, line 4) tie, so
		// document order decides; "macOS install" matches later in the text, score -6.
		expect(hits.map((r) => r.node.heading)).toEqual(['Install', 'Install notes', 'macOS install']);
		expect(hits[2]!.matches).toEqual([[6, 13]]);
	});

	it('returns nothing when no heading matches', () => {
		expect(searchHeadings(flattenTree(tree), substring('zzz'))).toEqual([]);
	});
});
