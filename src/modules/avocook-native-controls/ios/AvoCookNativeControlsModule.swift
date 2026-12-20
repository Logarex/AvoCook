import ExpoModulesCore
import UIKit

struct TabItemRecord: Record {
  @Field var id: String = ""
  @Field var title: String = ""
  @Field var symbol: String = ""
}

public final class AvoCookNativeControlsModule: Module {
  public func definition() -> ModuleDefinition {
    Name("AvoCookNativeControls")
    AsyncFunction("cloudAccount") { () async throws -> String in
      try await AvoCookCloudStore().account()
    }
    AsyncFunction("cloudReadLibrary") { (account: String, destination: String) async throws -> String? in
      try await AvoCookCloudStore().readLibrary(owner: account, destination: destination)
    }
    AsyncFunction("cloudWriteLibrary") { (account: String, source: String, revision: String?) async throws -> Bool in
      try await AvoCookCloudStore().writeLibrary(owner: account, source: source, expectedRevision: revision)
    }
    AsyncFunction("cloudUploadPhoto") { (account: String, source: String) async throws -> String in
      try await AvoCookCloudStore().uploadPhoto(owner: account, source: source)
    }
    AsyncFunction("cloudDownloadPhoto") { (account: String, name: String, destination: String) async throws in
      try await AvoCookCloudStore().downloadPhoto(owner: account, name: name, destination: destination)
    }
    AsyncFunction("cloudSaveBase") { (contents: String, destination: String) throws in
      try AvoCookCloudStore().saveBase(contents, destination: destination)
    }
    View(NativeTabBarView.self) {
      Events("onSelect")
      Prop("items") { (view, items: [TabItemRecord]) in view.setItems(items) }
      Prop("selected") { (view, selected: String) in view.select(selected) }
      Prop("tintColor") { (view, color: UIColor) in view.tabBar.tintColor = color }
      Prop("unselectedTintColor") { (view, color: UIColor) in view.tabBar.unselectedItemTintColor = color }
      Prop("colorScheme") { (view, scheme: String) in
        view.overrideUserInterfaceStyle = scheme == "dark" ? .dark : .light
      }
    }
  }
}

final class NativeTabBarView: ExpoView, UITabBarControllerDelegate {
  private let controller = UITabBarController()
  var tabBar: UITabBar { controller.tabBar }
  let onSelect = EventDispatcher()
  private var items: [TabItemRecord] = []
  private var selected = ""

  required init(appContext: AppContext? = nil) {
    super.init(appContext: appContext)
    backgroundColor = .clear
    controller.view.backgroundColor = .clear
    tabBar.backgroundColor = .clear
    tabBar.isTranslucent = true
    controller.delegate = self
    addSubview(controller.view)
  }

  override func layoutSubviews() {
    super.layoutSubviews()
    controller.view.frame = bounds
  }

  override func didMoveToWindow() {
    super.didMoveToWindow()
    if window == nil {
      controller.willMove(toParent: nil)
      controller.removeFromParent()
    } else if controller.parent == nil {
      var responder = next
      while let current = responder {
        if let parent = current as? UIViewController {
          parent.addChild(controller)
          controller.didMove(toParent: parent)
          break
        }
        responder = current.next
      }
    }
  }

  func setItems(_ items: [TabItemRecord]) {
    // Rebuilding the tabs makes the bar flicker: skip a list identical to the current one.
    let same = items.count == self.items.count && zip(items, self.items).allSatisfy { $0.id == $1.id && $0.title == $1.title && $0.symbol == $1.symbol }
    if same && !self.items.isEmpty { return }
    self.items = items
    controller.setViewControllers(items.enumerated().map { index, item in
      let image = UIImage(systemName: item.symbol)
      let tab = UITabBarItem(title: item.title, image: image, tag: index)
      tab.selectedImage = UIImage(systemName: item.symbol + ".fill") ?? image
      tab.accessibilityIdentifier = item.id
      let page = UIViewController()
      page.view.backgroundColor = .clear
      page.tabBarItem = tab
      return page
    }, animated: false)
    select(selected)
  }

  func select(_ id: String) {
    selected = id
    if let index = items.firstIndex(where: { $0.id == id }) {
      controller.selectedIndex = index
    }
  }

  func tabBarController(_ tabBarController: UITabBarController, didSelect viewController: UIViewController) {
    let index = tabBarController.selectedIndex
    guard items.indices.contains(index) else { return }
    onSelect(["id": items[index].id])
  }
}
