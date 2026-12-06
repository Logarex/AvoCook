import React, { useCallback, useEffect, useMemo, useState } from "react";
import { reinstallStorage } from "../storage/reinstallStorage";
import { DEFAULT_MAIN_TABS, MainTabsContext, normalizeMainTabs, parseStoredMainTabs, type MainTab } from "./mainTabs";

const STORAGE_KEY = "preferences.mainTabs";

/** Keeps the person's tab choice on this device. */
export function MainTabsProvider({ children }: { children: React.ReactNode }) {
  const [tabs, setTabsState] = useState<MainTab[]>(DEFAULT_MAIN_TABS);
  useEffect(() => {
    void reinstallStorage
      .getItem(STORAGE_KEY)
      .then((raw) => setTabsState(parseStoredMainTabs(raw)))
      .catch((error: unknown) => console.warn("preferences", "Could not restore tabs", error));
  }, []);
  const setTabs = useCallback(async (next: MainTab[]) => {
    const normalized = normalizeMainTabs(next);
    setTabsState(normalized);
    await reinstallStorage.setItem(STORAGE_KEY, JSON.stringify(normalized));
  }, []);
  const value = useMemo(() => ({ tabs, setTabs }), [tabs, setTabs]);
  return <MainTabsContext.Provider value={value}>{children}</MainTabsContext.Provider>;
}
