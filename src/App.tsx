import { useEffect, useState } from "react";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { ask, message, open } from "@tauri-apps/plugin-dialog";
import { NoteEditor } from "./NoteEditor";
import { NoteSwitcher } from "./NoteSwitcher";
import { noteAutosave } from "./noteAutosave";
import {
  backupNote,
  showBackupFolder,
  startBackupCleanup,
} from "./noteBackup";
import {
  createNote,
  deleteNote,
  listNotes,
  readNote,
  type NoteSummary,
} from "./noteStorage";
import { hasModKey, isMac, MOD_KEY_LABEL } from "./platform";
import { loadSettings, saveSettings, type Settings } from "./settings";
import "./App.css";

type OpenNote = {
  name: string;
  content: string;
};

function reportError(error: unknown): void {
  console.error(error);
  message(String(error), { title: "Sticky Memo", kind: "error" }).catch(
    console.error,
  );
}

const DEFAULT_FONT_SIZE = 15;
const MIN_FONT_SIZE = 11;
const MAX_FONT_SIZE = 24;

// 개발 모드의 StrictMode가 effect를 두 번 실행해도 초기화(설정 생성·이전 노트 옮기기)는 한 번만 해야 한다.
let didInitialize = false;

function App() {
  const [settings, setSettings] = useState<Settings | null>(null);
  const [openNote, setOpenNote] = useState<OpenNote | null>(null);
  const [isSwitcherOpen, setIsSwitcherOpen] = useState(false);

  async function showNote(current: Settings, name: string): Promise<void> {
    // 이전 노트의 마지막 입력이 디스크에 내려간 뒤에 넘어간다.
    await noteAutosave.flush();
    const content = await readNote(current.notesFolder, name);
    const nextSettings = { ...current, lastNoteName: name };

    setSettings(nextSettings);
    setOpenNote({ name, content });
    setIsSwitcherOpen(false);
    await saveSettings(nextSettings);
  }

  /** 마지막에 보던 노트, 없으면 가장 최근 노트, 그것도 없으면 새 노트를 연다. */
  async function showInitialNote(current: Settings): Promise<void> {
    const notes = await listNotes(current.notesFolder);
    const lastNote = notes.find((note) => note.name === current.lastNoteName);
    const name =
      (lastNote ?? notes[0])?.name ?? (await createNote(current.notesFolder));
    await showNote(current, name);
  }

  async function handleNewNote(): Promise<void> {
    if (!settings) {
      return;
    }
    await showNote(settings, await createNote(settings.notesFolder));
  }

  /** 목록 순서(최근에 고친 순)에서 앞뒤 메모로 넘어간다. 끝에서는 반대쪽 끝으로 돈다. */
  async function showAdjacentNote(offset: number): Promise<void> {
    if (!settings) {
      return;
    }
    const notes = await listNotes(settings.notesFolder);
    const index = notes.findIndex((note) => note.name === openNote?.name);
    if (index === -1 || notes.length < 2) {
      return;
    }
    const next = notes[(index + offset + notes.length) % notes.length];
    await showNote(settings, next.name);
  }

  async function changeFontSize(fontSize: number): Promise<void> {
    if (!settings) {
      return;
    }
    const nextSettings = {
      ...settings,
      fontSize: Math.min(MAX_FONT_SIZE, Math.max(MIN_FONT_SIZE, fontSize)),
    };
    setSettings(nextSettings);
    await saveSettings(nextSettings);
  }

  async function handleDeleteNote(note: NoteSummary): Promise<boolean> {
    if (!settings) {
      return false;
    }
    const isConfirmed = await ask(`"${note.title}" 메모를 삭제할까요?`, {
      title: "메모 삭제",
      kind: "warning",
      okLabel: "삭제",
      cancelLabel: "취소",
    });
    if (!isConfirmed) {
      return false;
    }

    const isOpenNote = note.name === openNote?.name;
    if (isOpenNote) {
      // 지운 파일을 대기 중이던 자동 저장이 되살리지 않게 먼저 비운다.
      await noteAutosave.flush();
      setOpenNote(null);
    }
    // 삭제는 휴지통을 거치지 않으므로 되살릴 사본을 먼저 남긴다.
    await backupNote(
      note.name,
      await readNote(settings.notesFolder, note.name),
    );
    await deleteNote(settings.notesFolder, note.name);
    if (isOpenNote) {
      await showInitialNote(settings);
      setIsSwitcherOpen(true);
    }
    return true;
  }

  async function handleChooseFolder(): Promise<void> {
    if (!settings) {
      return;
    }
    const notesFolder = await open({
      directory: true,
      defaultPath: settings.notesFolder,
      title: "메모를 저장할 폴더 선택",
    });
    if (notesFolder === null || notesFolder === settings.notesFolder) {
      return;
    }
    await showInitialNote({ ...settings, notesFolder, lastNoteName: null });
  }

  useEffect(() => {
    if (didInitialize) {
      return;
    }
    didInitialize = true;
    loadSettings().then(showInitialNote).catch(reportError);
    startBackupCleanup();
  }, []);

  const fontSize = settings?.fontSize ?? DEFAULT_FONT_SIZE;
  useEffect(() => {
    document.documentElement.style.fontSize = `${fontSize}px`;
  }, [fontSize]);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent): void {
      if (!hasModKey(event) || event.altKey) {
        return;
      }
      // 글자가 아닌 키는 Shift나 입력기에 따라 key 값이 달라져서 자판 위치(code)로 가린다.
      if (event.code === "Equal") {
        event.preventDefault();
        changeFontSize(fontSize + 1).catch(reportError);
      } else if (event.code === "Minus" && !event.shiftKey) {
        event.preventDefault();
        changeFontSize(fontSize - 1).catch(reportError);
      } else if (event.code === "Digit0" && !event.shiftKey) {
        event.preventDefault();
        changeFontSize(DEFAULT_FONT_SIZE).catch(reportError);
      } else if (event.code === "BracketLeft" && event.shiftKey) {
        event.preventDefault();
        showAdjacentNote(-1).catch(reportError);
      } else if (event.code === "BracketRight" && event.shiftKey) {
        event.preventDefault();
        showAdjacentNote(1).catch(reportError);
      } else if (event.key === "n" && !event.shiftKey) {
        event.preventDefault();
        handleNewNote().catch(reportError);
      } else if (event.key === "p" && !event.shiftKey) {
        event.preventDefault();
        setIsSwitcherOpen((isOpen) => !isOpen);
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  });

  return (
    <>
      <header className="titlebar" data-tauri-drag-region>
        <button
          type="button"
          className="titlebar-button"
          aria-label="메모 목록"
          title={`메모 목록 (${MOD_KEY_LABEL}P)`}
          onClick={() => setIsSwitcherOpen((isOpen) => !isOpen)}
        >
          ☰
        </button>
        <button
          type="button"
          className="titlebar-button"
          aria-label="새 메모"
          title={`새 메모 (${MOD_KEY_LABEL}N)`}
          onClick={() => handleNewNote().catch(reportError)}
        >
          +
        </button>
        {/* macOS는 창에 기본 버튼이 있고, 그 밖에서는 타이틀바를 숨겼으므로 직접 그린다. */}
        {!isMac && (
          <>
            <button
              type="button"
              className="titlebar-button"
              aria-label="최소화"
              title="최소화"
              onClick={() => getCurrentWindow().minimize().catch(reportError)}
            >
              –
            </button>
            <button
              type="button"
              className="titlebar-button"
              aria-label="닫기"
              title="닫기"
              onClick={() => getCurrentWindow().close().catch(reportError)}
            >
              ×
            </button>
          </>
        )}
      </header>

      <main className="note-area">
        {settings && openNote && (
          <NoteEditor
            key={`${settings.notesFolder}/${openNote.name}`}
            folder={settings.notesFolder}
            name={openNote.name}
            initialContent={openNote.content}
            isFocused={!isSwitcherOpen}
          />
        )}
        {settings && isSwitcherOpen && (
          <div
            className="note-switcher-backdrop"
            onClick={() => setIsSwitcherOpen(false)}
          />
        )}
        {settings && isSwitcherOpen && (
          <NoteSwitcher
            folder={settings.notesFolder}
            currentName={openNote?.name ?? null}
            onSelect={(name) => showNote(settings, name).catch(reportError)}
            onDelete={handleDeleteNote}
            onChooseFolder={() => handleChooseFolder().catch(reportError)}
            onShowBackups={() => showBackupFolder().catch(reportError)}
            onClose={() => setIsSwitcherOpen(false)}
          />
        )}
      </main>
    </>
  );
}

export default App;
