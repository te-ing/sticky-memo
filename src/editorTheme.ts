import { HighlightStyle, syntaxHighlighting } from "@codemirror/language";
import { EditorView } from "@codemirror/view";
import { tags } from "@lezer/highlight";

const MONOSPACE_FONT = 'ui-monospace, "SF Mono", Menlo, monospace';

// 색은 App.css의 CSS 변수를 그대로 써서 라이트/다크 전환을 CSS에 맡긴다.
const theme = EditorView.theme({
  "&": {
    height: "100%",
    color: "var(--text)",
    backgroundColor: "transparent",
  },
  "&.cm-focused": {
    outline: "none",
  },
  ".cm-scroller": {
    fontFamily: "inherit",
    lineHeight: "inherit",
  },
  ".cm-content": {
    padding: "4px 18px 18px",
    caretColor: "var(--accent)",
  },
  ".cm-line": {
    padding: "0",
  },
  ".cm-cursor": {
    borderLeftColor: "var(--accent)",
  },
  ".cm-selectionBackground, &.cm-focused > .cm-scroller > .cm-selectionLayer .cm-selectionBackground":
    {
      backgroundColor: "var(--selection)",
    },
  ".cm-selectionMatch": {
    backgroundColor: "var(--selection-match)",
  },
  ".cm-placeholder": {
    color: "var(--muted)",
  },
  ".cm-inline-code": {
    padding: "0.15em 0.35em",
    borderRadius: "4px",
    backgroundColor: "var(--code-background)",
  },
  ".cm-codeblock": {
    padding: "0 12px",
    backgroundColor: "var(--code-background)",
    fontFamily: MONOSPACE_FONT,
    fontSize: "0.9em",
  },
  ".cm-codeblock-first": {
    borderTopLeftRadius: "6px",
    borderTopRightRadius: "6px",
  },
  ".cm-codeblock-last": {
    borderBottomLeftRadius: "6px",
    borderBottomRightRadius: "6px",
  },
  ".cm-codeblock-fence": {
    fontSize: "0.5em",
  },
  ".cm-codeblock-info": {
    color: "var(--muted)",
    fontSize: "0.85em",
  },
  ".cm-blockquote": {
    paddingLeft: "12px",
    borderLeft: "3px solid var(--accent)",
    color: "var(--muted)",
  },
  ".cm-link, .cm-link *": {
    color: "var(--accent)",
  },
  ".cm-link": {
    textDecoration: "underline",
  },
  // 대괄호 기호에 입혀지는 흐린 색을 걷어 내 주변 글자와 같은 색이 되게 한다.
  ".cm-plain-brackets *": {
    color: "inherit",
  },
  // 번호에 입혀지는 마크다운 기호의 흐린 색을 덮어쓴다.
  ".cm-list-number, .cm-list-number *": {
    color: "var(--accent)",
  },
  ".cm-bullet": {
    marginRight: "2px",
    color: "var(--accent)",
    fontSize: "1.2em",
    // 글자를 키워도 줄 높이는 그대로 두어 목록의 줄 간격이 벌어지지 않게 한다.
    lineHeight: "1",
  },
  // 기본 체크박스는 흰 바탕에 굵은 체크라 메모지 위에서 튀어서, 안쪽 사각형이 채워지는 모양으로 직접 그린다.
  ".cm-task-checkbox": {
    appearance: "none",
    position: "relative",
    // input은 글자 크기를 물려받지 않아 em으로 잡으면 본문보다 작아진다.
    width: "16px",
    height: "16px",
    margin: "0 3px 0 0",
    verticalAlign: "-3px",
    border: "1px solid var(--muted)",
    borderRadius: "4px",
    backgroundColor: "transparent",
    cursor: "pointer",
  },
  ".cm-task-checkbox:checked": {
    borderColor: "var(--check)",
  },
  ".cm-task-checkbox:checked::after": {
    content: '""',
    position: "absolute",
    inset: "2px",
    borderRadius: "2px",
    backgroundColor: "var(--check)",
  },
  ".cm-task-done": {
    color: "var(--muted)",
    textDecoration: "line-through",
  },
  ".cm-horizontal-rule": {
    background:
      "linear-gradient(var(--border), var(--border)) center / 100% 1px no-repeat",
  },
});

const markdownHighlightStyle = HighlightStyle.define([
  { tag: tags.heading1, fontSize: "1.5em", fontWeight: "700" },
  { tag: tags.heading2, fontSize: "1.25em", fontWeight: "700" },
  { tag: tags.heading3, fontSize: "1.1em", fontWeight: "700" },
  { tag: [tags.heading4, tags.heading5, tags.heading6], fontWeight: "700" },
  { tag: tags.strong, fontWeight: "700" },
  { tag: tags.emphasis, fontStyle: "italic" },
  { tag: tags.strikethrough, textDecoration: "line-through" },
  // `[글자](주소)` 링크의 색은 주소가 있을 때만 .cm-link로 입힌다.
  { tag: tags.url, color: "var(--accent)", textDecoration: "underline" },
  {
    tag: tags.monospace,
    fontFamily: MONOSPACE_FONT,
  },
  { tag: tags.quote, color: "var(--muted)" },
  // `#`, `**`, `-` 같은 마크다운 기호는 본문보다 흐리게 보여 준다.
  {
    tag: [tags.processingInstruction, tags.meta, tags.contentSeparator],
    color: "var(--muted)",
  },
]);

export const editorTheme = [theme, syntaxHighlighting(markdownHighlightStyle)];
