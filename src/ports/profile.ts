export const key = "snake-game:profile";
export function profile(storage: () => Pick<Storage, "getItem" | "setItem">) {
  let data = { v: 1, best: 0 };
  let writable = true;
  try {
    const raw = storage().getItem(key);
    if (raw !== null) {
      const parsed = JSON.parse(raw);
      if (parsed?.v !== 1) writable = false;
      else
        data = {
          ...parsed,
          best:
            Number.isSafeInteger(parsed.best) && parsed.best >= 0
              ? parsed.best
              : 0,
        };
    }
  } catch {
    writable = false;
  }
  return {
    best: data.best,
    available: () => writable,
    disable() {
      writable = false;
    },
    save(best: number) {
      if (!writable) return;
      try {
        storage().setItem(key, JSON.stringify({ ...data, best }));
      } catch {
        writable = false;
      }
    },
  };
}
