import SwiftUI
import WidgetKit

// MARK: - Today: the next meal, the day, what's coming

struct TodayWidget: Widget {
  var body: some WidgetConfiguration {
    StaticConfiguration(kind: "AvoCookToday", provider: SnapshotProvider()) { entry in
      TodayView(entry: entry).modifier(WidgetContainer())
    }
    .configurationDisplayName("AvoCook")
    .description("Your next meal, the wine to serve with it and what to use soon.")
    .supportedFamilies([.systemSmall, .systemMedium, .systemLarge, .accessoryRectangular, .accessoryInline])
  }
}

private struct TodayView: View {
  @Environment(\.widgetFamily) private var family
  @Environment(\.colorScheme) private var scheme
  let entry: SnapshotEntry

  var body: some View {
    let snapshot = entry.snapshot ?? .sample
    let accent = AccentReader.color(snapshot, scheme)
    let next = snapshot.nextMeal(at: entry.date)
    switch family {
    case .accessoryInline:
      if let next {
        Label("\(snapshot.label(for: next)) · \(next.title)", systemImage: "fork.knife")
          .widgetURL(AppLink.recipe(next.recipeId))
      } else {
        Label(snapshot.labels.noMeal, systemImage: "fork.knife").widgetURL(AppLink.today)
      }
    case .accessoryRectangular:
      VStack(alignment: .leading, spacing: 1) {
        Text(next.map { snapshot.label(for: $0) } ?? snapshot.labels.title)
          .font(.caption2.weight(.semibold))
          .widgetAccentable()
        Text(next?.title ?? snapshot.labels.noMeal).font(.headline).lineLimit(2)
        if let wine = next?.wine {
          Text("\(snapshot.labels.pairWith ?? "") \(wine.name)").font(.caption2).lineLimit(1)
        }
      }
      .frame(maxWidth: .infinity, alignment: .leading)
      .widgetURL(AppLink.recipe(next?.recipeId))
    case .systemMedium:
      MediumToday(snapshot: snapshot, entry: entry, accent: accent)
    case .systemLarge:
      LargeToday(snapshot: snapshot, entry: entry, accent: accent)
    default:
      SmallToday(snapshot: snapshot, next: next, accent: accent)
        .widgetURL(AppLink.recipe(next?.recipeId))
    }
  }
}

/// One meal in focus: when, what, and the bottle that goes with it.
private struct SmallToday: View {
  let snapshot: WidgetSnapshot
  let next: WidgetSnapshot.Meal?
  let accent: Color
  var body: some View {
    VStack(alignment: .leading, spacing: 4) {
      HStack {
        IconBadge(systemName: "fork.knife", accent: accent)
        Spacer()
        if snapshot.expiringCount ?? 0 > 0 {
          Label("\(snapshot.expiringCount ?? 0)", systemImage: "leaf")
            .font(.caption2.weight(.bold))
            .foregroundStyle(.orange)
            .labelStyle(.titleAndIcon)
        }
      }
      Spacer(minLength: 2)
      if let next {
        SectionTitle(text: snapshot.label(for: next), accent: accent)
        Text(next.title)
          .font(.headline)
          .lineLimit(3)
          .minimumScaleFactor(0.85)
        if let wine = next.wine { WineLine(wine: wine, prefix: nil).padding(.top, 2) }
      } else {
        Text(snapshot.labels.noMeal).font(.subheadline.weight(.semibold)).lineLimit(2)
        Text(snapshot.labels.planMeal ?? "")
          .font(.caption.weight(.semibold))
          .foregroundStyle(accent)
      }
    }
    .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
  }
}

private struct MealRow: View {
  let snapshot: WidgetSnapshot
  let meal: WidgetSnapshot.Meal
  let accent: Color
  var body: some View {
    Link(destination: AppLink.recipe(meal.recipeId)) {
      HStack(alignment: .top, spacing: 8) {
        Capsule().fill(accent).frame(width: 3)
        VStack(alignment: .leading, spacing: 1) {
          Text(snapshot.label(for: meal)).font(.caption2.weight(.semibold)).foregroundStyle(.secondary).lineLimit(1)
          Text(meal.title).font(.subheadline.weight(.semibold)).lineLimit(2)
          if let wine = meal.wine { WineLine(wine: wine, prefix: snapshot.labels.pairWith) }
        }
        Spacer(minLength: 0)
      }
      .fixedSize(horizontal: false, vertical: true)
    }
  }
}

private struct MealsCard: View {
  let snapshot: WidgetSnapshot
  let meals: [WidgetSnapshot.Meal]
  let accent: Color
  let limit: Int
  var body: some View {
    Card {
      VStack(alignment: .leading, spacing: 8) {
        HStack(spacing: 6) {
          IconBadge(systemName: "fork.knife", accent: accent, size: 22)
          Text(snapshot.labels.title).font(.caption.weight(.bold)).lineLimit(1)
        }
        if meals.isEmpty {
          Link(destination: AppLink.today) {
            VStack(alignment: .leading, spacing: 2) {
              Text(snapshot.labels.noMeal).font(.subheadline.weight(.semibold)).lineLimit(2)
              Text(snapshot.labels.planMeal ?? "").font(.caption.weight(.semibold)).foregroundStyle(accent)
            }
          }
        } else {
          ForEach(meals.prefix(limit), id: \.self) { meal in
            MealRow(snapshot: snapshot, meal: meal, accent: accent)
          }
        }
        Spacer(minLength: 0)
      }
    }
  }
}

private struct ToUseCard: View {
  let snapshot: WidgetSnapshot
  let limit: Int
  var body: some View {
    Link(destination: AppLink.stock) {
      Card {
        VStack(alignment: .leading, spacing: 5) {
          HStack(spacing: 6) {
            IconBadge(systemName: "leaf", accent: .orange, size: 22)
            Text(snapshot.labels.toUse ?? "").font(.caption.weight(.bold)).lineLimit(1)
          }
          if snapshot.expiring.isEmpty {
            Text(snapshot.labels.nothingToUse ?? "").font(.caption).foregroundStyle(.secondary)
          } else {
            ForEach(snapshot.expiring.prefix(limit), id: \.self) { DueRow(food: $0) }
          }
          Spacer(minLength: 0)
        }
      }
    }
  }
}

private struct ShoppingPill: View {
  let snapshot: WidgetSnapshot
  let accent: Color
  var body: some View {
    Link(destination: AppLink.shopping) {
      HStack(spacing: 6) {
        Image(systemName: "cart").font(.caption.weight(.semibold)).foregroundStyle(accent)
        Text(snapshot.shopping > 0 ? (snapshot.labels.shoppingCount ?? "\(snapshot.shopping)") : (snapshot.labels.shoppingDone ?? ""))
          .font(.caption.weight(.semibold))
          .lineLimit(1)
        Spacer(minLength: 0)
      }
      .padding(.horizontal, 10)
      .padding(.vertical, 8)
      .background(RoundedRectangle(cornerRadius: 14, style: .continuous).fill(Color(uiColor: .secondarySystemGroupedBackground)))
    }
  }
}

private struct MediumToday: View {
  let snapshot: WidgetSnapshot
  let entry: SnapshotEntry
  let accent: Color
  var body: some View {
    HStack(spacing: 8) {
      MealsCard(snapshot: snapshot, meals: snapshot.meals(on: entry.date), accent: accent, limit: 2)
      VStack(spacing: 8) {
        ToUseCard(snapshot: snapshot, limit: 3)
        ShoppingPill(snapshot: snapshot, accent: accent)
      }
    }
  }
}

private struct LargeToday: View {
  let snapshot: WidgetSnapshot
  let entry: SnapshotEntry
  let accent: Color
  var body: some View {
    let todayKey = dayKey(entry.date)
    let upcoming = (snapshot.upcoming ?? []).filter { ($0.date ?? "") > todayKey }
    VStack(spacing: 8) {
      MealsCard(snapshot: snapshot, meals: snapshot.meals(on: entry.date), accent: accent, limit: 2)
      if !upcoming.isEmpty {
        Link(destination: AppLink.today) {
          Card {
            VStack(alignment: .leading, spacing: 5) {
              SectionTitle(text: snapshot.labels.upcoming ?? "", accent: accent)
              ForEach(upcoming.prefix(3), id: \.self) { meal in
                HStack(spacing: 6) {
                  Text(meal.when ?? "").font(.caption2.weight(.semibold)).foregroundStyle(.secondary).lineLimit(1)
                    .frame(width: 110, alignment: .leading)
                  Text(meal.title).font(.caption.weight(.medium)).lineLimit(1)
                  Spacer(minLength: 0)
                }
              }
            }
          }
          .fixedSize(horizontal: false, vertical: true)
        }
      }
      HStack(spacing: 8) {
        ToUseCard(snapshot: snapshot, limit: 4)
        ShoppingListCard(snapshot: snapshot, accent: accent, limit: 4)
      }
    }
  }
}

// MARK: - Shopping: what is left to buy

struct ShoppingWidget: Widget {
  var body: some WidgetConfiguration {
    StaticConfiguration(kind: "AvoCookShopping", provider: SnapshotProvider()) { entry in
      ShoppingView(entry: entry).modifier(WidgetContainer())
    }
    .configurationDisplayName("AvoCook")
    .description("What is left on your shopping list.")
    .supportedFamilies([.systemSmall, .systemMedium, .accessoryCircular, .accessoryRectangular])
  }
}

struct ShoppingListCard: View {
  let snapshot: WidgetSnapshot
  let accent: Color
  let limit: Int
  var body: some View {
    Link(destination: AppLink.shopping) {
      Card {
        VStack(alignment: .leading, spacing: 5) {
          HStack(spacing: 6) {
            IconBadge(systemName: "cart", accent: accent, size: 22)
            Text(snapshot.labels.shoppingTitle ?? "").font(.caption.weight(.bold)).lineLimit(1)
            Spacer(minLength: 0)
            if snapshot.shopping > 0 {
              Text("\(snapshot.shopping)").font(.caption.weight(.bold)).foregroundStyle(accent)
            }
          }
          ShoppingItems(snapshot: snapshot, limit: limit)
          Spacer(minLength: 0)
        }
      }
    }
  }
}

private struct ShoppingItems: View {
  let snapshot: WidgetSnapshot
  let limit: Int
  var body: some View {
    let items = snapshot.shoppingItems ?? []
    if items.isEmpty {
      Label(snapshot.labels.shoppingDone ?? "", systemImage: "checkmark.circle.fill")
        .font(.caption)
        .foregroundStyle(.secondary)
    } else {
      ForEach(Array(items.prefix(limit).enumerated()), id: \.offset) { _, item in
        HStack(spacing: 6) {
          Image(systemName: "circle").font(.system(size: 10)).foregroundStyle(.tertiary)
          Text(item).font(.caption).lineLimit(1)
        }
      }
    }
  }
}

private struct ShoppingView: View {
  @Environment(\.widgetFamily) private var family
  @Environment(\.colorScheme) private var scheme
  let entry: SnapshotEntry
  var body: some View {
    let snapshot = entry.snapshot ?? .sample
    let accent = AccentReader.color(snapshot, scheme)
    switch family {
    case .accessoryCircular:
      ZStack {
        AccessoryWidgetBackground()
        VStack(spacing: 0) {
          Image(systemName: "cart").font(.system(size: 13, weight: .semibold))
          Text("\(snapshot.shopping)").font(.system(.title3, design: .rounded).weight(.bold))
        }
      }
      .widgetURL(AppLink.shopping)
    case .accessoryRectangular:
      VStack(alignment: .leading, spacing: 1) {
        Label(snapshot.labels.shoppingTitle ?? "", systemImage: "cart").font(.caption2.weight(.semibold)).widgetAccentable()
        Text(snapshot.shopping > 0 ? (snapshot.labels.shoppingCount ?? "") : (snapshot.labels.shoppingDone ?? ""))
          .font(.headline).lineLimit(1)
        Text((snapshot.shoppingItems ?? []).prefix(3).joined(separator: ", ")).font(.caption2).lineLimit(1)
      }
      .frame(maxWidth: .infinity, alignment: .leading)
      .widgetURL(AppLink.shopping)
    case .systemMedium:
      ShoppingListCard(snapshot: snapshot, accent: accent, limit: 4)
    default:
      VStack(alignment: .leading, spacing: 6) {
        HStack {
          IconBadge(systemName: "cart", accent: accent)
          Spacer()
          Text("\(snapshot.shopping)")
            .font(.system(.title, design: .rounded).weight(.bold))
            .foregroundStyle(accent)
        }
        Text(snapshot.labels.shoppingTitle ?? "").font(.caption.weight(.bold))
        ShoppingItems(snapshot: snapshot, limit: 3)
        Spacer(minLength: 0)
      }
      .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
      .widgetURL(AppLink.shopping)
    }
  }
}

// MARK: - Stores: food to use and bottles to open

struct StoresWidget: Widget {
  var body: some WidgetConfiguration {
    StaticConfiguration(kind: "AvoCookStores", provider: SnapshotProvider()) { entry in
      StoresView(entry: entry).modifier(WidgetContainer())
    }
    .configurationDisplayName("AvoCook")
    .description("Food to use soon and bottles to open from your cellar.")
    .supportedFamilies([.systemSmall, .systemMedium])
  }
}

private struct CellarCard: View {
  let snapshot: WidgetSnapshot
  let cellar: WidgetSnapshot.Cellar
  var body: some View {
    let wine = Color(hex: "#7A2335")!
    Link(destination: AppLink.cellar) {
      Card {
        VStack(alignment: .leading, spacing: 5) {
          HStack(spacing: 6) {
            IconBadge(systemName: "wineglass", accent: wine, size: 22)
            Text(snapshot.labels.cellarTitle ?? "").font(.caption.weight(.bold)).lineLimit(1)
          }
          if cellar.toOpen > 0 {
            Text(snapshot.labels.toOpen ?? "").font(.caption.weight(.semibold)).lineLimit(2)
            ForEach(Array(cellar.names.prefix(2).enumerated()), id: \.offset) { _, name in
              Text(name).font(.caption2).foregroundStyle(.secondary).lineLimit(1)
            }
          } else {
            Text("\(cellar.bottles)").font(.system(.title2, design: .rounded).weight(.bold)).foregroundStyle(wine)
          }
          Spacer(minLength: 0)
        }
      }
    }
  }
}

private struct StoresView: View {
  @Environment(\.widgetFamily) private var family
  let entry: SnapshotEntry
  var body: some View {
    let snapshot = entry.snapshot ?? .sample
    if family == .systemMedium {
      HStack(spacing: 8) {
        StoresList(snapshot: snapshot, limit: 4)
        if let cellar = snapshot.cellar, cellar.bottles > 0 {
          CellarCard(snapshot: snapshot, cellar: cellar)
        }
      }
    } else {
      StoresList(snapshot: snapshot, limit: 4).widgetURL(AppLink.stock)
    }
  }
}

private struct StoresList: View {
  let snapshot: WidgetSnapshot
  let limit: Int
  var body: some View {
    Link(destination: AppLink.stock) {
      Card {
        VStack(alignment: .leading, spacing: 5) {
          HStack(spacing: 6) {
            IconBadge(systemName: "leaf", accent: .orange, size: 22)
            Text(snapshot.labels.toUse ?? "").font(.caption.weight(.bold)).lineLimit(1)
          }
          if snapshot.expiring.isEmpty {
            Text(snapshot.labels.nothingToUse ?? "").font(.caption).foregroundStyle(.secondary)
          } else {
            ForEach(snapshot.expiring.prefix(limit), id: \.self) { DueRow(food: $0) }
          }
          Spacer(minLength: 0)
        }
      }
    }
  }
}
