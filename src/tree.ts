/** A heading as the plugin needs it: text, level 1–6 and 0-based line. */
export interface HeadingInput {
	heading: string;
	level: number;
	line: number;
}

export interface HeadingNode extends HeadingInput {
	parent: HeadingNode | null;
	children: HeadingNode[];
}

/**
 * Builds a tree from headings in document order.
 *
 * Levels are relative: a heading's children are the following headings that
 * are deeper than it, up to the next heading at the same or a shallower level.
 * So a note with no H1 has its H2s as roots, and an H1 followed by an H3 makes
 * the H3 a child of the H1. A heading with nothing shallower before it is a
 * root, so every heading stays reachable.
 */
export function buildHeadingTree(headings: readonly HeadingInput[]): HeadingNode[] {
	const roots: HeadingNode[] = [];
	const stack: HeadingNode[] = [];

	for (const h of headings) {
		const node: HeadingNode = {
			heading: h.heading,
			level: h.level,
			line: h.line,
			parent: null,
			children: [],
		};
		while (stack.length > 0 && stack[stack.length - 1]!.level >= h.level) {
			stack.pop();
		}
		const parent = stack[stack.length - 1];
		if (parent) {
			node.parent = parent;
			parent.children.push(node);
		} else {
			roots.push(node);
		}
		stack.push(node);
	}

	return roots;
}
