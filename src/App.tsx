import { useEffect, useState } from "react";
import { NoteEditor } from "./NoteEditor";
import { loadNote } from "./noteStorage";
import "./App.css";

function App() {
  const [initialMarkdown, setInitialMarkdown] = useState<string | null>(null);

  useEffect(() => {
    loadNote().then(setInitialMarkdown).catch(console.error);
  }, []);

  return (
    <>
      <div className="titlebar" data-tauri-drag-region />
      {initialMarkdown !== null && (
        <NoteEditor initialMarkdown={initialMarkdown} />
      )}
    </>
  );
}

export default App;
