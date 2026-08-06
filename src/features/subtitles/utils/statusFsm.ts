import { SubtitleItem, SubtitleStatus, ValidationRulesConfig } from "@types";
import { calculateStatus } from "@utils/validation";

export type StatusAction = "TOGGLE" | "CONFIRM" | "IGNORE" | "REVALIDATE";

/**
 * Pure Finite State Machine (FSM) function that computes the next status of a SubtitleItem given an action.
 *
 * State Transition Rules:
 * - TOGGLE: confirmed_sign → normal; normal / suspected → confirmed_sign
 * - CONFIRM: suspected → confirmed_sign; confirmed_sign → calculated from rules (unmark); normal → normal
 * - IGNORE: any → normal
 * - REVALIDATE: recalculates status based on validation rules config unless manually overridden
 */
export function transitionStatus(
  item: SubtitleItem,
  action: StatusAction,
  config?: ValidationRulesConfig
): SubtitleStatus {
  switch (action) {
    case "TOGGLE":
      return item.status === "confirmed_sign" ? "normal" : "confirmed_sign";

    case "CONFIRM":
      if (item.status === "suspected") {
        return "confirmed_sign";
      }
      if (item.status === "confirmed_sign") {
        return config ? calculateStatus(item, config) : "normal";
      }
      return item.status;

    case "IGNORE":
      return "normal";

    case "REVALIDATE":
      return config ? calculateStatus(item, config) : item.status;

    default:
      return item.status;
  }
}
