import SwiftUI
import WidgetKit

let avocookAppGroup = "group.org.epimac.avocook"
private let snapshotKey = "todaySnapshot"

/// Written by the app (src/features/kitchen/widgetSnapshot.ts) into the shared App Group.
/// Every text is already translated; optional fields keep older snapshots readable.
struct WidgetSnapshot: Codable {
  struct Wine: Codable, Hashable { let id: String; let name: String; let color: String }
  struct Meal: Codable, Hashable {
    let date: String?
    let when: String?
    let slot: String
    let title: String
    let recipeId: String?
    let wine: Wine?
  }
  struct Food: Codable, Hashable { let name: String; let days: Int; let due: String? }
  struct Cellar: Codable { let bottles: Int; let toOpen: Int; let names: [String] }
  struct Accent: Codable { let light: String; let dark: String }
  struct Labels: Codable {
    let title: String
    let noMeal: String
    let lunch: String
    let dinner: String
    let planMeal: String?
    let upcoming: String?
    let toUse: String?
    let nothingToUse: String?
    let shoppingTitle: String?
    let shoppingCount: String?
    let shoppingDone: String?
    let storesTitle: String?
    let cellarTitle: String?
    let toOpen: String?
    let pairWith: String?
    let today: String?
    let tomorrow: String?
  }

  let date: String
  let meals: [Meal]
  let upcoming: [Meal]?
  let expiring: [Food]
  let expiringCount: Int?
  let shopping: Int
  let shoppingItems: [String]?
  let cellar: Cellar?
  let accent: Accent?
  let labels: Labels

  static func load() -> WidgetSnapshot? {
    guard let raw = UserDefaults(suiteName: avocookAppGroup)?.string(forKey: snapshotKey),
          let data = raw.data(using: .utf8) else { return nil }
    return try? JSONDecoder().decode(WidgetSnapshot.self, from: data)
  }

  /// Meals of the entry's day: today's list, or tomorrow's planned meals once midnight has passed.
  func meals(on day: Date) -> [Meal] {
    let key = dayKey(day)
    if date == key { return meals }
    return (upcoming ?? []).filter { $0.date == key }
  }

  /// Lunch until 2 pm, then dinner; tomorrow's first meal when today is done.
  func nextMeal(at moment: Date) -> Meal? {
    let today = meals(on: moment)
    let afternoon = Calendar.current.component(.hour, from: moment) >= 14
    if afternoon, let dinner = today.first(where: { $0.slot == "dinner" }) { return dinner }
    if !afternoon, let first = today.first { return first }
    let key = dayKey(moment)
    return (upcoming ?? []).first { ($0.date ?? "") > key }
  }

  func label(for meal: Meal) -> String {
    meal.when ?? (meal.slot == "lunch" ? labels.lunch : labels.dinner)
  }

  /// Sample shown in the widget gallery before the app has written anything.
  static let sample = WidgetSnapshot(
    date: dayKey(Date()),
    meals: [
      Meal(date: dayKey(Date()), when: "Lunch", slot: "lunch", title: "Autumn salad", recipeId: nil, wine: nil),
      Meal(date: dayKey(Date()), when: "Dinner", slot: "dinner", title: "Baked salmon", recipeId: nil,
           wine: Wine(id: "", name: "Chablis 2021", color: "white")),
    ],
    upcoming: [Meal(date: nil, when: "Tomorrow · Dinner", slot: "dinner", title: "Pumpkin soup", recipeId: nil, wine: nil)],
    expiring: [Food(name: "Cream", days: 1, due: "Tomorrow"), Food(name: "Courgettes", days: 3, due: "In 3 days")],
    expiringCount: 2,
    shopping: 5,
    shoppingItems: ["Lemons", "Butter", "Basil", "Eggs"],
    cellar: Cellar(bottles: 23, toOpen: 4, names: ["Chablis 2021", "Crozes-Hermitage 2019"]),
    accent: nil,
    labels: Labels(
      title: "Today", noMeal: "Nothing planned yet", lunch: "Lunch", dinner: "Dinner", planMeal: "Plan a meal",
      upcoming: "Coming up", toUse: "Use soon", nothingToUse: "Nothing urgent", shoppingTitle: "Shopping",
      shoppingCount: "5 items to buy", shoppingDone: "All bought", storesTitle: "Stores", cellarTitle: "Cellar",
      toOpen: "4 bottles to open", pairWith: "With", today: "Today", tomorrow: "Tomorrow"
    )
  )
}

func dayKey(_ date: Date) -> String {
  let formatter = DateFormatter()
  formatter.calendar = Calendar(identifier: .gregorian)
  formatter.locale = Locale(identifier: "en_US_POSIX")
  formatter.timeZone = .current
  formatter.dateFormat = "yyyy-MM-dd"
  return formatter.string(from: date)
}

// MARK: - Colours

extension Color {
  /// "#2F6F64" → Color; nil for anything else.
  init?(hex: String) {
    let value = hex.trimmingCharacters(in: .whitespaces).replacingOccurrences(of: "#", with: "")
    guard value.count == 6, let number = UInt32(value, radix: 16) else { return nil }
    self.init(
      .sRGB,
      red: Double((number >> 16) & 0xFF) / 255,
      green: Double((number >> 8) & 0xFF) / 255,
      blue: Double(number & 0xFF) / 255
    )
  }
}

/// The palette the person chose in Settings › Appearance, read from the snapshot.
struct AccentReader {
  static func color(_ snapshot: WidgetSnapshot?, _ scheme: ColorScheme) -> Color {
    let accent = snapshot?.accent ?? WidgetSnapshot.load()?.accent
    if let hex = scheme == .dark ? accent?.dark : accent?.light, let color = Color(hex: hex) { return color }
    return Color("avocookPrimary")
  }
}

/// Wine colours never follow the palette, so a red always looks red.
func wineSwatch(_ color: String) -> Color {
  switch color {
  case "red": return Color(hex: "#7A2335")!
  case "white": return Color(hex: "#D8C46F")!
  case "rose": return Color(hex: "#E39A96")!
  case "sparkling": return Color(hex: "#E6D9A6")!
  case "sweet": return Color(hex: "#D49A2E")!
  default: return Color(hex: "#8B4A2B")!
  }
}

// MARK: - Shared pieces

/// App-like background: grouped grey, cards on top.
struct WidgetContainer: ViewModifier {
  @Environment(\.widgetFamily) private var family
  func body(content: Content) -> some View {
    let accessory = family == .accessoryCircular || family == .accessoryRectangular || family == .accessoryInline
    if #available(iOSApplicationExtension 17.0, *) {
      if accessory {
        content.containerBackground(for: .widget) { Color.clear }
      } else {
        content.containerBackground(Color(uiColor: .systemGroupedBackground), for: .widget)
      }
    } else if accessory {
      content
    } else {
      content.padding(14).background(Color(uiColor: .systemGroupedBackground))
    }
  }
}

struct Card<Content: View>: View {
  var padding: CGFloat = 10
  @ViewBuilder var content: Content
  var body: some View {
    content
      .padding(padding)
      .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
      .background(
        RoundedRectangle(cornerRadius: 16, style: .continuous)
          .fill(Color(uiColor: .secondarySystemGroupedBackground))
      )
  }
}

/// Small coloured round icon, like the app's chips.
struct IconBadge: View {
  let systemName: String
  let accent: Color
  var size: CGFloat = 26
  var body: some View {
    Image(systemName: systemName)
      .font(.system(size: size * 0.5, weight: .semibold))
      .foregroundStyle(accent)
      .frame(width: size, height: size)
      .background(Circle().fill(accent.opacity(0.15)))
      .accessibilityHidden(true)
  }
}

struct SectionTitle: View {
  let text: String
  let accent: Color
  var body: some View {
    Text(text.uppercased())
      .font(.caption2.weight(.bold))
      .foregroundStyle(accent)
      .lineLimit(1)
  }
}

struct WineLine: View {
  let wine: WidgetSnapshot.Wine
  let prefix: String?
  var body: some View {
    HStack(spacing: 5) {
      Capsule().fill(wineSwatch(wine.color)).frame(width: 4, height: 12)
      Text(prefix.map { "\($0) \(wine.name)" } ?? wine.name)
        .font(.caption2.weight(.medium))
        .foregroundStyle(.secondary)
        .lineLimit(1)
    }
  }
}

struct DueRow: View {
  let food: WidgetSnapshot.Food
  var body: some View {
    HStack(spacing: 6) {
      Text(food.name).font(.caption.weight(.medium)).lineLimit(1)
      Spacer(minLength: 4)
      if let due = food.due {
        Text(due)
          .font(.caption2.weight(.semibold))
          .foregroundStyle(food.days <= 1 ? Color.orange : Color.secondary)
          .lineLimit(1)
      }
    }
  }
}

enum AppLink {
  static let today = URL(string: "avocook://today")!
  static let stock = URL(string: "avocook://stock")!
  static let shopping = URL(string: "avocook://shopping")!
  static let cellar = URL(string: "avocook://cellar")!
  static func recipe(_ id: String?) -> URL {
    guard let id, !id.isEmpty, let url = recipeURL(id) else { return today }
    return url
  }
  static func wine(_ id: String) -> URL {
    var components = URLComponents()
    components.scheme = "avocook"
    components.host = "wine"
    components.path = "/" + id
    return components.url ?? cellar
  }
}

func recipeURL(_ recipeId: String) -> URL? {
  var components = URLComponents()
  components.scheme = "avocook"
  components.host = "recipe"
  components.path = "/" + recipeId
  return components.url
}

// MARK: - Timeline

struct SnapshotEntry: TimelineEntry {
  let date: Date
  let snapshot: WidgetSnapshot?
}

/// Redraws at 2 pm (lunch → dinner) and after midnight; the app reloads after every change.
struct SnapshotProvider: TimelineProvider {
  func placeholder(in context: Context) -> SnapshotEntry { SnapshotEntry(date: Date(), snapshot: .sample) }

  func getSnapshot(in context: Context, completion: @escaping (SnapshotEntry) -> Void) {
    completion(SnapshotEntry(date: Date(), snapshot: WidgetSnapshot.load() ?? .sample))
  }

  func getTimeline(in context: Context, completion: @escaping (Timeline<SnapshotEntry>) -> Void) {
    let now = Date()
    let snapshot = WidgetSnapshot.load()
    let calendar = Calendar.current
    var dates = [now]
    if let twoPm = calendar.date(bySettingHour: 14, minute: 0, second: 0, of: now), twoPm > now { dates.append(twoPm) }
    let tomorrow = calendar.startOfDay(for: now.addingTimeInterval(86_400)).addingTimeInterval(60)
    dates.append(tomorrow)
    let entries = dates.map { SnapshotEntry(date: $0, snapshot: snapshot) }
    completion(Timeline(entries: entries, policy: .after(tomorrow.addingTimeInterval(14 * 3600))))
  }
}
