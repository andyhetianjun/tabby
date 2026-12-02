import type { ReactNode } from "react";
import { Linking, Platform, Pressable, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { colors } from "../theme";
import { PHONE_FRAME_ID } from "../webStyles";

const PHONE_WIDTH = 390;
const PHONE_HEIGHT = 800;
/** From this width there is room for a short explanation beside the phone. */
const SIDE_BY_SIDE = 900;
const SOURCE_URL = "https://github.com/andyhetianjun/tabby";

/**
 * On a wide web page (the public demo), show the app inside a phone-sized frame so it
 * looks the way it does on a phone. On a real phone, or a narrow browser window, it does nothing.
 */
export function PhoneFrame({ children, enabled }: { children: ReactNode; enabled: boolean }) {
  const { width, height } = useWindowDimensions();
  if (!enabled || Platform.OS !== "web" || width < 600) return <>{children}</>;
  const wide = width >= SIDE_BY_SIDE;
  // Leave room for the caption under the phone when it does not sit beside it.
  const frameHeight = Math.min(PHONE_HEIGHT, Math.max(480, height - (wide ? 40 : 72)));

  const phone = (
    <View nativeID={PHONE_FRAME_ID} style={[styles.phone, { height: frameHeight }]}>
      {children}
    </View>
  );

  if (!wide) {
    return (
      <View style={styles.page}>
        {phone}
        <Text style={styles.caption}>Demo with made-up data. Nothing leaves your browser.</Text>
      </View>
    );
  }

  return (
    <View style={[styles.page, { flexDirection: "row" }]}>
      {phone}
      <View style={styles.side}>
        <Text style={styles.title}>Tabby</Text>
        <Text style={styles.lead}>A phone app for splitting shared costs with friends.</Text>
        <Text style={styles.body}>
          This is the real app running in your browser in demo mode, with a made-up group. Nothing you type leaves your browser.
        </Text>
        <Text style={styles.subhead}>Try this</Text>
        {["Open the sample group.", "Add an expense and pick how to split it.", "Tap Settle up and mark a payment as paid."].map((step, i) => (
          <View key={step} style={styles.step}>
            <Text style={styles.stepNum}>{i + 1}</Text>
            <Text style={styles.stepText}>{step}</Text>
          </View>
        ))}
        <Text style={[styles.body, { marginTop: 12 }]}>
          The splitting, balance and settle-up code is one shared package that the app and the server both use. Reset demo data on the first screen starts over.
        </Text>
        <Pressable
          accessibilityRole="link"
          onPress={() => void Linking.openURL(SOURCE_URL)}
          style={styles.link}
        >
          <Text style={styles.linkText}>Source code on GitHub</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: "#e7e5e0", padding: 16 },
  phone: {
    width: PHONE_WIDTH,
    borderRadius: 40,
    borderWidth: 10,
    borderColor: "#1f2328",
    overflow: "hidden",
    backgroundColor: colors.bg,
    boxShadow: "0 18px 40px rgba(31, 35, 40, 0.18)",
  },
  caption: { color: colors.muted, marginTop: 12, fontSize: 13 },
  side: { width: 320, marginLeft: 56 },
  title: { fontSize: 34, fontWeight: "800", color: colors.text, marginBottom: 6 },
  lead: { fontSize: 18, fontWeight: "600", color: colors.text, lineHeight: 25, marginBottom: 12 },
  body: { fontSize: 15, color: colors.muted, lineHeight: 22, marginBottom: 16 },
  subhead: { fontSize: 13, fontWeight: "700", color: colors.muted, textTransform: "uppercase", letterSpacing: 0.4, marginBottom: 8 },
  step: { flexDirection: "row", alignItems: "flex-start", marginBottom: 8 },
  stepNum: { width: 24, height: 24, borderRadius: 12, backgroundColor: colors.accent, color: colors.accentText, fontWeight: "700", textAlign: "center", lineHeight: 24, marginRight: 10, overflow: "hidden" },
  stepText: { flex: 1, fontSize: 15, color: colors.text, lineHeight: 24 },
  link: { alignSelf: "flex-start", minHeight: 44, justifyContent: "center" },
  linkText: { color: colors.accent, fontWeight: "700", fontSize: 15, textDecorationLine: "underline" },
});
