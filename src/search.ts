import type { HeadingNode } from './tree';

/** Shape of Obsidian's SearchResult, kept local so this file needs no Obsidian import. */
export interface MatchResult {
	score: number;
	matches: [number, number][];
}

export interface HeadingMatch {
	node: HeadingNode;
	matches: [number, number][];
}

/** Every node of the tree, in document order. */
export function flattenTree(roots: readonly HeadingNode[]): HeadingNode[] {
	const out: HeadingNode[] = [];
	const walk = (nodes: readonly HeadingNode[]) => {
		for (const n of nodes) {
			out.push(n);
			walk(n.children);
		}
	};
	walk(roots);
	return out;
}

/** The node's ancestors, root first, not including the node itself. */
export function ancestorsOf(node: HeadingNode): HeadingNode[] {
	const out: HeadingNode[] = [];
	for (let p = node.parent; p; p = p.parent) out.unshift(p);
	return out;
}

/**
 * Runs `match` (e.g. Obsidian's prepareFuzzySearch(query)) on every heading
 * and returns the hits, best score first. Equal scores keep document order.
 */
export function searchHeadings(
	all: readonly HeadingNode[],
	match: (text: string) => MatchResult | null,
): HeadingMatch[] {
	const hits: { node: HeadingNode; matches: [number, number][]; score: number }[] = [];
	for (const node of all) {
		const r = match(node.heading);
		if (r) hits.push({ node, matches: r.matches, score: r.score });
	}
	hits.sort((a, b) => b.score - a.score || a.node.line - b.node.line);
	return hits.map(({ node, matches }) => ({ node, matches }));
}
