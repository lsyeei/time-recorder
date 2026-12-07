import { ItemView, WorkspaceLeaf, Platform, Notice, setIcon} from "obsidian";
import { TimeRecorderSettings, Segment } from "./types";
import { RecordsFileManager } from "./recordsFile";
import { getTodayDateString, addDays, parseDateString } from "./date";
import { parseHHMM, formatHHMM, nowHHMM, isOpenEnd, getOpenEnd, minutesDiff, formatDuration} from "./time";
import { formatSegmentLine, replaceLine } from "./parser";
import { SegmentEditorModal } from "./SegmentEditorModal";
import { segmentColor } from "./segmentColor";
import { serialize } from "./serialize";
import { t } from "./i18n";
import { halfHourGridTicks, emptySlotFill } from "./timelineGrid";

export const VIEW_TYPE_TIMELINE = "time-recorder-timeline";

// const PIXELS_PER_HOUR = 60;

export class TimelineView extends ItemView {
  private currentDate: string = getTodayDateString();
  private container!: HTMLElement;
  private renderCursorPx = 0; // 堆叠布局游标：下一个 block 的上沿 = 上一个 block 的下沿
  private suppressNextBlockClick = false; // 拖拽手柄后抑制浏览器补发的 click，避免误开编辑弹窗
  private lastScrollTop: number | null = null; // 保存后滚动位置

  constructor(
    leaf: WorkspaceLeaf,
    private settings: TimeRecorderSettings,
    private recordsFile: RecordsFileManager,
    private onDataChanged?: () => void,
    private onOpenGridModal?: (onClosed?: () => void) => void,
  ) {
    super(leaf);
  }

  getViewType(): string {
    return VIEW_TYPE_TIMELINE;
  }

  getDisplayText(): string {
    return "Timeline Back-fill";
  }

  getIcon(): string {
    return "clock-3";
  }

  async onOpen() {
    this.container = this.containerEl.children[1] as HTMLElement;
    await this.render();
  }

  async onClose() {
    /* noop */
  }

  /** 串行化渲染：并发 render 交错会导致时间轴重复渲染（根因见 serialize.ts 注释） */
  render: () => Promise<void> = serialize(() => this.doRender());

  private async doRender() {
    this.lastScrollTop = this.container.find(".tr-timeline-body")?.scrollTop??0;
    this.container.empty();
    this.container.addClass("tr-timeline-container");

    // Header: date navigation（昨天 / 标题 / 明天 / 今天）
    const header = this.container.createDiv({ cls: "tr-timeline-header" });

    const prevBtn = header.createEl("button", { text: t("tlPrev") });
    setIcon(prevBtn, "chevron-left");
    prevBtn.addEventListener("click", () => {
      this.currentDate = addDays(this.currentDate, -1);
      void this.render();
    });
    const dateDiv = header.createDiv({ cls: "tr-timeline-title" });
    if (this.currentDate === getTodayDateString()) {
      dateDiv.setText(t("tlToday"));
    }else if (this.currentDate === addDays(getTodayDateString(), -1)) {
      dateDiv.setText(t("tlYesterday"));
    } else {
      dateDiv.setText(this.currentDate);
    }
    dateDiv.addClass("tr-timeline-date-picker");
    dateDiv.addEventListener("click", (e) => this.openDatePicker(e));

    const nextBtn = header.createEl("button", { text: t("tlNext") });    
    setIcon(nextBtn, "chevron-right");
    nextBtn.addEventListener("click", () => {
      if (this.currentDate === getTodayDateString()) return;
      this.currentDate = addDays(this.currentDate, 1);
      void this.render();
    });

    const todayBtn = header.createEl("button", { text: t("tlToday") });    
    setIcon(todayBtn, "chevron-last");
    todayBtn.addEventListener("click", () => {
      this.currentDate = getTodayDateString();
      void this.render();
    });

    // Timeline body：高度固定为视图可用高度，超出内容在 body 内部滚动
    const body = this.container.createDiv({ cls: "tr-timeline-body" });
    const availableBodyHeight = this.getAvailableBodyHeight(header, body);
    body.style.height = `${availableBodyHeight}px`;

    // 49 条半小时网格线（00:00 到 24:00，含底部午夜刻度）。半点行更淡（tr-half-row）。
    // const pxPerMin = PIXELS_PER_HOUR / 60;
    // for (const tick of halfHourGridTicks()) {
    //   const row = body.createDiv({
    //     cls: tick.isHalf ? "tr-hour-row tr-half-row" : "tr-hour-row",
    //   });
    //   row.style.top = `${tick.minutes * pxPerMin}px`;
    //   row.createDiv({ cls: "tr-hour-label", text: tick.label });
    // }

    // 渲染当天 segments
    let day;
    try {
      day = await this.recordsFile.readDayRecord(this.currentDate);
    } catch {
      day = {
        date: this.currentDate,
        filePath: this.recordsFile.getDayFilePath(this.currentDate),
        segments: [],
      };
    }

    day.segments = this.sortSegments(day.segments);

    this.renderCursorPx = 0;
    for (const seg of day.segments) {
      this.renderSegmentBlock(body, seg);
    }
    body.scrollTop = this.lastScrollTop ?? 0;

    // 点击空白区域 → 智能填空 → 打开编辑器（点已有色块不触发，块编辑是 Task 21）
    body.addEventListener("click", (e: MouseEvent) => {
      if ((e.target as HTMLElement).closest(".tr-segment-block")) return;
    //   const rect = body.getBoundingClientRect();
    //   const yPx = e.clientY - rect.top;
    //   this.handleEmptySlotClick(yPx, day);
      this.onOpenGridModal?.(() => this.render());
    });
  }

  /** body 初始高度 = 视图可用高度（扣除 padding、header 与 body margin） */
  private getAvailableBodyHeight(header: HTMLElement, body: HTMLElement): number {
    const containerStyle = getComputedStyle(this.container);
    const contentHeight =
      (this.container.clientHeight || window.innerHeight) -
      parseFloat(containerStyle.paddingTop || "0px") -
      parseFloat(containerStyle.paddingBottom || "0px");

    const headerStyle = getComputedStyle(header);
    const headerOuter =
      header.offsetHeight +
      parseFloat(headerStyle.marginTop || "0px") +
      parseFloat(headerStyle.marginBottom || "0px");

    const bodyStyle = getComputedStyle(body);
    const bodyMargin =
      parseFloat(bodyStyle.marginTop || "0px") +
      parseFloat(bodyStyle.marginBottom || "0px");

    return Math.max(0, contentHeight - headerOuter - bodyMargin);
  }

  /** 打开原生日期选择器，选择后写入 currentDate 并重新渲染 */
  private openDatePicker(e?: MouseEvent): void {
    const input = document.createElement("input");
    input.type = "date";
    input.value = this.toDateInputValue(this.currentDate);
    // 不允许选择今天之后的日期
    const todayValue = this.toDateInputValue(getTodayDateString());
    input.max = todayValue;
    if (input.value > todayValue) input.value = todayValue;

    // 原生日历会锚定到 input，因此把临时 input 放到点击位置附近
    const target = e?.currentTarget as HTMLElement | null;
    const rect = target?.getBoundingClientRect();
    const x = e && e.clientX ? e.clientX : rect ? rect.left + rect.width / 2 : 0;
    const y = e && e.clientY ? e.clientY : rect ? rect.bottom : 0;

    // 不能 display:none，否则部分浏览器不会弹出选择器
    input.style.position = "fixed";
    input.style.left = `${Math.max(0, Math.round(x) - 1)}px`;
    input.style.top = `${Math.max(0, Math.round(y) - 1)}px`;
    input.style.width = "1px";
    input.style.height = "1px";
    input.style.opacity = "0";
    input.style.pointerEvents = "none";
    document.body.appendChild(input);

    const cleanup = () => {
      input.removeEventListener("change", onChange);
      input.removeEventListener("blur", onBlur);
      input.remove();
    };
    const onChange = () => {
      const picked = parseDateString(input.value);
      const today = parseDateString(getTodayDateString());
      if (picked && today && picked.getTime() <= today.getTime()) {
        this.currentDate = `${picked.getFullYear()}-${picked.getMonth() + 1}-${picked.getDate()}`;
        void this.render();
      }
      cleanup();
    };
    const onBlur = () => {
      // 手机端 blur 可能早于 change，延迟清理避免丢失选择结果
      window.setTimeout(cleanup, 500);
    };

    input.addEventListener("change", onChange);
    input.addEventListener("blur", onBlur);
    input.focus({ preventScroll: true });

    const showPicker = (input as HTMLInputElement & { showPicker?: () => void }).showPicker;
    if (typeof showPicker === "function") {
      try {
        showPicker.call(input);
        return;
      } catch {
        // showPicker 不可用时退回 click()
      }
    }
    input.click();
  }

  /** "2026-6-7" → date input 需要的 "2026-06-07" */
  private toDateInputValue(date: string): string {
    const parsed = parseDateString(date);
    if (!parsed) return "";
    const y = parsed.getFullYear();
    const m = String(parsed.getMonth() + 1).padStart(2, "0");
    const d = String(parsed.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }

  private sortSegments(segments: Segment[]) {    
    // 按 start 升序排序，并补齐 00:00 ~ 范围末尾内的所有空隙（仅内存数组，不写回 Markdown）
    const sortAndFillSegments = (segments: Segment[], rangeEndMin: number): Segment[] => {
      const timeText = (min: number): string => (min >= 24 * 60 ? "24:00" : formatHHMM(min));
      const makeGap = (startMin: number, endMin: number): Segment => ({
        start: timeText(startMin),
        end: timeText(endMin),
        activity: "",
        categoryId: "other",
        lineNumber: -1, // 虚拟空段：无对应 Markdown 行，编辑保存不会误改源文件
      });

      const inRange = segments
        .map((seg) => {
          const startMin = parseHHMM(seg.start);
          const rawEndMin = isOpenEnd(seg.end) ? rangeEndMin : parseHHMM(seg.end);
          return { seg, startMin, endMin: Math.min(rawEndMin, rangeEndMin) };
        })
        .sort((a, b) => a.startMin - b.startMin);

      const filled: Segment[] = [];
      let coveredUntil = 0; // 从 00:00 开始，记录已连续覆盖到的分钟数
      let lastEndMin = "";
      for (const { seg, startMin, endMin } of inRange) {
        if (coveredUntil < startMin) {
          filled.push(makeGap(coveredUntil, startMin));
        }
        lastEndMin = seg.end;
        filled.push(seg);
        coveredUntil = Math.max(coveredUntil, endMin);
      }
      if (rangeEndMin < 24 * 60 && (segments.length === 0 || (!isOpenEnd(lastEndMin) && coveredUntil <= rangeEndMin))) {
          filled.push({
            start: timeText(coveredUntil),
            end: getOpenEnd(),
            activity: "",
            categoryId: "other",
            lineNumber: -1, 
          });
      }else if (rangeEndMin === 24 * 60 && (segments.length === 0 || (!isOpenEnd(lastEndMin) && coveredUntil <= rangeEndMin))) {
        filled.push(makeGap(coveredUntil, rangeEndMin));
      }
      return filled;
    };

    const isToday = this.currentDate === getTodayDateString();
    const rangeEndMin = isToday ? parseHHMM(nowHHMM()) : 24 * 60;
    return sortAndFillSegments(segments, rangeEndMin);
  }
  
  // private handleEmptySlotClick(yPx: number, day: { segments: Segment[] }) {
  //   const clickedMin = Math.floor((yPx / PIXELS_PER_HOUR) * 60);
  //   const isToday = this.currentDate === getTodayDateString();
  //   const { start, end } = emptySlotFill(clickedMin, day.segments, {
  //     isToday,
  //     nowMin: parseHHMM(nowHHMM()),
  //   });

  //   const editor = new SegmentEditorModal(
  //     this.app,
  //     this.settings,
  //     this.recordsFile,
  //     this.currentDate,
  //     { kind: "new", start, end },
  //     () => void this.refreshAfterSave(),
  //   );
  //   editor.open();
  // }

  private renderSegmentBlock(parent: HTMLElement, seg: Segment) {
    const startMin = parseHHMM(seg.start);
    // 进行中段：看今天 → 渲染到此刻；看历史/未来某天 → 渲染到午夜（24:00）
    let endMin: number;
    if (isOpenEnd(seg.end)) {
      endMin =
        this.currentDate === getTodayDateString()
          ? parseHHMM(nowHHMM())
          : parseHHMM("24:00");
    } else {
      endMin = parseHHMM(seg.end);
    }
    // endMin === startMin 表示刚启动且正在进行中的活动，也需要绘制
    if (isNaN(startMin) || isNaN(endMin) || endMin < startMin) return;

    // top = 上一个 block 的下沿；高度交给文字自适应（最小两行由 CSS 保证）
    const top = this.renderCursorPx;

    const label = parent.createDiv({
      cls: "tr-segment-start-label",
      text: startMin >= 24 * 60 ? "24:00" : formatHHMM(startMin),
    });
    label.style.top = `${top}px`;

    const block = parent.createDiv({ cls: "tr-segment-block" });
    block.style.top = `${top}px`;
    block.style.height = "auto";

    const cat = this.settings.categories.find((c) => c.id === seg.categoryId);
    const textEl = block.createDiv({ cls: "tr-segment-text" });
    let endTime = seg.end;
    if (isOpenEnd(seg.end)) {
      endTime = this.currentDate === getTodayDateString() ? nowHHMM() : "24:00";
    }
    let mins = formatDuration(minutesDiff(seg.start, endTime));
    // textEl.setText(`${cat?.emoji ?? "❓"} ${seg.activity} ${mins} (${seg.start}-${seg.end})`);
    textEl.createSpan({ text: `${cat?.emoji ?? "❓"} ${seg.activity}` });
    const minSpan = textEl.createSpan({text: `${mins}`});
    minSpan.className="segment-min-span";
    textEl.createSpan({text: `(${seg.start}-${seg.end})`});

    block.dataset.lineNumber = String(seg.lineNumber);

    const progress = block.createDiv({ cls: "tr-segment-progress" });
    const fill = progress.createDiv({ cls: "tr-segment-progress-fill" });
    fill.style.width = `${((endMin - startMin) / (24 * 60)) * 100}%`;

    const color = segmentColor(seg.categoryId, this.settings.categories);
    if (color) {
      block.style.setProperty("--tr-cat-bg", color.bg);
      block.style.setProperty("--tr-cat-border", color.border);
      block.style.setProperty("--tr-cat-accent", color.accent);
    }

    block.addEventListener("click", (e: MouseEvent) => {
      e.stopPropagation();
      if (this.suppressNextBlockClick) {
        this.suppressNextBlockClick = false;
        return;
      }
      // 虚拟空段无对应 Markdown 行：按新建保存才会真正写盘
      const mode =
        seg.lineNumber < 0
          ? ({ kind: "new", start: seg.start, end: seg.end } as const)
          : ({ kind: "edit", segment: seg } as const);
      const editor = new SegmentEditorModal(
        this.app,
        this.settings,
        this.recordsFile,
        this.currentDate,
        mode,
        () => {
          void this.render();
        },
      );
      editor.open();
    });

    // 桌面端：拖拽手柄改时长。进行中段（end 动态）不给手柄，仍走点击编辑。
    if (!Platform.isMobile && !isOpenEnd(seg.end)) {
      this.attachDragHandles(block, seg, textEl, fill);
    }

    // 以实际渲染高度（含自动换行）更新游标，下一个 block 紧贴本 block 下沿
    this.renderCursorPx = top + (block.getBoundingClientRect().height || 40);
  }

  private attachDragHandles(
    block: HTMLElement,
    seg: Segment,
    textEl: HTMLElement,
    fill: HTMLElement,
  ) {
    const topHandle = block.createDiv({ cls: "tr-drag-handle tr-drag-top" });
    const bottomHandle = block.createDiv({ cls: "tr-drag-handle tr-drag-bottom" });

    const cat = this.settings.categories.find((c) => c.id === seg.categoryId);
    const emoji = cat?.emoji ?? "❓";
    const origStart = parseHHMM(seg.start);
    const origEnd = parseHHMM(seg.end); // 非进行中段，含 "24:00"=1440，必有效

    const onDrag = (which: "top" | "bottom") => (e: MouseEvent) => {
      e.stopPropagation();
      e.preventDefault();
      this.suppressNextBlockClick = true;
      const startY = e.clientY;

      const compute = (clientY: number): { newStart: number; newEnd: number } => {
        const deltaPx = clientY - startY;
        const deltaMin = Math.round(deltaPx / 5) * 5;// 吸附 5 分钟
        //Math.round((deltaPx / PIXELS_PER_HOUR) * 60 / 5) * 5; 
        if (which === "top") {
          const newStart = Math.max(0, Math.min(origStart + deltaMin, origEnd - 5));
          return { newStart, newEnd: origEnd };
        } else {
          const newEnd = Math.max(origStart + 5, Math.min(origEnd + deltaMin, 24 * 60));
          return { newStart: origStart, newEnd };
        }
      };

      const paint = (newStart: number, newEnd: number) => {
        const endLabel = newEnd >= 24 * 60 ? "24:00" : formatHHMM(newEnd);
        textEl.setText(`${emoji} ${seg.activity} (${formatHHMM(newStart)}-${endLabel})`);
        fill.style.width = `${((newEnd - newStart) / (24 * 60)) * 100}%`;
      };

      const onMove = (ev: MouseEvent) => {
        const { newStart, newEnd } = compute(ev.clientY);
        paint(newStart, newEnd);
      };

      const onUpAsync = async (ev: MouseEvent) => {
        window.removeEventListener("mousemove", onMove);
        window.removeEventListener("mouseup", onUp);
        // click 在 mouseup 之后同步派发；超时清理兜底，防止无 click 时标记残留
        setTimeout(() => {
          this.suppressNextBlockClick = false;
        }, 0);
        const { newStart, newEnd } = compute(ev.clientY);
        if (newStart === origStart && newEnd === origEnd) return; // 没变化

        const updated: Segment = {
          ...seg,
          start: formatHHMM(newStart),
          end: newEnd >= 24 * 60 ? "24:00" : formatHHMM(newEnd),
        };
        try {
          const content = await this.recordsFile.readDayContent(this.currentDate);
          const after = replaceLine(content, seg.lineNumber, formatSegmentLine(updated));
          await this.recordsFile.writeDayContent(this.currentDate, after);
        } catch (err) {
          console.error("Time Recorder: failed to save dragged segment", err);
          new Notice(t("saveFailed") + (err as Error).message);
          return; // 失败不刷新，避免 UI 抖回误导
        }
        void this.render();
      };
      // 同一引用注册/注销：包一层同步 handler，把 async 逻辑显式 void 掉
      const onUp = (ev: MouseEvent) => void onUpAsync(ev);

      window.addEventListener("mousemove", onMove);
      window.addEventListener("mouseup", onUp);
    };

    topHandle.addEventListener("mousedown", onDrag("top"));
    bottomHandle.addEventListener("mousedown", onDrag("bottom"));
  }
}
