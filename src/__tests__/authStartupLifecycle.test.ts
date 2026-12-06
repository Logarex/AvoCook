import React from "react";
import { act, create, type ReactTestRenderer } from "react-test-renderer";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { AuthProvider, useAuth } from "../features/auth/AuthProvider";
const mocks = vi.hoisted(() => ({ secure: vi.fn(), localMode: vi.fn() }));
vi.mock("expo-secure-store", () => ({ getItemAsync: mocks.secure }));
vi.mock("@react-native-async-storage/async-storage", () => ({ default: {} }));
vi.mock("../features/storage/reinstallStorage", () => ({ reinstallStorage: { getItem: mocks.localMode } }));
vi.mock("../features/nextcloud/cookbookClient", () => ({ CookbookClient: class { static setCurrent() {} } }));
let screen: ReactTestRenderer | undefined;
let state: ReturnType<typeof useAuth>;
function Probe() { const current = useAuth(); React.useEffect(() => { state = current; }); return null; }
beforeEach(() => { vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true); vi.clearAllMocks(); });
afterEach(async () => { await act(async () => screen?.unmount()); screen = undefined; vi.unstubAllGlobals(); });
it("restores explicit local mode without the 700ms secure-store retry delay", async () => {
  mocks.secure.mockResolvedValue(null);
  mocks.localMode.mockResolvedValue("true");
  await act(async () => { screen = create(React.createElement(AuthProvider, null, React.createElement(Probe))); });
  expect(state).toMatchObject({ hydrated: true, isLocalMode: true, credentials: null });
  expect(mocks.secure).toHaveBeenCalledOnce();
});
it("still prefers stored credentials to an old local-mode marker", async () => {
  mocks.secure.mockResolvedValue(JSON.stringify({ serverUrl: "https://cloud.example", username: "alice", appPassword: "secret" }));
  mocks.localMode.mockResolvedValue("true");
  await act(async () => { screen = create(React.createElement(AuthProvider, null, React.createElement(Probe))); });
  expect(state.hydrated).toBe(true);
  expect(state.isLocalMode).toBe(false);
  expect(state.credentials?.username).toBe("alice");
});
