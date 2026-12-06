import ActivityKit
import SwiftUI
import WidgetKit

/// Cooking timer on the Lock Screen and in the Dynamic Island, in the colour chosen in the app.
struct TimerLiveActivity: Widget {
  var body: some WidgetConfiguration {
    ActivityConfiguration(for: AvoCookTimerAttributes.self) { context in
      TimerLockScreenView(context: context)
        .padding(.horizontal, 16)
        .padding(.vertical, 14)
        .activityBackgroundTint(Color(uiColor: .secondarySystemBackground).opacity(0.92))
        .activitySystemActionForegroundColor(Color("avocookPrimary"))
        .widgetURL(AppLink.recipe(context.attributes.recipeId))
    } dynamicIsland: { context in
      DynamicIsland {
        DynamicIslandExpandedRegion(.leading) {
          TimerIcon(done: isDone(context), size: 40)
            .padding(.leading, 4)
        }
        DynamicIslandExpandedRegion(.trailing) {
          Countdown(context: context)
            .font(.system(size: 30, weight: .semibold, design: .rounded).monospacedDigit())
            .frame(maxWidth: 130, alignment: .trailing)
            .padding(.trailing, 4)
        }
        DynamicIslandExpandedRegion(.center) {
          VStack(alignment: .leading, spacing: 1) {
            Text(context.attributes.recipeName).font(.headline).lineLimit(1)
            Text(context.state.label).font(.subheadline).foregroundStyle(.secondary).lineLimit(1)
          }
          .frame(maxWidth: .infinity, alignment: .leading)
        }
        DynamicIslandExpandedRegion(.bottom) {
          TimerProgress(context: context).padding(.horizontal, 4).padding(.top, 4)
        }
      } compactLeading: {
        TimerIcon(done: isDone(context), size: 24)
      } compactTrailing: {
        Countdown(context: context)
          .font(.system(.body, design: .rounded).weight(.semibold).monospacedDigit())
          .foregroundStyle(ActivityAccent.color)
          .frame(maxWidth: 64)
      } minimal: {
        TimerIcon(done: isDone(context), size: 24)
      }
      .widgetURL(AppLink.recipe(context.attributes.recipeId))
      .keylineTint(ActivityAccent.color)
    }
  }
}

/// The palette chosen in the app (Settings › Appearance), read once from the App Group.
private enum ActivityAccent {
  static var color: Color {
    if let hex = WidgetSnapshot.load()?.accent?.dark, let color = Color(hex: hex) { return color }
    return Color("avocookPrimary")
  }
  static func color(for scheme: ColorScheme) -> Color { AccentReader.color(nil, scheme) }
}

/// The time is up, or the system marked the activity stale at its end date.
private func isDone(_ context: ActivityViewContext<AvoCookTimerAttributes>) -> Bool {
  context.isStale || context.state.endsAt <= Date()
}

private struct TimerIcon: View {
  let done: Bool
  let size: CGFloat
  var body: some View {
    Image(systemName: done ? "checkmark" : "timer")
      .font(.system(size: size * 0.45, weight: .bold))
      .foregroundStyle(ActivityAccent.color)
      .frame(width: size, height: size)
      .background(Circle().fill(ActivityAccent.color.opacity(0.22)))
      .accessibilityHidden(true)
  }
}

private struct Countdown: View {
  let context: ActivityViewContext<AvoCookTimerAttributes>
  var body: some View {
    let endsAt = context.state.endsAt
    if isDone(context) || endsAt <= Date() {
      Text(context.attributes.doneLabel ?? "0:00").lineLimit(1).minimumScaleFactor(0.6)
    } else {
      // Counts down by itself: no update needed from the app.
      Text(timerInterval: Date()...endsAt, countsDown: true)
        .multilineTextAlignment(.trailing)
    }
  }
}

private struct TimerProgress: View {
  let context: ActivityViewContext<AvoCookTimerAttributes>
  var body: some View {
    let endsAt = context.state.endsAt
    let start = context.state.startedAt ?? endsAt
    if !isDone(context), start < endsAt, Date() < endsAt {
      ProgressView(timerInterval: start...endsAt, countsDown: true) {
        EmptyView()
      } currentValueLabel: {
        EmptyView()
      }
      .progressViewStyle(.linear)
      .tint(ActivityAccent.color)
    } else {
      Capsule().fill(ActivityAccent.color).frame(height: 4)
    }
  }
}

private struct TimerLockScreenView: View {
  @Environment(\.colorScheme) private var scheme
  let context: ActivityViewContext<AvoCookTimerAttributes>
  var body: some View {
    let accent = ActivityAccent.color(for: scheme)
    VStack(spacing: 10) {
      HStack(spacing: 12) {
        Image(systemName: isDone(context) ? "checkmark" : "timer")
          .font(.system(size: 20, weight: .bold))
          .foregroundStyle(accent)
          .frame(width: 44, height: 44)
          .background(Circle().fill(accent.opacity(0.15)))
          .accessibilityHidden(true)
        VStack(alignment: .leading, spacing: 2) {
          Text(context.attributes.recipeName).font(.headline).lineLimit(1)
          Text(context.state.label).font(.subheadline).foregroundStyle(.secondary).lineLimit(1)
        }
        Spacer(minLength: 8)
        Countdown(context: context)
          .font(.system(size: 34, weight: .semibold, design: .rounded).monospacedDigit())
          .foregroundStyle(isDone(context) ? accent : Color.primary)
          .frame(maxWidth: 140, alignment: .trailing)
      }
      TimerProgress(context: context).tint(accent)
    }
  }
}
