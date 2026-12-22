import { useEffect, useState, type KeyboardEvent } from "react";
import { listNotes, type NoteSummary } from "./noteStorage";

const dateFormat = new Intl.DateTimeFormat("ko-KR", {
  month: "short",
  day: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

type NoteSwitcherProps = {
  folder: string;
  currentName: string | null;
  onSelect: (name: string) => void;
  /** 실제로 삭제했으면 true */
  onDelete: (note: NoteSummary) => Promise<boolean>;
  onChooseFolder: () => void;
  onShowBackups: () => void;
  onClose: () => void;
};

export function NoteSwitcher({
  folder,
  currentName,
  onSelect,
  onDelete,
  onChooseFolder,
  onShowBackups,
  onClose,
}: NoteSwitcherProps) {
  const [notes, setNotes] = useState<NoteSummary[]>([]);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    listNotes(folder).then(setNotes).catch(console.error);
  }, [folder]);

  const normalizedQuery = query.trim().toLowerCase();
  const visibleNotes = notes.filter((note) =>
    note.title.toLowerCase().includes(normalizedQuery),
  );

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>): void {
    // 한글 조합 중의 Enter·방향키는 글자를 확정하는 입력이라 목록 조작으로 쓰면 안 된다.
    if (event.nativeEvent.isComposing) {
      return;
    }
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((index) => Math.min(index + 1, visibleNotes.length - 1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((index) => Math.max(index - 1, 0));
    } else if (event.key === "Enter") {
      event.preventDefault();
      const note = visibleNotes[activeIndex];
      if (note) {
        onSelect(note.name);
      }
    } else if (event.key === "Escape") {
      event.preventDefault();
      onClose();
    }
  }

  async function handleDelete(note: NoteSummary): Promise<void> {
    if (await onDelete(note)) {
      setNotes(await listNotes(folder));
      setActiveIndex(0);
    }
  }

  return (
    <div className="note-switcher">
      <input
        className="note-switcher-search"
        placeholder="메모 검색"
        value={query}
        autoFocus
        onChange={(event) => {
          setQuery(event.target.value);
          setActiveIndex(0);
        }}
        onKeyDown={handleKeyDown}
      />

      <ul className="note-list">
        {visibleNotes.map((note, index) => (
          <li
            key={note.name}
            className="note-list-item"
            data-active={index === activeIndex}
            data-current={note.name === currentName}
            onMouseEnter={() => setActiveIndex(index)}
            onClick={() => onSelect(note.name)}
          >
            <span className="note-list-title">{note.title}</span>
            <time className="note-list-date">
              {dateFormat.format(note.modifiedAt)}
            </time>
            <button
              type="button"
              className="note-list-delete"
              aria-label={`${note.title} 삭제`}
              title="삭제"
              onClick={(event) => {
                event.stopPropagation();
                handleDelete(note).catch(console.error);
              }}
            >
              ×
            </button>
          </li>
        ))}
      </ul>

      <footer className="note-switcher-footer">
        <span className="note-folder-path" title={folder}>
          <bdi>{folder}</bdi>
        </span>
        <button type="button" onClick={onChooseFolder}>
          폴더 변경
        </button>
        <button
          type="button"
          title="백업 폴더 열기 (3일 보관)"
          onClick={onShowBackups}
        >
          백업
        </button>
      </footer>
    </div>
  );
}
