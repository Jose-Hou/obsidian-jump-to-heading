// Copies the built plugin into a vault's plugin folder.
// The target comes from OBSIDIAN_PLUGIN_DIR, set in the environment or in a
// local, git-ignored .env file, e.g.:
//   OBSIDIAN_PLUGIN_DIR=/path/to/vault/.obsidian/plugins/jump-to-heading
import { copyFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

function readDotEnv() {
	if (!existsSync('.env')) return {};
	const vars = {};
	for (const line of readFileSync('.env', 'utf8').split('\n')) {
		const m = line.match(/^\s*([A-Z_]+)\s*=\s*(.*?)\s*$/);
		if (m) vars[m[1]] = m[2].replace(/^["']|["']$/g, '');
	}
	return vars;
}

const target = process.env.OBSIDIAN_PLUGIN_DIR ?? readDotEnv().OBSIDIAN_PLUGIN_DIR;
if (!target) {
	console.error('Set OBSIDIAN_PLUGIN_DIR (in the environment or in .env) to your vault\'s plugin folder.');
	process.exit(1);
}

mkdirSync(target, { recursive: true });
for (const f of ['main.js', 'manifest.json', 'styles.css']) {
	copyFileSync(f, join(target, f));
}
console.log(`Deployed to ${target}`);
