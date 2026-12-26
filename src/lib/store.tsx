// One typed store. Saved in versioned browser storage; falls back to memory when storage is blocked.
import {
  createContext,
  useContext,
  useEffect,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { toast } from "sonner";
import { Denied, resetDemo, setRole } from "./actions";
import { seed, VERSION } from "./seed";
import type { Role, State } from "./types";

const KEY = "bidready-demo";
const SERVER: State = seed();
let state: State = SERVER;
let loaded = false;
let persistent = true;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

function valid(x: unknown): x is State {
  if (!x || typeof x !== "object") return false;
  const s = x as Record<string, unknown>;
  const arrays = [
    "bids",
    "requirements",
    "evidence",
    "links",
    "sections",
    "comments",
    "members",
    "runs",
    "audit",
  ];
  return (
    s["v"] === VERSION &&
    typeof s["firstVisit"] === "number" &&
    arrays.every((k) => Array.isArray(s[k])) &&
    typeof s["memory"] === "object" &&
    !!s["ai"]
  );
}
function persist() {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    persistent = false;
  }
}
function load() {
  loaded = true;
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(KEY);
  } catch {
    persistent = false;
  }
  try {
    const parsed: unknown = raw ? JSON.parse(raw) : null;
    if (valid(parsed)) {
      state = parsed;
      return;
    }
  } catch {
    /* damaged data: fall through to the seed */
  }
  state = resetDemo(SERVER);
  if (raw)
    state = {
      ...state,
      audit: [
        {
          ...state.audit[0]!,
          detail: "Saved data was missing or damaged, so the seed was restored",
        },
      ],
    };
  persist();
}
function snapshot(): State {
  if (!loaded && typeof window !== "undefined") load();
  return state;
}
function subscribe(l: () => void) {
  listeners.add(l);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) {
      loaded = false;
      emit();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(l);
    window.removeEventListener("storage", onStorage);
  };
}

export type Apply = (f: (s: State) => State) => boolean;
/** Run an action on the saved store. Returns false, and explains why, when the action is refused. */
export const applySaved: Apply = (f) => {
  try {
    state = f(snapshot());
    persist();
    emit();
    return true;
  } catch (e) {
    if (e instanceof Denied) {
      toast.error(e.message);
      return false;
    }
    throw e;
  }
};
export const getState = () => snapshot();
export function resetSaved(role?: Role) {
  state = resetDemo(snapshot());
  if (role) state = setRole(state, role);
  persist();
  emit();
}
/** Used by the error boundary: must work even when saved data is unreadable. */
export function hardReset() {
  try {
    window.localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
  loaded = false;
  emit();
}

interface Demo {
  state: State;
  apply: Apply;
  /** true inside the tour: an in-memory copy that never touches saved data */
  sandbox: boolean;
}
const Ctx = createContext<Demo | null>(null);

export function useDemo(): Demo {
  const over = useContext(Ctx);
  const saved = useSyncExternalStore(subscribe, snapshot, () => SERVER);
  return over ?? { state: saved, apply: applySaved, sandbox: false };
}
/** A fresh in-memory copy of the seed that uses the same action functions. */
export function SandboxProvider({
  children,
  onChange,
}: {
  children: ReactNode;
  onChange?: (s: State) => void;
}) {
  const [s, setS] = useState<State>(() => resetDemo(seed()));
  const apply: Apply = (f) => {
    try {
      const next = f(s);
      setS(next);
      onChange?.(next);
      return true;
    } catch (e) {
      if (e instanceof Denied) {
        toast.error(e.message);
        return false;
      }
      throw e;
    }
  };
  return <Ctx.Provider value={{ state: s, apply, sandbox: true }}>{children}</Ctx.Provider>;
}
export function useHydrated() {
  const [h, setH] = useState(false);
  useEffect(() => setH(true), []);
  return h;
}
export const storageWorks = () => persistent;
