import { skins, type Skin } from "../core/skins";
export const key = "snake-game:profile";
const natural = (n: unknown): number =>
  typeof n === "number" && Number.isSafeInteger(n) && n >= 0 ? n : 0;
export function profile(
  storage: () => Pick<Storage, "getItem" | "setItem">,
  reduce = false,
) {
  const data = {
    v: 1,
    best: 0,
    coins: 0,
    owned: ["mint"],
    equipped: "mint",
    muted: false,
    reduceMotion: reduce,
  };
  let writable = true,
    changed = false,
    raw: string | null = null;
  try {
    raw = storage().getItem(key);
    if (raw !== null) {
      const p = JSON.parse(raw);
      if (p?.v !== 1) writable = false;
      else {
        data.best = natural(p.best);
        data.coins = natural(p.coins);
        data.owned = skins
          .map((s) => s[0])
          .filter(
            (id) =>
              id === "mint" || (Array.isArray(p.owned) && p.owned.includes(id)),
          );
        if (data.owned.includes(p.equipped)) data.equipped = p.equipped;
        data.muted = p.muted === true;
        if (typeof p.reduceMotion === "boolean")
          data.reduceMotion = p.reduceMotion;
      }
    }
  } catch {
    writable = false;
  }
  function disable() {
    writable = false;
    changed = true;
  }
  function check() {
    if (writable)
      try {
        if (storage().getItem(key) !== raw) disable();
      } catch {
        writable = false;
      }
    return !changed;
  }
  function write() {
    if (!writable) return;
    try {
      raw = JSON.stringify(data);
      storage().setItem(key, raw);
    } catch {
      writable = false;
    }
  }
  return {
    get best() {
      return data.best;
    },
    data,
    available: () => writable,
    changed: () => changed,
    disable,
    save(best: number, coins = 0) {
      if (!check()) return;
      data.best = Math.max(data.best, natural(best));
      data.coins = Math.min(
        Number.MAX_SAFE_INTEGER,
        data.coins + natural(coins),
      );
      write();
    },
    toggle(option: "muted" | "reduceMotion") {
      if (!check()) return;
      data[option] = !data[option];
      write();
    },
    select(skin: Skin, confirmed = false) {
      if (!check() || !skins.includes(skin)) return;
      const [id, , price] = skin;
      if (!data.owned.includes(id)) {
        if (!confirmed || data.coins < price) return;
        data.coins -= price;
        data.owned.push(id);
      }
      data.equipped = id;
      write();
    },
  };
}
