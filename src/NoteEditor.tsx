import { useEffect, useRef } from "react";
import { indentWithTab } from "@codemirror/commands";
import { markdown, markdownLanguage } from "@codemirror/lang-markdown";
import {
  highlightSelectionMatches,
  selectNextOccurrence,
} from "@codemirror/search";
import { EditorState } from "@codemirror/state";
import { EditorView, keymap, placeholder } from "@codemirror/view";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { minimalSetup } from "codemirror";
import { createAutosave } from "./autosave";
import { editorTheme } from "./editorTheme";
import { saveNote } from "./noteStorage";

const AUTOSAVE_DELAY_MS = 300;
const autosave = createAutosave(saveNote, AUTOSAVE_DELAY_MS);

function flushAutosave(): void {
  autosave.flush().catch(console.error);
}

const autosaveOnChange = EditorView.updateListener.of((update) => {
  if (update.docChanged) {
    autosave.schedule(update.state.doc.toString());
  }
});

type NoteEditorProps = {
  initialMarkdown: string;
};

export function NoteEditor({ initialMarkdown }: NoteEditorProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const view = new EditorView({
      parent: containerRef.current!,
      doc: initialMarkdown,
      selection: { anchor: initialMarkdown.length },
      extensions: [
        minimalSetup,
        // Cmd+D로 같은 단어를 하나씩 추가 선택해 동시에 편집한다.
        EditorState.allowMultipleSelections.of(true),
        keymap.of([
          { key: "Mod-d", run: selectNextOccurrence, preventDefault: true },
          indentWithTab,
        ]),
        highlightSelectionMatches(),
        markdown({ base: markdownLanguage }),
        EditorView.lineWrapping,
        placeholder("메모를 입력하세요"),
        editorTheme,
        autosaveOnChange,
      ],
    });
    view.focus();

    return () => view.destroy();
  }, [initialMarkdown]);

  // 대기 중인 저장이 남은 채 창이 숨겨지거나 닫히면 마지막 입력이 사라진다.
  useEffect(() => {
    window.addEventListener("blur", flushAutosave);
    const unlistenClose = getCurrentWindow().onCloseRequested(() =>
      autosave.flush(),
    );

    return () => {
      window.removeEventListener("blur", flushAutosave);
      unlistenClose.then((unlisten) => unlisten());
    };
  }, []);

  return <div ref={containerRef} className="note-editor" />;
}
