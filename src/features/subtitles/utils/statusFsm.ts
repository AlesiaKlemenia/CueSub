import {
  type ManualDecision,
  type SubtitleItem,
  type SubtitleStatus,
  type ValidationRulesConfig,
} from "@types";
import { calculateStatus } from "@utils/validation";

export type StatusAction = "TOGGLE" | "CONFIRM" | "IGNORE" | "REVALIDATE";

export interface StatusTransition {
  status: SubtitleStatus;
  manualDecision: ManualDecision;
}

/**
 * Resolves the effective status of an item: an explicit user decision takes precedence
 * over the rule-based status.
 */
export function resolveStatus(
  item: Omit<SubtitleItem, "status">,
  config: ValidationRulesConfig
): SubtitleStatus {
  if (item.manualDecision === "confirmed_sign") return "confirmed_sign";
  if (item.manualDecision === "ignored") return "ignored";
  return calculateStatus(item, config);
}

/**
 * Pure Finite State Machine (FSM) that computes the next status and stored manual decision
 * of a SubtitleItem given an action.
 *
 * State Transition Rules:
 * - TOGGLE: confirmed_sign → ignored; ignored / suspected / normal → confirmed_sign
 * - CONFIRM: suspected → confirmed_sign; confirmed_sign (unmark) → ignored; normal / ignored → unchanged
 * - IGNORE: suspected / confirmed_sign → ignored; normal / ignored → unchanged
 * - REVALIDATE: recalculates effective status from the manual decision and validation rules
 */
export function transitionStatus(
  item: SubtitleItem,
  action: StatusAction,
  config?: ValidationRulesConfig
): StatusTransition {
  switch (action) {
    case "TOGGLE":
      if (item.status === "confirmed_sign") {
        return { status: "ignored", manualDecision: "ignored" };
      }
      return { status: "confirmed_sign", manualDecision: "confirmed_sign" };

    case "CONFIRM":
      if (item.status === "suspected") {
        return { status: "confirmed_sign", manualDecision: "confirmed_sign" };
      }
      if (item.status === "confirmed_sign") {
        return { status: "ignored", manualDecision: "ignored" };
      }
      return { status: item.status, manualDecision: item.manualDecision };

    case "IGNORE":
      if (item.status === "suspected" || item.status === "confirmed_sign") {
        return { status: "ignored", manualDecision: "ignored" };
      }
      return { status: item.status, manualDecision: item.manualDecision };

    case "REVALIDATE": {
      if (item.manualDecision !== "none" || !config) {
        const status =
          item.manualDecision === "confirmed_sign"
            ? "confirmed_sign"
            : item.manualDecision === "ignored"
              ? "ignored"
              : item.status;
        return { status, manualDecision: item.manualDecision };
      }
      return { status: calculateStatus(item, config), manualDecision: item.manualDecision };
    }

    default:
      return { status: item.status, manualDecision: item.manualDecision };
  }
}
