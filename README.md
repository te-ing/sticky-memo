# Sticky Memo

항상 위에 떠 있는 작은 마크다운 메모장. Raycast Notes를 참고했다.

- 마크다운 기호는 그대로 보이고 제목·굵게·링크 등에 서식만 입혀진다 (CodeMirror 6).
- `Cmd + D`로 같은 단어를 하나씩 추가 선택해 동시에 편집한다. `Cmd + 클릭`으로 커서를 추가할 수도 있다.
- 목록에서 Enter를 누르면 다음 항목이 이어지고, Tab으로 들여쓴다.
- 입력을 멈추면 0.3초 뒤 자동 저장한다. 저장 버튼은 없다.
- `Ctrl + Option + N`으로 어디서든 창을 띄우거나 숨긴다.
- 창 위치와 크기를 기억한다.

## 노트 파일

노트는 일반 마크다운 파일 하나로 저장된다.

```
~/Library/Application Support/com.tj.stickymemo/note.md
```

## 개발

[Tauri 사전 준비](https://tauri.app/start/prerequisites/)(Rust, Xcode Command Line Tools)가 필요하다.

```bash
pnpm install
pnpm tauri dev     # 개발 실행
pnpm tauri build   # 앱 번들 생성
```

## 구조

| 파일 | 역할 |
|---|---|
| `src/NoteEditor.tsx` | CodeMirror 에디터, 단축키, 자동 저장 연결 |
| `src/editorTheme.ts` | 에디터 테마와 마크다운 서식 |
| `src/autosave.ts` | debounce 저장과 즉시 저장(flush) |
| `src/noteStorage.ts` | `note.md` 읽기/쓰기 |
| `src-tauri/src/lib.rs` | 플러그인 등록, 전역 단축키로 창 토글 |
| `src-tauri/tauri.conf.json` | 창 크기, 항상 위, 타이틀바 설정 |
