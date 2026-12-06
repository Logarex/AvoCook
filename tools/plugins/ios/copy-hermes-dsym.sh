#!/bin/bash
# Puts the dSYM of the prebuilt hermesvm.framework into the archive, so the
# App Store Connect upload stops warning "Upload Symbols Failed".
# The prebuilt Hermes tarball ships without it; Meta publishes it separately on Maven.
# Only runs for device archives. Never fails the build.

set -u

if [ "${ACTION:-}" != "install" ] || [ "${PLATFORM_NAME:-}" != "iphoneos" ]; then
  exit 0
fi

DEST="${DWARF_DSYM_FOLDER_PATH}/hermesvm.framework.dSYM"
if [ -d "$DEST" ]; then
  exit 0 # Hermes built from source: Xcode already made it.
fi

VERSION=$(sed -n 's/^  - hermes-engine (\(.*\)):$/\1/p' "${PODS_ROOT}/Manifest.lock" | head -1)
if [ -z "$VERSION" ]; then
  echo "warning: hermes dSYM: hermes-engine version not found in Pods/Manifest.lock"
  exit 0
fi

CACHE="${HOME}/Library/Caches/AvoCook/hermes-dsym/${VERSION}"
SRC="${CACHE}/iphoneos/hermesvm.framework.dSYM"

if [ ! -d "$SRC" ]; then
  URL="https://repo1.maven.org/maven2/com/facebook/hermes/hermes-ios/${VERSION}/hermes-ios-${VERSION}-hermes-framework-dSYM-release.tar.gz"
  TMP=$(mktemp -d)
  trap 'rm -rf "$TMP"' EXIT
  if ! curl -fsSL --retry 2 -o "$TMP/dsym.tar.gz" "$URL"; then
    echo "warning: hermes dSYM: download failed ($URL)"
    exit 0
  fi
  EXPECTED=$(curl -fsSL "${URL}.sha1" | tr -d '[:space:]')
  ACTUAL=$(shasum -a 1 "$TMP/dsym.tar.gz" | cut -d' ' -f1)
  if [ -z "$EXPECTED" ] || [ "$EXPECTED" != "$ACTUAL" ]; then
    echo "warning: hermes dSYM: checksum mismatch, skipped"
    exit 0
  fi
  mkdir -p "$CACHE"
  tar -xzf "$TMP/dsym.tar.gz" -C "$CACHE" ./iphoneos
fi

mkdir -p "${DWARF_DSYM_FOLDER_PATH}"
cp -R "$SRC" "$DEST"
echo "hermes dSYM ${VERSION} copied to ${DEST}"
