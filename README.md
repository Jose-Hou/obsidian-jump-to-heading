# Jump to Heading

An Obsidian plugin. Press a hotkey and a centered pop-up shows the current note's top-level headings. Click a heading to jump to it. A heading with sub-headings has an expand button on its right (showing how many it has); click it to see those sub-headings in the same pop-up, and keep going down.

Or just type: the search box at the top fuzzy-matches every heading in the note, at any level, and shows each match with its path. Clear the box to go back to the level you were browsing.

Levels are relative: a note that starts at H2 shows its H2s first, and skipped levels (H1 → H3) still nest.

## Keys

| Key | Action |
|---|---|
| Type | Search all headings in the note |
| ↑ / ↓ | Move the selection |
| Enter | Jump to the selected heading |
| Cmd/Ctrl+Enter | Show the selected heading's sub-headings |
| → | Same as Cmd/Ctrl+Enter, when the search box is empty |
| Backspace / ← | Up one level, when the search box is empty |
| Esc | Close |

The breadcrumb at the top is clickable too.

Set the hotkey in Settings → Hotkeys → "Jump to Heading: Open heading navigator".

## Install

Not in the community plugin list. Build it (see below), then copy `main.js`, `manifest.json` and `styles.css` into `<vault>/.obsidian/plugins/jump-to-heading/` and enable the plugin in Settings → Community plugins.

## Development

```sh
npm install
npm test        # unit tests for the heading tree and search
npm run build   # type-check + bundle to main.js
npm run deploy  # build, then copy main.js / manifest.json / styles.css into the vault
```

`deploy` copies into the folder named by `OBSIDIAN_PLUGIN_DIR`. Set it in the environment or in a local `.env` file (git-ignored):

```
OBSIDIAN_PLUGIN_DIR=/path/to/your/vault/.obsidian/plugins/jump-to-heading
```

After deploying, reload the plugin in Obsidian (toggle it off and on, or run "Reload app without saving").

The plugin is desktop-only (`isDesktopOnly: true`) until it is stable, so a broken build can't affect a vault that syncs to a phone.

Unfolding a folded heading uses the CodeMirror view behind `editor.cm`, which is not part of Obsidian's typed API (`src/jump.ts`). If it stops working, jumps still land, just without unfolding.
