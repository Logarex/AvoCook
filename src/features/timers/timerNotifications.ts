import {
  requireOptionalNativeModule,
  type EventSubscription
} from "expo-modules-core";
import i18n from "../../i18n";

type TimerStopEvent = {
  notificationId: string;
  recipeId: string;
  timerId: string;
};
type NativeTimerStopEvent = Partial<TimerStopEvent>;
type NativeTimerNotificationsModule = {
  addListener?: (
    eventName: "timerStop",
    listener: (event: NativeTimerStopEvent) => void
  ) => EventSubscription;
  cancelTimerNotification: (notificationId: string) => Promise<void>;
  configureTimerNotifications: (
    stopActionTitle: string,
    channelName: string
  ) => Promise<boolean>;
  getTimerNotificationState: () => Promise<TimerNotificationState>;
  requestTimerNotificationPermission: () => Promise<TimerNotificationState>;
  scheduleTimerNotification: (
    title: string,
    body: string,
    recipeId: string,
    timerId: string,
    seconds: number,
    totalSeconds: number,
    doneLabel: string
  ) => Promise<string>;
};
export type TimerNotificationState = "denied" | "ready" | "unavailable";

let configuredLabels: string | null = null;
let configuring: Promise<boolean> | null = null;

function timerTranslation(key: string, fallback: string) {
  const value = i18n.t(key, { defaultValue: fallback });
  return typeof value === "string" && value.trim() ? value : fallback;
}

function getTimerNotificationsModule() {
  try {
    const notifications = requireOptionalNativeModule<NativeTimerNotificationsModule>(
      "AvoCookTimerNotifications"
    );

    if (!notifications) {
      console.warn("[AvoCookTimers] Native timer notifications module is unavailable.");
    }

    return notifications;
  } catch (error) {
    console.warn("[AvoCookTimers] Native timer notifications lookup failed.", error);
    return null;
  }
}

export async function configureTimerNotifications() {
  const notifications = getTimerNotificationsModule();
  if (!notifications) {
    return false;
  }

  const stopTitle = timerTranslation("recipes.timers.stopAction", "Stop");
  const channelName = timerTranslation("recipes.timers.title", "Timers");
  const labels = JSON.stringify([stopTitle, channelName]);
  while (configuring) await configuring;
  if (configuredLabels === labels) return true;

  const operation = (async () => {
    try {
      const result = await notifications.configureTimerNotifications(stopTitle, channelName);
      if (!result) return false;
      configuredLabels = labels;
      return true;
    } catch (error) {
      console.warn("[AvoCookTimers] Timer notification configuration failed.", error);
      return false;
    }
  })();
  configuring = operation;
  try {
    return await operation;
  } finally {
    if (configuring === operation) configuring = null;
  }
}

export async function requestTimerNotificationPermission(): Promise<TimerNotificationState> {
  const notifications = getTimerNotificationsModule();
  if (!notifications || !(await configureTimerNotifications())) {
    return "unavailable";
  }

  try {
    return await notifications.requestTimerNotificationPermission();
  } catch (error) {
    console.warn("[AvoCookTimers] Timer notification permission request failed.", error);
    return "unavailable";
  }
}

export async function getTimerNotificationState(): Promise<TimerNotificationState> {
  const notifications = getTimerNotificationsModule();
  if (!notifications || !(await configureTimerNotifications())) {
    return "unavailable";
  }

  try {
    return await notifications.getTimerNotificationState();
  } catch (error) {
    console.warn("[AvoCookTimers] Timer notification state lookup failed.", error);
    return "unavailable";
  }
}

export async function scheduleTimerNotification({
  body,
  recipeId,
  seconds,
  timerId,
  title,
  totalSeconds = seconds
}: {
  body: string;
  recipeId: string;
  seconds: number;
  timerId: string;
  title: string;
  /** Full length of the timer, for the Live Activity progress bar. */
  totalSeconds?: number;
}): Promise<{ notificationId: string | null; state: TimerNotificationState }> {
  const notifications = getTimerNotificationsModule();
  const state = await requestTimerNotificationPermission();
  if (!notifications || state !== "ready") {
    return { notificationId: null, state };
  }

  try {
    const notificationId = await notifications.scheduleTimerNotification(
      title,
      body,
      recipeId,
      timerId,
      Math.max(1, seconds),
      Math.max(seconds, totalSeconds, 1),
      timerTranslation("kitchen.done", "Done")
    );
    return { notificationId, state };
  } catch (error) {
    console.warn("[AvoCookTimers] Timer notification scheduling failed.", error);
    return { notificationId: null, state: "unavailable" as const };
  }
}

export async function cancelTimerNotification(notificationId?: string | null) {
  if (!notificationId) {
    return;
  }

  const notifications = getTimerNotificationsModule();
  if (!notifications) {
    return;
  }

  await notifications.cancelTimerNotification(notificationId).catch(() => undefined);
}

export async function addTimerStopListener(
  onStop: (event: TimerStopEvent) => void
): Promise<EventSubscription | null> {
  const notifications = getTimerNotificationsModule();
  if (!notifications?.addListener) {
    return null;
  }

  try {
    return notifications.addListener("timerStop", (event) => {
      if (
        typeof event.notificationId !== "string" ||
        typeof event.recipeId !== "string" ||
        typeof event.timerId !== "string"
      ) {
        return;
      }

      onStop({
        notificationId: event.notificationId,
        recipeId: event.recipeId,
        timerId: event.timerId
      });
    });
  } catch {
    return null;
  }
}
