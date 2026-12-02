import { Platform } from "react-native";
import { colors } from "./theme";

/** The id PhoneFrame gives the phone-shaped box on wide screens. */
export const PHONE_FRAME_ID = "phone-frame";

/**
 * Two web-only touches that React Native styles cannot express, added as a small stylesheet:
 * - a clear ring around buttons, checkboxes and links reached with the keyboard (Tab).
 *   `:focus-visible` skips mouse and touch clicks, so tapping does not leave a ring behind.
 * - no desktop scrollbars inside the phone frame, so it looks like a phone. Scrolling still works.
 */
export function installWebStyles(): void {
  if (Platform.OS !== "web" || typeof document === "undefined") return;
  if (document.getElementById("tabby-web-styles")) return;
  const style = document.createElement("style");
  style.id = "tabby-web-styles";
  style.textContent = `
    [role="button"]:focus-visible, [role="checkbox"]:focus-visible, [role="link"]:focus-visible, a:focus-visible {
      outline: 2px solid ${colors.focus} !important;
      outline-offset: 2px;
    }
    #${PHONE_FRAME_ID} * { scrollbar-width: none; }
    #${PHONE_FRAME_ID} *::-webkit-scrollbar { display: none; }
  `;
  document.head.appendChild(style);
}
