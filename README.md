# Sticky Memo

항상 위에 떠 있는 작은 마크다운 메모장. Raycast Notes를 참고했다.

macOS용 데스크톱 앱이고, Tauri 2 + React 19 + TypeScript + CodeMirror 6로 만들었다.

## 기능

### 편집

- 마크다운 기호(`#`, `**`, `~~`, `` ` ``, `>`)는 숨기고 서식만 보여 준다. 커서를 올리면 기호가 다시 나타나 원문을 고칠 수 있다.
- 코드블록·인라인 코드·인용문·목록·체크박스·구분선을 모양 그대로 그린다.
- 링크(`[글자](주소)`)는 글자만 보여 준다.
- 체크박스는 눌러서 토글하고, 완료한 항목은 삭선으로 표시한다.
- `[]`를 치고 띄어쓰기를 하면 바로 체크박스가 된다.
- 목록에서 Enter를 누르면 다음 항목이 이어지고, Tab으로 들여쓴다.
- `Cmd + D`로 같은 단어를 하나씩 추가 선택해 동시에 편집한다. `Cmd + 클릭`으로 커서를 추가할 수도 있다.

### 메모 관리

- 메모를 여러 개 만들고 창 하나에서 전환한다. 목록에서 제목으로 검색하고 삭제한다.
- 입력을 멈추면 0.3초 뒤 자동 저장한다. 창이 포커스를 잃거나 닫힐 때도 바로 저장한다. 저장 버튼은 없다.
- 메모 폴더를 직접 고를 수 있다. iCloud Drive 폴더를 고르면 다른 기기와 동기화된다.
- 앱을 다시 열면 마지막에 보던 메모가 열린다.

### 창

- 다른 창 위에 항상 떠 있고, 배경은 반투명하다.
- `Ctrl + Option + N`으로 어디서든 창을 띄우거나 숨긴다.
- 창 가장자리를 끌어 크기를 바꾸고, 위치와 크기를 기억한다.

## 단축키

| 키 | 동작 |
|---|---|
| `Cmd + N` | 새 메모 |
| `Cmd + P` | 메모 목록 열기/닫기 (검색, ↑↓, Enter, Esc) |
| `Cmd + D` | 같은 단어 추가 선택 |
| `Ctrl + Option + N` | 창 띄우기/숨기기 (전역) |

## 메모 파일

메모 하나가 마크다운 파일 하나다. 폴더 안의 `.md` 파일은 모두 메모로 보이고, 첫 줄이 제목이 된다.

- 기본 폴더: `~/Library/Application Support/com.tj.stickymemo/notes`
- 새 메모의 파일 이름은 만든 시각이다. (예: `2026-12-20 153000.md`)
- 폴더는 메모 목록 아래의 "폴더 변경"으로 바꾼다. 기존 메모는 옮겨지지 않는다.
- 설정(`settings.json`)은 `~/Library/Application Support/com.tj.stickymemo/`에 있다.

### iCloud 동기화

`~/Library/Mobile Documents/com~apple~CloudDocs` 아래 폴더를 고르면 iCloud Drive가 파일을 동기화한다.
앱은 폴더를 감시하다가 열려 있는 메모가 밖에서 바뀌면 에디터에 반영한다.

- 반영 속도는 iCloud에 달려 있어 보통 몇 초에서 수십 초가 걸린다.
- 입력 중(저장 대기 중)에 들어온 변경은 무시하고 지금 입력하는 쪽을 남긴다.
- 두 기기에서 같은 메모를 동시에 고치면 나중에 저장한 쪽이 남거나 iCloud가 충돌 사본을 만든다.

## 개발

[Tauri 사전 준비](https://tauri.app/start/prerequisites/)(Rust, Xcode Command Line Tools)와 [pnpm](https://pnpm.io/)이 필요하다.

```bash
pnpm install
pnpm tauri dev     # 개발 실행
pnpm tauri build   # 앱 번들 생성
```

빌드한 앱은 `src-tauri/target/release/bundle/macos/Sticky Memo.app`에 생긴다. `/Applications`로 옮겨서 쓴다.

아이콘은 `app-icon.svg`를 고친 뒤 `pnpm tauri icon app-icon.svg`로 다시 만든다.
아이콘만 바뀌면 재컴파일되지 않으므로 `src-tauri`에서 `cargo clean -p sticky-memo`를 한 번 실행한다.

## 구조

| 파일 | 역할 |
|---|---|
| `src/App.tsx` | 설정 불러오기, 메모 열기·만들기·삭제, 폴더 변경 |
| `src/NoteEditor.tsx` | CodeMirror 에디터, 단축키, 자동 저장, 외부 변경 반영 |
| `src/NoteSwitcher.tsx` | 메모 목록 패널 (검색, 삭제, 폴더 변경) |
| `src/markdownPreview.ts` | 마크다운 기호 숨김과 서식 렌더링 |
| `src/taskShortcut.ts` | `[]` + 띄어쓰기를 체크박스로 변환 |
| `src/editorTheme.ts` | 에디터 테마와 마크다운 서식 |
| `src/noteStorage.ts` | 폴더 안 메모 파일 읽기/쓰기 |
| `src/noteAutosave.ts`, `src/autosave.ts` | debounce 저장과 즉시 저장(flush) |
| `src/settings.ts` | 메모 폴더와 마지막에 본 메모 저장 |
| `src-tauri/src/lib.rs` | 플러그인 등록, 전역 단축키로 창 토글 |
| `src-tauri/tauri.conf.json` | 창 크기, 항상 위, 반투명 배경, 타이틀바 설정 |
| `src-tauri/capabilities/default.json` | 파일 접근 범위(홈 폴더)와 대화상자 권한 |
