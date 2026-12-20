import { EditorView } from "@codemirror/view";

// 줄 맨 앞의 `[]` 또는 `- []` (들여쓰기 허용)
const EMPTY_BRACKETS = /^(\s*)(?:[-*+] )?\[ ?\]$/;

/** `[]`를 치고 띄어쓰기를 하면 마크다운 체크박스(`- [ ] `)로 바꾼다. */
export const taskShortcut = EditorView.inputHandler.of(
  (view, from, to, text) => {
    if (text !== " " || from !== to) {
      return false;
    }
    const line = view.state.doc.lineAt(from);
    const match = EMPTY_BRACKETS.exec(line.text.slice(0, from - line.from));
    if (!match) {
      return false;
    }

    const [, indent] = match;
    const insert = `${indent}- [ ] `;
    view.dispatch({
      changes: { from: line.from, to: from, insert },
      selection: { anchor: line.from + insert.length },
      userEvent: "input.type",
    });
    return true;
  },
);
