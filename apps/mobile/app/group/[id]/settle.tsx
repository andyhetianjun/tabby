import { formatMoney } from "@tabby/core";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from "react-native";
import { Banner, Button, Card, ErrorText, screen } from "../../../src/components/ui";
import { useClient } from "../../../src/session";
import { colors } from "../../../src/theme";
import { useRemote } from "../../../src/useRemote";

export default function Settle() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const client = useClient();
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const remote = useRemote(
    `settle:${id}`,
    useCallback(async () => {
      const [group, balances] = await Promise.all([client.getGroup(id), client.getBalances(id)]);
      return { group, balances };
    }, [client, id]),
  );

  if (!remote.data) {
    return remote.loading ? <ActivityIndicator style={{ marginTop: 40 }} /> : <Text style={{ padding: 16 }}>{remote.error}</Text>;
  }
  const { group, balances } = remote.data;
  const nameOf = (memberId: string) => group.members.find((m) => m.id === memberId)?.name ?? "Someone";
  const count = balances.transfers.length;

  const markPaid = async (t: { from: string; to: string; amount: number }) => {
    setError(null);
    setDone(null);
    try {
      await client.createPayment(id, t);
      setDone(`Recorded: ${nameOf(t.from)} paid ${nameOf(t.to)} ${formatMoney(t.amount, group.currency)}.`);
      await remote.reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not record that payment");
    }
  };

  return (
    <ScrollView contentContainerStyle={screen.page}>
      {remote.offline ? <Banner text="You are offline. You can look, but recording a payment needs a connection." /> : null}
      <ErrorText text={error} />
      {done ? (
        <View style={styles.done} accessibilityRole="alert">
          <Text style={{ color: colors.text }}>{done}</Text>
        </View>
      ) : null}

      {count === 0 ? (
        <Card style={{ alignItems: "center", paddingVertical: 24 }}>
          <Text style={styles.emptyTitle}>Everyone is settled up</Text>
          <Text style={[screen.muted, { textAlign: "center", marginBottom: 12 }]}>Nobody owes anyone in {group.name}.</Text>
          <Button kind="secondary" label="Back to the group" onPress={() => router.back()} style={{ alignSelf: "stretch" }} />
        </Card>
      ) : (
        <Text style={styles.intro}>
          {count === 1 ? "This one payment clears" : `These ${count} payments clear`} every balance in the group. Tap Mark as paid once the money has changed hands.
        </Text>
      )}

      {balances.transfers.map((t) => (
        <Card key={`${t.from}-${t.to}`}>
          <View style={styles.transfer}>
            <View style={{ flex: 1 }}>
              <Text style={styles.payer} numberOfLines={1}>
                {nameOf(t.from)}
              </Text>
              <Text style={screen.muted} numberOfLines={1}>
                pays {nameOf(t.to)}
              </Text>
            </View>
            <Text style={styles.amount}>{formatMoney(t.amount, group.currency)}</Text>
          </View>
          <Button
            kind="secondary"
            label="Mark as paid"
            accessibilityLabel={`Mark as paid: ${nameOf(t.from)} pays ${nameOf(t.to)} ${formatMoney(t.amount, group.currency)}`}
            disabled={remote.offline}
            onPress={() => void markPaid(t)}
          />
        </Card>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  intro: { color: colors.muted, lineHeight: 20, marginBottom: 12 },
  done: { backgroundColor: colors.accentSoft, borderRadius: 10, padding: 12, marginBottom: 12, borderWidth: 1, borderColor: "#cfe3d7" },
  emptyTitle: { fontSize: 18, fontWeight: "700", color: colors.text, marginBottom: 4 },
  transfer: { flexDirection: "row", alignItems: "center", marginBottom: 8 },
  payer: { fontSize: 16, fontWeight: "600", color: colors.text },
  amount: { fontSize: 20, fontWeight: "700", color: colors.text, marginLeft: 8 },
});
