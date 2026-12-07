# Jump to Heading

An Obsidian plugin. Press a hotkey and a centered pop-up shows the current note's top-level headings. Click a heading to see the headings under it. Click a heading with no sub-headings to jump to it. Every row that has sub-headings also has a jump button, so you can land on a higher-level heading directly.

Levels are relative: a note that starts at H2 shows its H2s first, and skipped levels (H1 → H3) still nest.

## Keys

| Key | Action |
|---|---|
| ↑ / ↓ | Move the selection |
| Enter / → | Open the selected heading's sub-headings, or jump if it has none |
| Cmd/Ctrl+Enter | Jump to the selected heading |
| Backspace / ← | Up one level |
| 1–9 | Pick that row |
| Esc | Close |

The breadcrumb at the top is clickable too.

Set the hotkey in Settings → Hotkeys → "Jump to Heading: Open heading navigator".

## Install

Not in the community plugin list. Build it (see below), then copy `main.js`, `manifest.json` and `styles.css` into `<vault>/.obsidian/plugins/jump-to-heading/` and enable the plugin in Settings → Community plugins.

## Development

```sh
npm install
npm test        # unit tests for the heading tree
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
