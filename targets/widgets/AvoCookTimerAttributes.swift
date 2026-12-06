import ActivityKit
import Foundation

// Must stay identical (name and fields) to
// src/modules/avocook-timer-notifications/ios/AvoCookLiveActivities.swift.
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
