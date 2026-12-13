import { useFocusEffect } from "@react-navigation/native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import {
  Check,
  ArrowUpDown,
  LayoutGrid,
  List,
  MoreHorizontal,
  ChevronDown,
  ChevronUp,
  Plus,
  RefreshCw,
  Share as ShareIcon,
  ShoppingCart,
  Trash2,
  Users,
  X,
} from "lucide-react-native";
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useTranslation } from "react-i18next";
import {
  ActivityIndicator,
  Alert,
  AppState,
  type AppStateStatus,
  FlatList,
  Platform,
  Pressable,
  RefreshControl,
  Share,
  StyleSheet,
  TextInput,
  useWindowDimensions,
  View,
} from "react-native";
import { AppText } from "../components/AppText";
import { AppSheet } from "../components/AppSheet";
import { ShoppingItemIcon } from "../components/ShoppingItemIcon";
import { reinstallStorage } from "../features/storage/reinstallStorage";
import { ConnectionStatus } from "../components/ConnectionStatus";
import { EmptyState } from "../components/EmptyState";
import { IconButton } from "../components/IconButton";
import { PageSwipeGesture } from "../components/PageSwipeGesture";
import { Screen } from "../components/Screen";
import { TextField } from "../components/TextField";
import { selectionFeedback } from "../features/accessibility/haptics";
import { PantryError, type PantryItem } from "../features/pantry/pantryClient";
import { pantryPermissions } from "../features/pantry/pantrySession";
import type { ShoppingListItem } from "../features/shopping/shoppingList";
import { useShoppingList } from "../features/shopping/ShoppingListProvider";
import type { RootStackParamList } from "../navigation/types";
import { radius, spacing } from "../theme/colors";
import { useAppTheme } from "../theme/ThemeProvider";
import { useNavigationContentInset } from "../hooks/useNavigationContentInset";
import { PantryItemEditorModal } from "./PantryItemEditorModal";
import { ShoppingListActionsModal } from "./ShoppingListActionsModal";
import { ShoppingModeModal } from "./ShoppingModeModal";
import { StockArrivalSheet } from "./StockArrivalSheet";


type Props = NativeStackScreenProps<RootStackParamList, "ShoppingList">;

export function ShoppingListScreen({ navigation }: Props) {
  const { t } = useTranslation();
  const { fontScale, width } = useWindowDimensions();
  const navigationContentInset = useNavigationContentInset(fontScale);
  const { colors } = useAppTheme();
  const {
    addItem,
    clearAll,
    clearChecked,
    items,
    loading,
    moveItem,
    removeItem,
    toggleItem,
    updateItem,
    sync,
    sharedList,
    mode,
    switching,
    pantry,
    refreshItems,
  } = useShoppingList();
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [view, setView] = useState<"list" | "grid">("list");
  const viewChanged = useRef(false);
  const [reordering, setReordering] = useState(false);
  // Large text and reordering use full-width rows without changing the saved view.
  const columns = view === "grid" && !reordering
    ? fontScale > 1.6 ? 1 : fontScale > 1.2 || width < 360 ? 2 : 3
    : 1;
  const grid = columns > 1;
  useEffect(() => {
    let active = true;
    void reinstallStorage.getItem("shopping.view").then((saved) => {
      if (active && !viewChanged.current && (saved === "list" || saved === "grid")) setView(saved);
    }).catch(() => undefined);
    return () => { active = false; };
  }, []);
  function changeView(next: "list" | "grid") {
    viewChanged.current = true;
    setEditingItemId(null);
    setReordering(false);
    setView(next);
    void reinstallStorage.setItem("shopping.view", next).catch(() => undefined);
  }
  const [showActionsMenu, setShowActionsMenu] = useState(false);
  const [showModes, setShowModes] = useState(false);
  const [pantryEditing, setPantryEditing] = useState<PantryItem | null>(null);
  const [storing, setStoring] = useState<ShoppingListItem[] | null>(null);
  const [mutating, setMutating] = useState(false);
  const mutationPending = useRef(false);
  const [newItem, setNewItem] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const listRef = useRef<FlatList<ShoppingListItem>>(null);
  const remainingCount = useMemo(
    () => items.filter((item) => !item.checked).length,
    [items],
  );
  const checkedCount = items.length - remainingCount;

  const wasInBackground = useRef(false);
  const backendKey =
    mode.kind === "firebase"
      ? `firebase-${mode.code}`
      : mode.kind === "pantry"
        ? `pantry-${mode.accountKey}-${mode.selection.house.id}-${mode.selection.list.id}`
        : "local";
  const backendRef = useRef(backendKey);
  const switchingRef = useRef(switching);
  backendRef.current = backendKey;
  switchingRef.current = switching;

  const refreshCurrent = useCallback(async () => {
    if (!switchingRef.current) await refreshItems();
  }, [refreshItems]);
  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await refreshCurrent();
    } catch {
    } finally {
      setRefreshing(false);
    }
  }, [refreshCurrent]);
  const typingRef = useRef(false);
  typingRef.current = Boolean(
    newItem || editingItemId || pantryEditing || mutating || showModes || showActionsMenu,
  );
  useEffect(() => {
    setEditingItemId(null);
    setPantryEditing(null);
    setNewItem("");
    setShowActionsMenu(false);
    setReordering(false);
  }, [backendKey]);
  useFocusEffect(
    useCallback(() => {
      if (!backendKey.startsWith("pantry-")) return;
      const timer = setInterval(() => {
        if (!typingRef.current && AppState.currentState === "active")
          void refreshCurrent().catch(() => undefined);
      }, 30000);
      return () => clearInterval(timer);
    }, [backendKey, refreshCurrent]),
  );

  useEffect(() => {
    const sub = AppState.addEventListener("change", (next: AppStateStatus) => {
      if (next === "background" || next === "inactive") {
        wasInBackground.current = true;
      } else if (next === "active" && wasInBackground.current) {
        wasInBackground.current = false;
        if (backendRef.current.startsWith("pantry-") && typingRef.current)
          return;
        void refreshCurrent().catch(() => undefined);
      }
    });
    return () => sub.remove();
  }, [refreshCurrent]);

  useFocusEffect(
    useCallback(() => {
      if (backendRef.current !== backendKey) return;
      void refreshCurrent().catch(() => undefined);
    }, [refreshCurrent, backendKey]),
  );

  const permissions = pantryPermissions(
    mode.kind === "pantry" ? (pantry?.selection ?? mode.selection) : null,
  );
  const writable =
    !switching &&
    !mutating &&
    (mode.kind !== "pantry" || Boolean(pantry?.fresh && !pantry.busy));
  const canAdd = writable && (mode.kind !== "pantry" || permissions.add);
  const canCheck = writable && (mode.kind !== "pantry" || permissions.check);
  const canEdit = writable && (mode.kind !== "pantry" || permissions.edit);
  const canDelete = writable && (mode.kind !== "pantry" || permissions.delete);
  const perform = useCallback(
    async (action: () => Promise<unknown>) => {
      if (mutationPending.current) return false;
      mutationPending.current = true;
      setMutating(true);
      try {
        await action();
        return true;
      } catch (error) {
        Alert.alert(
          t("common.error"),
          error instanceof PantryError
            ? t(`pantry.errors.${error.code}`)
            : t("shoppingModes.editError"),
        );
        return false;
      } finally {
        mutationPending.current = false;
        setMutating(false);
      }
    },
    [t],
  );
  const handleToggleItem = useCallback(
    async (id: string) => {
      await perform(() => toggleItem(id));
    },
    [perform, toggleItem],
  );
  const handleRemoveItem = useCallback(
    async (id: string) => {
      await perform(() => removeItem(id));
    },
    [perform, removeItem],
  );
  const handleUpdateItem = useCallback(
    async (id: string, label: string) => {
      await perform(() => updateItem(id, label));
    },
    [perform, updateItem],
  );
  const handleStartEditing = useCallback(
    (id: string) => {
      if (mode.kind === "pantry") {
        const item = pantry?.items.find(
          (item) =>
            `pantry-${mode.selection.house.id}-${item.listId}-${item.id}` ===
            id,
        );
        if (item) setPantryEditing(item);
      } else setEditingItemId(id);
    },
    [mode, pantry?.items],
  );
  const handleStopEditing = useCallback(() => setEditingItemId(null), []);
  const handleMoveUp = useCallback(
    (id: string) => {
      void perform(() => moveItem(id, -1));
    },
    [perform, moveItem],
  );
  const handleMoveDown = useCallback(
    (id: string) => {
      void perform(() => moveItem(id, 1));
    },
    [perform, moveItem],
  );
  async function handleAddItem() {
    const label = newItem.trim();
    if (!label || !canAdd) return;
    await perform(async () => {
      const result = await addItem(label);
      if (result.added.length) setNewItem("");
    });
  }

  function handleDeleteOptions() {
    if (items.length === 0) return;
    setShowActionsMenu(true);
  }

  async function handleShare() {
    if (items.length === 0) {
      return;
    }

    const remaining = items.filter((i) => !i.checked);
    const checked = items.filter((i) => i.checked);

    let message = t("shoppingList.title") + "\n\n";

    if (remaining.length > 0) {
      message += remaining
        .map((i) => `• ${i.label}${i.recipeName ? ` (${i.recipeName})` : ""}`)
        .join("\n");
      message += "\n\n";
    }

    if (checked.length > 0) {
      message += checked
        .map((i) => `✓ ${i.label}${i.recipeName ? ` (${i.recipeName})` : ""}`)
        .join("\n");
      message += "\n";
    }

    try {
      await Share.share({
        message: message.trim(),
      });
    } catch (error) {
      console.error("Error sharing shopping list:", error);
    }
  }

  const renderItem = useCallback(
    ({ item, index }: { item: ShoppingListItem; index: number }) => (
      <MemoizedShoppingListRow
        grid={grid}
        columns={columns}
        reordering={reordering}
        first={index === 0}
        last={index === items.length - 1}
        canMoveDown={canEdit && index < items.length - 1}
        canMoveUp={canEdit && index > 0}
        canCheck={canCheck}
        canEdit={canEdit}
        canDelete={canDelete}
        deleteOnly={
          mode.kind === "pantry" && !permissions.edit && permissions.delete
        }
        editing={!grid && editingItemId === item.id}
        item={item}
        onMoveDown={handleMoveDown}
        onMoveUp={handleMoveUp}
        onRemove={handleRemoveItem}
        onStartEditing={handleStartEditing}
        onStopEditing={handleStopEditing}
        onToggle={handleToggleItem}
        onUpdate={handleUpdateItem}
      />
    ),
    [
      grid,
      columns,
      reordering,
      mode.kind,
      permissions.edit,
      permissions.delete,
      canCheck,
      canEdit,
      canDelete,
      editingItemId,
      items.length,
      handleMoveDown,
      handleMoveUp,
      handleRemoveItem,
      handleStartEditing,
      handleStopEditing,
      handleToggleItem,
      handleUpdateItem,
    ],
  );

  return (
    <PageSwipeGesture tab="shoppingList">
      <Screen
        scroll={false}
        contentWidth={760}
        contentStyle={styles.screenContent}
      >
        <View
          style={[
            styles.header,
            fontScale > 1.3 || width < 360
              ? { flexDirection: "column", alignItems: "stretch" }
              : undefined,
          ]}
        >
          <View style={styles.titleBlock}>
            <View style={styles.titleRow}>
              <AppText
                variant="title"
                style={styles.title}
                numberOfLines={fontScale > 1.3 ? undefined : 1}
                adjustsFontSizeToFit={fontScale <= 1.3}
              >
                {t("shoppingList.title")}
              </AppText>

            </View>
            {/* Where the list lives, and whether it is in sync; a tap changes it (also in Settings › Shopping). */}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t("shoppingModes.choose")}
              disabled={mutating}
              hitSlop={8}
              onPress={() => setShowModes(true)}
              style={styles.modeControl}
            >
              <ConnectionStatus
                neutral={mode.kind === "local" && !(sync.linked || sharedList.active)}
                connected={
                  mode.kind === "pantry"
                    ? Boolean(pantry?.fresh)
                    : sharedList.active
                      ? !sharedList.error
                      : mode.kind !== "local" || (Platform.OS === "ios" && sync.linked)
                }
                label={
                  mode.kind === "pantry"
                    ? `${t("shoppingModes.pantry")} · ${mode.selection.list.name} · ${t(pantry?.fresh ? "pantry.upToDate" : "pantry.cachedStatus")}`
                    : sharedList.active || (Platform.OS === "ios" && sync.linked)
                      ? `${t(`shoppingModes.${mode.kind}`)} · ${t("shoppingList.syncActiveInfo")}`
                      : t(`shoppingModes.${mode.kind}`)
                }
                loading={sync.syncing || pantry?.busy}
              />
            </Pressable>
          </View>
          <View style={styles.headerActions}>
            {mode.kind === "pantry" ? (
              <IconButton
                icon={RefreshCw}
                spinning={pantry?.busy}
                label={t("pantry.refresh")}
                disabled={switching || mutating || pantry?.busy}
                onPress={() => void handleRefresh()}
              />
            ) : null}
            {items.length ? (
              <View style={styles.headerActions}>
                <IconButton
                  disabled={!items.length}
                  icon={ShareIcon}
                  label={t("shoppingList.shareList")}
                  onPress={() => void handleShare()}
                  style={styles.headerIcon}
                />
                <IconButton
                  disabled={!items.length || !canDelete}
                  icon={Trash2}
                  label={t("common.delete")}
                  onPress={handleDeleteOptions}
                  tone="danger"
                  style={styles.headerIcon}
                />
              </View>
            ) : null}
          </View>
        </View>

        {sharedList.active && (sharedList.notificationStatus === "denied" || sharedList.notificationStatus === "unavailable") ? (
          <View style={styles.feedback}>
            <AppText accessibilityRole="alert" style={{ color: colors.danger }}>
              {t(sharedList.notificationStatus === "denied" ? "shoppingList.notificationsDenied" : "shoppingList.notificationsUnavailable")}
            </AppText>
          </View>
        ) : null}

        {mode.kind === "pantry" && pantry?.error ? (
          <View style={styles.feedback}>
            <AppText accessibilityRole="alert" style={{ color: colors.danger }}>
              {t(`pantry.errors.${pantry.error}`)}
            </AppText>
            <AppText muted variant="caption">
              {t("pantry.cachedBody")}
            </AppText>
          </View>
        ) : null}
        {mode.kind === "pantry" && !Object.values(permissions).some(Boolean) ? (
          <AppText muted variant="caption">
            {t("pantry.readOnly")}
          </AppText>
        ) : null}
        {pantry?.cacheWarning ? (
          <AppText muted variant="caption">
            {t("pantry.cacheWarning")}
          </AppText>
        ) : null}

        <View style={styles.addRow}>
          <TextField
            containerStyle={styles.addField}
            label={t("shoppingList.manualItemLabel")}
            hideLabel
            onChangeText={setNewItem}
            onSubmitEditing={() => void handleAddItem()}
            placeholder={t("shoppingList.manualItemLabel")}
            returnKeyType="done"
            value={newItem}
            editable={canAdd}
            autoCorrect={false}
            rightElement={
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t("shoppingList.addItem")}
                accessibilityState={{ disabled: !newItem.trim() || !canAdd }}
                disabled={!newItem.trim() || !canAdd}
                onPress={() => void handleAddItem()}
                style={({ pressed }) => [
                  styles.addButton,
                  { opacity: !newItem.trim() || !canAdd ? 0.35 : pressed ? 0.6 : 1 },
                ]}
              >
                <Plus size={22} color={colors.primaryStrong} />
              </Pressable>
            }
          />
        </View>

        {loading ? (
          <View style={styles.loading}>
            <ActivityIndicator color={colors.primary} />
          </View>
        ) : (
          <>
            <View style={styles.summaryRow}>
              <View style={styles.summaryCounts}>
                  <AppText
                    muted
                    variant="caption"
                    style={{ fontWeight: "600" }}
                  >
                    {t("shoppingList.remainingCount", {
                      count: remainingCount,
                    })}
                    {checkedCount > 0
                      ? ` • ${t("shoppingList.checkedCount", { count: checkedCount })}`
                      : ""}
                  </AppText>
                  {sharedList.active && sharedList.participantCount ? (
                    <View
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        gap: 4,
                        backgroundColor: colors.chip,
                        paddingHorizontal: spacing.xs,
                        paddingVertical: 2,
                        borderRadius: radius.sm,
                      }}
                    >
                      <Users
                        color={colors.primary}
                        size={13}
                        strokeWidth={2.5}
                      />
                      <AppText
                        variant="caption"
                        style={{ color: colors.primary, fontWeight: "600" }}
                      >
                        {t("shoppingList.participantCount", {
                          count: sharedList.participantCount,
                        })}
                      </AppText>
                    </View>
                  ) : null}
              </View>
            <View style={styles.viewToolbar}>
              <View style={[styles.viewSwitch, { backgroundColor: colors.backgroundElevated }]}>
                {(["list", "grid"] as const).map((next) => {
                  const Icon = next === "list" ? List : LayoutGrid;
                  return (
                    <Pressable
                      key={next}
                      accessibilityRole="button"
                      accessibilityLabel={t(next === "list" ? "shoppingList.listView" : "shoppingList.gridView")}
                      accessibilityState={{ selected: view === next }}
                      onPress={() => changeView(next)}
                      style={({ pressed }) => [styles.viewButton, { backgroundColor: view === next ? colors.primary : "transparent", opacity: pressed ? 0.7 : 1 }]}
                    >
                      <Icon size={20} color={view === next ? colors.textInverted : colors.text} />
                    </Pressable>
                  );
                })}
              </View>
              {items.length > 1 && canEdit ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t(reordering ? "shoppingList.doneReordering" : "shoppingList.reorderItems")}
                  accessibilityState={{ selected: reordering }}
                  onPress={() => { setEditingItemId(null); setReordering((value) => !value); }}
                  style={styles.reorderButton}
                >
                  {reordering ? <Check size={20} color={colors.primary} /> : <ArrowUpDown size={20} color={colors.primary} />}
                </Pressable>
              ) : null}
            </View>
            </View>
            <View style={{ flex: 1 }}>
              <FlatList
                key={columns}
                numColumns={columns}
                columnWrapperStyle={grid ? styles.gridColumns : undefined}
                ref={listRef}
                data={items}
                keyExtractor={(item) => item.id}
                contentContainerStyle={[
                  styles.listContent,
                  {
                    paddingBottom: navigationContentInset,
                  },
                ]}
                initialNumToRender={15}
                maxToRenderPerBatch={15}
                windowSize={7}
                keyboardShouldPersistTaps="handled"
                removeClippedSubviews={true}
                ListEmptyComponent={
                  <EmptyState
                    icon={ShoppingCart}
                    title={t("shoppingList.emptyTitle")}
                    body={t("shoppingList.emptyBody")}
                  />
                }
                renderItem={renderItem}
                showsVerticalScrollIndicator={false}
                refreshControl={
                  sync.linked || mode.kind === "pantry" ? (
                    <RefreshControl
                      refreshing={refreshing}
                      onRefresh={() => void handleRefresh()}
                      tintColor={colors.primary}
                    />
                  ) : undefined
                }
              />
            </View>
          </>
        )}

        {grid && items.some((item) => item.id === editingItemId) && mode.kind !== "pantry" ? (
          <AppSheet visible title={t("shoppingList.editItem")} onClose={handleStopEditing} compact>
            {items.filter((item) => item.id === editingItemId).map((item) => (
              <MemoizedShoppingListRow
                key={item.id} item={item} editing grid={false} reordering={false} first last
                canCheck={canCheck} canEdit={canEdit} canDelete={canDelete} deleteOnly={false}
                canMoveUp={false} canMoveDown={false}
                onMoveUp={handleMoveUp} onMoveDown={handleMoveDown}
                onRemove={async (id) => { await handleRemoveItem(id); handleStopEditing(); }}
                onStartEditing={handleStartEditing} onStopEditing={handleStopEditing}
                onToggle={handleToggleItem} onUpdate={handleUpdateItem}
              />
            ))}
          </AppSheet>
        ) : null}

        <ShoppingListActionsModal
          visible={showActionsMenu}
          onClose={() => setShowActionsMenu(false)}
          checkedCount={checkedCount}
          onClearChecked={() => {
            void perform(clearChecked);
          }}
          onClearAll={() => {
            void perform(clearAll);
          }}
          onStoreChecked={() => setStoring(items.filter((item) => item.checked))}
        />
        {storing ? (
          <StockArrivalSheet
            items={storing}
            onClose={() => setStoring(null)}
            onStored={(ids, result) => {
              setStoring(null);
              Alert.alert(
                t("kitchen.storedTitle"),
                t("kitchen.storedBody", result),
                [
                  { text: t("kitchen.keepInList"), style: "cancel" },
                  {
                    text: t("kitchen.removeFromList"),
                    onPress: () => {
                      void perform(async () => {
                        for (const id of ids) await removeItem(id);
                      });
                    },
                  },
                ],
              );
            }}
          />
        ) : null}
        <ShoppingModeModal
          visible={showModes}
          onClose={() => setShowModes(false)}
        />
        {pantryEditing && mode.kind === "pantry" ? (
          <PantryItemEditorModal
            key={`${backendKey}-${pantryEditing.id}`}
            item={pantryEditing}
            onClose={() => setPantryEditing(null)}
          />
        ) : null}
      </Screen>
    </PageSwipeGesture>
  );
}

function ShoppingListRow({
  grid,
  columns = 1,
  reordering,
  first,
  last,
  canCheck,
  canEdit,
  canDelete,
  deleteOnly,
  canMoveDown,
  canMoveUp,
  editing,
  item,
  onMoveDown,
  onMoveUp,
  onRemove,
  onStartEditing,
  onStopEditing,
  onToggle,
  onUpdate,
}: {
  grid: boolean;
  columns?: number;
  reordering: boolean;
  first: boolean;
  last: boolean;
  canCheck: boolean;
  canEdit: boolean;
  canDelete: boolean;
  deleteOnly: boolean;
  canMoveDown: boolean;
  canMoveUp: boolean;
  editing: boolean;
  item: ShoppingListItem;
  onMoveDown: (id: string) => void;
  onMoveUp: (id: string) => void;
  onRemove: (id: string) => Promise<void> | void;
  onStartEditing: (id: string) => void;
  onStopEditing: () => void;
  onToggle: (id: string) => Promise<void> | void;
  onUpdate: (id: string, label: string) => Promise<void> | void;
}) {
  const { t } = useTranslation();
  const { colors } = useAppTheme();
  const [draftLabel, setDraftLabel] = useState(item.label);
  const inputRef = React.useRef<TextInput>(null);

  React.useEffect(() => {
    setDraftLabel(item.label);
  }, [item.label]);

  function commitLabel() {
    const label = draftLabel.trim();
    if (!label) {
      setDraftLabel(item.label);
      onStopEditing();
      return;
    }
    if (label !== item.label) {
      void onUpdate(item.id, label);
    }
    onStopEditing();
  }

  function deleteItem() {
    Alert.alert(
      t("pantry.deleteTitle"),
      t("pantry.deleteBody", { name: item.label }),
      [
        { text: t("common.cancel"), style: "cancel" },
        {
          text: t("common.delete"),
          style: "destructive",
          onPress: () => {
            void onRemove(item.id);
          },
        },
      ],
    );
  }
  function cancelEdit() {
    setDraftLabel(item.label);
    onStopEditing();
  }

  if (grid) return (
    <View style={[styles.gridTile, { maxWidth: columns === 3 ? "32%" : "49%", backgroundColor: colors.backgroundElevated, borderColor: colors.border }]}>
      <Pressable
        accessibilityRole="checkbox"
        accessibilityLabel={item.label}
        accessibilityHint={item.recipeName}
        accessibilityState={{ checked: item.checked, disabled: !canCheck }}
        disabled={!canCheck}
        onPress={() => { selectionFeedback(); void onToggle(item.id); }}
        style={({ pressed }) => [styles.gridToggle, { opacity: pressed ? 0.7 : 1 }]}
      >
        <View style={[styles.checkbox, { alignSelf: "flex-start", borderColor: item.checked ? colors.primary : colors.border, backgroundColor: item.checked ? colors.primary : "transparent" }]}>
          {item.checked ? <Check color={colors.textInverted} size={15} strokeWidth={3} /> : null}
        </View>
        <View accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <ShoppingItemIcon label={item.label} color={colors.primary} />
        </View>
        <AppText markdown variant="body" style={[styles.gridLabel, item.checked ? styles.checkedText : undefined]}>{item.label}</AppText>
        {item.recipeName ? <AppText markdown muted variant="caption" style={{ textAlign: "center" }}>{item.recipeName}</AppText> : null}
      </Pressable>
      {canEdit || deleteOnly ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t(deleteOnly ? "shoppingList.deleteItem" : "shoppingList.editItem") + `: ${item.label}`}
          disabled={deleteOnly ? !canDelete : !canEdit}
          onPress={() => deleteOnly ? deleteItem() : onStartEditing(item.id)}
          style={styles.gridEdit}
        >
          {deleteOnly ? <Trash2 size={18} color={colors.danger} /> : <MoreHorizontal size={20} color={colors.textMuted} />}
        </Pressable>
      ) : null}
    </View>
  );

  return (
    <View
      style={[
        styles.itemRow,
        first && styles.firstRow,
        last && styles.lastRow,
        editing && styles.editingRow,
        {
          backgroundColor: colors.backgroundElevated,
          borderColor: colors.border,
        },
      ]}
    >
      <Pressable
        accessibilityLabel={item.label}
        accessibilityRole="checkbox"
        accessibilityState={{
          checked: item.checked,
          disabled: editing || !canCheck,
        }}
        disabled={editing || !canCheck}
        onPress={() => {
          selectionFeedback();
          void onToggle(item.id);
        }}
        style={({ pressed }) => [
          styles.itemToggle,
          { opacity: editing ? 0.5 : pressed ? 0.72 : 1 },
        ]}
      >
        <View
          style={[
            styles.checkbox,
            {
              backgroundColor: item.checked ? colors.primary : "transparent",
              borderColor: item.checked ? colors.primary : colors.border,
            },
          ]}
        >
          {item.checked ? (
            <Check color={colors.textInverted} size={15} strokeWidth={3} />
          ) : null}
        </View>
      </Pressable>
      <View style={[styles.itemText, editing && { minWidth: 140 }]}>
        {editing ? (
          <TextInput
            accessibilityLabel={t("shoppingList.editItem")}
            autoFocus
            onChangeText={setDraftLabel}
            onSubmitEditing={commitLabel}
            placeholderTextColor={colors.textMuted}
            ref={inputRef}
            returnKeyType="done"
            selectionColor={colors.primary}
            style={[
              styles.itemInput,
              {
                backgroundColor: colors.input,
                borderColor: colors.border,
                color: colors.text,
              },
            ]}
            value={draftLabel}
            autoCorrect={false}
          />
        ) : (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t("shoppingList.editItem")}
            disabled={!canEdit}
            onPress={() => void onStartEditing(item.id)}
            style={({ pressed }) => [
              styles.itemLabelButton,
              { opacity: pressed ? 0.72 : 1 },
            ]}
          >
            <AppText
              markdown
              style={item.checked ? styles.checkedText : undefined}
              variant="body"
            >
              {item.label}
            </AppText>
          </Pressable>
        )}
        {item.recipeName ? (
          <AppText markdown muted variant="caption">
            {item.recipeName}
          </AppText>
        ) : null}
      </View>
      {editing ? (
        <View style={styles.editActions}>
          <IconButton
            icon={Check}
            label={t("common.save")}
            onPress={commitLabel}
            tone="primary"
            style={styles.itemAction}
          />
          <IconButton
            icon={X}
            label={t("common.cancel")}
            onPress={cancelEdit}
            style={styles.itemAction}
          />
          <IconButton
            disabled={!canDelete}
            icon={Trash2}
            label={t("shoppingList.deleteItem")}
            onPress={() => void onRemove(item.id)}
            tone="danger"
            style={styles.itemAction}
          />
        </View>
      ) : deleteOnly ? (
        <IconButton
          icon={Trash2}
          label={t("shoppingList.deleteItem")}
          disabled={!canDelete}
          tone="danger"
          onPress={deleteItem}
        />
      ) : reordering ? (
        <View style={styles.itemActions}>
          <View
            style={[
              styles.reorderActions,
              { backgroundColor: colors.input, borderColor: colors.border },
            ]}
          >
            <Pressable
              accessibilityLabel={t("shoppingList.moveItemUp")}
              accessibilityRole="button"
              accessibilityState={{ disabled: !canMoveUp }}
              disabled={!canMoveUp}
              onPress={() => onMoveUp(item.id)}
              style={({ pressed }) => [
                styles.reorderAction,
                { opacity: !canMoveUp ? 0.28 : pressed ? 0.62 : 1 },
              ]}
            >
              <ChevronUp color={colors.text} size={19} strokeWidth={2.5} />
            </Pressable>
            <View
              style={[
                styles.reorderDivider,
                { backgroundColor: colors.border },
              ]}
            />
            <Pressable
              accessibilityLabel={t("shoppingList.moveItemDown")}
              accessibilityRole="button"
              accessibilityState={{ disabled: !canMoveDown }}
              disabled={!canMoveDown}
              onPress={() => onMoveDown(item.id)}
              style={({ pressed }) => [
                styles.reorderAction,
                { opacity: !canMoveDown ? 0.28 : pressed ? 0.62 : 1 },
              ]}
            >
              <ChevronDown color={colors.text} size={19} strokeWidth={2.5} />
            </Pressable>
          </View>
        </View>
      ) : null}
    </View>
  );
}

const MemoizedShoppingListRow = React.memo(ShoppingListRow);

const styles = StyleSheet.create({
  summaryRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: spacing.xs, paddingHorizontal: spacing.md },
  summaryCounts: { flexShrink: 1, gap: spacing.xxs },
  viewToolbar: { flexDirection: "row", alignItems: "center", gap: spacing.xxs },
  viewSwitch: { flexDirection: "row", borderRadius: radius.pill, padding: 2 },
  viewButton: { width: 48, minHeight: 44, alignItems: "center", justifyContent: "center", borderRadius: radius.pill },
  reorderButton: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  gridColumns: { gap: spacing.xs, alignItems: "stretch" },
  gridTile: { flex: 1, minWidth: 0, borderRadius: radius.md, borderWidth: StyleSheet.hairlineWidth, marginBottom: spacing.xs },
  gridToggle: { flex: 1, minHeight: 144, padding: spacing.sm, alignItems: "center", gap: spacing.xs },
  gridEdit: { position: "absolute", right: 0, top: 0, width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  gridLabel: { textAlign: "center", fontSize: 15, lineHeight: 20 },
  firstRow: { borderTopLeftRadius: radius.md, borderTopRightRadius: radius.md },
  lastRow: { borderBottomLeftRadius: radius.md, borderBottomRightRadius: radius.md },
  editingRow: { flexWrap: "wrap" },
  modeControl: {
    alignSelf: "flex-start",
    maxWidth: "100%",
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  addButton: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  feedback: { gap: spacing.xs, paddingHorizontal: spacing.md },
  addField: {
    flex: 1,
    minWidth: 0,
  },
  addRow: {
    alignItems: "flex-start",
    flexDirection: "row",
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
  },
  checkedText: {
    opacity: 0.62,
    textDecorationLine: "line-through",
  },
  checkbox: {
    alignItems: "center",
    borderRadius: radius.sm,
    borderWidth: 1.4,
    height: 24,
    justifyContent: "center",
    width: 24,
  },
  header: {
    alignItems: "flex-start",
    flexDirection: "row",
    gap: spacing.sm,
    justifyContent: "space-between",
    paddingHorizontal: spacing.md,
  },
  headerActions: {
    flexDirection: "row",
    gap: spacing.xxs,
  },
  headerIcon: {
    height: 40,
    width: 40,
  },
  editActions: {
    width: "100%",
    justifyContent: "flex-end",
    flexDirection: "row",
    gap: spacing.xxs,
  },
  itemAction: {
    height: 36,
    width: 36,
  },
  itemActions: {
    flexDirection: "row",
    gap: spacing.xxs,
  },
  itemLabelButton: {
    justifyContent: "center",
    minHeight: 44,
  },
  itemInput: {
    borderRadius: radius.sm,
    borderWidth: StyleSheet.hairlineWidth,
    fontSize: 16,
    minHeight: 44,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  itemRow: {
    alignItems: "center",
    borderBottomWidth: StyleSheet.hairlineWidth,
    flexDirection: "row",
    gap: spacing.xs,
    minHeight: 56,
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
  },
  itemText: {
    flex: 1,
    gap: spacing.xxs,
    minWidth: 0,
  },
  itemToggle: {
    alignItems: "center",
    justifyContent: "center",
    minHeight: 44,
    minWidth: 44,
  },
  listContent: {
    paddingBottom: spacing.md,
    paddingHorizontal: spacing.md,
  },
  loading: {
    alignItems: "center",
    flex: 1,
    justifyContent: "center",
  },
  screenContent: {
    gap: spacing.sm,
    paddingBottom: 0,
    paddingHorizontal: 0,
    paddingTop: spacing.sm,
  },
  reorderAction: {
    alignItems: "center",
    height: 44,
    justifyContent: "center",
    width: 44,
  },
  reorderActions: {
    alignItems: "center",
    borderRadius: radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
    flexDirection: "row",
    overflow: "hidden",
  },
  reorderDivider: {
    height: 22,
    width: StyleSheet.hairlineWidth,
  },
  title: {
    fontSize: 28,
    lineHeight: 34,
  },
  titleBlock: {
    gap: 0,
    alignItems: "stretch",
    flex: 1,
    minWidth: 0,
  },
  titleRow: {
    flexWrap: "wrap",
    flexShrink: 1,
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.xs,
  },
});
