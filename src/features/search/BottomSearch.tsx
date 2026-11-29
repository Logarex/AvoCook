import { useFocusEffect } from "@react-navigation/native";
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";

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
  register: (owner: symbol, entry: BottomSearchEntry | null) => void;
};

const BottomSearchContext = createContext<BottomSearchState>({
  available: false,
  entry: null,
  open: false,
  setOpen: () => {},
  register: () => {},
});

export function BottomSearchProvider({ available, children }: { available: boolean; children: React.ReactNode }) {
  const [owned, setOwned] = useState<{ owner: symbol; entry: BottomSearchEntry } | null>(null);
  const [open, setOpen] = useState(false);
  const register = useCallback((owner: symbol, entry: BottomSearchEntry | null) => {
    setOwned((current) => {
      if (entry) return { owner, entry };
      return current?.owner === owner ? null : current;
    });
  }, []);
  const entry = owned?.entry ?? null;
  useEffect(() => {
    if (!entry) setOpen(false);
  }, [entry]);
  const value = useMemo(() => ({ available, entry, open: open && Boolean(entry), setOpen, register }), [available, entry, open, register]);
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
  const [focused, setFocused] = useState(false);
  useFocusEffect(
    useCallback(() => {
      setFocused(true);
      return () => {
        setFocused(false);
        register(owner, null);
      };
    }, [owner, register]),
  );
  useEffect(() => {
    if (focused) register(owner, { placeholder, value, onChangeText });
  }, [focused, owner, placeholder, value, onChangeText, register]);
  return available;
}
