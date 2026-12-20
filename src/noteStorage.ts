import {
  BaseDirectory,
  exists,
  mkdir,
  readTextFile,
  rename,
  writeTextFile,
} from "@tauri-apps/plugin-fs";

const NOTE_FILE = "note.md";
const TEMP_FILE = "note.md.tmp";
const baseDir = BaseDirectory.AppData;

export async function loadNote(): Promise<string> {
  // 첫 실행에는 앱 데이터 폴더 자체가 없어서 이후 쓰기가 실패한다.
  await mkdir("", { baseDir, recursive: true });

  if (!(await exists(NOTE_FILE, { baseDir }))) {
    return "";
  }
  return readTextFile(NOTE_FILE, { baseDir });
}

let lastSave: Promise<void> = Promise.resolve();

export function saveNote(markdown: string): Promise<void> {
  // 임시 파일을 공유하므로 저장이 겹치지 않게 순서대로 실행한다.
  lastSave = lastSave.catch(() => {}).then(() => writeAtomically(markdown));
  return lastSave;
}

// 쓰는 도중 앱이 종료돼도 기존 노트가 깨지지 않도록 임시 파일에 쓴 뒤 교체한다.
async function writeAtomically(markdown: string): Promise<void> {
  await writeTextFile(TEMP_FILE, markdown, { baseDir });
  await rename(TEMP_FILE, NOTE_FILE, {
    oldPathBaseDir: baseDir,
    newPathBaseDir: baseDir,
  });
}
