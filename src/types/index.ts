export type SubtitleStatus = "normal" | "suspected" | "confirmed_sign";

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
}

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
