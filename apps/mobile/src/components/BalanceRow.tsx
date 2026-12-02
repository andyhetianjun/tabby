import { formatMoney } from "@tabby/core";
import { StyleSheet, Text, View } from "react-native";
import { colors } from "../theme";

export function BalanceRow({ name, amount, currency, last }: { name: string; amount: number; currency: string; last?: boolean }) {
  const settled = amount === 0;
  const text = settled ? "settled up" : amount > 0 ? `is owed ${formatMoney(amount, currency)}` : `owes ${formatMoney(-amount, currency)}`;
  const color = settled ? colors.muted : amount > 0 ? colors.owed : colors.owes;
  return (
    <View style={[styles.row, last && { borderBottomWidth: 0 }]}>
      <View style={[styles.dot, { backgroundColor: color }]} />
      <Text style={styles.name} numberOfLines={1}>
        {name}
      </Text>
      <Text style={[styles.amount, { color }]}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 44,
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: colors.line,
  },
  dot: { width: 8, height: 8, borderRadius: 4, marginRight: 10 },
  name: { flex: 1, fontWeight: "600", color: colors.text, fontSize: 15 },
  amount: { fontWeight: "600", fontSize: 15, marginLeft: 8 },
});
