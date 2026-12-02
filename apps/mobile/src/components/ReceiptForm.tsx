import { formatMoney, type CreateExpenseBody, type Member } from "@tabby/core";
import { useMemo, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { buildReceiptExpense, type ReceiptFormState } from "../lib/receiptForm";
import { colors } from "../theme";
import { Button, Card, Chip, ErrorText, Field, GroupLabel, screen, TextButton } from "./ui";

const blankItem = (members: Member[]) => ({ name: "", amountText: "", memberIds: members.slice(0, 1).map((m) => m.id) });

export function ReceiptForm({
  members,
  currency,
  onSubmit,
}: {
  members: Member[];
  currency: string;
  onSubmit: (body: CreateExpenseBody) => void | Promise<void>;
}) {
  const [form, setForm] = useState<ReceiptFormState>(() => ({
    description: "",
    paidBy: members[0]?.id ?? "",
    items: [blankItem(members)],
    taxText: "",
    tipText: "",
  }));
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const set = (patch: Partial<ReceiptFormState>) => {
    setError(null);
    setForm((f) => ({ ...f, ...patch }));
  };
  const setItem = (index: number, patch: Partial<ReceiptFormState["items"][number]>) =>
    set({ items: form.items.map((it, i) => (i === index ? { ...it, ...patch } : it)) });
  const nameOf = (id: string) => members.find((m) => m.id === id)?.name ?? "Someone";
  const preview = useMemo(() => buildReceiptExpense(form, currency, "preview"), [form, currency]);

  const submit = async () => {
    const result = buildReceiptExpense(form, currency);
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
      <Field label="Where was it?" value={form.description} onChangeText={(description) => set({ description })} placeholder="Dinner at the noodle place" />

      <GroupLabel text="Paid by" />
      <View style={screen.chipRow}>
        {members.map((m) => (
          <Chip key={m.id} label={m.name} selected={form.paidBy === m.id} onPress={() => set({ paidBy: m.id })} />
        ))}
      </View>

      <GroupLabel text="Items" />
      <Text style={styles.help}>For each item, tap the names of everyone who shared it. Tax and tip are split in proportion to what each person had.</Text>
      {form.items.map((item, index) => (
        <Card key={index}>
          <Field label={`Item ${index + 1} name`} value={item.name} onChangeText={(name) => setItem(index, { name })} placeholder="Noodles" />
          <Field
            label={`Item ${index + 1} price`}
            value={item.amountText}
            onChangeText={(amountText) => setItem(index, { amountText })}
            keyboardType="decimal-pad"
            placeholder="0.00"
          />
          <Text style={styles.sharedBy}>Shared by</Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
            {members.map((m) => {
              const on = item.memberIds.includes(m.id);
              return (
                <Chip
                  key={m.id}
                  label={m.name}
                  selected={on}
                  onPress={() => setItem(index, { memberIds: on ? item.memberIds.filter((id) => id !== m.id) : [...item.memberIds, m.id] })}
                />
              );
            })}
          </View>
          {form.items.length > 1 ? (
            <View style={{ alignItems: "flex-start" }}>
              <TextButton label={`Remove item ${index + 1}`} color={colors.owes} onPress={() => set({ items: form.items.filter((_, i) => i !== index) })} />
            </View>
          ) : null}
        </Card>
      ))}
      <Button kind="secondary" label="Add another item" onPress={() => set({ items: [...form.items, blankItem(members)] })} />

      <View style={{ height: 12 }} />
      <Field label={`Tax (${currency})`} value={form.taxText} onChangeText={(taxText) => set({ taxText })} keyboardType="decimal-pad" placeholder="0.00" />
      <Field label={`Tip (${currency})`} value={form.tipText} onChangeText={(tipText) => set({ tipText })} keyboardType="decimal-pad" placeholder="0.00" />

      {preview.ok ? (
        <Card>
          <View style={screen.row}>
            <Text style={styles.totalLabel}>Receipt total</Text>
            <Text style={styles.totalLabel}>{formatMoney(preview.split.total, currency)}</Text>
          </View>
          {preview.split.people.map((p) => (
            <View key={p.memberId} style={styles.personRow}>
              <View style={screen.row}>
                <Text style={styles.personName}>{nameOf(p.memberId)}</Text>
                <Text style={styles.personName}>{formatMoney(p.total, currency)}</Text>
              </View>
              <Text style={styles.breakdown}>
                items {formatMoney(p.items, currency)}, tax {formatMoney(p.tax, currency)}, tip {formatMoney(p.tip, currency)}
              </Text>
            </View>
          ))}
        </Card>
      ) : null}

      <ErrorText text={error} />
      <Button label={saving ? "Saving..." : "Save receipt"} onPress={() => void submit()} disabled={saving} />
    </View>
  );
}

const styles = StyleSheet.create({
  help: { color: colors.muted, fontSize: 13, marginBottom: 10 },
  sharedBy: { color: colors.muted, fontSize: 13, marginBottom: 6 },
  totalLabel: { fontWeight: "700", fontSize: 16, color: colors.text },
  personRow: { borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.line, paddingTop: 8, marginTop: 8 },
  personName: { fontWeight: "600", color: colors.text },
  breakdown: { color: colors.muted, fontSize: 13, marginTop: 2 },
});
