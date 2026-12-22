import { appDataDir, join } from "@tauri-apps/api/path";
import {
  exists,
  mkdir,
  readDir,
  remove,
  stat,
  writeTextFile,
} from "@tauri-apps/plugin-fs";
import { revealItemInDir } from "@tauri-apps/plugin-opener";
import { NOTE_EXTENSION, timestamp } from "./noteStorage";

const BACKUP_FOLDER = "backups";
const HOUR_MS = 60 * 60 * 1000;
const RETENTION_MS = 3 * 24 * HOUR_MS;
const CLEANUP_INTERVAL_MS = 6 * HOUR_MS;
// 편집 중에 사본이 끝없이 쌓이지 않도록, 같은 메모는 이 간격에 한 번만 남긴다.
const OCCASIONAL_BACKUP_INTERVAL_MS = HOUR_MS;

// 메모 폴더가 iCloud여도 백업은 이 기기에만 남도록 앱 데이터 폴더에 둔다.
async function backupFolder(): Promise<string> {
  return join(await appDataDir(), BACKUP_FOLDER);
}

/** 메모 내용의 사본을 `backups/<메모 이름>/<시각>.md`로 남긴다. */
export async function backupNote(name: string, content: string): Promise<void> {
  if (content.trim() === "") {
    return;
  }
  const noteFolder = await join(
    await backupFolder(),
    name.slice(0, -NOTE_EXTENSION.length),
  );
  await mkdir(noteFolder, { recursive: true });
  await writeTextFile(
    await join(noteFolder, `${timestamp(new Date())}${NOTE_EXTENSION}`),
    content,
  );
}

const lastOccasionalBackupAt = new Map<string, number>();

/** 수정이나 외부 변경으로 덮어쓰이기 전의 내용을 남긴다. 같은 메모는 한 시간에 한 번만 남긴다. */
export async function backupNoteOccasionally(
  folder: string,
  name: string,
  content: string,
): Promise<void> {
  const key = `${folder}/${name}`;
  const lastBackupAt = lastOccasionalBackupAt.get(key) ?? 0;
  if (Date.now() - lastBackupAt < OCCASIONAL_BACKUP_INTERVAL_MS) {
    return;
  }
  lastOccasionalBackupAt.set(key, Date.now());
  await backupNote(name, content);
}

async function removeExpiredBackups(): Promise<void> {
  const folder = await backupFolder();
  if (!(await exists(folder))) {
    return;
  }
  const expiresBefore = Date.now() - RETENTION_MS;

  for (const noteEntry of await readDir(folder)) {
    if (!noteEntry.isDirectory) {
      continue;
    }
    const noteFolder = await join(folder, noteEntry.name);
    const backups = await readDir(noteFolder);
    let remaining = backups.length;
    for (const backup of backups) {
      const path = await join(noteFolder, backup.name);
      const modifiedAt = (await stat(path)).mtime?.getTime() ?? Date.now();
      if (modifiedAt < expiresBefore) {
        await remove(path);
        remaining -= 1;
      }
    }
    if (remaining === 0) {
      await remove(noteFolder);
    }
  }
}

/** 보관 기간이 지난 백업을 지운다. 앱이 며칠씩 켜져 있으므로 주기적으로도 다시 지운다. */
export function startBackupCleanup(): void {
  const cleanUp = () => removeExpiredBackups().catch(console.error);
  cleanUp();
  window.setInterval(cleanUp, CLEANUP_INTERVAL_MS);
}

export async function showBackupFolder(): Promise<void> {
  const folder = await backupFolder();
  await mkdir(folder, { recursive: true });
  await revealItemInDir(folder);
}
