/** Status produced by validation rules only. Rules never produce "ignored". */
export type RuleStatus = "normal" | "suspected" | "confirmed_sign";

/** Effective status displayed for a subtitle item. */
export type SubtitleStatus = RuleStatus | "ignored";

/** Explicit user decision that takes precedence over validation rules. */
export type ManualDecision = "none" | "confirmed_sign" | "ignored";

export type StatusSort = "confirmed_sign" | "suspected" | null;

export type SupportedEncoding = "utf-8" | "windows-1251";

export interface SubtitleItem {
  id: string;
  index: number;
  startTime: string;
  endTime: string;
  style: string;
  actor: string;
  effect: string;
  content: string;
  status: SubtitleStatus;
  manualDecision: ManualDecision;
}

/** Editable fields sent from the subtitle editor to the state layer. */
export type SubtitleEditorPatch = Partial<
  Pick<SubtitleItem, "startTime" | "endTime" | "style" | "actor" | "effect" | "content">
>;

export interface ValidationRulesConfig {
  uppercaseOnly: boolean;
  containsTags: boolean;
  sovetRomantica: boolean;
}

export interface SubtitleFile {
  id: string;
  name: string;
  items: SubtitleItem[];
  encoding: SupportedEncoding;
  /** ArrayBuffer of the original file for re-encoding. Replaces raw File reference to avoid memory leaks. */
  rawBuffer?: ArrayBuffer;
}
