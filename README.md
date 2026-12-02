# Time Recorder

An Obsidian plugin for **two-click time tracking**. Punch in what you're doing right now, back-fill missed segments on a 24-hour timeline, and get live daily / weekly / monthly summaries. All your data lives in your own Markdown files. Desktop and Android from a single codebase; the UI is available in **English / 简体中文 / 日本語 / 한국어** — following Obsidian's interface language by default, with a manual override in settings.

让你**两次点击就能完成一次打卡**的 Obsidian 时间记录插件。实时打卡、在 24 小时时间轴上补录漏掉的时段、自动生成今日 / 本周 / 本月汇总。所有数据都保存在你自己的 Markdown 文件里。桌面端与安卓端同一套代码，界面支持**简体中文 / English / 日本語 / 한국어**四种语言——默认跟随 Obsidian 界面语言，也可在设置中手动选择。

## Features · 功能

- **Two-click punch-in** — open the grid, tap a category (or type a custom activity); the previous segment auto-closes. 两次点击打卡：打开九宫格点一下分类（也可输入自定义活动），上一段自动收尾。
- **Timeline back-fill** — tap an empty area to punch in, tap a block to edit or delete, and drag edges to resize on desktop. Segments are stacked in order with wrapped text, a start-time label and a proportional progress bar; the body scrolls internally and returns to the edited block after save. 时间轴补录：点击空白区打卡，点击色块编辑或删除，桌面端可拖动边缘调整时长。段按顺序堆叠显示，文字自动换行，带 start 标签与时间占比进度条；内容超出时内部滚动，保存后自动定位到刚编辑的 block。
- **Date navigation** — click the date title to open an Obsidian-style calendar picker; future dates are disabled, and today / yesterday are shown as labels. 日期导航：点击日期标题打开 Obsidian 风格日历选择器，未来日期不可选，并显示今天 / 昨天标签。
- **Live summaries** — today / week / month breakdown by category with prev/next navigation; copy as a Markdown table. 实时汇总：今日 / 本周 / 本月按分类统计、支持前后翻页，可一键复制为 Markdown 表格。
- **Monthly heatmap** — a calendar under the month summary: green depth = hours recorded that day, tap a cell for details. 月热力图：月汇总下方的月历视图，绿色深浅代表当天记录时长，点按查看详情。
- **⚡ Flash note** — jump straight to the end of a chosen note from the punch-in grid, cursor ready to type. 闪记：从打卡面板一键跳到指定笔记末尾，光标就位、直接输入。
- **Undo & status** — one-tap undo for the latest punch; the status bar (desktop) or ribbon tooltip (Android) shows what's in progress. 撤销与状态：最近一次打卡可一键撤销；状态栏（桌面）/ 功能区提示（安卓）显示进行中的活动。
- **Your categories, your data** — add / rename / remove categories and keywords in settings, restore defaults anytime. On a language switch, default categories you never modified follow the new language (keyword bridging keeps old records correctly categorized), while categories you added or edited are kept as-is. 分类即数据：在设置里增删改分类与关键词、随时恢复默认。切换界面语言时，未修改过的默认分类自动跟随新语言（关键词桥接让旧记录照常归类），你新增或修改过的分类原样保留。
- **Data safety** — a corrupted settings file falls back to defaults with an automatic backup and a plain-language notice. 数据安全：设置文件损坏时自动回退默认值、备份坏文件，并用明白话提醒你。

## Installation · 安装

Obsidian → Settings → Community plugins → Browse → search **"Time Recorder"** → Install → Enable.

Obsidian → 设置 → 第三方插件 → 浏览 → 搜索 **"Time Recorder"** → 安装 → 启用。

> **Android sync tip · 安卓同步提示**: Obsidian Sync does not sync community plugins by default — turn on *Sync → Sync configuration → Installed community plugins* on both devices. Obsidian Sync 默认不同步第三方插件，请在电脑和手机两端同时开启「同步 → 同步配置 → 已安装的第三方插件」。

## Development · 本地开发

```bash
npm install
npm run dev      # watch 模式，自动重建 main.js
npm run build    # 类型检查 + 生产构建
npm test         # 运行 Vitest 测试
```

开发加载方式：把项目根目录中的 `main.js`、`manifest.json` 和 `styles.css` 复制到 vault 的 `.obsidian/plugins/time-recorder/`，然后在 Obsidian 的第三方插件设置中启用。也可以使用目录联接直接指向项目根目录，便于 `npm run dev` 实时更新。

To load a local build, copy `main.js`, `manifest.json` and `styles.css` into `.obsidian/plugins/time-recorder/` under your vault, then enable the plugin in Obsidian. A directory junction to the project root also works for live development.

## File format · 数据格式

One Markdown file per day, one line per segment / 每天一个 Markdown 文件，每行一段：

```
- [ ] 08:30 - 10:00 学习obsidian
```

An end time of `ing` means the segment is still open. Categories are inferred from the activity name at read time and are never written into the file — your history stays plain, portable Markdown, and hand-written records in this format just work.

结束时间 `ing` 表示该段仍在进行中。分类在读取时由活动名推断、不写入文件——历史记录始终是纯粹、可迁移的 Markdown，手写的同格式记录也能直接识别。

## Recent development notes · 近期改动

These changes are pushed to `master` but are not part of a published release yet.

以下改动已推送到 `master`，但尚未发布为正式版本。

- **Timeline layout · 时间轴布局** — Segment blocks are stacked from the previous block's bottom instead of being placed by absolute time; each block auto-sizes to wrapped text with a two-line minimum, shows the start time on the left, and renders a proportional progress bar at the bottom. `.tr-timeline-body` is now the internal scroll container, keeps its scroll position across renders, and scrolls to the edited block after save/drag. 时间轴色块改为按上一块下沿堆叠；文字自动换行并保持最小两行高度；左侧显示 start 标签，底部显示按时间占比计算的进度条。`.tr-timeline-body` 成为内部滚动容器，刷新时保留滚动位置，并在保存/拖拽后滚动到刚编辑的 block。
- **Timeline gap filling · 时间轴补洞** — Segments are sorted by `start`; missing slots from `00:00` to the end of the visible range are filled with virtual segments (`categoryId: "other"`, `lineNumber: -1`). For today, the tail segment uses the in-progress marker; for past dates it ends at `24:00`. Clicking a virtual segment opens the editor in create mode so the new segment is actually appended to Markdown. 段按 `start` 升序排列；从 `00:00` 到范围末尾的空隙会补虚拟段（`categoryId: "other"`、`lineNumber: -1`）。当天尾部使用进行中标记，历史日期补到 `24:00`。点击虚拟段会以新建模式打开编辑器，确保内容写入 Markdown。
- **Save and refresh · 保存后刷新** — `SegmentEditorModal` writes changes to disk; `TimelineView` then reloads the day record, re-runs sorting/gap filling, renders the current view first, and refreshes other views. Dragging a segment uses the same flow. `SegmentEditorModal` 保存后会写盘；`TimelineView` 随后重新读取当天记录、重新排序补洞、优先渲染当前视图，再刷新其他视图。拖拽保存也走同一流程。
- **Empty-slot punch-in · 空白区打卡** — Clicking an empty timeline area closes any `ing` segment at the current time, opens the punch-in grid, and reloads segments after the grid closes. 点击时间轴空白区会先把 `ing` 段按当前时间封口，再打开打卡九宫格；打卡面板关闭后重新加载 segments。
- **Date navigation · 日期切换** — The date title opens an Obsidian `Modal`-based calendar picker instead of the system date picker. Future dates are disabled; today/yesterday labels and bounded prev/next navigation are supported. 日期标题会打开基于 Obsidian `Modal` 的日历选择器，不再使用系统原生日期控件；未来日期不可选，并显示今天/昨天标签，前后翻页也受范围限制。
- **Mobile editor · 手机端编辑弹窗** — `SegmentEditorModal` uses Obsidian's `--keyboard-height` to offset the modal `top` when the soft keyboard is visible, so the input area remains visible. `SegmentEditorModal` 使用 Obsidian 提供的 `--keyboard-height` 调整 modal 的 `top`，软键盘弹出时输入区域仍可见。
- **Drag interaction · 拖拽交互** — Desktop drag handles no longer trigger an accidental edit modal from the browser's post-drag click; editing scroll position and progress updates stay in sync with the dragged segment. 桌面端拖拽手柄后不再因浏览器补发 click 而误开编辑弹窗；拖拽过程中的文字与进度条同步更新。

## Version history · 版本记录

- **1.0.6** (2026-07-24) — Monthly heatmap under the month summary; the punch-in grid now fits phones on one screen. 新增月热力图；手机端打卡面板一屏显示。
- **1.0.5** (2026-07-23) — Language setting: the UI now supports Simplified Chinese, English, Japanese and Korean; unmodified default categories follow the language automatically. 新增界面语言设置，现支持简体中文、英语、日语、韩语四种语言；未修改的默认分类自动跟随语言。
- **1.0.4** (2026-07-22) — ⚡ Flash note: jump to the end of a chosen note from the punch-in grid. 新增闪记：从打卡面板一键跳到指定笔记末尾。
- **1.0.3** (2026-07-15) — "Restore default categories" bridges languages, so pre-switch records still categorize correctly. 「恢复默认分类」支持跨语言桥接，切换语言前的记录照常归类。
- **1.0.2** (2026-07-15) — Bilingual UI following Obsidian's interface language. 界面双语化，跟随 Obsidian 界面语言。
- **1.0.1** (2026-07-15) — Compliance fixes from community review; automated CI releases. 社区审核合规修复；CI 自动发版。
- **1.0.0** (2026-07-15) — Initial release: grid punch-in, timeline back-fill, summaries, undo, data guard. 首发：九宫格打卡、时间轴补录、汇总、撤销、数据守卫。

Full changelog · 完整日志：[CHANGELOG](https://github.com/lsyeei/time-recorder/blob/master/CHANGELOG.md) / [Releases](https://github.com/lsyeei/time-recorder/releases)

## License

MIT
