import Foundation
#if canImport(ActivityKit)
import ActivityKit
#endif

// Must stay identical (name and fields) to targets/widgets/AvoCookTimerAttributes.swift:
// ActivityKit matches the widget's configuration to this type by its name and Codable layout.
#if canImport(ActivityKit)
@available(iOS 16.2, *)
public struct AvoCookTimerAttributes: ActivityAttributes {
  public struct ContentState: Codable, Hashable {
    public var endsAt: Date
    public var label: String
    /// When the full timer started (endsAt minus its whole length), for the progress bar.
    public var startedAt: Date?
  }
  public var recipeName: String
  public var recipeId: String
  /// Shown once the time is up ("Done"), in the app's language.
  public var doneLabel: String?
}
#endif

/// Mirrors each scheduled cooking-timer notification with a Live Activity so the
/// countdown stays visible on the Lock Screen and in the Dynamic Island.
enum AvoCookLiveActivities {
  static func start(notificationId: String, recipeName: String, label: String, recipeId: String, seconds: Double, totalSeconds: Double, doneLabel: String) {
    #if canImport(ActivityKit)
    guard #available(iOS 16.2, *) else { return }
    guard ActivityAuthorizationInfo().areActivitiesEnabled else { return }
    let endsAt = Date().addingTimeInterval(max(1, seconds))
    let startedAt = endsAt.addingTimeInterval(-max(seconds, totalSeconds, 1))
    let attributes = AvoCookTimerAttributes(recipeName: recipeName, recipeId: recipeId, doneLabel: doneLabel)
    let content = ActivityContent(
      state: AvoCookTimerAttributes.ContentState(endsAt: endsAt, label: label, startedAt: startedAt),
      // At the end the system redraws the activity as stale: it then shows "Done" right away.
      staleDate: endsAt
    )
    do {
      let activity = try Activity.request(attributes: attributes, content: content, pushType: nil)
      store(activity.id, for: notificationId)
    } catch {
      NSLog("[AvoCookTimers] Live Activity unavailable: %@", error.localizedDescription)
    }
    #endif
  }

  static func end(notificationId: String) {
    #if canImport(ActivityKit)
    guard #available(iOS 16.2, *) else { return }
    guard let activityId = take(notificationId) else { return }
    Task {
      for activity in Activity<AvoCookTimerAttributes>.activities where activity.id == activityId {
        await activity.end(nil, dismissalPolicy: .immediate)
      }
    }
    #endif
  }

  /// Ends activities whose timers already elapsed or whose notification is gone (e.g. after a crash).
  static func endExpired() {
    #if canImport(ActivityKit)
    guard #available(iOS 16.2, *) else { return }
    Task {
      for activity in Activity<AvoCookTimerAttributes>.activities
      where activity.content.state.endsAt.addingTimeInterval(15 * 60) < Date() {
        await activity.end(nil, dismissalPolicy: .immediate)
      }
    }
    #endif
  }

  private static let key = "AvoCookTimerLiveActivities"
  private static let lock = NSLock()

  private static func store(_ activityId: String, for notificationId: String) {
    lock.lock(); defer { lock.unlock() }
    var map = UserDefaults.standard.dictionary(forKey: key) as? [String: String] ?? [:]
    map[notificationId] = activityId
    UserDefaults.standard.set(map, forKey: key)
  }

  private static func take(_ notificationId: String) -> String? {
    lock.lock(); defer { lock.unlock() }
    var map = UserDefaults.standard.dictionary(forKey: key) as? [String: String] ?? [:]
    let value = map.removeValue(forKey: notificationId)
    UserDefaults.standard.set(map, forKey: key)
    return value
  }
}
