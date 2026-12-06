import { useIsFocused } from "@react-navigation/native";
import React, { createContext, useCallback, useContext, useLayoutEffect, useMemo, useRef, useState } from "react";

/**
 * The search of the current screen, shown at the bottom next to the tab bar
 * (a round button that opens into a field), as in the iOS 26 apps.
 */
export type BottomSearchEntry = {
  placeholder: string;
  value: string;
  onChangeText: (value: string) => void;
};

type BottomSearchState = {
  /** False where the bottom bar has no room for it (Android, side rail): screens keep their own field. */
  available: boolean;
  entry: BottomSearchEntry | null;
  open: boolean;
  setOpen: (open: boolean) => void;
  /** Opens the field as soon as the next screen offers a search (used to jump to Recipes' search). */
  openWhenReady: () => void;
  register: (owner: symbol, entry: BottomSearchEntry | null) => void;
};

const BottomSearchContext = createContext<BottomSearchState>({
  available: false,
  entry: null,
  open: false,
  setOpen: () => {},
  openWhenReady: () => {},
  register: () => {},
});

export function BottomSearchProvider({ available, children }: { available: boolean; children: React.ReactNode }) {
  const [owned, setOwned] = useState<{ owner: symbol; entry: BottomSearchEntry } | null>(null);
  const [open, setOpen] = useState(false);
  const pending = useRef(false);
  const ownerRef = useRef<symbol | null>(null);
  const register = useCallback((owner: symbol, entry: BottomSearchEntry | null) => {
    if (entry) {
      // Another screen took over: its search starts closed, unless it was asked for.
      if (ownerRef.current !== owner) {
        ownerRef.current = owner;
        setOpen(pending.current);
        pending.current = false;
      }
      setOwned({ owner, entry });
      return;
    }
    if (ownerRef.current !== owner) return;
    ownerRef.current = null;
    if (!pending.current) setOpen(false);
    setOwned(null);
  }, []);
  const openWhenReady = useCallback(() => {
    pending.current = true;
  }, []);
  const entry = owned?.entry ?? null;
  const value = useMemo(
    () => ({ available, entry, open: open && Boolean(entry), setOpen, openWhenReady, register }),
    [available, entry, open, openWhenReady, register],
  );
  return <BottomSearchContext.Provider value={value}>{children}</BottomSearchContext.Provider>;
}

export function useBottomSearchState() {
  return useContext(BottomSearchContext);
}

/**
 * Gives this screen's search to the bottom bar while the screen is in front.
 * Returns true when the bottom bar shows it, so the screen can hide its own field.
 */
export function useBottomSearch(entry: BottomSearchEntry): boolean {
  const { available, register } = useContext(BottomSearchContext);
  const owner = useRef(Symbol("bottom-search")).current;
  const latest = useRef(entry);
  latest.current = entry;
  const { placeholder, value } = entry;
  const onChangeText = useCallback((text: string) => latest.current.onChangeText(text), []);
  const focused = useIsFocused();
  // Publish before paint instead of waiting for a focus effect, another render
  // and a passive effect before the bottom bar receives the screen's search.
  useLayoutEffect(() => {
    if (!focused) return;
    register(owner, { placeholder, value, onChangeText });
  }, [focused, owner, placeholder, value, onChangeText, register]);
  useLayoutEffect(() => {
    if (!focused) return;
    return () => register(owner, null);
  }, [focused, owner, register]);
  return available;
}
