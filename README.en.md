# Time Recorder

[中文](README.md)

An Obsidian plugin for **two-click time tracking**. Open the grid to punch in what you are doing now, back-fill missed segments on a 24-hour timeline, and get live daily / weekly / monthly summaries. All data stays in your own Markdown files. Desktop and Android share one codebase; the UI is available in **English / 简体中文 / 日本語 / 한국어** and follows Obsidian's interface language by default, with a manual override in settings.

## Features

- **Two-click punch-in** — open the grid and tap a category, or type a custom activity; the previous segment auto-closes.
- **Timeline back-fill** — tap an empty area to punch in, tap a block to edit or delete, and drag edges to resize on desktop. Segments are stacked in order with wrapped text, a start-time label and a proportional progress bar. The body scrolls internally and returns to the edited block after save.
- **Date navigation** — click the date title to open an Obsidian-style calendar picker. Future dates are disabled, and today / yesterday are shown as labels.
- **Live summaries** — today / week / month breakdown by category with prev/next navigation; copy the result as a Markdown table.
- **Monthly heatmap** — a calendar under the month summary: green depth means more recorded hours that day; tap a cell for details.
- **Flash note** — jump straight to the end of a chosen note from the punch-in grid, with the cursor ready to type.
- **Undo & status** — one-tap undo for the latest punch; the status bar (desktop) or ribbon tooltip (Android) shows what is in progress.
- **Your categories, your data** — add, rename or remove categories and keywords in settings, and restore defaults anytime. On a language switch, unmodified default categories follow the new language through keyword bridging, while categories you added or edited stay as-is.
- **Data safety** — a corrupted settings file falls back to defaults, saves a backup and shows a plain-language notice.

## Installation

Obsidian → Settings → Community plugins → Browse → search **“Time Recorder”** → Install → Enable.

> **Android sync tip**: Obsidian Sync does not sync community plugins by default. Turn on *Sync → Sync configuration → Installed community plugins* on both devices.

## Development

```bash
npm install
npm run dev      # watch mode: rebuild main.js on changes
npm run build    # type-check + production build
npm test         # run Vitest tests
```

To load a local build, copy `main.js`, `manifest.json` and `styles.css` from the project root into `.obsidian/plugins/time-recorder/` under your vault, then enable the plugin in Obsidian. A directory junction to the project root also works for live development.

## File format

One Markdown file per day, one line per segment:

```
- [ ] 08:30 - 10:00 学习obsidian
```

An end time of `ing` means the segment is still open. Categories are inferred from the activity name at read time and are never written into the file — your history stays plain, portable Markdown, and hand-written records in this format just work.

## Recent development notes

These changes are in the current development branch but are not part of a published release yet.

- **Timeline layout** — segment blocks are stacked from the previous block's bottom instead of being placed by absolute time. Each block auto-sizes to wrapped text with a two-line minimum, shows the start time on the left and renders a proportional progress bar at the bottom. `.tr-timeline-body` is the internal scroll container, keeps its scroll position across renders, and scrolls to the edited block after save or drag.
- **Timeline gap filling** — segments are sorted by `start`; missing slots from `00:00` to the end of the visible range are filled with virtual segments (`categoryId: "other"`, `lineNumber: -1`). Today's tail segment uses the in-progress marker; past dates end at `24:00`. Clicking a virtual segment opens the editor in create mode so the new segment is appended to Markdown.
- **Save and refresh** — `SegmentEditorModal` writes changes to disk; `TimelineView` then reloads the day record, re-runs sorting and gap filling, renders the current view first, and refreshes other views. Dragging a segment uses the same flow.
- **Empty-slot punch-in** — clicking an empty timeline area closes any `ing` segment at the current time, opens the punch-in grid, and reloads segments after the grid closes.
- **Date navigation** — the date title opens an date picker. Future dates are disabled; today / yesterday labels and bounded prev/next navigation are supported.
- **Mobile editor** — `SegmentEditorModal` uses Obsidian's `--keyboard-height` to offset the modal `top` when the soft keyboard is visible, so the input area stays visible.
- **Drag interaction** — desktop drag handles no longer trigger an accidental edit modal from the browser's post-drag click; text and progress updates stay in sync with the dragged segment.

## Version history

- **1.0.6** (2026-07-24) — Monthly heatmap under the month summary; the punch-in grid now fits phones on one screen.
- **1.0.5** (2026-07-23) — Language setting: the UI supports Simplified Chinese, English, Japanese and Korean; unmodified default categories follow the language automatically.
- **1.0.4** (2026-07-22) — Flash note: jump to the end of a chosen note from the punch-in grid.
- **1.0.3** (2026-07-15) — “Restore default categories” bridges languages, so records from before a language switch still categorize correctly.
- **1.0.2** (2026-07-15) — Bilingual UI following Obsidian's interface language.
- **1.0.1** (2026-07-15) — Compliance fixes from community review; automated CI releases.
- **1.0.0** (2026-07-15) — Initial release: grid punch-in, timeline back-fill, summaries, undo and data guard.

Full changelog: [CHANGELOG](https://github.com/lsyeei/time-recorder/blob/master/CHANGELOG.md) / [Releases](https://github.com/lsyeei/time-recorder/releases)

## License

MIT
