import { Redirect, Stack, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Banner, Button, Card, ErrorText, Field, screen, TextButton } from "../src/components/ui";
import { useClient, useSession } from "../src/session";
import { colors } from "../src/theme";
import { useRemote } from "../src/useRemote";

type GroupSummary = { id: string; name: string; currency: string };

/** The id of the made-up group the demo starts with (see src/api/demoSeed.ts). */
const SAMPLE_GROUP_ID = "demo-group";

export default function GroupList() {
  const { ready, session } = useSession();
  if (!ready) return <ActivityIndicator style={{ marginTop: 40 }} />;
  if (!session) return <Redirect href="/sign-in" />;
  return <Groups userName={session.userName} demo={session.demo === true} />;
}

function Groups({ userName, demo }: { userName: string; demo: boolean }) {
  const client = useClient();
  const { signOut, resetDemo, demoOnly } = useSession();
  const router = useRouter();
  const groups = useRemote("groups", useCallback(() => client.listGroups(), [client]));
  const [name, setName] = useState("");
  const [currency, setCurrency] = useState("CAD");
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);

  const open = (id: string) => router.push({ pathname: "/group/[id]", params: { id } });
  const run = async (action: () => Promise<{ id: string }>) => {
    setError(null);
    try {
      const group = await action();
      open(group.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    }
  };

  const sample = demo ? groups.data?.find((g) => g.id === SAMPLE_GROUP_ID) : undefined;

  return (
    <ScrollView contentContainerStyle={screen.page} keyboardShouldPersistTaps="handled">
      {demo ? <Stack.Screen options={{ title: "Tabby" }} /> : null}
      {demo ? (
        <DemoWelcome sample={sample} onOpen={open} />
      ) : (
        <Text style={screen.muted}>Signed in as {userName}</Text>
      )}
      {groups.offline ? <Banner text="You are offline. Showing the last saved list." /> : null}
      <ErrorText text={error ?? groups.error} />

      <Text style={screen.heading}>Your groups</Text>
      {groups.loading ? <ActivityIndicator /> : null}
      {groups.data?.length === 0 ? (
        <Card>
          <Text style={{ fontWeight: "600", color: colors.text, marginBottom: 4 }}>No groups yet</Text>
          <Text style={screen.muted}>Make one below for a trip, a flat or a dinner, then add the people in it.</Text>
        </Card>
      ) : null}
      {groups.data?.map((g) => <GroupCard key={g.id} group={g} onPress={() => open(g.id)} />)}

      <Text style={screen.heading}>{demo ? "Make your own group" : "New group"}</Text>
      <Field label="Group name" value={name} onChangeText={setName} placeholder="Apartment 4B" />
      <Field
        label="Currency"
        value={currency}
        onChangeText={(t) => setCurrency(t.toUpperCase())}
        maxLength={3}
        autoCapitalize="characters"
        hint="Three letters, like CAD or USD."
      />
      <Button
        label="Create group"
        disabled={!name.trim() || currency.length !== 3}
        onPress={() => void run(() => client.createGroup({ name, currency }))}
      />

      {demo ? null : (
        <>
          <Text style={screen.heading}>Join with a code</Text>
          <Field
            label="Invite code"
            value={code}
            onChangeText={setCode}
            autoCapitalize="characters"
            placeholder="A1B2C3D4"
            hint="Ask someone in the group for the code on their group screen."
          />
          <Button kind="secondary" label="Join group" disabled={code.trim().length < 4} onPress={() => void run(() => client.joinGroup(code.trim()))} />
        </>
      )}

      <View style={{ marginTop: 24, alignItems: "center" }}>
        {demo ? <TextButton label="Reset demo data" onPress={() => void resetDemo()} /> : null}
        {demoOnly ? null : <TextButton label={demo ? "Leave demo" : "Sign out"} onPress={() => void signOut()} />}
      </View>
    </ScrollView>
  );
}

function DemoWelcome({ sample, onOpen }: { sample: GroupSummary | undefined; onOpen: (id: string) => void }) {
  return (
    <View style={styles.welcome}>
      <Text style={styles.welcomeTag}>DEMO</Text>
      <Text style={styles.welcomeTitle}>Split shared costs with friends</Text>
      <Text style={styles.welcomeBody}>
        Tabby keeps track of who paid for what and who owes whom. This demo runs in your browser with a made-up group. Nothing is sent anywhere.
      </Text>
      <Text style={styles.tryTitle}>Things to try</Text>
      {[
        "Add an expense and pick how to split it.",
        "Watch everyone's balance change.",
        "Tap Settle up to see who should pay whom.",
      ].map((step, i) => (
        <View key={step} style={styles.step}>
          <Text style={styles.stepNum}>{i + 1}</Text>
          <Text style={styles.stepText}>{step}</Text>
        </View>
      ))}
      {sample ? <Button label="Open the sample group" onPress={() => onOpen(sample.id)} style={{ marginTop: 12 }} /> : null}
    </View>
  );
}

function GroupCard({ group, onPress }: { group: GroupSummary; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Open ${group.name}, ${group.currency}`}
      onPress={onPress}
      style={({ pressed }) => [styles.groupCard, pressed && { opacity: 0.8 }]}
    >
      <View style={{ flex: 1 }}>
        <Text style={styles.groupName} numberOfLines={1}>
          {group.name}
        </Text>
        <Text style={screen.muted}>Amounts in {group.currency}</Text>
      </View>
      <Text style={styles.chevron} accessibilityElementsHidden importantForAccessibility="no">
        ›
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  welcome: { backgroundColor: colors.accentSoft, borderRadius: 16, padding: 16, borderWidth: 1, borderColor: "#cfe3d7" },
  welcomeTag: { alignSelf: "flex-start", fontSize: 11, fontWeight: "700", letterSpacing: 0.8, color: colors.accentText, backgroundColor: colors.accent, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, overflow: "hidden", marginBottom: 10 },
  welcomeTitle: { fontSize: 20, fontWeight: "700", color: colors.text, marginBottom: 6 },
  welcomeBody: { color: colors.text, lineHeight: 21, marginBottom: 12 },
  tryTitle: { fontWeight: "700", color: colors.text, marginBottom: 6 },
  step: { flexDirection: "row", alignItems: "flex-start", marginBottom: 6 },
  stepNum: { width: 22, height: 22, borderRadius: 11, backgroundColor: colors.card, color: colors.accent, fontWeight: "700", textAlign: "center", lineHeight: 22, marginRight: 10, overflow: "hidden" },
  stepText: { flex: 1, color: colors.text, lineHeight: 22 },
  groupCard: { flexDirection: "row", alignItems: "center", minHeight: 64, backgroundColor: colors.card, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 12, marginBottom: 10, borderWidth: 1, borderColor: colors.line },
  groupName: { fontWeight: "600", fontSize: 16, color: colors.text, marginBottom: 2 },
  chevron: { fontSize: 28, color: colors.muted, marginLeft: 8, lineHeight: 30 },
});
