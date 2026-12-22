import { appDataDir, join } from "@tauri-apps/api/path";
import {
  exists,
  mkdir,
  readTextFile,
  rename,
  writeTextFile,
} from "@tauri-apps/plugin-fs";

export type Settings = {
  notesFolder: string;
  lastNoteName: string | null;
  /** 본문 글자 크기(px). 바꾼 적이 없으면 없다. */
  fontSize?: number;
};

const SETTINGS_FILE = "settings.json";
const DEFAULT_NOTES_FOLDER = "notes";
// 노트가 하나뿐이던 초기 버전이 쓰던 파일
const LEGACY_NOTE_FILE = "note.md";
const MIGRATED_NOTE_NAME = "첫 메모.md";

export async function loadSettings(): Promise<Settings> {
  const dataDir = await appDataDir();
  const settingsPath = await join(dataDir, SETTINGS_FILE);

  if (await exists(settingsPath)) {
    return JSON.parse(await readTextFile(settingsPath));
  }

  const notesFolder = await join(dataDir, DEFAULT_NOTES_FOLDER);
  await mkdir(notesFolder, { recursive: true });
  const settings: Settings = { notesFolder, lastNoteName: null };

  const legacyNotePath = await join(dataDir, LEGACY_NOTE_FILE);
  if (await exists(legacyNotePath)) {
    await rename(legacyNotePath, await join(notesFolder, MIGRATED_NOTE_NAME));
    settings.lastNoteName = MIGRATED_NOTE_NAME;
  }

  await saveSettings(settings);
  return settings;
}

export async function saveSettings(settings: Settings): Promise<void> {
  const settingsPath = await join(await appDataDir(), SETTINGS_FILE);
  await writeTextFile(settingsPath, JSON.stringify(settings, null, 2));
}
