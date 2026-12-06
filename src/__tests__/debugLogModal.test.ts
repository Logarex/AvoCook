import React from "react";
import { act, create, type ReactTestRenderer } from "react-test-renderer";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { DebugLogModal } from "../components/DebugLogModal";
const mocks = vi.hoisted(() => ({
  logs: [] as { id: string; timestamp: string; level: string; tag: string; message: string }[],
  privateMode: true, github: vi.fn(), email: vi.fn(), copy: vi.fn(), share: vi.fn(), alert: vi.fn()
}));
vi.mock("react-native", () => ({ Switch: "Switch", Modal: "Modal", Pressable: "Pressable", ScrollView: "ScrollView", View: "View", Platform: { select: () => "monospace" }, StyleSheet: { create: (styles: unknown) => styles }, Alert: { alert: mocks.alert } }));
vi.mock("lucide-react-native", () => ({ ChevronDown: "ChevronDown", Mail: "Mail", Bug: "Bug", AlertTriangle: "Warning", Check: "Check", Copy: "Copy", FileText: "File", RefreshCw: "Refresh", Share2: "Share", Trash2: "Trash", X: "Close" }));
vi.mock("../features/support/useSupportActions", () => ({ useSupportActions: () => ({ openGithubIssue: mocks.github, contactByEmail: mocks.email }) }));
vi.mock("react-i18next", () => ({ useTranslation: () => ({ t: (key: string) => key, i18n: { language: "fr" } }) }));
vi.mock("../theme/ThemeProvider", () => ({ useAppTheme: () => ({ colors: { primary: "green", background: "white", border: "grey" } }) }));
vi.mock("../components/AppText", () => ({ AppText: "Text" }));
vi.mock("../components/GlassPanel", () => ({ GlassPanel: "Panel" }));
vi.mock("../components/IconButton", () => ({ IconButton: "IconButton" }));
vi.mock("../components/PrimaryButton", () => ({ PrimaryButton: "Button" }));
vi.mock("../features/logging/logService", () => ({ logService: {
  getPrivateMode: () => mocks.privateMode, setPrivateMode: (value: boolean) => { mocks.privateMode = value; },
  getLogs: () => mocks.logs, isLikelySelfSignedSslError: () => false,
  copyLogsToClipboard: mocks.copy, shareLogReport: mocks.share, clearLogs: vi.fn()
} }));
let screen: ReactTestRenderer;
const props = { visible: false, onClose: vi.fn() };
beforeEach(() => { vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true); vi.clearAllMocks(); mocks.logs = []; mocks.copy.mockResolvedValue(true); mocks.share.mockResolvedValue(true); });
afterEach(async () => { if (screen) await act(async () => screen.unmount()); vi.unstubAllGlobals(); });
async function render(visible = true) { await act(async () => { screen = create(React.createElement(DebugLogModal, { ...props, visible })); }); }

it("reloads diagnostic entries when the modal is reopened", async () => {
  await render(false);
  mocks.logs = [{ id: "1", timestamp: "2026-10-14T12:00:00Z", level: "ERROR", tag: "test", message: "Latest entry" }];
  await act(async () => { screen.update(React.createElement(DebugLogModal, { ...props, visible: true })); });
  expect(JSON.stringify(screen.toJSON())).toContain("Latest entry");
});

it("reports unavailable clipboard access instead of showing a false success", async () => {
  mocks.copy.mockResolvedValueOnce(false);
  await render();
  const copy = screen.root.findAll((node) => String(node.type) === "Button" && node.props.label === "common.copy")[0];
  await act(async () => { await copy.props.onPress(); });
  expect(mocks.alert).toHaveBeenCalledWith("logs.exportFailedTitle", "logs.exportFailed");
  expect(JSON.stringify(screen.toJSON())).not.toContain("auth.copied");
});

it("handles a rejected share without an unhandled promise", async () => {
  mocks.share.mockRejectedValueOnce(new Error("Sharing unavailable"));
  await render();
  const share = screen.root.findAll((node) => String(node.type) === "Button" && node.props.label === "common.share")[0];
  await act(async () => { await share.props.onPress(); });
  expect(mocks.alert).toHaveBeenCalledWith("logs.exportFailedTitle", "logs.exportFailed");
});


it("copies the report before opening an issue and does not open it if copying fails", async () => {
  await render();
  const issue = screen.root.find((node) => String(node.type) === "Button" && node.props.label === "diagnostics.issue");
  mocks.copy.mockResolvedValueOnce(false);
  await act(async () => { issue.props.onPress(); });
  expect(mocks.github).not.toHaveBeenCalled();
  await act(async () => { issue.props.onPress(); });
  expect(mocks.github).toHaveBeenCalledOnce();
});

it("updates the preview when privacy is changed", async () => {
  await render();
  const privacy = screen.root.findByType("Switch" as never);
  await act(async () => privacy.props.onValueChange(false));
  expect(mocks.privateMode).toBe(false);
});


it("displays each entry using the device's local time instead of slicing UTC", async () => {
  mocks.logs = [{ id: "local-time", timestamp: "2026-12-06T13:00:13Z", level: "NETWORK", tag: "network", message: "Request completed" }];
  const localTime = vi.spyOn(Date.prototype, "toLocaleTimeString").mockReturnValue("14:00:13");
  try {
    await render();
    expect(JSON.stringify(screen.toJSON())).toContain("14:00:13");
    expect(localTime).toHaveBeenCalledWith("fr", { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false });
    expect(localTime.mock.instances[0]).toEqual(new Date("2026-12-06T13:00:13Z"));
  } finally { localTime.mockRestore(); }
});
