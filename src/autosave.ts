export function createAutosave<T>(
  save: (value: T) => Promise<void>,
  delayMs: number,
) {
  let timer: number | undefined;
  let pending: { value: T } | null = null;
  let savesInFlight = 0;

  async function flush(): Promise<void> {
    window.clearTimeout(timer);
    if (pending === null) {
      return;
    }
    const { value } = pending;
    pending = null;

    savesInFlight += 1;
    try {
      await save(value);
    } finally {
      savesInFlight -= 1;
    }
  }

  function schedule(value: T): void {
    pending = { value };
    window.clearTimeout(timer);
    timer = window.setTimeout(() => {
      flush().catch(console.error);
    }, delayMs);
  }

  /** 아직 디스크에 반영되지 않은 변경이 있는지 */
  function isBusy(): boolean {
    return pending !== null || savesInFlight > 0;
  }

  return { schedule, flush, isBusy };
}
