import { syntaxTree } from "@codemirror/language";
import type { Range } from "@codemirror/state";
import {
  Decoration,
  type DecorationSet,
  EditorView,
  ViewPlugin,
  type ViewUpdate,
  WidgetType,
} from "@codemirror/view";

/**
 * 마크다운 기호를 숨기고 서식만 보여 준다.
 * 커서가 닿은 곳은 기호를 다시 드러내서 원문 그대로 고칠 수 있게 한다.
 */

const hidden = Decoration.replace({});
const inlineCode = Decoration.mark({ class: "cm-inline-code" });
const codeInfo = Decoration.mark({ class: "cm-codeblock-info" });
const doneTask = Decoration.mark({ class: "cm-task-done" });
const link = Decoration.mark({ class: "cm-link" });
const plainBrackets = Decoration.mark({ class: "cm-plain-brackets" });
const listNumber = Decoration.mark({ class: "cm-list-number" });

class BulletWidget extends WidgetType {
  toDOM(): HTMLElement {
    const bullet = document.createElement("span");
    bullet.className = "cm-bullet";
    bullet.textContent = "•";
    return bullet;
  }
}

class CheckboxWidget extends WidgetType {
  constructor(private readonly isChecked: boolean) {
    super();
  }

  eq(other: CheckboxWidget): boolean {
    return other.isChecked === this.isChecked;
  }

  toDOM(view: EditorView): HTMLElement {
    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.className = "cm-task-checkbox";
    checkbox.checked = this.isChecked;
    checkbox.addEventListener("mousedown", (event) => {
      // 기본 동작을 두면 커서가 체크박스 자리로 옮겨 가 `[ ]` 원문이 드러난다.
      event.preventDefault();
      const from = view.posAtDOM(checkbox);
      view.dispatch({
        changes: {
          from,
          to: from + "[ ]".length,
          insert: this.isChecked ? "[ ]" : "[x]",
        },
      });
    });
    return checkbox;
  }

  ignoreEvent(): boolean {
    return true;
  }
}

const bullet = Decoration.replace({ widget: new BulletWidget() });

function buildDecorations(view: EditorView): DecorationSet {
  const { state } = view;
  const decorations: Range<Decoration>[] = [];

  const touchesSelection = (from: number, to: number) =>
    state.selection.ranges.some(
      (range) => range.from <= to && range.to >= from,
    );
  const isOnActiveLine = (position: number) => {
    const line = state.doc.lineAt(position);
    return touchesSelection(line.from, line.to);
  };
  const hide = (from: number, to: number) => {
    if (to > from) {
      decorations.push(hidden.range(from, to));
    }
  };
  /** 기호 뒤의 공백 한 칸까지 포함한 끝 위치 */
  const afterSpace = (to: number) =>
    state.sliceDoc(to, to + 1) === " " ? to + 1 : to;
  const decorateLines = (from: number, to: number, className: string) => {
    const lastLine = state.doc.lineAt(to).number;
    for (let number = state.doc.lineAt(from).number; number <= lastLine; number += 1) {
      const classes = [className];
      if (number === state.doc.lineAt(from).number) {
        classes.push(`${className}-first`);
      }
      if (number === lastLine) {
        classes.push(`${className}-last`);
      }
      decorations.push(
        Decoration.line({ class: classes.join(" ") }).range(
          state.doc.line(number).from,
        ),
      );
    }
  };

  for (const { from, to } of view.visibleRanges) {
    syntaxTree(state).iterate({
      from,
      to,
      enter: (node) => {
        const parent = node.node.parent;

        switch (node.name) {
          case "HeaderMark":
            if (
              parent?.name.startsWith("ATXHeading") &&
              !isOnActiveLine(node.from)
            ) {
              hide(node.from, afterSpace(node.to));
            }
            break;

          case "EmphasisMark":
          case "StrikethroughMark":
            if (parent && !touchesSelection(parent.from, parent.to)) {
              hide(node.from, node.to);
            }
            break;

          case "InlineCode":
            decorations.push(inlineCode.range(node.from, node.to));
            break;

          case "FencedCode":
            decorateLines(node.from, node.to, "cm-codeblock");
            break;

          case "CodeInfo":
            decorations.push(codeInfo.range(node.from, node.to));
            break;

          case "CodeMark":
            if (!parent || touchesSelection(parent.from, parent.to)) {
              break;
            }
            hide(node.from, node.to);
            // 기호를 숨겨 비게 된 ``` 줄은 코드블록의 위아래 여백으로만 남긴다.
            if (
              parent.name === "FencedCode" &&
              state.doc.lineAt(node.from).length === node.to - node.from
            ) {
              decorations.push(
                Decoration.line({ class: "cm-codeblock-fence" }).range(
                  state.doc.lineAt(node.from).from,
                ),
              );
            }
            break;

          case "Blockquote":
            decorateLines(node.from, node.to, "cm-blockquote");
            break;

          case "QuoteMark":
            if (!isOnActiveLine(node.from)) {
              hide(node.from, afterSpace(node.to));
            }
            break;

          case "ListMark": {
            if (parent?.parent?.name === "OrderedList") {
              decorations.push(listNumber.range(node.from, node.to));
              break;
            }
            if (
              parent?.parent?.name !== "BulletList" ||
              touchesSelection(node.from, node.to)
            ) {
              break;
            }
            const isTask = node.node.nextSibling?.name === "Task";
            if (isTask) {
              hide(node.from, afterSpace(node.to));
            } else {
              decorations.push(bullet.range(node.from, node.to));
            }
            break;
          }

          case "TaskMarker": {
            const isChecked = state.sliceDoc(node.from, node.to) !== "[ ]";
            const textFrom = afterSpace(node.to);
            if (isChecked && parent && parent.to > textFrom) {
              decorations.push(doneTask.range(textFrom, parent.to));
            }
            if (!touchesSelection(node.from, node.to)) {
              decorations.push(
                Decoration.replace({
                  widget: new CheckboxWidget(isChecked),
                }).range(node.from, node.to),
              );
            }
            break;
          }

          case "Link": {
            const marks = node.node.getChildren("LinkMark");
            const hasUrl = node.node.getChild("URL") !== null;
            // 주소 없이 `[글자]`만 써도 문법상 링크로 읽히지만, 메모에서는 그냥 대괄호로 쓴 글자다.
            decorations.push(
              (hasUrl ? link : plainBrackets).range(node.from, node.to),
            );
            if (
              hasUrl &&
              marks.length >= 2 &&
              !touchesSelection(node.from, node.to)
            ) {
              // `[글자](주소)`에서 글자만 남긴다.
              hide(marks[0].from, marks[0].to);
              hide(marks[1].from, node.to);
            }
            break;
          }

          case "HorizontalRule":
            if (!isOnActiveLine(node.from)) {
              hide(node.from, node.to);
              decorations.push(
                Decoration.line({ class: "cm-horizontal-rule" }).range(
                  state.doc.lineAt(node.from).from,
                ),
              );
            }
            break;
        }
      },
    });
  }

  return Decoration.set(decorations, true);
}

export const markdownPreview = ViewPlugin.fromClass(
  class {
    decorations: DecorationSet;

    constructor(view: EditorView) {
      this.decorations = buildDecorations(view);
    }

    update(update: ViewUpdate): void {
      const isTreeChanged =
        syntaxTree(update.startState) !== syntaxTree(update.state);
      if (
        update.docChanged ||
        update.selectionSet ||
        update.viewportChanged ||
        isTreeChanged
      ) {
        this.decorations = buildDecorations(update.view);
      }
    }
  },
  { decorations: (plugin) => plugin.decorations },
);
