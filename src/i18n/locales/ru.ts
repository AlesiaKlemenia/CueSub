export const ru = {
  // Header
  noFileLoaded: "Файл не загружен",
  stats: "СТАТИСТИКА",
  total: "Всего",
  signs: "Надписи",
  suspected: "Подозрительные",
  exportVtt: "Экспорт .VTT",
  exportMainButton: "Экспортировать",
  exportVttSubtitles: "Экспортировать субтитры в VTT",
  exportAssSigns: "Экспортировать надписи в ASS",
  exportCombined: "Комбинированный экспорт",
  exportAllZip: "Экспорт всех файлов (ZIP)",
  exportCompositionTitle: "Состав архива",
  exportOnlyVtt: "Только VTT",
  exportOnlyCaptions: "Только надписи (ASS)",
  export: "Экспортировать",
  switchToLight: "Светлая тема",
  switchToDark: "Тёмная тема",
  hideSidebar: "Скрыть панель",
  showSidebar: "Показать панель",
  goToUpload: "Перейти к загрузке файла",
  sortBySigns: "Сортировать по надписям",
  sortBySuspected: "Сортировать по подозрительным",
  langSwitch: "Сменить язык",
  undo: "Отменить",
  redo: "Повторить",
  undoTooltip: "Отменить (Ctrl+Z)",
  redoTooltip: "Повторить (Ctrl+Y)",

  // Sidebar
  projectSession: "Сессия проекта",
  filesActive: "активных файлов",
  newFile: "Новый файл",
  noFilesImported: "Нет импортированных файлов.",
  removeFile: "Удалить файл",
  confirmDeleteTitle: "Удаление файла",
  confirmDeleteFile: "Вы действительно хотите удалить этот файл?",
  clearAllFiles: "Очистить список файлов",
  confirmClearAll: "Вы действительно хотите удалить все файлы из сессии?",
  cancel: "Отмена",
  delete: "Удалить",
  ok: "ОК",

  // Landing Page
  dragDropTitle: "Перетащите субтитры сюда",
  dragDropSub: "Перетащите ваши .ASS, .SRT или .VTT файлы сюда.",
  navigate: "Навигация",
  toggleStatus: "Смена статуса",
  selectAll: "Выделить все",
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
  timecodeFormatError: "Формат: HH:MM:SS.mmm",
  none: "(Нет)",

  // SubtitleTable
  searchPlaceholder: "Поиск по всем полям...",
  noMatchingEvents: "Нет субтитров, соответствующих поиску.",
  filter: "Фильтр",
  search: "Поиск",
  resizeColumn: "Изменить ширину столбца",

  // File Upload Errors
  errorUnsupportedFormat: "Формат {ext} не поддерживается. Используйте файлы .srt, .vtt или .ass.",
  errorFileTooLarge: 'Файл "{name}" превышает лимит размера в {size} МБ.',
  errorFileEmpty: 'Файл "{name}" пуст.',
  errorNoSubtitleEvents:
    'Файл "{name}" обработан, но не содержит субтитров. Возможно, он пуст или имеет неподдерживаемую вариацию формата.',

  // Modals
  reset: "Сбросить",
  close: "Закрыть",

  warningTitle: "Обнаружены неразрешенные строки!",
  warningDesc:
    "В файле есть строки со статусом «Подозрительные». При экспорте они будут сохранены как надписи. Вы уверены, что хотите продолжить?",
  warningDescAll:
    "В файлах ({files} шт.) есть строки со статусом «Подозрительные» ({lines} строк). При экспорте они будут сохранены как надписи. Вы уверены, что хотите продолжить?",
  nothingToExportTitle: "Нечего экспортировать",
  nothingToExportDesc: "В выбранных файлах нет строк для экспорта в выбранном составе.",
  warningNonStandardAssTitle: "Нестандартная структура ASS файла",
  warningNonStandardAssDesc:
    'Файл "{name}" имеет нестандартную структуру: в секции [Events] отсутствует строка "Format:". CueSub применил стандартное сопоставление столбцов v4+, однако порядок полей или стили могут отображаться с отклонениями.',
  warningInvalidAssFormatTitle: "Некорректная структура ASS файла",
  warningInvalidAssFormatDesc:
    'Файл "{name}" имеет некорректную строку "Format:" в секции [Events]: отсутствуют обязательные столбцы Start, End или Text. Строки диалогов пропущены.',
  warningMissingEventsTitle: "В файле ASS отсутствует секция [Events]",
  warningMissingEventsDesc:
    'Файл "{name}" не содержит секции [Events]. Строки субтитров не найдены.',
  gotIt: "Понятно",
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
  reasonFieldContainsTerm: "Поле «{field}» содержит «{term}»",
  reasonFieldContainsToken: "Поле «{field}» содержит «{term}» (отдельный токен)",
  reasonTextContainsTerm: "Текст содержит «{term}»",
  reasonEmptyText: "Пустой текст",
  reasonComment: "Строка является комментарием (Comment)",
  reasonTags: "Текст содержит теги",
  signText: "Надпись",
  toggleSignStatus: "Переключить статус надписи",
};

export type TranslationSchema = typeof ru;
