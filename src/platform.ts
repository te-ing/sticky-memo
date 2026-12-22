export const isMac = /Mac/.test(navigator.platform);

/** 단축키 안내에 쓰는 보조 키 표기 */
export const MOD_KEY_LABEL = isMac ? "⌘" : "Ctrl+";

/** macOS의 Cmd, 그 밖에서는 Ctrl이 눌렸는지 */
export function hasModKey(event: KeyboardEvent | MouseEvent): boolean {
  return isMac ? event.metaKey : event.ctrlKey;
}
