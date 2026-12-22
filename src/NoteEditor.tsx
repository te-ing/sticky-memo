import { useEffect, useRef } from "react";
import { indentWithTab } from "@codemirror/commands";
import { markdown, markdownLanguage } from "@codemirror/lang-markdown";
import {
  highlightSelectionMatches,
  selectNextOccurrence,
} from "@codemirror/search";
import { Annotation, EditorState } from "@codemirror/state";
import { EditorView, keymap, placeholder } from "@codemirror/view";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { watch } from "@tauri-apps/plugin-fs";
import { minimalSetup } from "codemirror";
import { editorTheme } from "./editorTheme";
import { formatShortcuts } from "./formatShortcuts";
import { markdownPreview } from "./markdownPreview";
import { noteAutosave } from "./noteAutosave";
import { backupNoteOccasionally } from "./noteBackup";
import { readNote, wasWrittenByThisApp } from "./noteStorage";
import { openLink } from "./openLink";
import { pasteLink } from "./pasteLink";
import { taskShortcut } from "./taskShortcut";

const WATCH_DELAY_MS = 300;

// 다른 기기에서 온 변경을 에디터에 반영할 때 붙인다. 이 변경을 다시 저장하면 기기끼리 서로 되받아 쓰게 된다.
const externalChange = Annotation.define<boolean>();

function flushAutosave(): void {
  noteAutosave.flush().catch(console.error);
}

/** 앞뒤 공통 부분을 뺀 가운데만 바꿔서, 다른 곳을 편집 중인 커서가 튀지 않게 한다. */
function minimalChange(current: string, next: string) {
  const maxLength = Math.min(current.length, next.length);
  let prefix = 0;
  while (prefix < maxLength && current[prefix] === next[prefix]) {
    prefix += 1;
  }
  let suffix = 0;
  while (
    suffix < maxLength - prefix &&
    current[current.length - 1 - suffix] === next[next.length - 1 - suffix]
  ) {
    suffix += 1;
  }
  return {
    from: prefix,
    to: current.length - suffix,
    insert: next.slice(prefix, next.length - suffix),
  };
}

type NoteEditorProps = {
  folder: string;
  name: string;
  initialContent: string;
  isFocused: boolean;
};

export function NoteEditor({
  folder,
  name,
  initialContent,
  isFocused,
}: NoteEditorProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<EditorView | null>(null);

  useEffect(() => {
    const autosaveOnChange = EditorView.updateListener.of((update) => {
      const isExternal = update.transactions.some((transaction) =>
        transaction.annotation(externalChange),
      );
      if (update.docChanged && !isExternal) {
        // 자동 저장이 덮어쓰기 전에, 고치기 전 내용을 남겨 둔다.
        backupNoteOccasionally(
          folder,
          name,
          update.startState.doc.toString(),
        ).catch(console.error);
        noteAutosave.schedule({
          folder,
          name,
          content: update.state.doc.toString(),
        });
      }
    });

    const view = new EditorView({
      parent: containerRef.current!,
      doc: initialContent,
      selection: { anchor: initialContent.length },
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
        markdownPreview,
        taskShortcut,
        formatShortcuts,
        pasteLink,
        openLink,
        EditorView.lineWrapping,
        placeholder("메모를 입력하세요"),
        editorTheme,
        autosaveOnChange,
      ],
    });
    viewRef.current = view;

    return () => {
      flushAutosave();
      view.destroy();
      viewRef.current = null;
    };
  }, [folder, name, initialContent]);

  useEffect(() => {
    if (isFocused) {
      viewRef.current?.focus();
    }
  }, [isFocused, name]);

  // iCloud 등으로 다른 기기에서 바뀐 내용을 열려 있는 노트에 반영한다.
  useEffect(() => {
    async function applyExternalChange(): Promise<void> {
      // 저장되지 않은 입력이 있으면 지금 치고 있는 쪽을 우선한다.
      if (noteAutosave.isBusy()) {
        return;
      }
      const content = await readNote(folder, name);
      const view = viewRef.current;
      if (!view || noteAutosave.isBusy()) {
        return;
      }
      const current = view.state.doc.toString();
      if (content === current || wasWrittenByThisApp(folder, name, content)) {
        return;
      }
      backupNoteOccasionally(folder, name, current).catch(console.error);
      view.dispatch({
        changes: minimalChange(current, content),
        annotations: externalChange.of(true),
      });
    }

    const unwatch = watch(
      folder,
      (event) => {
        const isThisNote = event.paths.some(
          (path) => path.split(/[\\/]/).pop() === name,
        );
        if (isThisNote) {
          // 삭제된 직후처럼 읽을 수 없는 순간이 있어도 편집은 계속할 수 있어야 한다.
          applyExternalChange().catch(console.error);
        }
      },
      { delayMs: WATCH_DELAY_MS },
    );

    return () => {
      unwatch.then((stop) => stop()).catch(console.error);
    };
  }, [folder, name]);

  // 대기 중인 저장이 남은 채 창이 숨겨지거나 닫히면 마지막 입력이 사라진다.
  useEffect(() => {
    window.addEventListener("blur", flushAutosave);
    const appWindow = getCurrentWindow();
    // 닫기(⌘W, 닫기 버튼, Alt+F4)는 창만 숨긴다. 앱이 살아 있어야 전역 단축키로 바로 다시 띄울 수 있다.
    const unlistenClose = appWindow.onCloseRequested(async (event) => {
      event.preventDefault();
      await noteAutosave.flush();
      await appWindow.hide();
    });

    return () => {
      window.removeEventListener("blur", flushAutosave);
      unlistenClose.then((unlisten) => unlisten());
    };
  }, []);

  return <div ref={containerRef} className="note-editor" />;
}
