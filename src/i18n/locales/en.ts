import { TranslationSchema } from "./ru";

export const en: TranslationSchema = {
  // Header
  noFileLoaded: "No File Loaded",
  stats: "STATS",
  total: "Total",
  signs: "Signs",
  suspected: "Suspected",
  exportVtt: "Export .VTT",
  exportMainButton: "Export / Экспортировать",
  exportVttSubtitles: "Export Subtitles to VTT",
  exportAssSigns: "Export Signs to ASS",
  exportCombined: "Combined Export",
  switchToLight: "Light Mode",
  switchToDark: "Dark Mode",
  hideSidebar: "Hide sidebar",
  showSidebar: "Show sidebar",
  goToUpload: "Go to file upload",
  sortBySigns: "Click to sort by Signs",
  sortBySuspected: "Click to sort by Suspected",
  langSwitch: "Switch language",

  // Sidebar
  projectSession: "Project Session",
  filesActive: "Files Active",
  newFile: "New File",
  encoding: "Encoding",
  noFilesImported: "No files imported.",
  settings: "Settings",
  support: "Support",
  removeFile: "Remove file",
  confirmDeleteFile: "Are you sure you want to delete this file?",

  // Landing Page
  dragDropTitle: "Drag & Drop Subtitles",
  dragDropSub: "Drop your .ASS, .SRT, or .VTT files here.",
  navigate: "Navigate",
  toggleStatus: "Toggle Status",
  clearTags: "Clear Tags",
  fastExport: "Export",

  // SubtitleEditor
  startTime: "Start Time",
  endTime: "End Time",
  style: "Style",
  actor: "Actor",
  effect: "Effect",
  content: "Content",
  clearTagsBtn: "Clear Tags (Ctrl+Alt+T)",
  none: "(None)",

  // SubtitleTable
  searchPlaceholder: "Search all fields...",
  noMatchingEvents: "No subtitle events match search filter.",

  // Modals
  rulesSettingsTitle: "Automatic Validation Rules",
  ruleSignsTitle: "Style, Actor & Effect Scan (Signs)",
  ruleSignsDesc:
    "Flags lines where style, actor, or effect contains keywords like 'sign', 'text', 'надпись'.",
  ruleUppercase: "UPPERCASE Only",
  ruleUppercaseDesc: "Flag lines written entirely in UPPERCASE as suspected (yellow).",
  ruleTags: "Contains Formatting Tags ({...} or <...>)",
  ruleTagsDesc: "Flag lines containing formatting/style tags as suspected (yellow).",
  ruleSovetRomantica: "SovetRomantica Group Rule",
  ruleSovetRomanticaDesc:
    "Automatically check syntax tags and styles according to fansub group rules.",
  builtin: "Built-in",
  optional: "Optional",
  alwaysOn: "ALWAYS ON",
  reset: "Reset Default",
  close: "Close",

  contactTitle: "Feedback & Support",
  contactDesc: "Describe an issue or suggestion. A report will be sent to the developers.",
  issueType: "Issue Type",
  typeBug: "Bug / Error",
  typeFeature: "Feature Suggestion",
  typeQuestion: "Question",
  description: "Description",
  descPlaceholder: "Describe in detail what happened...",
  attachDump: "Attach project diagnostics dump",
  cancel: "Cancel",
  send: "Send Report",
  sending: "Sending...",
  sentSuccess: "Message sent successfully!",
  sendError: "Failed to send message. Please try again.",

  warningTitle: "Unresolved Lines Detected!",
  warningDesc:
    "The file contains lines marked as 'Suspected'. Upon export, they will be saved as signs. Are you sure you want to proceed?",
  cancelExport: "Return to editing",
  confirmExport: "Export",

  // ErrorBoundary
  criticalErrorTitle: "Critical Error",
  criticalErrorDesc: "The CueSub application terminated unexpectedly due to a system failure.",
  reloadApp: "Reload CueSub",
  workspaceErrorTitle: "Workspace Rendering Error",
  workspaceErrorDesc:
    "The subtitle list could not be displayed due to a file markup error. Please switch to a different file in the sidebar or submit a bug report.",
  closeFile: "Close File",
  writeSupport: "Write to Support",

  // Footer Status Bar
  fileCount: "Files",
  linesCount: "lines",
  selectedCount: "selected",
  systemReady: "SYSTEM READY",

  // Table Actions & Validation Tooltips
  confirmSignTooltip: "Confirm Sign",
  ignoreWarningTooltip: "Ignore Warning",
  unmarkSignTooltip: "Remove Sign Tag",
  defaultValidationCheckTooltip: "Check formatting or syntax",
  reasonUppercase: "UPPERCASE only",
  reasonSovetRomanticaTags: "SovetRomantica (2+ tags in Default style)",
  reasonSovetRomanticaStyle: "SovetRomantica (Non-Default style)",
  reasonKeywords: "Style/Actor/Effect contains keywords",
  reasonComment: "Line is a comment (Comment)",
  reasonTags: "Contains tags",
  signText: "Sign",
};
