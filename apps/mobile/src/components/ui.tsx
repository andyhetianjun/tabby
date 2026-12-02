import { useState, type ReactNode } from "react";
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type ViewStyle,
} from "react-native";
import { colors, TAP } from "../theme";

export function Button({
  label,
  onPress,
  kind = "primary",
  disabled,
  style,
  accessibilityLabel,
}: {
  label: string;
  onPress: () => void;
  kind?: "primary" | "secondary";
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}) {
  const textColor = kind === "primary" ? colors.accentText : colors.accent;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled: !!disabled }}
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.button,
        styles[kind],
        pressed && { opacity: 0.8 },
        disabled && { opacity: 0.45 },
        style,
      ]}
    >
      <Text style={[styles.buttonText, { color: textColor }]}>{label}</Text>
    </Pressable>
  );
}

/** A small text-only action, padded so it is still easy to tap. */
export function TextButton({
  label,
  onPress,
  color = colors.accent,
  accessibilityLabel,
}: {
  label: string;
  onPress: () => void;
  color?: string;
  accessibilityLabel?: string;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      hitSlop={8}
      style={({ pressed }) => [styles.textButton, pressed && { opacity: 0.6 }]}
    >
      <Text style={{ color, fontWeight: "600" }}>{label}</Text>
    </Pressable>
  );
}

export function Field(props: TextInputProps & { label: string; hint?: string }) {
  const { label, hint, onFocus, onBlur, style, ...rest } = props;
  const [focused, setFocused] = useState(false);
  return (
    <View style={{ marginBottom: 14 }}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={colors.muted}
        onFocus={(e) => {
          setFocused(true);
          onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          onBlur?.(e);
        }}
        style={[styles.input, focused && styles.inputFocused, style]}
        {...rest}
      />
      {hint ? <Text style={styles.hint}>{hint}</Text> : null}
    </View>
  );
}

/** A plain number box for per-person values in a split. */
export function SmallInput(props: TextInputProps) {
  const { onFocus, onBlur, style, ...rest } = props;
  const [focused, setFocused] = useState(false);
  return (
    <TextInput
      placeholderTextColor={colors.muted}
      onFocus={(e) => {
        setFocused(true);
        onFocus?.(e);
      }}
      onBlur={(e) => {
        setFocused(false);
        onBlur?.(e);
      }}
      style={[styles.input, styles.smallInput, focused && styles.inputFocused, style]}
      {...rest}
    />
  );
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function Banner({ text }: { text: string }) {
  return (
    <View style={styles.banner} accessibilityRole="alert">
      <Text style={{ color: colors.text }}>{text}</Text>
    </View>
  );
}

export function ErrorText({ text }: { text: string | null }) {
  return text ? (
    <Text accessibilityRole="alert" style={styles.error}>
      {text}
    </Text>
  ) : null;
}

export function Chip({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={({ pressed }) => [styles.chip, selected && styles.chipOn, pressed && { opacity: 0.8 }]}
    >
      <Text style={{ color: selected ? colors.accentText : colors.text, fontWeight: selected ? "600" : "400" }}>{label}</Text>
    </Pressable>
  );
}

/** A small grey label above a group of controls, like "Paid by". */
export function GroupLabel({ text }: { text: string }) {
  return <Text style={styles.groupLabel}>{text}</Text>;
}

export const screen = StyleSheet.create({
  page: { padding: 16, paddingBottom: 48 },
  heading: { fontSize: 13, fontWeight: "700", color: colors.muted, textTransform: "uppercase", letterSpacing: 0.4, marginTop: 24, marginBottom: 8 },
  row: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  muted: { color: colors.muted },
  chipRow: { flexDirection: "row", flexWrap: "wrap", marginBottom: 10 },
});

const styles = StyleSheet.create({
  button: { minHeight: 48, paddingVertical: 12, paddingHorizontal: 16, borderRadius: 12, alignItems: "center", justifyContent: "center", marginVertical: 4 },
  buttonText: { fontWeight: "600", fontSize: 16 },
  primary: { backgroundColor: colors.accent },
  secondary: { borderWidth: 1, borderColor: colors.accent, backgroundColor: colors.card },
  textButton: { minHeight: TAP, justifyContent: "center", paddingHorizontal: 4 },
  label: { fontSize: 14, fontWeight: "600", color: colors.text, marginBottom: 6 },
  hint: { fontSize: 13, color: colors.muted, marginTop: 4 },
  input: { minHeight: TAP, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.card, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, fontSize: 16, color: colors.text },
  inputFocused: { borderColor: colors.accent, borderWidth: 2, paddingHorizontal: 11, paddingVertical: 9 },
  smallInput: { width: 92, textAlign: "right" },
  card: { backgroundColor: colors.card, borderRadius: 14, padding: 14, marginBottom: 10, borderWidth: 1, borderColor: colors.line },
  banner: { backgroundColor: colors.warn, padding: 12, borderRadius: 10, marginBottom: 12 },
  error: { color: colors.owes, fontWeight: "600", marginBottom: 10 },
  chip: { minHeight: 40, justifyContent: "center", paddingVertical: 8, paddingHorizontal: 14, borderRadius: 20, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.card, marginRight: 8, marginBottom: 8 },
  chipOn: { backgroundColor: colors.accent, borderColor: colors.accent },
  groupLabel: { fontSize: 14, fontWeight: "600", color: colors.text, marginBottom: 6 },
});
