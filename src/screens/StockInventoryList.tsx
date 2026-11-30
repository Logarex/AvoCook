import React, { useMemo, useState } from "react";
import { Alert, Pressable, StyleSheet, View } from "react-native";
import { AlertTriangle, Archive, Check, ChevronDown, Lock, PackageCheck, Pencil, Refrigerator, ShoppingCart, Snowflake, Trash2, Utensils } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { AppText } from "../components/AppText";
import { PrimaryButton } from "../components/PrimaryButton";
import { TextField } from "../components/TextField";
import { shiftDate, type StockItem } from "../features/kitchen/kitchen";
import { stockGroups, type StockFilter } from "../features/kitchen/stockInventory";
import { useAppTheme } from "../theme/ThemeProvider";
import { StockProductScores } from "./StockProductScores";
import { DisclosureSection } from "../components/DisclosureSection";
import { StorageTiles } from "../components/StorageTiles";
import { IconButton } from "../components/IconButton";
import type { OutOfStockItem } from "../features/pantry/inventorySync";
import { useBottomSearch } from "../features/search/BottomSearch";
const locationIcons = { fridge: Refrigerator, cupboard: Archive, freezer: Snowflake };

export function StockInventoryList({ items, today, busy, onEdit, onUse, onIdeas, onLocationChange, readOnly = false, isReadOnly, out = [], onRestock, onBuy, onDeleteOut }: {
  readOnly?: boolean;
  /** Items Pantry does not let this account change. */
  isReadOnly?: (item: StockItem) => boolean;
  /** Pantry products used up by the household, kept apart from what is at home. */
  out?: OutOfStockItem[];
  onRestock?: (item: OutOfStockItem) => void;
  onBuy?: (item: OutOfStockItem) => void;
  onDeleteOut?: (item: OutOfStockItem) => void;
  items: StockItem[];
  today: string;
  busy: boolean;
  onLocationChange: (location: StockItem["location"]) => void;
  onEdit: (item: StockItem) => void;
  onUse: (item: StockItem) => void;
  onIdeas: (item: StockItem) => void;
}) {
  const { t, i18n } = useTranslation();
  const { colors } = useAppTheme();
  const [filter, setFilter] = useState<StockFilter>("all");
  const [query, setQuery] = useState("");
  const searchAtBottom = useBottomSearch({
    placeholder: t("common.search"),
    value: query,
    onChangeText: (value) => {
      setQuery(value);
      setLimit(20);
      setExpanded(null);
    },
  });
  const [limit, setLimit] = useState(20);
  const soonLimit = shiftDate(today, 3);
  const counts = useMemo(() => {
    const result = { fridge: 0, cupboard: 0, freezer: 0, soon: 0 };
    const soonBy = { fridge: 0, cupboard: 0, freezer: 0 };
    for (const item of items) {
      result[item.location]++;
      if (item.expires && item.expires <= soonLimit) {
        result.soon++;
        soonBy[item.location]++;
      }
    }
    return { ...result, soonBy };
  }, [items, soonLimit]);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [soonOnly, setSoonOnly] = useState(false);
  const groups = useMemo(
    () => stockGroups(soonOnly ? items.filter((item) => !!item.expires && item.expires <= soonLimit) : items, query, filter, i18n.language),
    [items, query, filter, i18n.language, soonOnly, soonLimit],
  );
  const outSection = out.length ? (
    <DisclosureSection title={`${t("inventorySync.outTitle")} · ${out.length}`}>
      <AppText muted variant="caption">{t("inventorySync.outBody")}</AppText>
      <View style={[styles.list, { backgroundColor: colors.backgroundElevated, borderColor: colors.border }]}>
        {out.map((item, index) => (
          <View key={item.itemId} style={[styles.outRow, index ? { borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.border } : null]}>
            <View style={styles.productCopy}>
              <AppText variant="label">{item.name}</AppText>
              <AppText muted variant="caption">{t(`kitchen.${item.location}`)}</AppText>
            </View>
            {!readOnly && <View style={styles.outActions}>
              {onBuy && <IconButton icon={ShoppingCart} label={t("inventorySync.buy", { name: item.name })} disabled={busy} onPress={() => onBuy(item)} />}
              {onRestock && <IconButton icon={PackageCheck} label={t("inventorySync.restock", { name: item.name })} disabled={busy} onPress={() => onRestock(item)} />}
              {onDeleteOut && <IconButton icon={Trash2} tone="danger" label={t("inventorySync.deleteOut", { name: item.name })} disabled={busy}
                onPress={() => Alert.alert(item.name, t("inventorySync.deleteOutConfirm"), [{ text: t("common.cancel"), style: "cancel" }, { text: t("kitchen.remove"), style: "destructive", onPress: () => onDeleteOut(item) }])} />}
            </View>}
          </View>
        ))}
      </View>
    </DisclosureSection>
  ) : null;
  if (!items.length) return <View style={styles.content}><AppText muted>{t("kitchen.emptyStock")}</AppText>{outSection}</View>;
  return (
    <View style={styles.content}>
      <StorageTiles
        counts={counts}
        soon={counts.soonBy}
        selected={filter}
        onSelect={(location) => { setFilter(location); setLimit(20); setExpanded(null); if (location !== "all") onLocationChange(location); }}
      />
      {(counts.soon > 0 || soonOnly) && (
        // A soft strip under the places: how much needs eating soon, and a tap to see only that.
        <Pressable accessibilityRole="switch" accessibilityState={{ checked: soonOnly }} accessibilityLabel={`${t("storesSettings.soonCount", { count: counts.soon })}`}
          onPress={() => { setSoonOnly((value) => !value); setLimit(20); setExpanded(null); }}
          style={({ pressed }) => [styles.soonStrip, { backgroundColor: `${colors.warning}1F`, opacity: pressed ? 0.75 : 1 }]}>
          <AlertTriangle size={16} color={colors.warning} />
          <AppText variant="label" style={[styles.flex, { color: colors.text }]} numberOfLines={1}>{t("storesSettings.soonCount", { count: counts.soon })}</AppText>
          <AppText variant="label" style={{ color: colors.warning }}>{soonOnly ? t("storesSettings.showAll") : t("storesSettings.show")}</AppText>
        </Pressable>
      )}
      {!searchAtBottom && (items.length > 5 || query) && <TextField hideLabel label={t("common.search")} placeholder={t("common.search")} value={query} onChangeText={(value) => { setQuery(value); setLimit(20); setExpanded(null); }} />}
      {!groups.length && <AppText muted accessibilityLiveRegion="polite">{t("kitchen.noFoodFound")}</AppText>}
      {groups.map((group) => {
        const Icon = locationIcons[group.location];
        return (
          <View key={group.location} style={styles.group}>
            <View style={styles.groupHeading}>
              <Icon size={19} color={colors.primaryStrong} />
              <AppText variant="label" style={styles.flex}>{t(`kitchen.${group.location}`)}</AppText>
              <AppText muted variant="caption">{group.items.length}</AppText>
            </View>
            <View style={[styles.list, { backgroundColor: colors.backgroundElevated, borderColor: colors.border }]}>
              {group.items.slice(0, limit).map((item, index) => {
                const open = expanded === item.id;
                const expired = !!item.expires && item.expires < today;
                const soon = !!item.expires && !expired && item.expires <= shiftDate(today, 3);
                const dateColor = expired ? colors.danger : soon ? colors.warning : colors.textMuted;
                const date = item.expires ? new Date(`${item.expires}T12:00:00`).toLocaleDateString(i18n.language, { day: "numeric", month: "short", ...(item.expires.slice(0, 4) !== today.slice(0, 4) ? { year: "numeric" as const } : {}) }) : t("kitchen.noExpiry");
                const status = expired ? `${t("kitchen.expiredShort")} · ${date}` : soon ? `${t("kitchen.soonShort")} · ${date}` : date;
                const locked = readOnly || Boolean(isReadOnly?.(item));
                const amount = item.pantry?.level ? t(`inventorySync.level_${item.pantry.level}`) : item.quantity;
                const low = Boolean(item.pantry?.low) && item.pantry?.level !== "low";
                return (
                  <View key={item.id} style={index ? { borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.border } : undefined}>
                    <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} accessibilityLabel={[item.name, amount, low ? t("inventorySync.low") : "", status, locked && !readOnly ? t("inventorySync.readOnly") : ""].filter(Boolean).join(", ")}
                      onPress={() => setExpanded(open ? null : item.id)}
                      style={({ pressed }) => [styles.product, { opacity: pressed ? 0.65 : 1 }]}>
                      <View style={styles.productCopy}>
                        <View style={styles.nameRow}>
                          <AppText variant="label" style={styles.flexShrink}>{item.name}</AppText>
                          {locked && !readOnly && <Lock size={14} color={colors.textMuted} />}
                        </View>
                        {/* Amount and date on one line keep the list short. */}
                        <AppText variant="caption" numberOfLines={1}>
                          {(!!amount || low) && <AppText muted variant="caption" style={item.pantry?.level === "low" || low ? { color: colors.warning } : undefined}>{`${[amount, low ? t("inventorySync.low") : ""].filter(Boolean).join(" · ")} · `}</AppText>}
                          <AppText variant="caption" style={{ color: dateColor }}>{status}</AppText>
                        </AppText>
                      </View>
                      <ChevronDown size={18} color={colors.textMuted} style={open ? { transform: [{ rotate: "180deg" }] } : undefined} />
                    </Pressable>
                    {open && <View style={styles.details}>
                      {expired && <AppText muted variant="caption">{t("kitchen.datePassed")}</AppText>}
                      <StockProductScores item={item} />
                      {locked && !readOnly && <AppText muted variant="caption">{t("inventorySync.readOnlyHelp")}</AppText>}
                      {!locked && <View style={styles.actions}>
                        <View style={styles.actionRow}>{!expired && <PrimaryButton fillAvailableSpace numberOfLines={0} style={styles.actionButton} icon={Utensils} variant="ghost" label={t("kitchen.findUse")} onPress={() => onIdeas(item)} />}
                        <PrimaryButton fillAvailableSpace numberOfLines={0} style={styles.actionButton} icon={Pencil} variant="ghost" label={t("kitchen.edit")} onPress={() => onEdit(item)} /></View>
                        <PrimaryButton fillAvailableSpace numberOfLines={0} icon={Check} variant="ghost" disabled={busy} label={t(expired ? "kitchen.remove" : "kitchen.usedUp")} onPress={() => Alert.alert(item.name, t("kitchen.useStockConfirm"), [{ text: t("common.cancel"), style: "cancel" }, { text: t(expired ? "kitchen.remove" : "kitchen.usedUp"), onPress: () => onUse(item) }])} />
                      </View>}
                    </View>}
                  </View>
                );
              })}
            </View>
            {group.items.length > limit && <PrimaryButton compact variant="ghost" label={t("kitchen.moreFood")} onPress={() => setLimit((value) => value + 20)} />}
          </View>
        );
      })}
      {outSection}
    </View>
  );
}
const styles = StyleSheet.create({
  content: { gap: 20 }, filters: { flexDirection: "row", gap: 8 },
  soonStrip: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: 48, paddingHorizontal: 14, borderRadius: 14 },
  filter: { flexDirection: "row", alignItems: "center", gap: 8, minHeight: 44, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 22, borderWidth: StyleSheet.hairlineWidth },
  group: { gap: 10 }, groupHeading: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 4 }, flex: { flex: 1 },
  list: { borderRadius: 16, borderWidth: StyleSheet.hairlineWidth, overflow: "hidden" },
  product: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 12, paddingHorizontal: 16, minHeight: 60 }, productCopy: { flex: 1, minWidth: 0, gap: 2 },
  nameRow: { flexDirection: "row", alignItems: "center", gap: 6 }, flexShrink: { flexShrink: 1 },
  outRow: { flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 8, paddingLeft: 16, paddingRight: 4, minHeight: 60 },
  outActions: { flexDirection: "row", alignItems: "center" },
  details: { paddingHorizontal: 12, paddingBottom: 12, gap: 8 }, actions: { gap: 10 }, actionRow: { flexDirection: "row", gap: 10 }, actionButton: { flex: 1, minWidth: 0 },
});
