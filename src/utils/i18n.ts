export type Language = "ru" | "en";

export const translations = {
  ru: {
    // Header
    noFileLoaded: "Файл не загружен",
    stats: "СТАТИСТИКА:",
    total: "Всего",
    signs: "Надписи",
    suspected: "Подозрительные",
    exportVtt: "Экспорт .VTT",
    switchToLight: "Светлая тема",
    switchToDark: "Тёмная тема",
    hideSidebar: "Скрыть панель",
    showSidebar: "Показать панель",
    goToUpload: "Перейти к загрузке файла",
    sortBySigns: "Сортировать по надписям",
    sortBySuspected: "Сортировать по подозрительным",
    langSwitch: "RU",

    // Sidebar
    projectSession: "Сессия проекта",
    filesActive: "активных файлов",
    newFile: "Новый файл",
    encoding: "Кодировка",
    noFilesImported: "Нет импортированных файлов.",
    settings: "Настройки",
    support: "Поддержка",
    removeFile: "Удалить файл",

    // Landing Page
    dragDropTitle: "Перетащите субтитры сюда",
    dragDropSub: "Перетащите ваши .ASS, .SRT или .VTT файлы сюда.",
    navigate: "Навигация",
    toggleStatus: "Смена статуса",
    clearTags: "Очистка тегов",
    fastExport: "Экспорт",

    // SubtitleEditor
    startTime: "Начало",
    endTime: "Конец",
    style: "Стиль",
    actor: "Актёр",
    effect: "Эффект",
    content: "Текст субтитра",
    clearTagsBtn: "Очистка тегов (Ctrl+Alt+T)",
    none: "(Нет)",

    // SubtitleTable
    searchPlaceholder: "Поиск по всем полям...",
    noMatchingEvents: "Нет субтитров, соответствующих поиску.",

    // Modals
    rulesSettingsTitle: "Правила автоматической валидации",
    ruleSignsTitle: "Сканирование по стилю, актёру и эффекту (надписи)",
    ruleSignsDesc:
      "Помечает строки, в которых стиль, актёр или эффект содержат ключевые слова вроде «sign», «text», «надпись».",
    ruleUppercase: "Только заглавные буквы (UPPERCASE)",
    ruleUppercaseDesc:
      "Помечать строки, содержащие только заглавные буквы, как подозрительные (желтый).",
    ruleTags: "Содержит теги разметки ({...} или <i>)",
    ruleTagsDesc: "Помечать строки, содержащие теги оформления, как подозрительные (желтый).",
    ruleSovetRomantica: "Правило группы SovetRomantica",
    ruleSovetRomanticaDesc:
      "Автоматически проверять синтаксические теги и стили по правилам фансаб-группы.",
    builtin: "Встроенное",
    optional: "Дополнительное",
    alwaysOn: "ВСЕГДА ВКЛЮЧЕНО",
    reset: "Сбросить",
    close: "Закрыть",

    contactTitle: "Обратная связь и поддержка",
    contactDesc: "Опишите проблему или предложение. Отчет будет отправлен разработчикам.",
    issueType: "Тип обращения",
    typeBug: "Ошибка / Баг",
    typeFeature: "Предложение / Идея",
    typeQuestion: "Вопрос",
    description: "Описание",
    descPlaceholder: "Подробно опишите, что произошло...",
    attachDump: "Прикрепить диагностический дамп проекта",
    cancel: "Отмена",
    send: "Отправить",
    sending: "Отправка...",
    sentSuccess: "Сообщение успешно отправлено!",
    sendError: "Ошибка при отправке сообщения. Попробуйте снова.",

    warningTitle: "Обнаружены неразрешенные строки!",
    warningDesc:
      "В файле есть строки со статусом «Подозрительные» (желтые). Вы уверены, что хотите экспортировать файл без их проверки?",
    cancelExport: "Отменить экспорт",
    confirmExport: "Всё равно экспортировать",

    // ErrorBoundary
    criticalErrorTitle: "Критическая ошибка",
    criticalErrorDesc: "Приложение CueSub неожиданно завершило работу из-за системного сбоя.",
    reloadApp: "Перезапустить CueSub",
    workspaceErrorTitle: "Ошибка рендеринга рабочей области",
    workspaceErrorDesc:
      "Не удалось отобразить список субтитров из-за ошибки в разметке файла. Пожалуйста, переключитесь на другой файл в боковом меню или отправьте отчет об ошибке.",
    closeFile: "Закрыть этот файл",
    writeSupport: "Написать в поддержку",

    // Footer Status Bar
    fileCount: "Файлов",
    linesCount: "строк",
    selectedCount: "выделено",
    systemReady: "СИСТЕМА ГОТОВА",
  },
  en: {
    // Header
    noFileLoaded: "No File Loaded",
    stats: "STATS:",
    total: "Total",
    signs: "Signs",
    suspected: "Suspected",
    exportVtt: "Export .VTT",
    switchToLight: "Light Mode",
    switchToDark: "Dark Mode",
    hideSidebar: "Hide sidebar",
    showSidebar: "Show sidebar",
    goToUpload: "Go to file upload",
    sortBySigns: "Click to sort by Signs",
    sortBySuspected: "Click to sort by Suspected",
    langSwitch: "EN",

    // Sidebar
    projectSession: "Project Session",
    filesActive: "Files Active",
    newFile: "New File",
    encoding: "Encoding:",
    noFilesImported: "No files imported.",
    settings: "Settings",
    support: "Support",
    removeFile: "Remove file",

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
    ruleTags: "Contains Formatting Tags ({...} or <i>)",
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
      "The file contains lines marked as 'Suspected' (yellow). Are you sure you want to export without reviewing them?",
    cancelExport: "Cancel Export",
    confirmExport: "Export Anyway",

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
  },
};

/**
 * Detects the system language or reads saved preference from localStorage
 */
export function detectSystemLanguage(): Language {
  try {
    const saved = localStorage.getItem("cuesub_lang");
    if (saved === "ru" || saved === "en") {
      return saved;
    }
    const navLang = (
      navigator.language ||
      (navigator.languages && navigator.languages[0]) ||
      ""
    ).toLowerCase();
    if (navLang.startsWith("ru")) {
      return "ru";
    }
  } catch (error) {
    console.error("Error detecting language:", error);
  }
  return "en";
}
