import { join } from "@tauri-apps/api/path";
import {
  exists,
  readDir,
  readTextFile,
  remove,
  rename,
  stat,
  writeTextFile,
} from "@tauri-apps/plugin-fs";

export type NoteSummary = {
  /** 폴더 안의 파일 이름 (확장자 포함) */
  name: string;
  title: string;
  modifiedAt: number;
};

export const NOTE_EXTENSION = ".md";
const UNTITLED = "제목 없음";

/** 노트의 첫 줄에서 제목·목록·체크박스 기호를 떼어 낸 글자를 제목으로 쓴다. */
export function titleOf(markdown: string): string {
  const firstLine =
    markdown.split("\n").find((line) => line.trim() !== "") ?? "";
  const title = firstLine
    .replace(/^\s*(#{1,6}|[-*+]|\d+\.)\s+(\[[ xX]\]\s+)?/, "")
    .trim();
  return title || UNTITLED;
}

export async function listNotes(folder: string): Promise<NoteSummary[]> {
  const entries = await readDir(folder);
  const noteNames = entries
    .filter(
      (entry) =>
        entry.isFile &&
        entry.name.endsWith(NOTE_EXTENSION) &&
        !entry.name.startsWith("."),
    )
    .map((entry) => entry.name);

  const notes = await Promise.all(
    noteNames.map((name) => summarizeNote(folder, name)),
  );
  return notes.sort((a, b) => b.modifiedAt - a.modifiedAt);
}

async function summarizeNote(
  folder: string,
  name: string,
): Promise<NoteSummary> {
  const path = await join(folder, name);
  try {
    const [content, info] = await Promise.all([readTextFile(path), stat(path)]);
    return {
      name,
      title: titleOf(content),
      modifiedAt: info.mtime?.getTime() ?? 0,
    };
  } catch {
    // 읽지 못하는 파일 하나 때문에 목록 전체가 실패하지 않게 파일 이름으로 대신한다.
    return { name, title: name, modifiedAt: 0 };
  }
}

export async function readNote(folder: string, name: string): Promise<string> {
  return readTextFile(await join(folder, name));
}

export async function createNote(folder: string): Promise<string> {
  const baseName = timestamp(new Date());
  let name = `${baseName}${NOTE_EXTENSION}`;
  for (let copy = 2; await exists(await join(folder, name)); copy += 1) {
    name = `${baseName} (${copy})${NOTE_EXTENSION}`;
  }
  await writeTextFile(await join(folder, name), "");
  return name;
}

export async function deleteNote(folder: string, name: string): Promise<void> {
  await remove(await join(folder, name));
}

// 이 앱이 마지막으로 쓴 내용. 폴더 감시가 알려 준 변경이 우리 자신의 저장인지 가려내는 데 쓴다.
const lastWrittenContent = new Map<string, string>();

export function wasWrittenByThisApp(
  folder: string,
  name: string,
  content: string,
): boolean {
  return lastWrittenContent.get(noteKey(folder, name)) === content;
}

let lastSave: Promise<void> = Promise.resolve();

export function writeNote(
  folder: string,
  name: string,
  content: string,
): Promise<void> {
  lastWrittenContent.set(noteKey(folder, name), content);
  // 저장이 겹치면 임시 파일을 서로 덮어쓰므로 순서대로 실행한다.
  lastSave = lastSave
    .catch(() => {})
    .then(() => writeAtomically(folder, name, content));
  return lastSave;
}

// 쓰는 도중 앱이 종료돼도 기존 노트가 깨지지 않도록 임시 파일에 쓴 뒤 교체한다.
// iCloud Drive는 .tmp 파일을 동기화하지 않아서 임시 파일이 다른 기기로 올라가지 않는다.
async function writeAtomically(
  folder: string,
  name: string,
  content: string,
): Promise<void> {
  const path = await join(folder, name);
  const temporaryPath = `${path}.tmp`;
  await writeTextFile(temporaryPath, content);
  await rename(temporaryPath, path);
}

function noteKey(folder: string, name: string): string {
  return `${folder}/${name}`;
}

export function timestamp(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, "0");
  const day = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  const time = `${pad(date.getHours())}${pad(date.getMinutes())}${pad(date.getSeconds())}`;
  return `${day} ${time}`;
}
