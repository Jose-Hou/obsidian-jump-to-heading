import { describe, expect, it } from 'vitest';
import { buildHeadingTree, HeadingInput, HeadingNode } from '../src/tree';

const h = (level: number, heading: string, line: number): HeadingInput => ({ heading, level, line });

/** Compact shape for assertions: "text" or ["text", [...children]]. */
type Shape = string | [string, Shape[]];
const shape = (nodes: HeadingNode[]): Shape[] =>
	nodes.map((n) => (n.children.length ? [n.heading, shape(n.children)] : n.heading));

describe('buildHeadingTree', () => {
	it('nests H1 > H2 > H3', () => {
		const tree = buildHeadingTree([
			h(1, 'A', 0),
			h(2, 'A1', 2),
			h(3, 'A1a', 4),
			h(2, 'A2', 6),
			h(1, 'B', 8),
		]);
		expect(shape(tree)).toEqual([['A', [['A1', ['A1a']], 'A2']], 'B']);
	});

	it('uses H2s as roots when the note has no H1', () => {
		const tree = buildHeadingTree([h(2, 'X', 0), h(3, 'X1', 1), h(2, 'Y', 2)]);
		expect(shape(tree)).toEqual([['X', ['X1']], 'Y']);
	});

	it('makes a skipped-level heading a child of the nearest shallower one', () => {
		const tree = buildHeadingTree([h(1, 'A', 0), h(3, 'deep', 1), h(2, 'mid', 2)]);
		expect(shape(tree)).toEqual([['A', ['deep', 'mid']]]);
	});

	it('keeps headings before the first shallower heading reachable as roots', () => {
		const tree = buildHeadingTree([h(3, 'early', 0), h(2, 'Main', 1), h(3, 'sub', 2)]);
		expect(shape(tree)).toEqual(['early', ['Main', ['sub']]]);
	});

	it('keeps duplicate heading texts as separate nodes with their own lines', () => {
		const tree = buildHeadingTree([
			h(1, 'A', 0),
			h(2, 'Notes', 3),
			h(1, 'B', 5),
			h(2, 'Notes', 9),
		]);
		expect(tree[0]!.children[0]!.line).toBe(3);
		expect(tree[1]!.children[0]!.line).toBe(9);
	});

	it('sets parent links so the modal can walk back up', () => {
		const tree = buildHeadingTree([h(1, 'A', 0), h(2, 'A1', 1)]);
		expect(tree[0]!.parent).toBeNull();
		expect(tree[0]!.children[0]!.parent).toBe(tree[0]);
	});

	it('returns an empty tree for no headings', () => {
		expect(buildHeadingTree([])).toEqual([]);
	});
});
