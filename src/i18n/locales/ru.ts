export const ru = {
  // Header
  noFileLoaded: "Файл не загружен",
  stats: "СТАТИСТИКА",
  total: "Всего",
  signs: "Надписи",
  suspected: "Подозрительные",
  exportVtt: "Экспорт .VTT",
  exportMainButton: "Export / Экспортировать",
  exportVttSubtitles: "Экспортировать субтитры в VTT",
  exportAssSigns: "Экспортировать надписи в ASS",
  exportCombined: "Комбинированный экспорт",
  switchToLight: "Светлая тема",
  switchToDark: "Тёмная тема",
  hideSidebar: "Скрыть панель",
  showSidebar: "Показать панель",
  goToUpload: "Перейти к загрузке файла",
  sortBySigns: "Сортировать по надписям",
  sortBySuspected: "Сортировать по подозрительным",
  langSwitch: "Сменить язык",

  // Sidebar
  projectSession: "Сессия проекта",
  filesActive: "активных файлов",
  newFile: "Новый файл",
  encoding: "Кодировка",
  noFilesImported: "Нет импортированных файлов.",
  settings: "Настройки",
  support: "Поддержка",
  removeFile: "Удалить файл",
  confirmDeleteFile: "Вы действительно хотите удалить этот файл?",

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
  ruleTags: "Содержит теги разметки ({...} или <...>)",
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
    "В файле есть строки со статусом «Подозрительные». При экспорте они будут сохранены как надписи. Вы уверены, что хотите продолжить?",
  cancelExport: "Вернуться к редактированию",
  confirmExport: "Экспортировать",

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

  // Table Actions & Validation Tooltips
  confirmSignTooltip: "Подтвердить надпись",
  ignoreWarningTooltip: "Игнорировать предупреждение",
  unmarkSignTooltip: "Снять отметку надписи",
  defaultValidationCheckTooltip: "Проверьте оформление или синтаксис",
  reasonUppercase: "Только заглавные буквы",
  reasonSovetRomanticaTags: "SovetRomantica (2+ тегов в Default стиле)",
  reasonSovetRomanticaStyle: "SovetRomantica (Не-Default стиль)",
  reasonKeywords: "Стиль/Актёр/Эффект содержит ключевые слова",
  reasonComment: "Строка является комментарием (Comment)",
  reasonTags: "Содержит теги",
  signText: "Надпись",
};

export type TranslationSchema = typeof ru;
