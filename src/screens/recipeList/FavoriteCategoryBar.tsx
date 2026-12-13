import { ScrollView } from "react-native";
import { CategoryChip } from "./CategoryChip";
import type { CategoryOption } from "./CategoryPickerModal";
import { styles } from "./recipeListStyles";

export function FavoriteCategoryBar({ options, favorites, selected, onSelect }: {
  options: CategoryOption[]; favorites: string[]; selected: string | null; onSelect: (id: string | null) => void;
}) {
  if (!favorites.some((id) => options.some((option) => option.id === id))) return null;
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }} contentContainerStyle={styles.categoryList}>
      {options.filter((option) => option.id === null || favorites.includes(option.id ?? "")).map((option) => (
        <CategoryChip key={option.id ?? "all"} count={option.count} label={option.label} favorite={option.id !== null}
          selected={selected === option.id} onPress={() => onSelect(option.id)} />
      ))}
    </ScrollView>
  );
}
