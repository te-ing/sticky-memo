type Save = (content: string) => Promise<void>;

export function createAutosave(save: Save, delayMs: number) {
  let timer: number | undefined;
  let pendingContent: string | null = null;

  async function flush(): Promise<void> {
    window.clearTimeout(timer);
    if (pendingContent === null) {
      return;
    }
    const content = pendingContent;
    pendingContent = null;
    await save(content);
  }

  function schedule(content: string): void {
    pendingContent = content;
    window.clearTimeout(timer);
    timer = window.setTimeout(() => {
      flush().catch(console.error);
    }, delayMs);
  }

  return { schedule, flush };
}
