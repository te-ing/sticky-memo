import { syntaxTree } from "@codemirror/language";
import { EditorSelection, type EditorState } from "@codemirror/state";
import { EditorView } from "@codemirror/view";

// 이 안에서 `[글자](주소)`를 만들면 링크가 중첩되거나 코드 내용이 바뀐다.
const NO_LINK_NODES = new Set([
  "Link",
  "Image",
  "Autolink",
  "InlineCode",
  "FencedCode",
  "CodeBlock",
]);

function isHttpUrl(text: string): boolean {
  if (/\s/.test(text)) {
    return false;
  }
  try {
    const { protocol } = new URL(text);
    return protocol === "http:" || protocol === "https:";
  } catch {
    return false;
  }
}

function isInsideNoLinkNode(state: EditorState, position: number): boolean {
  for (
    let node = syntaxTree(state).resolveInner(position, 0);
    node.parent;
    node = node.parent
  ) {
    if (NO_LINK_NODES.has(node.name)) {
      return true;
    }
  }
  return false;
}

function canBecomeLink(state: EditorState, from: number, to: number): boolean {
  const label = state.sliceDoc(from, to);
  return (
    label.trim() !== "" &&
    // 마크다운 링크의 글자는 줄을 넘길 수 없다.
    !label.includes("\n") &&
    // 주소를 선택하고 붙여넣는 것은 주소를 바꾸려는 것이다.
    !isHttpUrl(label.trim()) &&
    !isInsideNoLinkNode(state, from) &&
    !isInsideNoLinkNode(state, to)
  );
}

/** 글자를 선택한 채 주소를 붙여넣으면 그 글자를 링크(`[글자](주소)`)로 만든다. */
export const pasteLink = EditorView.domEventHandlers({
  paste(event, view) {
    const url = event.clipboardData?.getData("text/plain").trim() ?? "";
    const { state } = view;
    const canLinkAll = state.selection.ranges.every((range) =>
      canBecomeLink(state, range.from, range.to),
    );
    if (!isHttpUrl(url) || !canLinkAll) {
      return false;
    }

    // 괄호가 든 주소는 `<>`로 감싸야 링크가 중간에서 끊기지 않는다.
    const destination = /[()]/.test(url) ? `<${url}>` : url;
    view.dispatch(
      state.changeByRange((range) => {
        const label = state.sliceDoc(range.from, range.to);
        const insert = `[${label}](${destination})`;
        return {
          changes: { from: range.from, to: range.to, insert },
          range: EditorSelection.cursor(range.from + insert.length),
        };
      }),
      { userEvent: "input.paste" },
    );
    return true;
  },
});
