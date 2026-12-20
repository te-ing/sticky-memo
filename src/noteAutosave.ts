import { createAutosave } from "./autosave";
import { writeNote } from "./noteStorage";

type NoteDraft = {
  folder: string;
  name: string;
  content: string;
};

const AUTOSAVE_DELAY_MS = 300;

export const noteAutosave = createAutosave<NoteDraft>(
  ({ folder, name, content }) => writeNote(folder, name, content),
  AUTOSAVE_DELAY_MS,
);
