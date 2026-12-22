import { syntaxTree } from "@codemirror/language";
import type { EditorState } from "@codemirror/state";
import { EditorView } from "@codemirror/view";
import { openUrl } from "@tauri-apps/plugin-opener";
import { hasModKey } from "./platform";

/** 해당 위치가 링크 위라면 그 주소를, 아니면 null을 돌려준다. */
function linkUrlAt(state: EditorState, position: number): string | null {
  for (
    let node = syntaxTree(state).resolveInner(position, 0);
    node.parent;
    node = node.parent
  ) {
    const urlNode =
      node.name === "URL"
        ? node
        : node.name === "Link" || node.name === "Autolink"
          ? node.getChild("URL")
          : null;
    if (urlNode) {
      // `<주소>` 꼴로 적은 주소는 꺾쇠를 떼야 열린다.
      return state.sliceDoc(urlNode.from, urlNode.to).replace(/^<|>$/g, "");
    }
  }
  return null;
}

/** 링크를 Cmd + 클릭(Windows는 Ctrl + 클릭)하면 기본 브라우저로 연다. */
export const openLink = EditorView.domEventHandlers({
  mousedown(event, view) {
    if (!hasModKey(event) || event.button !== 0) {
      return false;
    }
    const position = view.posAtCoords({ x: event.clientX, y: event.clientY });
    const url = position === null ? null : linkUrlAt(view.state, position);
    if (url === null) {
      return false;
    }

    // 여기서 막지 않으면 클릭의 기본 동작대로 커서가 하나 더 생긴다.
    event.preventDefault();
    openUrl(url).catch(console.error);
    return true;
  },
});
