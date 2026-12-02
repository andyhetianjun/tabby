import { formatMoney, type Expense } from "@tabby/core";
import { Stack, useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from "react-native";
import { BalanceRow } from "../../../src/components/BalanceRow";
import { Banner, Button, Card, ErrorText, Field, screen, TextButton } from "../../../src/components/ui";
import { flushOutbox, readOutbox } from "../../../src/lib/outbox";
import { deviceStorage } from "../../../src/lib/storage";
import { useClient, useSession } from "../../../src/session";
import { colors } from "../../../src/theme";
import { useRemote } from "../../../src/useRemote";

const SPLIT_WORDS: Record<Expense["splitType"], string> = {
  equal: "split equally",
  exact: "exact amounts",
  shares: "by shares",
  percent: "by percent",
};

const shortDate = (iso: string) => new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric" });

export default function GroupDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const client = useClient();
  const { session } = useSession();
  const router = useRouter();
  const [pending, setPending] = useState(0);
  const [newMember, setNewMember] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);

  const load = useCallback(async () => {
    // Send anything saved while offline first, then fetch fresh numbers.
    await flushOutbox(deviceStorage, client).catch(() => undefined);
    const [group, expenses, balances] = await Promise.all([
      client.getGroup(id),
      client.listExpenses(id),
      client.getBalances(id),
    ]);
    return { group, expenses, balances };
  }, [client, id]);
  const remote = useRemote(`group-detail:${id}`, load);

  useFocusEffect(
    useCallback(() => {
      void readOutbox(deviceStorage).then((items) => setPending(items.filter((i) => i.groupId === id).length));
    }, [id, remote.data]),
  );

  if (!remote.data) {
    return remote.loading ? <ActivityIndicator style={{ marginTop: 40 }} /> : <Text style={{ padding: 16 }}>{remote.error}</Text>;
  }
  const { group, expenses, balances } = remote.data;
  const nameOf = (memberId: string) => group.members.find((m) => m.id === memberId)?.name ?? "Someone";
  const go = (pathname: "/group/[id]/add-expense" | "/group/[id]/add-receipt" | "/group/[id]/settle") =>
    router.push({ pathname, params: { id } });
  const transfers = balances.transfers.length;

  const addMember = async () => {
    setError(null);
    try {
      await client.addMember(id, newMember.trim());
      setNewMember("");
      await remote.reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not add that person");
    }
  };

  const removeExpense = async (expenseId: string) => {
    setError(null);
    setConfirmDelete(null);
    try {
      await client.deleteExpense(id, expenseId);
      await remote.reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete that expense");
    }
  };

  return (
    <ScrollView contentContainerStyle={screen.page} keyboardShouldPersistTaps="handled">
      <Stack.Screen options={{ title: group.name }} />
      {session?.demo ? (
        <View style={styles.demoNote}>
          <Text style={styles.demoNoteText}>
            Made-up people and amounts. Add an expense and watch the balances change, then tap Settle up.
          </Text>
        </View>
      ) : null}
      {remote.offline ? <Banner text="You are offline. Showing the last saved numbers." /> : null}
      {pending > 0 ? <Banner text={`${pending} expense${pending === 1 ? "" : "s"} saved on this phone, waiting to upload.`} /> : null}
      <ErrorText text={error} />

      <View style={styles.headingRow}>
        <Text style={[screen.heading, { marginTop: 8 }]}>Balances</Text>
        <Text style={styles.headingNote}>
          {transfers === 0 ? "Everyone is even" : `${transfers} payment${transfers === 1 ? "" : "s"} to settle`}
        </Text>
      </View>
      <Card>
        {balances.balances.map((b, i) => (
          <BalanceRow
            key={b.memberId}
            name={nameOf(b.memberId)}
            amount={b.amount}
            currency={group.currency}
            last={i === balances.balances.length - 1}
          />
        ))}
      </Card>

      <Button label="Add expense" onPress={() => go("/group/[id]/add-expense")} />
      <View style={styles.actionRow}>
        <Button kind="secondary" label="Split a receipt" accessibilityLabel="Split a receipt by items" onPress={() => go("/group/[id]/add-receipt")} style={styles.half} />
        <View style={{ width: 8 }} />
        <Button kind="secondary" label="Settle up" onPress={() => go("/group/[id]/settle")} style={styles.half} />
      </View>

      <Text style={screen.heading}>Expenses</Text>
      {expenses.length === 0 ? (
        <Card>
          <Text style={{ fontWeight: "600", color: colors.text, marginBottom: 4 }}>No expenses yet</Text>
          <Text style={screen.muted}>Tap Add expense to log the first thing someone paid for.</Text>
        </Card>
      ) : null}
      {expenses.map((e) => (
        <Card key={e.id}>
          <View style={screen.row}>
            <Text style={styles.expenseTitle} numberOfLines={2}>
              {e.description}
            </Text>
            <Text style={styles.expenseAmount}>{formatMoney(e.amount, group.currency)}</Text>
          </View>
          {confirmDelete === e.id ? (
            <View style={styles.confirm}>
              <Text style={{ color: colors.text, flex: 1 }}>Delete this expense?</Text>
              <TextButton label="Cancel" onPress={() => setConfirmDelete(null)} />
              <View style={{ width: 12 }} />
              <TextButton label="Delete" color={colors.owes} accessibilityLabel={`Yes, delete ${e.description}`} onPress={() => void removeExpense(e.id)} />
            </View>
          ) : (
            <View style={screen.row}>
              <Text style={[screen.muted, { flex: 1 }]}>
                {nameOf(e.paidBy)} paid · {shortDate(e.createdAt)} · {SPLIT_WORDS[e.splitType]}
              </Text>
              <TextButton label="Delete" color={colors.owes} accessibilityLabel={`Delete ${e.description}`} onPress={() => setConfirmDelete(e.id)} />
            </View>
          )}
        </Card>
      ))}

      <Text style={screen.heading}>People</Text>
      <View style={screen.chipRow}>
        {group.members.map((m) => (
          <View key={m.id} style={styles.person}>
            <Text style={{ color: colors.text }}>{m.name}</Text>
          </View>
        ))}
      </View>
      <Field label="Add someone by name" value={newMember} onChangeText={setNewMember} placeholder="Sam" />
      <Button kind="secondary" label="Add person" disabled={!newMember.trim()} onPress={() => void addMember()} />
      <Text style={[screen.muted, { marginTop: 16 }]}>
        Invite code: <Text style={{ fontWeight: "700", color: colors.text }}>{group.joinCode}</Text>. Friends type this code on their phone to join.
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  demoNote: { backgroundColor: colors.accentSoft, borderRadius: 12, padding: 12, borderWidth: 1, borderColor: "#cfe3d7" },
  demoNoteText: { color: colors.text, lineHeight: 20 },
  headingRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "baseline", marginTop: 12 },
  headingNote: { color: colors.muted, fontSize: 13 },
  actionRow: { flexDirection: "row" },
  half: { flex: 1 },
  expenseTitle: { fontWeight: "600", fontSize: 16, color: colors.text, flex: 1, marginRight: 8 },
  expenseAmount: { fontWeight: "700", fontSize: 16, color: colors.text },
  confirm: { flexDirection: "row", alignItems: "center", backgroundColor: "#fbeee9", borderRadius: 8, paddingHorizontal: 10, marginTop: 6 },
  person: { paddingVertical: 6, paddingHorizontal: 12, borderRadius: 16, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.line, marginRight: 8, marginBottom: 8 },
});
