export type SubtitleStatus = "normal" | "suspected" | "confirmed_sign";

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
  encoding: "utf-8" | "windows-1251";
  rawFile?: File;
}
