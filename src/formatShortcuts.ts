import {
  EditorSelection,
  Prec,
  type EditorState,
  type SelectionRange,
} from "@codemirror/state";
import { keymap, type Command } from "@codemirror/view";

/** 선택 영역 바로 바깥에 양쪽으로 붙어 있는 `*`의 개수 */
function starsAround(state: EditorState, range: SelectionRange): number {
  const before = state.sliceDoc(Math.max(0, range.from - 3), range.from);
  const after = state.sliceDoc(range.to, range.to + 3);
  const leading = /\**$/.exec(before)?.[0].length ?? 0;
  const trailing = /^\**/.exec(after)?.[0].length ?? 0;
  return Math.min(leading, trailing);
}

function isWrapped(
  state: EditorState,
  range: SelectionRange,
  mark: string,
): boolean {
  // `*`는 굵게(`**`)와 기울임(`*`)이 겹쳐 쓰여서 개수로 구분한다. 3개면 둘 다 걸린 것이다.
  if (mark === "*") {
    return starsAround(state, range) % 2 === 1;
  }
  if (mark === "**") {
    return starsAround(state, range) >= 2;
  }
  return (
    state.sliceDoc(range.from - mark.length, range.from) === mark &&
    state.sliceDoc(range.to, range.to + mark.length) === mark
  );
}

/** 선택한 글자를 기호로 감싸고, 이미 감싸져 있으면 벗긴다. 선택이 없으면 기호 사이에 커서를 둔다. */
function toggleWrap(mark: string): Command {
  return (view) => {
    const { state } = view;
    view.dispatch(
      state.changeByRange((range) => {
        if (isWrapped(state, range, mark)) {
          return {
            changes: [
              { from: range.from - mark.length, to: range.from },
              { from: range.to, to: range.to + mark.length },
            ],
            range: EditorSelection.range(
              range.from - mark.length,
              range.to - mark.length,
            ),
          };
        }
        return {
          changes: [
            { from: range.from, insert: mark },
            { from: range.to, insert: mark },
          ],
          range: EditorSelection.range(
            range.from + mark.length,
            range.to + mark.length,
          ),
        };
      }),
      { userEvent: "input" },
    );
    return true;
  };
}

// 기본 키맵이 Mod-i를 다른 동작에 쓰고 있어서 우선순위를 높인다.
export const formatShortcuts = Prec.high(
  keymap.of([
    { key: "Mod-b", run: toggleWrap("**"), preventDefault: true },
    { key: "Mod-i", run: toggleWrap("*"), preventDefault: true },
    { key: "Mod-Shift-x", run: toggleWrap("~~"), preventDefault: true },
    { key: "Mod-e", run: toggleWrap("`"), preventDefault: true },
  ]),
);
