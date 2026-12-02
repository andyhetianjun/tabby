import { formatMoney, parseAmount, type CreateExpenseBody, type Member } from "@tabby/core";
import { useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { buildExpenseBody, type ExpenseFormState, type SplitType } from "../lib/expenseForm";
import { colors, TAP } from "../theme";
import { Button, Chip, ErrorText, Field, GroupLabel, screen, SmallInput } from "./ui";

const SPLIT_LABELS: Record<SplitType, string> = {
  equal: "Equally",
  exact: "Exact amounts",
  shares: "Shares",
  percent: "Percent",
};

const SPLIT_HELP: Record<SplitType, string> = {
  equal: "Everyone ticked pays the same. If it does not divide evenly, the first people in the list pay one extra cent.",
  exact: "Type what each person owes. Together they must match the total.",
  shares: "Type a whole number for each person. 2 shares pays twice as much as 1. Blank counts as 1.",
  percent: "Type a percentage for each person. Together they must make 100.",
};

const VALUE_HINT: Partial<Record<SplitType, string>> = {
  exact: "amount",
  shares: "shares",
  percent: "%",
};

/** A running check under the split, so people can see how far off they are before saving. */
function progressNote(form: ExpenseFormState, currency: string): { text: string; done: boolean } | null {
  const ids = Object.keys(form.included).filter((id) => form.included[id]);
  if (form.splitType === "exact") {
    const total = parseAmount(form.amountText, currency);
    if (total === null || total <= 0) return null;
    let sum = 0;
    for (const id of ids) {
      const cents = parseAmount(form.values[id] || "0", currency);
      if (cents === null) return null;
      sum += cents;
    }
    const left = total - sum;
    if (left === 0) return { text: `All ${formatMoney(total, currency)} is assigned.`, done: true };
    return left > 0
      ? { text: `${formatMoney(left, currency)} left to assign.`, done: false }
      : { text: `${formatMoney(-left, currency)} too much assigned.`, done: false };
  }
  if (form.splitType === "percent") {
    let sum = 0;
    for (const id of ids) {
      const n = Number(form.values[id] || "0");
      if (!Number.isFinite(n)) return null;
      sum += n;
    }
    const rounded = Math.round(sum * 100) / 100;
    return { text: `${rounded}% of 100% so far.`, done: rounded === 100 };
  }
  return null;
}

export function ExpenseForm({
  members,
  currency,
  defaultPayer,
  onSubmit,
}: {
  members: Member[];
  currency: string;
  defaultPayer?: string;
  onSubmit: (body: CreateExpenseBody) => void | Promise<void>;
}) {
  const [form, setForm] = useState<ExpenseFormState>(() => ({
    description: "",
    amountText: "",
    paidBy: defaultPayer ?? members[0]?.id ?? "",
    splitType: "equal",
    included: Object.fromEntries(members.map((m) => [m.id, true])),
    values: {},
  }));
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const set = (patch: Partial<ExpenseFormState>) => {
    setError(null);
    setForm((f) => ({ ...f, ...patch }));
  };
  const preview = useMemo(() => buildExpenseBody(form, currency, "preview"), [form, currency]);
  const progress = useMemo(() => progressNote(form, currency), [form, currency]);
  const shareOf = (id: string) =>
    preview.ok ? preview.shares.find((s) => s.memberId === id)?.amount : undefined;

  const submit = async () => {
    const result = buildExpenseBody(form, currency);
    if (!result.ok) return setError(result.error);
    setError(null);
    setSaving(true);
    try {
      await onSubmit(result.body);
    } finally {
      setSaving(false);
    }
  };

  return (
    <View>
      <Field
        label="What was it for?"
        value={form.description}
        onChangeText={(description) => set({ description })}
        placeholder="Groceries"
        returnKeyType="next"
      />
      <Field
        label={`Amount (${currency})`}
        value={form.amountText}
        onChangeText={(amountText) => set({ amountText })}
        keyboardType="decimal-pad"
        placeholder="0.00"
      />

      <GroupLabel text="Paid by" />
      <View style={screen.chipRow}>
        {members.map((m) => (
          <Chip key={m.id} label={m.name} selected={form.paidBy === m.id} onPress={() => set({ paidBy: m.id })} />
        ))}
      </View>

      <GroupLabel text="How to split" />
      <View style={[screen.chipRow, { marginBottom: 2 }]}>
        {(Object.keys(SPLIT_LABELS) as SplitType[]).map((type) => (
          <Chip key={type} label={SPLIT_LABELS[type]} selected={form.splitType === type} onPress={() => set({ splitType: type })} />
        ))}
      </View>
      <Text style={styles.help}>{SPLIT_HELP[form.splitType]}</Text>

      <View style={styles.listHeader}>
        <GroupLabel text="Split between" />
        <Text style={styles.headerNote}>Tap a name to leave them out</Text>
      </View>
      <View style={styles.list}>
        {members.map((m, index) => {
          const on = form.included[m.id] ?? false;
          const share = on ? shareOf(m.id) : undefined;
          return (
            <View key={m.id} style={[styles.personRow, index > 0 && styles.personRowBorder]}>
              <Pressable
                accessibilityRole="checkbox"
                accessibilityState={{ checked: on }}
                accessibilityLabel={m.name}
                onPress={() => set({ included: { ...form.included, [m.id]: !on } })}
                style={({ pressed }) => [styles.personToggle, pressed && { opacity: 0.7 }]}
              >
                <View style={[styles.box, on && styles.boxOn]}>{on ? <Text style={styles.tick}>✓</Text> : null}</View>
                <Text numberOfLines={1} style={[styles.personName, !on && { color: colors.muted }]}>
                  {m.name}
                </Text>
              </Pressable>
              {on && form.splitType !== "equal" ? (
                <SmallInput
                  accessibilityLabel={`${m.name} ${VALUE_HINT[form.splitType]}`}
                  value={form.values[m.id] ?? ""}
                  onChangeText={(text) => set({ values: { ...form.values, [m.id]: text } })}
                  placeholder={form.splitType === "shares" ? "1" : VALUE_HINT[form.splitType]}
                  keyboardType="decimal-pad"
                  style={{ marginLeft: 8 }}
                />
              ) : null}
              <View style={styles.shareCol}>
                {share !== undefined ? <Text style={styles.share}>{formatMoney(share, currency)}</Text> : null}
                {!on ? <Text style={styles.out}>not in it</Text> : null}
              </View>
            </View>
          );
        })}
      </View>
      {progress ? (
        <Text style={[styles.progress, { color: progress.done ? colors.owed : colors.muted }]}>{progress.text}</Text>
      ) : null}

      <View style={{ height: 8 }} />
      <ErrorText text={error} />
      <Button label={saving ? "Saving..." : "Save expense"} onPress={() => void submit()} disabled={saving} />
    </View>
  );
}

const styles = StyleSheet.create({
  help: { color: colors.muted, fontSize: 13, marginBottom: 16 },
  listHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "baseline" },
  headerNote: { color: colors.muted, fontSize: 13 },
  list: { backgroundColor: colors.card, borderRadius: 14, borderWidth: 1, borderColor: colors.line, paddingHorizontal: 12 },
  personRow: { flexDirection: "row", alignItems: "center", minHeight: 52 },
  personRowBorder: { borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.line },
  personToggle: { flex: 1, flexDirection: "row", alignItems: "center", minHeight: TAP, paddingVertical: 4 },
  box: { width: 22, height: 22, borderRadius: 6, borderWidth: 2, borderColor: colors.line, alignItems: "center", justifyContent: "center", marginRight: 10 },
  boxOn: { backgroundColor: colors.accent, borderColor: colors.accent },
  tick: { color: colors.accentText, fontSize: 13, fontWeight: "700", lineHeight: 16 },
  personName: { flexShrink: 1, fontSize: 16, color: colors.text },
  shareCol: { width: 76, alignItems: "flex-end" },
  share: { fontWeight: "600", color: colors.text },
  out: { color: colors.muted, fontSize: 13 },
  progress: { marginTop: 8, fontWeight: "600" },
});
