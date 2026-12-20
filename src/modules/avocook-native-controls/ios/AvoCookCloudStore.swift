import CloudKit
import CryptoKit
import Foundation

/// A private CloudKit asset per library and a content-addressed asset per photo.
struct AvoCookCloudStore {
  private static let containerID = "iCloud.org.epimac.avocook"
  private let container = CKContainer(identifier: Self.containerID)
  private let recordType = "AvoCookCloudFile"
  private let libraryID = CKRecord.ID(recordName: "library-v1")

  func account() async throws -> String {
    guard try await container.accountStatus() == .available else {
      throw CloudStoreError.accountUnavailable
    }
    return try await container.userRecordID().recordName
  }

  private func isConflict(_ error: Error) -> Bool {
    guard let cloudError = error as? CKError else { return false }
    if cloudError.code == .serverRecordChanged || cloudError.code == .unknownItem { return true }
    return cloudError.partialErrorsByItemID?.values.contains(where: {
      guard let inner = $0 as? CKError else { return false }
      return inner.code == .serverRecordChanged || inner.code == .unknownItem
    }) == true
  }

  private func checkedDatabase(_ owner: String) async throws -> CKDatabase {
    guard try await account() == owner else {
      throw CloudStoreError.accountChanged
    }
    return container.privateCloudDatabase
  }

  private func fetch(_ id: CKRecord.ID, from database: CKDatabase, metadataOnly: Bool = false) async throws -> CKRecord? {
    do {
      if metadataOnly {
        let results = try await database.records(for: [id], desiredKeys: [])
        guard let result = results[id] else { throw CloudStoreError.invalidRecord }
        return try result.get()
      }
      return try await database.record(for: id)
    } catch let error as CKError where error.code == .unknownItem {
      return nil
    }
  }

  private func save(_ record: CKRecord, to database: CKDatabase) async throws {
    let result = try await database.modifyRecords(
      saving: [record], deleting: [], savePolicy: .ifServerRecordUnchanged
    )
    guard let saved = result.saveResults[record.recordID] else {
      throw CloudStoreError.invalidRecord
    }
    _ = try saved.get()
  }

  private func copyAsset(_ record: CKRecord, to destination: URL) throws {
    guard let uri = (record["payload"] as? CKAsset)?.fileURL else {
      throw CloudStoreError.invalidRecord
    }
    let manager = FileManager.default
    let scratch = destination.deletingLastPathComponent()
      .appendingPathComponent(UUID().uuidString)
    defer { try? manager.removeItem(at: scratch) }
    try manager.copyItem(at: uri, to: scratch)
    if manager.fileExists(atPath: destination.path) {
      _ = try manager.replaceItemAt(destination, withItemAt: scratch)
    } else {
      try manager.moveItem(at: scratch, to: destination)
    }
  }

  private func localURL(_ uri: String) throws -> URL {
    guard let url = URL(string: uri), url.isFileURL,
          url.resolvingSymlinksInPath().path.hasPrefix(URL(fileURLWithPath: NSHomeDirectory()).resolvingSymlinksInPath().path + "/") else {
      throw CloudStoreError.invalidFile
    }
    return url
  }

  func saveBase(_ contents: String, destination: String) throws {
    try contents.write(to: localURL(destination), atomically: true, encoding: .utf8)
  }

  func readLibrary(owner: String, destination: String) async throws -> String? {
    let database = try await checkedDatabase(owner)
    guard let record = try await fetch(libraryID, from: database) else {
      _ = try await checkedDatabase(owner)
      return nil
    }
    guard let revision = record.recordChangeTag else { throw CloudStoreError.invalidRecord }
    _ = try await checkedDatabase(owner)
    try copyAsset(record, to: localURL(destination))
    return revision
  }

  func writeLibrary(owner: String, source: String, expectedRevision: String?) async throws -> Bool {
    let database = try await checkedDatabase(owner)
    let existing = try await fetch(libraryID, from: database, metadataOnly: true)
    guard (existing == nil && expectedRevision == nil) ||
          (existing != nil && expectedRevision != nil && existing?.recordChangeTag == expectedRevision) else {
      return false
    }
    let record = existing ?? CKRecord(recordType: recordType, recordID: libraryID)
    record["payload"] = CKAsset(fileURL: try localURL(source))
    _ = try await checkedDatabase(owner)
    do {
      try await save(record, to: database)
    } catch where isConflict(error) {
      return false
    }
    _ = try await checkedDatabase(owner)
    return true
  }

  private func digest(_ data: Data) -> String {
    SHA256.hash(data: data).map { String(format: "%02x", $0) }.joined()
  }

  func uploadPhoto(owner: String, source: String) async throws -> String {
    let database = try await checkedDatabase(owner)
    let url = try localURL(source)
    let data = try Data(contentsOf: url, options: .mappedIfSafe)
    let fingerprint = digest(data)
    let ext = ["jpg", "jpeg", "png", "heic", "webp", "gif"].contains(url.pathExtension.lowercased())
      ? url.pathExtension.lowercased() : "jpg"
    let name = "image-\(fingerprint).\(ext)"
    let id = CKRecord.ID(recordName: name)
    if try await fetch(id, from: database, metadataOnly: true) == nil {
      let snapshot = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString)
      try data.write(to: snapshot, options: .atomic)
      defer { try? FileManager.default.removeItem(at: snapshot) }
      let record = CKRecord(recordType: recordType, recordID: id)
      record["payload"] = CKAsset(fileURL: snapshot)
      _ = try await checkedDatabase(owner)
      do {
        try await save(record, to: database)
      } catch where isConflict(error) {
        // A second device uploaded the same immutable bytes first.
        guard try await fetch(id, from: database, metadataOnly: true) != nil else { throw error }
      }
    }
    _ = try await checkedDatabase(owner)
    return name
  }

  func downloadPhoto(owner: String, name: String, destination: String) async throws {
    guard name.range(of: #"^image-[0-9a-f]{64}\.(jpg|jpeg|png|heic|webp|gif)$"#, options: .regularExpression) != nil else {
      throw CloudStoreError.invalidRecord
    }
    let database = try await checkedDatabase(owner)
    guard let record = try await fetch(CKRecord.ID(recordName: name), from: database),
          let photo = (record["payload"] as? CKAsset)?.fileURL,
          name.hasPrefix("image-\(digest(try Data(contentsOf: photo, options: .mappedIfSafe))).") else {
      throw CloudStoreError.invalidRecord
    }
    _ = try await checkedDatabase(owner)
    try copyAsset(record, to: localURL(destination))
  }
}

private enum CloudStoreError: LocalizedError {
  case accountUnavailable, accountChanged, invalidRecord, invalidFile

  var errorDescription: String? {
    switch self {
    case .accountUnavailable: return "iCloud account unavailable"
    case .accountChanged: return "iCloud account changed"
    case .invalidRecord: return "Invalid iCloud record"
    case .invalidFile: return "Invalid iCloud asset path"
    }
  }
}
