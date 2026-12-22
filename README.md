# Sticky Memo

`Sticky Memo`는 화면 위에 항상 떠 있는 작은 마크다운 메모장입니다. 마크다운 기호는 숨기고 서식만 보여 주기 때문에, 미리보기 창 없이 쓰는 그대로 읽을 수 있습니다. 메모는 평범한 `.md` 파일로 저장하므로 iCloud Drive 폴더에 두면 다른 기기와도 동기화됩니다.

macOS와 Windows에서 쓰는 데스크톱 앱이며, Tauri 2 + React 19 + TypeScript + CodeMirror 6로 만들었습니다. Raycast Notes를 참고했습니다.

## 다운로드

[최신 릴리스](https://github.com/te-ing/sticky-memo/releases/latest)의 Assets에서 운영체제에 맞는 파일을 받습니다.

| 운영체제 | 파일 |
|---|---|
| macOS (Apple Silicon, Intel) | `Sticky.Memo_<버전>_universal.dmg` |
| Windows | `Sticky.Memo_<버전>_x64-setup.exe` |

버전별 변경 내역은 [Releases](https://github.com/te-ing/sticky-memo/releases)에서 볼 수 있습니다.

### 처음 실행할 때

Apple과 Microsoft의 개발자 서명이 없는 앱이라서, 처음 실행할 때 보안 경고가 나타납니다.

- **macOS**: `.dmg`를 열어 앱을 `응용 프로그램` 폴더로 옮긴 뒤 실행합니다. "열 수 없습니다"라는 경고가 나오면 `시스템 설정 > 개인정보 보호 및 보안`에서 `그래도 열기`를 누릅니다. 그래도 열리지 않으면 터미널에서 아래 명령을 실행합니다.

  ```bash
  xattr -cr "/Applications/Sticky Memo.app"
  ```

- **Windows**: "Windows의 PC 보호" 화면이 나오면 `추가 정보`를 누른 뒤 `실행`을 누릅니다.

## 사용 예시

마크다운으로 적으면 바로 서식이 입혀집니다.

```markdown
# 이번 주 할 일

- [x] 디자인 시안 검토
- [x] 회의록 정리
- [ ] 배포 체크리스트 작성
- [ ] [TEST] 결제 흐름 확인

## 메모

- 참고 문서는 [Tauri 가이드](https://tauri.app/start/)에 있다.
- 빌드는 `pnpm tauri build`로 한다.
  - 결과물은 `/Applications`로 옮긴다.

1. 초안 작성
2. 검토
3. 배포

> 창을 닫아도 앱은 꺼지지 않는다.

**굵게**, *기울임*, ~~취소선~~도 바로 보인다.
```

<img src="docs/screenshot-editor.png" alt="위 마크다운이 체크박스, 목록, 링크, 인용문 서식으로 보이는 메모 창" width="420">

커서를 올린 곳은 기호가 다시 나타나서 원문을 그대로 고칠 수 있습니다.

## 기능

### 편집

- 제목, 굵게, 기울임, 취소선, 코드, 인용문, 목록, 체크박스, 구분선을 서식 그대로 보여 줍니다.
- `[]`를 치고 띄어쓰기를 하면 체크박스가 됩니다. 체크박스는 눌러서 완료 처리합니다.
- 글자를 선택하고 주소를 붙여넣으면 그 글자가 링크가 됩니다.
- 링크는 글자만 밑줄과 함께 보여 주고, `Cmd + 클릭`하면 브라우저로 엽니다.
- 목록에서 Enter를 누르면 다음 항목이 이어지고, Tab으로 들여씁니다.
- `Cmd + D`로 같은 단어를 하나씩 추가 선택해 한꺼번에 고칩니다.
- 단축키로 굵게, 기울임, 취소선, 인라인 코드를 입히거나 벗기고, 줄을 위아래로 옮깁니다.

### 메모 관리

- 메모를 여러 개 만들고, 목록에서 제목으로 검색해 전환하거나 삭제합니다. 단축키로 앞뒤 메모로 바로 넘어갈 수도 있습니다.
- 입력을 멈추면 0.3초 뒤에 자동으로 저장합니다. 저장 버튼은 없습니다.
- 내용이 바뀌기 전의 사본을 3일 동안 보관합니다.
- 메모 폴더를 직접 고를 수 있습니다.
- 앱을 다시 열면 마지막에 보던 메모가 열립니다.

### 창

- 다른 창 위에 항상 떠 있고, 배경은 반투명합니다.
- `Ctrl + Option + M`으로 어디서든 창을 띄우거나 숨깁니다.
- `Cmd + W`로 닫아도 앱은 꺼지지 않고 창만 숨습니다. 단축키나 Dock 아이콘으로 다시 띄웁니다.
- 창의 위치와 크기, 글자 크기를 기억합니다.

## 단축키

| 키 | 동작 |
|---|---|
| `Ctrl + Option + M` | 창 띄우기/숨기기 (어느 앱에서나) |
| `Cmd + N` | 새 메모 |
| `Cmd + P` | 메모 목록 열기/닫기 (검색, ↑↓, Enter, Esc) |
| `Cmd + Shift + [` / `]` | 이전 / 다음 메모로 이동 (목록 순서) |
| `Cmd + +` / `Cmd + -` | 글자 크게 / 작게 (11~24px) |
| `Cmd + 0` | 글자 크기 되돌리기 |
| `Cmd + B` | 굵게 |
| `Cmd + I` | 기울임 |
| `Cmd + Shift + X` | 취소선 |
| `Cmd + E` | 인라인 코드 |
| `Option + ↑` / `↓` | 줄을 위 / 아래로 옮기기 |
| `Cmd + D` | 같은 단어 추가 선택 |
| `Cmd + 클릭` | 링크 열기 (링크가 아닌 곳에서는 커서 추가) |
| 글자 선택 후 `Cmd + V` | 붙여넣은 주소로 링크 만들기 |
| `Cmd + W` | 창 숨기기 (앱은 계속 실행) |
| `Cmd + Q` | 앱 종료 |

Windows에서는 `Cmd` 대신 `Ctrl`을 씁니다. 다만 `Cmd + W`, `Cmd + Q`에 해당하는 단축키는 없어서, 창은 닫기 버튼이나 `Alt + F4`로 숨기고 앱은 트레이 아이콘의 `종료`로 끝냅니다.

## Windows에서 달라지는 점

- 창 배경이 반투명하지 않고 불투명합니다.
- 닫기 버튼이나 `Alt + F4`로 닫으면 창만 숨고, 트레이 아이콘을 눌러 다시 띄웁니다.
- 숨어 있는 동안 앱을 다시 실행하면 새로 띄우지 않고 기존 창을 보여 줍니다.
- 메모 폴더와 설정은 `%APPDATA%\com.tj.stickymemo` 아래에 있습니다.
- 메모 폴더는 사용자 폴더(`C:\Users\<이름>`) 안에서만 고를 수 있습니다.

Windows에서의 동작은 아직 실제 기기에서 확인하지 못했습니다.

## 메모 파일

메모 하나가 마크다운 파일 하나입니다. 폴더 안의 `.md` 파일은 모두 메모로 보이고, 첫 줄이 제목이 됩니다.

- 기본 폴더는 `~/Library/Application Support/com.tj.stickymemo/notes`입니다.
- 새 메모의 파일 이름은 만든 시각입니다. (예: `2026-12-20 153000.md`)
- 폴더는 메모 목록 아래의 `폴더 변경`으로 바꿉니다. 기존 메모는 옮겨지지 않습니다.
- 설정(`settings.json`)은 `~/Library/Application Support/com.tj.stickymemo/`에 있습니다.

### 임시 백업

실수로 지우거나 덮어쓴 내용을 되찾을 수 있도록, 내용이 바뀌기 전의 사본을 이 기기에만 따로 남깁니다.

- 위치는 `~/Library/Application Support/com.tj.stickymemo/backups/<메모 이름>/<시각>.md`입니다.
- 메모를 수정하기 직전과 외부 변경을 반영하기 직전에 남깁니다. 같은 메모는 한 시간에 한 번만 남깁니다.
- 메모를 삭제하기 직전에는 항상 남깁니다. 삭제한 메모는 휴지통으로 가지 않기 때문입니다.
- 3일이 지난 사본은 자동으로 지웁니다.
- 복원 화면은 없습니다. 메모 목록 아래의 `백업` 버튼으로 폴더를 열어 파일을 직접 꺼냅니다.

### iCloud 동기화

`~/Library/Mobile Documents/com~apple~CloudDocs` 아래 폴더를 고르면 iCloud Drive가 파일을 동기화합니다. 열려 있는 메모가 다른 기기에서 바뀌면 에디터에 바로 반영합니다.

- 반영 속도는 iCloud에 달려 있어서 보통 몇 초에서 수십 초가 걸립니다.
- 입력하는 중에 들어온 변경은 무시하고, 지금 입력하는 쪽을 남깁니다.
- 두 기기에서 같은 메모를 동시에 고치면 나중에 저장한 쪽이 남거나 iCloud가 충돌 사본을 만듭니다.

## 링크 붙여넣기 규칙

글자를 선택하고 `http`, `https` 주소를 붙여넣으면 `[글자](주소)`가 됩니다. 아래 경우에는 평소처럼 그냥 붙여넣습니다.

- 선택한 글자가 이미 주소일 때
- 여러 줄을 선택했을 때
- 링크나 코드 안쪽을 선택했을 때

주소 없이 `[글자]`만 쓴 것은 링크로 꾸미지 않습니다.

## 개발

[Tauri 사전 준비](https://tauri.app/start/prerequisites/)(Rust, Xcode Command Line Tools)와 [pnpm](https://pnpm.io/)이 필요합니다.

```bash
pnpm install
pnpm tauri dev     # 개발 실행
pnpm tauri build   # 앱 번들 생성
```

빌드한 앱은 `src-tauri/target/release/bundle/macos/Sticky Memo.app`에 생깁니다. `/Applications`로 옮겨서 씁니다.

아이콘은 `app-icon.svg`를 고친 뒤 `pnpm tauri icon app-icon.svg`로 다시 만듭니다. 아이콘만 바뀌면 재컴파일되지 않으므로 `src-tauri`에서 `cargo clean -p sticky-memo`를 한 번 실행합니다.

### 릴리스

`package.json`, `src-tauri/tauri.conf.json`, `src-tauri/Cargo.toml`의 버전을 올린 뒤 같은 버전의 태그를 push합니다.

```bash
git tag v0.1.0
git push origin v0.1.0
```

GitHub Actions(`.github/workflows/release.yml`)가 Mac 유니버설과 Windows 설치 파일을 빌드해 릴리스 초안에 올립니다. 파일을 확인한 뒤 GitHub에서 초안을 게시하면 다운로드 링크에 반영됩니다.

포인트 색(`#FD4D03`)은 `src/App.css`의 `--accent`, `--check` 변수에서 바꿉니다.

## 구조

| 파일 | 역할 |
|---|---|
| `src/App.tsx` | 설정 불러오기, 메모 열기·만들기·삭제·이동, 폴더 변경, 글자 크기, 백업 정리 시작 |
| `src/NoteEditor.tsx` | CodeMirror 에디터, 단축키, 자동 저장, 외부 변경 반영, 닫기 요청 시 창 숨김 |
| `src/NoteSwitcher.tsx` | 메모 목록 패널 (검색, 삭제, 폴더 변경, 백업 폴더 열기) |
| `src/markdownPreview.ts` | 마크다운 기호 숨김과 서식 렌더링 |
| `src/editorTheme.ts` | 에디터 테마와 마크다운 서식 |
| `src/App.css` | 색 변수(포인트 색, 라이트/다크)와 창·목록 패널 스타일 |
| `src/taskShortcut.ts` | `[]` + 띄어쓰기를 체크박스로 변환 |
| `src/formatShortcuts.ts` | 굵게·기울임·취소선·인라인 코드 단축키 |
| `src/pasteLink.ts` | 글자를 선택하고 주소를 붙여넣으면 링크로 변환 |
| `src/openLink.ts` | 링크를 `Cmd + 클릭`하면 브라우저로 열기 |
| `src/noteStorage.ts` | 폴더 안 메모 파일 읽기/쓰기 |
| `src/noteAutosave.ts`, `src/autosave.ts` | debounce 저장과 즉시 저장(flush) |
| `src/noteBackup.ts` | 바뀌기 전 내용의 임시 백업과 3일 지난 백업 정리 |
| `src/settings.ts` | 메모 폴더, 마지막에 본 메모, 글자 크기 저장 |
| `src/platform.ts` | macOS 여부와 보조 키(`Cmd`/`Ctrl`) 판별 |
| `src-tauri/src/lib.rs` | 플러그인 등록, 전역 단축키로 창 토글, Dock·트레이 아이콘으로 창 다시 띄우기 |
| `src-tauri/tauri.conf.json` | 창 크기, 항상 위, 반투명 배경, 타이틀바 설정 |
| `src-tauri/tauri.windows.conf.json` | Windows용 창 설정 (기본 타이틀바 숨김, 불투명 배경) |
| `src-tauri/capabilities/default.json` | 파일 접근 범위(홈 폴더), 대화상자, 창 숨김·최소화·닫기, 링크 열기 권한 |
