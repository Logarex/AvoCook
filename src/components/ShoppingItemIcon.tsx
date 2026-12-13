import { Apple, Banana, Beef, Carrot, Coffee, Egg, Fish, Leaf, Milk, ShoppingBasket, Wheat } from "lucide-react-native";

// Decorative only: keep the original label and quantities untouched. Unknown
// products use a basket rather than requiring a catalogue or an online lookup.
const icons = [
  [/(?:pomme|apple|apfel|manzana|mela|æble)/, Apple],
  [/(?:banan|platan)/, Banana],
  [/(?:lait|milk|milch|leche|latte|mælk|creme|cream|sahne|nata|panna|fløde|yaourt|yog[uh]urt)/, Milk],
  [/(?:oeuf|œuf|eggs?|eier|huevo|uova|æg)/, Egg],
  [/(?:pain|bread|brot|pane|pasta|pates|farine|flour|mehl|harina|farina|mel|pan)/, Wheat],
  [/(?:cafe|coffee|kaffee|caffe|kaffe)/, Coffee],
  [/(?:poisson|fish|fisch|pescado|pesce|fisk|saumon|salmon|lachs|salmone)/, Fish],
  [/(?:boeuf|bœuf|beef|rind|ternera|manzo|okse|poulet|chicken|hahn|pollo|kylling)/, Beef],
  [/(?:carotte|carrot|karotte|zanahoria|carota|gulerod)/, Carrot],
  [/(?:poivron|pepper|paprika|pimiento|peperon|tomat|pomodor|courgette|zucchin|potimarron|pumpkin|kurbis|calabaza|zucca|græskar|salad|laitue|lettuce)/, Leaf],
] as const;

export function ShoppingItemIcon({ label, color }: { label: string; color: string }) {
  const normalized = label.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const Icon = icons.find(([pattern]) => pattern.test(normalized))?.[1] ?? ShoppingBasket;
  return <Icon size={32} color={color} strokeWidth={1.6} />;
}
