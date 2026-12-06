import React from "react";
import { useShoppingPushNotifications } from "../features/shopping/shoppingPushNotifications";
import { act, create, type ReactTestRenderer } from "react-test-renderer";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({
  register: vi.fn(async (_data: unknown) => ({})),
  permission: vi.fn(), token: vi.fn(), channel: vi.fn(),
  listeners: new Set<(state: string) => void>(),
  tokenListeners: new Set<(token: { type: "ios"; data: string }) => void>(),
}));
vi.mock("react-native", () => ({ Platform: { OS: "android" }, AppState: { addEventListener: (_event: string, callback: (state: string) => void) => {
  mocks.listeners.add(callback); return { remove: () => mocks.listeners.delete(callback) };
} } }));
vi.mock("react-i18next", () => ({ useTranslation: () => ({ i18n: { language: "fr" } }) }));
vi.mock("expo-constants", () => ({ default: { easConfig: { projectId: "project" } } }));
vi.mock("expo-notifications", () => ({
  setNotificationHandler: vi.fn(), setNotificationChannelAsync: vi.fn(), AndroidImportance: { DEFAULT: 3, NONE: 0 }, getNotificationChannelAsync: mocks.channel,
  getPermissionsAsync: mocks.permission, requestPermissionsAsync: mocks.permission,
  getExpoPushTokenAsync: mocks.token, addPushTokenListener: (callback: (token: { type: "ios"; data: string }) => void) => {
    mocks.tokenListeners.add(callback); return { remove: () => mocks.tokenListeners.delete(callback) };
  },
}));
vi.mock("../features/shopping/shoppingPushClient", () => ({ shoppingRelayUrl: () => "https://relay.workers.dev", requestShoppingRelay: (_path: string, data: unknown) => mocks.register(data) }));
vi.mock("../features/firebase/firebaseClient", () => ({ getDb: () => ({ app: {} }), waitForAuth: async () => ({ uid: "user" }) }));
vi.mock("../features/shopping/sharedListClient", () => ({ getDeviceId: async () => "device" }));
vi.mock("../i18n", () => ({ default: { t: (key: string) => key } }));
let screen: ReactTestRenderer;
function Probe({ code = "ABC234", enabled = true }: { code?: string | null; enabled?: boolean }) {
  useShoppingPushNotifications(code, enabled); return null;
}
beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.clearAllMocks(); mocks.listeners.clear(); mocks.tokenListeners.clear();
  mocks.permission.mockResolvedValue({ granted: true, canAskAgain: true });
  mocks.channel.mockResolvedValue({ importance: 3 });
  mocks.token.mockResolvedValue({ data: "ExpoPushToken[token]" });
});
afterEach(async () => { if (screen) await act(async () => screen.unmount()); vi.unstubAllGlobals(); });
it("registers the device for server notifications and refreshes after returning from settings", async () => {
  await act(async () => { screen = create(React.createElement(Probe)); });
  expect(mocks.register).toHaveBeenLastCalledWith(expect.objectContaining({ code: "ABC234", token: "ExpoPushToken[token]", deviceId: "device" }));
  await act(async () => { mocks.listeners.forEach((callback) => callback("active")); });
  expect(mocks.register).toHaveBeenCalledTimes(2);
});
it("removes the subscription when the user disables notifications or leaves the list", async () => {
  await act(async () => { screen = create(React.createElement(Probe)); });
  await act(async () => { screen.update(React.createElement(Probe, { enabled: false })); });
  expect(mocks.register).toHaveBeenLastCalledWith(expect.objectContaining({ code: null, token: null }));
  await act(async () => { screen.update(React.createElement(Probe, { code: null })); });
  expect(mocks.register).toHaveBeenLastCalledWith(expect.objectContaining({ code: null, token: null }));
});
it("does not register for pushes when OS notifications are denied", async () => {
  mocks.permission.mockResolvedValue({ granted: false, canAskAgain: false });
  await act(async () => { screen = create(React.createElement(Probe)); });
  expect(mocks.token).not.toHaveBeenCalled();
  expect(mocks.register).toHaveBeenLastCalledWith(expect.objectContaining({ code: null, token: null }));
});
it("ignores a token that arrives after switching lists", async () => {
  let finish!: (value: { data: string }) => void;
  mocks.token.mockImplementationOnce(() => new Promise((resolve) => { finish = resolve; }));
  await act(async () => { screen = create(React.createElement(Probe)); });
  await act(async () => { screen.update(React.createElement(Probe, { code: "DEF567" })); });
  await act(async () => { finish({ data: "ExpoPushToken[old]" }); });
  expect(mocks.register).toHaveBeenCalledOnce();
  expect(mocks.register).toHaveBeenCalledWith(expect.objectContaining({ code: "DEF567", token: "ExpoPushToken[token]" }));
});

it("detects a blocked shopping channel even when app permission is granted", async () => {
  mocks.channel.mockResolvedValue({ importance: 0 });
  await act(async () => { screen = create(React.createElement(Probe)); });
  expect(mocks.token).not.toHaveBeenCalled();
  expect(mocks.register).toHaveBeenLastCalledWith(expect.objectContaining({ code: null, token: null }));
});

it("reuses native token events instead of triggering an endless registration loop", async () => {
  const nativeToken = { type: "ios" as const, data: "native-token" };
  let calls = 0;
  mocks.token.mockImplementation(async (options) => {
    calls++;
    if (calls > 5) throw new Error("Push registration loop");
    // Expo's native token request emits the same event observed by the listener.
    if (!options.devicePushToken) mocks.tokenListeners.forEach((callback) => callback(nativeToken));
    return { data: "ExpoPushToken[token]" };
  });
  await act(async () => { screen = create(React.createElement(Probe)); });
  expect(calls).toBe(2);
  expect(mocks.token).toHaveBeenLastCalledWith({ projectId: "project", devicePushToken: nativeToken });
  expect(mocks.register).toHaveBeenCalledTimes(2);
  await act(async () => { screen.unmount(); });
  expect(mocks.tokenListeners.size).toBe(0);
});
