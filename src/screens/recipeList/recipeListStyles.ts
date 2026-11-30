import { StyleSheet } from "react-native";
import { radius, spacing } from "../../theme/colors";

export const styles = StyleSheet.create({
  actions: {
    flexDirection: "row",
    flexWrap: "wrap",
    flexShrink: 0,
    gap: spacing.xxs,
    justifyContent: "flex-end",
    maxWidth: 172,
  },
  categoryList: {
    alignItems: "center",
    gap: spacing.xs,
    paddingBottom: spacing.xxs,
    paddingHorizontal: spacing.md,
  },
  categoryScroller: {
    flexGrow: 0,
    height: 44,
    overflow: "visible",
  },
  categoryBadge: {
    alignItems: "center",
    borderRadius: radius.pill,
    minWidth: 26,
    paddingHorizontal: spacing.xs,
    paddingVertical: 2,
  },
  categoryChip: {
    alignItems: "center",
    borderRadius: radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
    flexDirection: "row",
    gap: spacing.xs,
    minHeight: 36,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xxs,
  },
  categoryGrid: {
    gap: spacing.xs,
    paddingBottom: spacing.md,
  },
  categoryGridItem: {
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    minHeight: 56,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  categoryGridSelect: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
  },
  categoryActionIcon: {
    height: 48,
    width: 48,
    alignItems: "center",
    justifyContent: "center",
  },
  categoryGridActions: {
    flexDirection: "row",
    gap: spacing.xxs,
    justifyContent: "center",
  },
  header: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.sm,
    justifyContent: "space-between",
    marginBottom: spacing.xs,
    paddingHorizontal: spacing.md,
  },
  headerIcon: {
    height: 40,
    width: 40,
  },
  activeFilterRow: { flexDirection: "row", paddingHorizontal: spacing.md },
  activeFilter: { flexDirection: "row", alignItems: "center", gap: 6, minHeight: 36, paddingHorizontal: 14, borderRadius: 18, maxWidth: "100%" },
  listContent: {
    gap: spacing.xs,
    paddingBottom: spacing.sm,
    paddingHorizontal: spacing.md,
  },
  listTitle: {
    lineHeight: 36,
  },
  loading: {
    alignItems: "center",
    flex: 1,
    justifyContent: "center",
  },
  inlineEditor: {
    gap: spacing.sm,
    padding: spacing.sm,
  },
  inlineEditorActionButton: {
    flex: 1,
  },
  inlineEditorActions: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
  },
  organizerActions: {
    flexDirection: "row",
    flexShrink: 0,
    gap: spacing.xxs,
  },
  modalHeader: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
  },
  centeredModalRoot: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: spacing.md,
  },
  centeredModalContent: {
    width: "100%",
    maxWidth: 400,
    gap: spacing.md,
    padding: spacing.md,
  },
  modalRoot: {
    flex: 1,
    justifyContent: "flex-end",
  },
  modalScrim: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "rgba(0,0,0,0.40)",
  },
  modalSheet: {
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 0,
    gap: spacing.md,
    maxHeight: "72%",
  },
  recipeList: {
    flex: 1,
  },
  recipeActionButton: {
    width: "100%",
    minHeight: 52,
  },
  recipeActionGrid: {
    gap: spacing.xs,
  },
  recipeActionSheet: {
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 0,
    gap: spacing.md,
  },
  recipeActionTitle: {
    flex: 1,
    gap: spacing.xxs,
    minWidth: 0,
    paddingRight: spacing.sm,
  },
  screenContent: {
    gap: spacing.sm,
    paddingBottom: 0,
    paddingHorizontal: 0,
    paddingTop: spacing.sm,
  },
  alphabetSidebar: {
    bottom: 0,
    position: "absolute",
    right: 0,
    top: 0,
    width: 28,
    zIndex: 10,
    borderLeftWidth: StyleSheet.hairlineWidth,
  },
  alphabetSidebarContent: {
    flexGrow: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  alphabetLetterButton: {
    paddingHorizontal: 4,
    paddingVertical: 2,
  },
  alphabetLetter: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: "700",
  },
  searchField: {
    flex: 1,
    minHeight: 48,
  },
  searchRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
  },
  titleBlock: {
    flex: 1,
    minWidth: 0,
  },
  updateBanner: {
    gap: spacing.sm,
    padding: spacing.md,
    marginBottom: spacing.xs,
  },
  updateBannerHeader: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
  },
  updateBannerTitleRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.xs,
    flex: 1,
  },
  updateIconWrapper: {
    alignItems: "center",
    borderRadius: radius.pill,
    height: 36,
    justifyContent: "center",
    width: 36,
  },
  updateTitle: {
    fontSize: 16,
    fontWeight: "600",
    flex: 1,
  },
  closeIcon: {
    height: 32,
    width: 32,
  },
  updateWarningRow: {
    alignItems: "flex-start",
    flexDirection: "row",
    gap: spacing.xs,
    backgroundColor: "rgba(219, 68, 85, 0.08)",
    padding: spacing.sm,
    borderRadius: radius.sm,
  },
  updateWarningText: {
    flex: 1,
    lineHeight: 18,
    fontWeight: "500",
  },
  updateActions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: spacing.sm,
    marginTop: spacing.xxs,
  },
  updateActionButton: {
    flex: 1,
    minHeight: 38,
  },
});
