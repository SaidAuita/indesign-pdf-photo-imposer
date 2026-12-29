#target indesign
// ============================================================================
// PDF_Photo_Imposer.jsx — Fast PDF & Batch Photo Folder Imposition for InDesign
// Version: v8.13
// Author: Said Auita (https://github.com/SaidAuita/indesign-pdf-photo-imposer)
// More Tools: https://ph-cu-s.com/tools
// ============================================================================

var SCRIPT_VERSION = "v8.13";

(function () {
    // ------------------------------------------------------------------------
    // 1. LIGHTWEIGHT JSON PARSER / STRINGIFIER (EXTENDSCRIPT ES3 SAFE)
    // ------------------------------------------------------------------------
    var JSONLite = {
        stringify: function (obj) {
            if (obj === null || obj === undefined) return "null";
            var t = typeof obj;
            if (t === "number") return isFinite(obj) ? String(obj) : "null";
            if (t === "boolean") return obj ? "true" : "false";
            if (t === "string") {
                return '"' + obj
                    .replace(/\\/g, "\\\\")
                    .replace(/"/g, '\\"')
                    .replace(/\r/g, "\\r")
                    .replace(/\n/g, "\\n")
                    .replace(/\t/g, "\\t") + '"';
            }
            if (obj instanceof Array) {
                var arr = [];
                for (var i = 0; i < obj.length; i++) arr.push(JSONLite.stringify(obj[i]));
                return "[" + arr.join(",") + "]";
            }
            if (t === "object") {
                var pairs = [];
                for (var k in obj) {
                    if (obj.hasOwnProperty(k) && typeof obj[k] !== "function" && obj[k] !== undefined) {
                        pairs.push(JSONLite.stringify(String(k)) + ":" + JSONLite.stringify(obj[k]));
                    }
                }
                return "{" + pairs.join(",") + "}";
            }
            return "null";
        },
        parse: function (str) {
            if (!str || typeof str !== "string") return null;
            var s = str.replace(/^\uFEFF/, "").replace(/^\s+|\s+$/g, "");
            if (!s) return null;
            return eval("(" + s + ")");
        }
    };

    function parseNum(val, fallback) {
        if (typeof val === "number") return isNaN(val) ? (fallback || 0) : val;
        if (typeof val === "string") {
            var v = parseFloat(val.replace(/,/g, ".").replace(/^\s+|\s+$/g, ""));
            return isNaN(v) ? (fallback || 0) : v;
        }
        return fallback || 0;
    }

    function fmtNum(val, dec) {
        var d = (dec !== undefined) ? dec : 1;
        var f = Math.pow(10, d);
        return String(Math.round(val * f) / f);
    }

    function mmToIn(val, decimals) {
        var factor = Math.pow(10, decimals !== undefined ? decimals : 3);
        return Math.round((val / 25.4) * factor) / factor;
    }

    function inToMm(val, decimals) {
        var factor = Math.pow(10, decimals !== undefined ? decimals : 1);
        return Math.round((val * 25.4) * factor) / factor;
    }

    function fmtLoc(template) {
        var s = String(template || "");
        for (var i = 1; i < arguments.length; i++) {
            s = s.split("{" + (i - 1) + "}").join(String(arguments[i]));
        }
        return s;
    }

    // ------------------------------------------------------------------------
    // 2. LOCALIZATION (10 LANGUAGES: RU, EN, DE, FR, ES, IT, PT, PL, ZH, JA)
    //    ZERO 4-BYTE EMOJIS (BMP ONLY)
    // ------------------------------------------------------------------------
    var LANG_LIST = [
        { code: "ru", name: "Русский" },
        { code: "en", name: "English" },
        { code: "de", name: "Deutsch" },
        { code: "fr", name: "Français" },
        { code: "es", name: "Español" },
        { code: "it", name: "Italiano" },
        { code: "pt", name: "Português" },
        { code: "pl", name: "Polski" },
        { code: "zh", name: "中文 (简体)" },
        { code: "ja", name: "日本語" }
    ];

    var LOC = {
        ru: {
            title: "PDF & Photo Imposer " + SCRIPT_VERSION + " — Быстрый спуск PDF и папок с фото",
            unit_mm: "мм",
            unit_in: "in",
            lbl_units: "Единицы:",
            lbl_lang: "Язык:",
            pnl_presets: "★ Рабочие пресеты спуска — вызов в 1 клик",
            lbl_preset: "Пресет:",
            btn_preset_save: "+ Записать...",
            btn_preset_upd: "↻ Обновить",
            btn_preset_pin: "★ В слот 1",
            tip_preset_del: "Удалить выбранный пресет",
            slot_empty: "+ Слот ",
            pnl_source: "1. Источник макетов (Многостраничный PDF или Папка с PDF / картинками)",
            rdo_pdf: "Один PDF-файл",
            rdo_folder: "Папка (PDF + JPG/PNG/TIF/PSD/AI)",
            chk_subfolders: "+ Подпапки (3 ур.)",
            tip_subfolders: "Искать поддерживаемые файлы также во вложенных подпапках (до 3-го уровня глубины)",
            tip_source_path: "Вставьте путь к файлу или папке (Ctrl+V) и нажмите Enter, либо выберите кнопкой справа",
            src_err_path_not_found: "▲ Путь не найден: {0}",
            src_subdirs_lbl: ", подпапок: ",
            src_fb_common_lbl: ", лицо/оборот: {0}+1 общ.",
            src_fb_paired_lbl: ", лицо/оборот: {0}/{1} пар",
            warn_unmatched_backs: "В папке back не найден оборот по имени файла для {0} шт.: {1}",
            warn_large_batch: "Большое количество полос к спуску: {0} шт. (печатных листов: {1}) — сборка документа может занять некоторое время",
            btn_date_filter: "◷ Фильтр дат...",
            tip_date_filter: "Отобрать файлы для печати по дате создания/изменения или дате съёмки EXIF (с / по)",
            src_date_filtered_lbl: ", по датам: {0}/{1}",
            src_err_date_empty: "▲ По фильтру дат ({0}) подходит 0 из {1} файлов! Измените период на кнопке «★ ...»",
            df_title: "◷ Фильтр отбора файлов по датам (С / По)",
            df_chk_enable: "Включить фильтр по датам",
            df_lbl_mode: "Источник даты:",
            df_modes: [
                "1. Дата создания файла (Created)",
                "2. Дата изменения файла (Modified)",
                "3. Из EXIF съёмки (если нет — дата файла)",
                "4. Только из EXIF (без EXIF — пропуск)"
            ],
            df_pnl_quick: "Быстрый выбор периода",
            df_quick_btns: ["7 дн.", "1 мес.", "2 мес.", "3 мес.", "6 мес.", "1 год", "Этот мес.", "Даты папки"],
            df_pnl_from: "С даты (начало, включительно)",
            df_pnl_to: "По дату (конец, включительно)",
            df_btn_today: "Сегодня",
            df_btn_reset: "Сбросить фильтр",
            df_btn_apply: "✓ Применить фильтр",
            df_months: ["Январь", "Февраль", "Март", "Апрель", "Май", "Июнь", "Июль", "Август", "Сентябрь", "Октябрь", "Ноябрь", "Декабрь"],
            df_weekdays: ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"],
            df_status_off: "ℹ Фильтр выключен — в работу пойдут все файлы ({0})",
            df_status_match: "✓ Подходит файлов: {0} из {1}{2}",
            df_status_zero: "▲ За выбранный период подходит 0 из {0} файлов!{1}",
            df_status_nodir: "✓ Выбран период: {0} — применится при открытии папки",
            df_folder_span: "  |  В папке: {0} .. {1} (с EXIF: {2})",
            df_badge_from: "с {0}",
            df_badge_to: "по {0}",
            scheme_sheets_nup: "✓ Печатных листов ({3}): {0} шт.  |  {1}  |  По {2} мест на листе{4}",
            scheme_sheets_repeat: "✓ Печатных листов ({3}): {0} шт.  |  {1}  |  Повтор каждой полосы × {2} на листе",
            scheme_sides_40: "4+0 ({0} стор.)",
            scheme_sides_44: "4+4 ({0} стор.)",
            scheme_empty_slots: ", пустых мест на посл. листе: {0}",
            btn_impose_sheets: "{0} ({1} л.)",
            scheme_print_ok: "✓ Спущенный блок (без обрезных): {0} × {1} {2}  |  {3}: {4} × {5} {2}",
            scheme_print_err: "▲ Не влезает в лист {6}×{7} {2}! Блок: {0} × {1} {2}  |  {3}: {4} × {5} {2}",
            scheme_full_marks_slug: "С обрезными + инфо",
            scheme_full_marks_only: "С обрезными (без инфо)",
            scheme_full_slug_only: "Без обрезных + инфо",
            scheme_full_none: "Обрезные и инфо выкл.",
            lbl_multisize: "Мультиразмер:",
            multisize_modes: [
                "1. Выкл — единый размер ячейки W×H",
                "2. Авто (папка / имя / DPI) → Отдельные листы по группам",
                "3. Авто (папка / имя / DPI) → Сборный лист под гильотину"
            ],
            multisize_short: ["", "Группы размеров", "Гильотина (сквозной рез)"],
            scheme_sheets_multi: "✓ Печатных листов ({0}): {1} шт.  |  {2}  |  Форматов: {3} ({4})",
            prev_cell_multi: "Форматы ({0}): {1}  |  Вылет: {2} {3}",
            prev_grid_multi: "На листе: {0} шт. ({1})  |  {2}  |  Листов: {3}",
            err_multisize_overflow: "Формат {0} {1} превышает размер печатного листа {2}×{3} {1}!",
            btn_browse_pdf: "PDF...",
            btn_browse_dir: "Папка...",
            btn_rescan: "↻",
            tip_rescan: "Пересканировать выбранный файл или папку",
            btn_check: "✓ Проверить все",
            tip_check: "Проверить все файлы в папке на целостность и совпадение размеров",
            no_source_pdf: "PDF-файл не выбран — вставьте путь или нажмите «PDF...»",
            no_source_dir: "Папка не выбрана — вставьте путь или нажмите «Папка...»",
            pnl_scheme: "2. Схема раскладки и двусторонняя печать",
            lbl_scheme: "Раскладка:",
            schemes: [
                "1. Постранично подряд (1, 2, 3, 4...)",
                "2. Комплектами — повтор на весь лист (Step & Repeat)",
                "3. Комплектами — сквозная стопа (Cut & Stack)"
            ],
            short_schemes: ["Постранично", "Повтор комплектами", "Сквозная стопа"],
            lbl_sides: "Печать:",
            sides: [
                "4+0 (Односторонний)",
                "4+4 (Пары Лицо/Оборот: 1-2, 3-4...)",
                "4+4 (Общий оборот: последняя стр./файл)"
            ],
            chk_rot_back: "Оборот 180°",
            lbl_copies: "Копий каждого:",
            lbl_total_items: "Полос в работу:",
            pnl_card: "3. Размер ячейки макета (с вылетами) и масштабирование",
            lbl_card_w: "Ячейка W:",
            lbl_card_h: "× H:",
            btn_from_src: "Из файла",
            tip_from_src: "Подставить размер из выбранного PDF или 1-го файла папки",
            lbl_photo_presets: "Фото (+вылет):",
            lbl_photo_bleed_tag: "(+2×{0} {1} вылет)",
            tip_photo_preset: "Обрезной {0}×{1} {4} + вылеты (2×{2}) = ячейка {3} {4}",
            lbl_fit: "Вписывание:",
            fits: [
                "Заполнить пропорционально (Fill)",
                "Вписать целиком без обрезки (Fit)",
                "С безопасным отступом (Inset)",
                "100% без масштаба (По центру)"
            ],
            lbl_inset: "Отступ:",
            lbl_autorot: "Автоповорот:",
            autorots: ["Против часовой (–90°)", "По часовой (+90°)", "Выкл (0°)"],
            pnl_sheet: "4. Печатный лист, сетка и метки реза",
            lbl_sheet_w: "Лист W:",
            lbl_sheet_h: "H:",
            chk_auto_grid: "Авто-сетка",
            lbl_cols: "Кол.:",
            lbl_rows: "× Стр.:",
            btn_auto_grid: "⚡ Авто",
            lbl_gaps: "Зазор Г/В:",
            lbl_margins: "Поля X/Y:",
            btn_center: "Центр",
            chk_marks: "Метки реза",
            lbl_bleed: "Вылет:",
            tip_bleed_preset: "Вылет: {0} мм",
            lbl_offset: "Отступ:",
            lbl_mark_len: "Длина:",
            lbl_mark_wt: "Толщ.:",
            chk_slug: "Инфо-слаг",
            lbl_theme: "Тема превью:",
            themes: ["Темная", "Светлая"],
            btn_flip_sheet: "⇄ Лист W↔H",
            btn_cancel: "Закрыть",
            btn_impose: "► СПУСТИТЬ НА ЛИСТ",
            nav_sheet: "Лист ",
            nav_of: " из ",
            nav_front: "Сторона 1 (Лицо)",
            nav_back: "Сторона 2 (Оборот)",
            default_presets: [
                "Визитка 94×54 SRA3 (Авто)",
                "Фото 10×15 (+2мм) SRA3",
                "Комплекты А5 152×214 SRA3 4+4",
                "Стопа А6 109×152 SRA3 (Cut&Stack)"
            ],
            err_dims_zero: "Размеры ячейки и печатного листа должны быть больше 0!",
            err_bleed_neg: "Вылет не может быть отрицательным!",
            err_bleed_exceeds: "Вылет ({0}×2) больше или равен размеру ячейки ({1}×{2})!",
            err_inset_exceeds: "Отступ Inset превышает половину ячейки!",
            warn_inset_lt_bleed: "Отступ Inset меньше вылета (останется под обрез)",
            hint_flip_sheet: " (Поверните лист ⇄!)",
            err_grid_overflow: "Сетка {0}×{1} ({2}×{3}) не помещается на лист {4}×{5} {6} (+{7}/+{8}){9}",
            warn_marks_edge: "Метки реза ({0} {1}) частично выходят за край бумаги (поля {2}/{3})",
            warn_odd_parity: "Нечётное число полос ({0}) в режиме 4+4 пар — последний оборот пустой",
            warn_broken_files: "Битых/пустых файлов в папке: {0}",
            warn_mixed_dims: "Разные размеры файлов в папке ({0} шт.) — будут вписаны по режиму «Вписывание»",
            status_warn_sheets: "▲ {0}  |  Листов: {1}",
            status_duplex_flats: " ({0} сторон 4+4)",
            status_ok_summary: "✓ Сетка {0}×{1} ({2} на листе)  |  Поля: {3} / {4} {5}  |  Бумаги: {6} л.{7}",
            prev_sheet_overflow: "▲ ВЫХОД ЗА ЛИСТ ({0}×{1} {2}): сетка {3}×{4}",
            prev_sheet_info: "Печатный лист: {0} × {1} {2}  |  Поля: {3} / {4} {2}",
            prev_cell_info: "Ячейка: {0}×{1} {2} (обрезной {3}×{4}, выл. {5})",
            prev_grid_info: "Сетка: {0}×{1} ({2} мест)  |  {3}  |  Листов: {4}",
            src_info_pdf: "ℹ Выберите PDF-файл для спуска (предпросмотр работает в демо-режиме)",
            src_err_pdf: "▲ Не удалось прочитать PDF: {0}",
            src_ok_pdf: "✓ PDF: {0}  |  Страниц: {1}  |  Размер (с выл.): {2} × {3} {4}",
            src_info_dir: "ℹ Выберите папку с одностраничными PDF или растровыми файлами (JPG, PNG, TIF, PSD)",
            src_err_dir_empty: "▲ В выбранной папке нет поддерживаемых файлов (PDF, JPG, PNG, TIF, PSD, AI)!",
            src_dpi_note: " [авто 300 DPI из {0}×{1}px]",
            src_raster_lbl: ", Растр: ",
            src_pages_lbl: ", полос: ",
            src_rot_lbl: ", ↻90°: ",
            warn_better_orient: "Совет: поверните лист ⇄ — поместится {0} шт. вместо {1}!",
            src_warn_dir: "▲ Файлов: {0} ({1}) | Отличаются/битые: {2} шт.",
            src_ok_dir: "✓ Файлов: {0} ({1})  |  Размер: {2}×{3} {4}{5}",
            dlg_select_pdf: "Выберите PDF-файл для спуска",
            dlg_select_dir: "Выберите папку с одностраничными PDF или картинками (JPG/PNG/TIF/PSD)",
            title_preflight: "Проверка файлов (Pre-Flight)",
            msg_preflight_ok: "Проверка успешно завершена!\n\n• Всего файлов проверено: {0}\n• Всего полос к спуску: {1}\n• Битых файлов: 0\n• Расхождений по размеру: 0 (все файлы совпадают!)",
            msg_preflight_broken: "Поврежденные/пустые файлы ({0}):\n  • {1}",
            msg_preflight_mismatch: "Файлы другого размера ({0}):\n  • {1}",
            msg_preflight_tip: "\nСовет: в режиме «Заполнить пропорционально (Fill)» или «Вписать (Fit)» они будут автоматически отмасштабированы под размер ячейки.",
            prompt_preset_name: "Введите название рабочего пресета:",
            confirm_preset_upd: "Обновить пресет «{0}» текущими настройками?",
            confirm_preset_del: "Удалить пресет «{0}»?",
            err_no_valid_dir: "В выбранной папке нет подходящих файлов для спуска!",
            warn_impose_broken: "• Пропущено поврежденных файлов: {0}\n  {1}",
            warn_impose_mismatch: "• Файлов другого размера: {0}\n  {1}",
            confirm_impose_scale: "\nПродолжить спуск с масштабированием под ячейку?",
            err_no_pages: "Источник не содержит страниц для спуска!",
            title_preflight_err: "Ошибка Pre-Flight",
            err_geom_prefix: "Ошибка геометрии спуска:\n\n• ",
            confirm_warn_prefix: "Обратите внимание:\n\n• ",
            confirm_warn_suffix: "\n\nПродолжить спуск?"
        },
        en: {
            title: "PDF & Photo Imposer " + SCRIPT_VERSION + " — Fast PDF & Photo Folder Imposition",
            unit_mm: "mm",
            unit_in: "in",
            lbl_units: "Units:",
            lbl_lang: "Lang:",
            pnl_presets: "★ One-Click Imposition Job Presets",
            lbl_preset: "Preset:",
            btn_preset_save: "+ Save New...",
            btn_preset_upd: "↻ Update",
            btn_preset_pin: "★ Pin #1",
            tip_preset_del: "Delete selected preset",
            slot_empty: "+ Slot ",
            pnl_source: "1. Artwork Source (Multi-Page PDF or Folder of PDFs / Raster Images)",
            rdo_pdf: "Single PDF File",
            rdo_folder: "Folder (PDF + JPG/PNG/TIF/PSD/AI)",
            chk_subfolders: "+ Subfolders (3 lvl)",
            tip_subfolders: "Also scan supported files inside nested subfolders (up to 3 levels deep)",
            tip_source_path: "Paste a file or folder path (Ctrl+V) and press Enter, or use the Browse button",
            src_err_path_not_found: "▲ Path not found: {0}",
            src_subdirs_lbl: ", subdirs: ",
            src_fb_common_lbl: ", face/back: {0}+1 shared",
            src_fb_paired_lbl: ", face/back: {0}/{1} pairs",
            warn_unmatched_backs: "No matching back file by name in 'back' folder for {0} item(s): {1}",
            warn_large_batch: "Large number of items to impose: {0} (print sheets: {1}) — building the document may take some time",
            btn_date_filter: "◷ Date Filter...",
            tip_date_filter: "Filter files to print by file creation/modification date or EXIF capture date (From / To)",
            src_date_filtered_lbl: ", by date: {0}/{1}",
            src_err_date_empty: "▲ Date filter ({0}) matched 0 of {1} files! Click '★ ...' button to adjust range",
            df_title: "◷ Filter Files by Date Range (From / To)",
            df_chk_enable: "Enable Date Range Filter",
            df_lbl_mode: "Date Source:",
            df_modes: [
                "1. File Creation Date (Created)",
                "2. File Modification Date (Modified)",
                "3. EXIF Capture Date (fallback: file date)",
                "4. Strict EXIF Capture Date Only"
            ],
            df_pnl_quick: "One-Click Quick Periods",
            df_quick_btns: ["7 Days", "1 Month", "2 Months", "3 Months", "6 Months", "1 Year", "This Month", "Folder Span"],
            df_pnl_from: "From Date (inclusive)",
            df_pnl_to: "To Date (inclusive)",
            df_btn_today: "Today",
            df_btn_reset: "Reset Filter",
            df_btn_apply: "✓ Apply Filter",
            df_months: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"],
            df_weekdays: ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"],
            df_status_off: "ℹ Filter disabled — all folder files will be used ({0})",
            df_status_match: "✓ Matching files: {0} of {1}{2}",
            df_status_zero: "▲ 0 of {0} files match the selected period!{1}",
            df_status_nodir: "✓ Selected period: {0} — will apply when a folder is loaded",
            df_folder_span: "  |  In folder: {0} .. {1} (with EXIF: {2})",
            df_badge_from: "from {0}",
            df_badge_to: "to {0}",
            scheme_sheets_nup: "✓ Print Sheets ({3}): {0}  |  {1}  |  {2}-up per sheet{4}",
            scheme_sheets_repeat: "✓ Print Sheets ({3}): {0}  |  {1}  |  Each item repeated × {2} per sheet",
            scheme_sides_40: "4+0 ({0} flats)",
            scheme_sides_44: "4+4 ({0} flats)",
            scheme_empty_slots: ", empty slots on last sheet: {0}",
            btn_impose_sheets: "{0} ({1} sh.)",
            scheme_print_ok: "✓ Imposed block (no marks): {0} × {1} {2}  |  {3}: {4} × {5} {2}",
            scheme_print_err: "▲ Exceeds sheet {6}×{7} {2}! Block: {0} × {1} {2}  |  {3}: {4} × {5} {2}",
            scheme_full_marks_slug: "With crop marks + info",
            scheme_full_marks_only: "With crop marks (no info)",
            scheme_full_slug_only: "No crop marks + info",
            scheme_full_none: "Marks & info off",
            lbl_multisize: "Multi-size:",
            multisize_modes: [
                "1. Off — Single uniform cell W×H",
                "2. Auto (folder / name / DPI) → Separate sheets per size",
                "3. Auto (folder / name / DPI) → Guillotine mixed sheets"
            ],
            multisize_short: ["", "Grouped by Size", "Guillotine Through-Cut"],
            scheme_sheets_multi: "✓ Print Sheets ({0}): {1}  |  {2}  |  Formats: {3} ({4})",
            prev_cell_multi: "Formats ({0}): {1}  |  Bleed: {2} {3}",
            prev_grid_multi: "On sheet: {0} pcs ({1})  |  {2}  |  Sheets: {3}",
            err_multisize_overflow: "Format {0} {1} exceeds print sheet {2}×{3} {1}!",
            btn_browse_pdf: "PDF...",
            btn_browse_dir: "Folder...",
            btn_rescan: "↻",
            tip_rescan: "Rescan selected PDF file or folder",
            btn_check: "✓ Check Files",
            tip_check: "Verify all files in folder for integrity and size consistency",
            no_source_pdf: "No PDF selected — paste path or click 'PDF...'",
            no_source_dir: "No folder selected — paste path or click 'Folder...'",
            pnl_scheme: "2. Layout Scheme & Duplex Mode",
            lbl_scheme: "Scheme:",
            schemes: [
                "1. Sequential N-Up (1, 2, 3, 4...)",
                "2. Sets — Step & Repeat (Full sheet per page)",
                "3. Sets — Cut & Stack (No-collate stack order)"
            ],
            short_schemes: ["Sequential", "Step & Repeat Sets", "Cut & Stack"],
            lbl_sides: "Print:",
            sides: [
                "4+0 (Single-sided Simplex)",
                "4+4 (Front/Back Pairs: 1-2, 3-4...)",
                "4+4 (Common Back: Last page/file)"
            ],
            chk_rot_back: "Rotate Back 180°",
            lbl_copies: "Copies each:",
            lbl_total_items: "Items to impose:",
            pnl_card: "3. Cell Size (incl. Bleed) & Scaling",
            lbl_card_w: "Cell W:",
            lbl_card_h: "× H:",
            btn_from_src: "From File",
            tip_from_src: "Read dimensions from active PDF or 1st file in folder",
            lbl_photo_presets: "Photo (+bleed):",
            lbl_photo_bleed_tag: "(+2×{0} {1} bleed)",
            tip_photo_preset: "Trim {0}×{1} {4} + bleed (2×{2}) = cell {3} {4}",
            lbl_fit: "Fitting:",
            fits: [
                "Fill Cell Proportionally (Fill)",
                "Fit Entirely Without Cropping (Fit)",
                "Fit with Safe Inner Margin (Inset)",
                "100% Original Scale (Center)"
            ],
            lbl_inset: "Inset:",
            lbl_autorot: "Auto-rotate:",
            autorots: ["Counter-clockwise (–90°)", "Clockwise (+90°)", "Off (0°)"],
            pnl_sheet: "4. Print Sheet, Grid & Crop Marks",
            lbl_sheet_w: "Sheet W:",
            lbl_sheet_h: "H:",
            chk_auto_grid: "Auto-Grid",
            lbl_cols: "Cols:",
            lbl_rows: "× Rows:",
            btn_auto_grid: "⚡ Auto",
            lbl_gaps: "Gap X/Y:",
            lbl_margins: "Margin X/Y:",
            btn_center: "Center",
            chk_marks: "Crop Marks",
            lbl_bleed: "Bleed:",
            tip_bleed_preset: "Bleed: {0} mm",
            lbl_offset: "Offset:",
            lbl_mark_len: "Length:",
            lbl_mark_wt: "Weight:",
            chk_slug: "Info Slug",
            lbl_theme: "Preview Theme:",
            themes: ["Dark", "Light"],
            btn_flip_sheet: "⇄ Flip Sheet",
            btn_cancel: "Close",
            btn_impose: "► IMPOSE TO SHEET",
            nav_sheet: "Sheet ",
            nav_of: " of ",
            nav_front: "Side 1 (Front)",
            nav_back: "Side 2 (Back)",
            default_presets: [
                "Business Card 94×54 SRA3 (Auto)",
                "Photo 10×15 (+2mm) SRA3",
                "A5 Sets 152×214 SRA3 4+4",
                "A6 Stack 109×152 SRA3 (Cut&Stack)"
            ],
            err_dims_zero: "Cell and print sheet dimensions must be > 0!",
            err_bleed_neg: "Bleed cannot be negative!",
            err_bleed_exceeds: "Bleed ({0}×2) exceeds cell size ({1}×{2})!",
            err_inset_exceeds: "Inset exceeds half of cell dimensions!",
            warn_inset_lt_bleed: "Inset is smaller than bleed",
            hint_flip_sheet: " (Try Flip Sheet ⇄!)",
            err_grid_overflow: "Grid {0}×{1} ({2}×{3}) exceeds sheet {4}×{5} {6} (+{7}/+{8}){9}",
            warn_marks_edge: "Crop marks ({0} {1}) extend past sheet edge (margins {2}/{3})",
            warn_odd_parity: "Odd item count ({0}) in 4+4 pairs mode — last back is blank",
            warn_broken_files: "Broken/empty files in folder: {0}",
            warn_mixed_dims: "Mixed file dimensions in folder ({0}) — scaled via Fitting mode",
            status_warn_sheets: "▲ {0}  |  Sheets: {1}",
            status_duplex_flats: " ({0} flats 4+4)",
            status_ok_summary: "✓ Grid {0}×{1} ({2}-up)  |  Margins: {3} / {4} {5}  |  Paper: {6} sh.{7}",
            prev_sheet_overflow: "▲ SHEET OVERFLOW ({0}×{1} {2}): grid {3}×{4}",
            prev_sheet_info: "Print Sheet: {0} × {1} {2}  |  Margins: {3} / {4} {2}",
            prev_cell_info: "Cell: {0}×{1} {2} (trim {3}×{4}, bleed {5})",
            prev_grid_info: "Grid: {0}×{1} ({2}-up)  |  {3}  |  Sheets: {4}",
            src_info_pdf: "ℹ Select a PDF file to impose (preview showing demo layout)",
            src_err_pdf: "▲ Failed to read PDF: {0}",
            src_ok_pdf: "✓ PDF: {0}  |  Pages: {1}  |  Size (w/ bleed): {2} × {3} {4}",
            src_info_dir: "ℹ Select a folder containing PDFs or raster images (JPG, PNG, TIF, PSD)",
            src_err_dir_empty: "▲ No supported files (PDF, JPG, PNG, TIF, PSD, AI) found in folder!",
            src_dpi_note: " [auto 300 DPI from {0}×{1}px]",
            src_raster_lbl: ", Raster: ",
            src_pages_lbl: ", pages: ",
            src_rot_lbl: ", ↻90°: ",
            warn_better_orient: "Tip: flip sheet ⇄ to fit {0}-up instead of {1}-up!",
            src_warn_dir: "▲ Files: {0} ({1}) | Mismatched/broken: {2}",
            src_ok_dir: "✓ Files: {0} ({1})  |  Size: {2}×{3} {4}{5}",
            dlg_select_pdf: "Select PDF file for imposition",
            dlg_select_dir: "Select folder with PDFs or raster images",
            title_preflight: "Pre-Flight Check",
            msg_preflight_ok: "Pre-flight check passed!\n\n• Total files verified: {0}\n• Total items to impose: {1}\n• Corrupted files: 0\n• Size mismatches: 0 (all files match!)",
            msg_preflight_broken: "Corrupted/empty files ({0}):\n  • {1}",
            msg_preflight_mismatch: "Files with different dimensions ({0}):\n  • {1}",
            msg_preflight_tip: "\nTip: With 'Fill' or 'Fit' mode selected, differing files will be automatically scaled to the target cell.",
            prompt_preset_name: "Enter job preset name:",
            confirm_preset_upd: "Update preset '{0}' with current settings?",
            confirm_preset_del: "Delete preset '{0}'?",
            err_no_valid_dir: "No valid graphic/PDF files found in the selected folder!",
            warn_impose_broken: "• Skipped corrupted files: {0}\n  {1}",
            warn_impose_mismatch: "• Files with different size: {0}\n  {1}",
            confirm_impose_scale: "\nProceed with imposition scaling them to cell size?",
            err_no_pages: "Selected source contains no valid pages to impose!",
            title_preflight_err: "Pre-Flight Error",
            err_geom_prefix: "Imposition geometry error:\n\n• ",
            confirm_warn_prefix: "Please confirm:\n\n• ",
            confirm_warn_suffix: "\n\nProceed with imposition?"
        },
        de: {
            title: "PDF & Photo Imposer " + SCRIPT_VERSION + " — Schnelles Ausschießen von PDF & Foto-Ordnern",
            unit_mm: "mm",
            unit_in: "in",
            lbl_units: "Einheit:",
            lbl_lang: "Sprache:",
            pnl_presets: "★ Ausschieß-Vorlagen — 1-Klick-Aufruf",
            lbl_preset: "Vorlage:",
            btn_preset_save: "+ Speichern...",
            btn_preset_upd: "↻ Aktual.",
            btn_preset_pin: "★ Slot 1",
            tip_preset_del: "Ausgewählte Vorlage löschen",
            slot_empty: "+ Slot ",
            pnl_source: "1. Quelle (Mehrseitiges PDF oder Ordner mit PDFs / Bildern)",
            rdo_pdf: "Einzelne PDF-Datei",
            rdo_folder: "Ordner (PDF + JPG/PNG/TIF/PSD/AI)",
            chk_subfolders: "+ Unterordner (3 Eb.)",
            tip_subfolders: "Unterstützte Dateien auch in Unterordnern suchen (bis zu 3 Ebenen tief)",
            tip_source_path: "Datei- oder Ordnerpfad einfügen (Strg+V) und Enter drücken oder rechts auswählen",
            src_err_path_not_found: "▲ Pfad nicht gefunden: {0}",
            src_subdirs_lbl: ", Unterord.: ",
            src_fb_common_lbl: ", Vorder/Rück: {0}+1 gem.",
            src_fb_paired_lbl: ", Vorder/Rück: {0}/{1} Paare",
            warn_unmatched_backs: "Keine passende Rückseite nach Dateiname im 'back'-Ordner für {0} Stk.: {1}",
            warn_large_batch: "Große Anzahl an Seiten zum Ausschießen: {0} Stk. (Druckbogen: {1}) — die Erstellung kann etwas dauern",
            btn_date_filter: "◷ Datumsfilter...",
            tip_date_filter: "Dateien nach Erstellungs-/Änderungsdatum oder EXIF-Aufnahmedatum filtern (Von / Bis)",
            src_date_filtered_lbl: ", Datum: {0}/{1}",
            src_err_date_empty: "▲ Datumsfilter ({0}): 0 von {1} Dateien! Über Schaltfläche '★ ...' anpassen",
            df_title: "◷ Dateien nach Zeitraum filtern (Von / Bis)",
            df_chk_enable: "Datumsfilter aktivieren",
            df_lbl_mode: "Datumsquelle:",
            df_modes: [
                "1. Dateierstellungsdatum (Created)",
                "2. Dateiänderungsdatum (Modified)",
                "3. EXIF-Aufnahmedatum (Fallback: Datei)",
                "4. Nur EXIF-Aufnahmedatum (ohne überspr.)"
            ],
            df_pnl_quick: "Schnellauswahl Zeitraum",
            df_quick_btns: ["7 Tage", "1 Mon.", "2 Mon.", "3 Mon.", "6 Mon.", "1 Jahr", "Dieser Mon.", "Ordner-Daten"],
            df_pnl_from: "Datum VON (einschließlich)",
            df_pnl_to: "Datum BIS (einschließlich)",
            df_btn_today: "Heute",
            df_btn_reset: "Filter zurücksetzen",
            df_btn_apply: "✓ Filter anwenden",
            df_months: ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"],
            df_weekdays: ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"],
            df_status_off: "ℹ Filter deaktiviert — alle Dateien werden verwendet ({0})",
            df_status_match: "✓ Passende Dateien: {0} von {1}{2}",
            df_status_zero: "▲ 0 von {0} Dateien im gewählten Zeitraum!{1}",
            df_status_nodir: "✓ Zeitraum: {0} — wird beim Laden eines Ordners angewendet",
            df_folder_span: "  |  Im Ordner: {0} .. {1} (mit EXIF: {2})",
            df_badge_from: "ab {0}",
            df_badge_to: "bis {0}",
            scheme_sheets_nup: "✓ Druckbogen ({3}): {0} Stk.  |  {1}  |  {2} Nutzen pro Bogen{4}",
            scheme_sheets_repeat: "✓ Druckbogen ({3}): {0} Stk.  |  {1}  |  Wiederholung je × {2} pro Bogen",
            scheme_sides_40: "4+0 ({0} Seiten)",
            scheme_sides_44: "4+4 ({0} Seiten)",
            scheme_empty_slots: ", freie Plätze auf letztem Bogen: {0}",
            btn_impose_sheets: "{0} ({1} Bg.)",
            scheme_print_ok: "✓ Nutzenblock (ohne Marken): {0} × {1} {2}  |  {3}: {4} × {5} {2}",
            scheme_print_err: "▲ Überschreitet Bogen {6}×{7} {2}! Block: {0} × {1} {2}  |  {3}: {4} × {5} {2}",
            scheme_full_marks_slug: "Mit Marken + Info",
            scheme_full_marks_only: "Mit Marken (ohne Info)",
            scheme_full_slug_only: "Ohne Marken + Info",
            scheme_full_none: "Marken & Info aus",
            lbl_multisize: "Multiformat:",
            multisize_modes: [
                "1. Aus — Einheitliche Zellengröße B×H",
                "2. Auto (Ordner / Name / DPI) → Separate Bogen je Größe",
                "3. Auto (Ordner / Name / DPI) → Sammelform (Guillotine-Schnitt)"
            ],
            multisize_short: ["", "Größengruppen", "Guillotine-Schnitt"],
            scheme_sheets_multi: "✓ Druckbogen ({0}): {1} Stk.  |  {2}  |  Formate: {3} ({4})",
            prev_cell_multi: "Formate ({0}): {1}  |  Anschn.: {2} {3}",
            prev_grid_multi: "Auf Bogen: {0} Stk. ({1})  |  {2}  |  Bogen: {3}",
            err_multisize_overflow: "Format {0} {1} überschreitet Druckbogen {2}×{3} {1}!",
            btn_browse_pdf: "PDF...",
            btn_browse_dir: "Ordner...",
            btn_rescan: "↻",
            tip_rescan: "Ausgewählte PDF-Datei oder Ordner neu scannen",
            btn_check: "✓ Alle prüfen",
            tip_check: "Alle Dateien im Ordner auf Integrität und einheitliche Größe prüfen",
            no_source_pdf: "Kein PDF gewählt — Pfad einfügen oder 'PDF...' klicken",
            no_source_dir: "Kein Ordner gewählt — Pfad einfügen oder 'Ordner...' klicken",
            pnl_scheme: "2. Ausschießschema & Duplexdruck",
            lbl_scheme: "Schema:",
            schemes: [
                "1. Fortlaufend N-Up (1, 2, 3, 4...)",
                "2. Sätze — Nutzenwiederholung (Step & Repeat)",
                "3. Sätze — Stapelschnitt (Cut & Stack)"
            ],
            short_schemes: ["Fortlaufend", "Step & Repeat", "Cut & Stack"],
            lbl_sides: "Druck:",
            sides: [
                "4+0 (Einseitig Simplex)",
                "4+4 (Vorder-/Rückseite: 1-2, 3-4...)",
                "4+4 (Gemeinsame Rückseite: letzte Seite)"
            ],
            chk_rot_back: "Rückseite 180°",
            lbl_copies: "Kopien je:",
            lbl_total_items: "Seiten gesamt:",
            pnl_card: "3. Zellengröße (inkl. Anschnitt) & Skalierung",
            lbl_card_w: "Zelle B:",
            lbl_card_h: "× H:",
            btn_from_src: "Aus Datei",
            tip_from_src: "Abmessungen aus gewähltem PDF oder 1. Datei übernehmen",
            lbl_photo_presets: "Foto (+Anschn.):",
            lbl_photo_bleed_tag: "(+2×{0} {1} Anschn.)",
            tip_photo_preset: "Endformat {0}×{1} {4} + Anschnitt (2×{2}) = Zelle {3} {4}",
            lbl_fit: "Einpassen:",
            fits: [
                "Proportional füllen (Fill)",
                "Vollständig einpassen ohne Beschnitt (Fit)",
                "Mit Sicherheitsabstand (Inset)",
                "100% Originalgröße (Zentriert)"
            ],
            lbl_inset: "Einzug:",
            lbl_autorot: "Auto-Dreh.:",
            autorots: ["Gegen Uhrzeigersinn (–90°)", "Im Uhrzeigersinn (+90°)", "Aus (0°)"],
            pnl_sheet: "4. Druckbogen, Raster & Schnittmarken",
            lbl_sheet_w: "Bogen B:",
            lbl_sheet_h: "H:",
            chk_auto_grid: "Auto-Raster",
            lbl_cols: "Sp.:",
            lbl_rows: "× Zl.:",
            btn_auto_grid: "⚡ Auto",
            lbl_gaps: "Abst. X/Y:",
            lbl_margins: "Rand X/Y:",
            btn_center: "Mitte",
            chk_marks: "Schnittmarken",
            lbl_bleed: "Anschn.:",
            tip_bleed_preset: "Anschnitt: {0} mm",
            lbl_offset: "Abst.:",
            lbl_mark_len: "Länge:",
            lbl_mark_wt: "Stärke:",
            chk_slug: "Infozeile",
            lbl_theme: "Vorschau-Stil:",
            themes: ["Dunkel", "Hell"],
            btn_flip_sheet: "⇄ Bogen B↔H",
            btn_cancel: "Schließen",
            btn_impose: "► AUSSCHIESSEN",
            nav_sheet: "Bogen ",
            nav_of: " von ",
            nav_front: "Seite 1 (Vorderseite)",
            nav_back: "Seite 2 (Rückseite)",
            default_presets: [
                "Visitenkarte 94×54 SRA3 (Auto)",
                "Foto 10×15 (+2mm) SRA3",
                "A5-Sätze 152×214 SRA3 4+4",
                "A6-Stapel 109×152 SRA3 (Cut&Stack)"
            ],
            err_dims_zero: "Zellen- und Bogenmaße müssen größer als 0 sein!",
            err_bleed_neg: "Anschnitt darf nicht negativ sein!",
            err_bleed_exceeds: "Anschnitt ({0}×2) überschreitet die Zellengröße ({1}×{2})!",
            err_inset_exceeds: "Einzug (Inset) überschreitet die halbe Zellengröße!",
            warn_inset_lt_bleed: "Einzug (Inset) ist kleiner als der Anschnitt",
            hint_flip_sheet: " (Bogen drehen ⇄!)",
            err_grid_overflow: "Raster {0}×{1} ({2}×{3}) passt nicht auf Bogen {4}×{5} {6} (+{7}/+{8}){9}",
            warn_marks_edge: "Schnittmarken ({0} {1}) ragen über den Bogenrand hinaus (Ränder {2}/{3})",
            warn_odd_parity: "Ungerade Seitenanzahl ({0}) im 4+4-Paarmodus — letzte Rückseite leer",
            warn_broken_files: "Defekte/leere Dateien im Ordner: {0}",
            warn_mixed_dims: "Unterschiedliche Dateigrößen im Ordner ({0}) — werden eingepasst",
            status_warn_sheets: "▲ {0}  |  Bogen: {1}",
            status_duplex_flats: " ({0} Formen 4+4)",
            status_ok_summary: "✓ Raster {0}×{1} ({2} Nutzen)  |  Ränder: {3} / {4} {5}  |  Papier: {6} Bg.{7}",
            prev_sheet_overflow: "▲ BOGEN-ÜBERLAUF ({0}×{1} {2}): Raster {3}×{4}",
            prev_sheet_info: "Druckbogen: {0} × {1} {2}  |  Ränder: {3} / {4} {2}",
            prev_cell_info: "Zelle: {0}×{1} {2} (Endformat {3}×{4}, Anschn. {5})",
            prev_grid_info: "Raster: {0}×{1} ({2} Nutzen)  |  {3}  |  Bogen: {4}",
            src_info_pdf: "ℹ Wählen Sie eine PDF-Datei zum Ausschießen (Vorschau im Demomodus)",
            src_err_pdf: "▲ PDF konnte nicht gelesen werden: {0}",
            src_ok_pdf: "✓ PDF: {0}  |  Seiten: {1}  |  Größe (mit Anschn.): {2} × {3} {4}",
            src_info_dir: "ℹ Wählen Sie einen Ordner mit PDFs oder Rasterbildern (JPG, PNG, TIF, PSD)",
            src_err_dir_empty: "▲ Keine unterstützten Dateien (PDF, JPG, PNG, TIF, PSD, AI) im Ordner!",
            src_dpi_note: " [Auto 300 DPI aus {0}×{1}px]",
            src_raster_lbl: ", Raster: ",
            src_pages_lbl: ", Seiten: ",
            src_rot_lbl: ", ↻90°: ",
            warn_better_orient: "Tipp: Bogen drehen ⇄ für {0} statt {1} Nutzen!",
            src_warn_dir: "▲ Dateien: {0} ({1}) | Abweichend/defekt: {2}",
            src_ok_dir: "✓ Dateien: {0} ({1})  |  Größe: {2}×{3} {4}{5}",
            dlg_select_pdf: "PDF-Datei zum Ausschießen wählen",
            dlg_select_dir: "Ordner mit PDFs oder Bildern wählen",
            title_preflight: "Pre-Flight-Prüfung",
            msg_preflight_ok: "Prüfung erfolgreich abgeschlossen!\n\n• Geprüfte Dateien gesamt: {0}\n• Seiten zum Ausschießen: {1}\n• Defekte Dateien: 0\n• Größenabweichungen: 0 (alle Dateien stimmen überein!)",
            msg_preflight_broken: "Defekte/leere Dateien ({0}):\n  • {1}",
            msg_preflight_mismatch: "Dateien mit abweichender Größe ({0}):\n  • {1}",
            msg_preflight_tip: "\nTipp: Mit 'Fill' oder 'Fit' werden abweichende Dateien automatisch auf die Zelle skaliert.",
            prompt_preset_name: "Namen für die Arbeitsvorlage eingeben:",
            confirm_preset_upd: "Vorlage '{0}' mit aktuellen Einstellungen überschreiben?",
            confirm_preset_del: "Vorlage '{0}' löschen?",
            err_no_valid_dir: "Keine gültigen Grafik-/PDF-Dateien im ausgewählten Ordner!",
            warn_impose_broken: "• Übersprungene defekte Dateien: {0}\n  {1}",
            warn_impose_mismatch: "• Dateien mit anderer Größe: {0}\n  {1}",
            confirm_impose_scale: "\nAusschießen mit Skalierung auf Zellengröße fortsetzen?",
            err_no_pages: "Die gewählte Quelle enthält keine gültigen Seiten!",
            title_preflight_err: "Pre-Flight-Fehler",
            err_geom_prefix: "Geometriefehler beim Ausschießen:\n\n• ",
            confirm_warn_prefix: "Bitte bestätigen:\n\n• ",
            confirm_warn_suffix: "\n\nMit dem Ausschießen fortfahren?"
        },
        fr: {
            title: "PDF & Photo Imposer " + SCRIPT_VERSION + " — Imposition rapide de PDF et dossiers photo",
            unit_mm: "mm",
            unit_in: "in",
            lbl_units: "Unités :",
            lbl_lang: "Langue :",
            pnl_presets: "★ Préréglages d'imposition — accès en 1 clic",
            lbl_preset: "Prérégl.:",
            btn_preset_save: "+ Enreg...",
            btn_preset_upd: "↻ M. à j.",
            btn_preset_pin: "★ Slot 1",
            tip_preset_del: "Supprimer le préréglage sélectionné",
            slot_empty: "+ Slot ",
            pnl_source: "1. Source (PDF multipage ou Dossier de PDF / images matricielles)",
            rdo_pdf: "Fichier PDF unique",
            rdo_folder: "Dossier (PDF + JPG/PNG/TIF/PSD/AI)",
            chk_subfolders: "+ Sous-dossiers (3 niv.)",
            tip_subfolders: "Rechercher aussi les fichiers dans les sous-dossiers (jusqu'à 3 niveaux)",
            tip_source_path: "Collez un chemin de fichier ou dossier (Ctrl+V) puis Entrée, ou utilisez le bouton",
            src_err_path_not_found: "▲ Chemin introuvable : {0}",
            src_subdirs_lbl: ", sous-doss. : ",
            src_fb_common_lbl: ", recto/verso : {0}+1 comm.",
            src_fb_paired_lbl: ", recto/verso : {0}/{1} paires",
            warn_unmatched_backs: "Aucun verso correspondant par nom dans le dossier 'back' pour {0} élém. : {1}",
            warn_large_batch: "Grand nombre de pages à imposer : {0} (feuilles : {1}) — la génération peut prendre un certain temps",
            btn_date_filter: "◷ Filtre dates...",
            tip_date_filter: "Filtrer les fichiers par date de création/modification ou prise de vue EXIF (Du / Au)",
            src_date_filtered_lbl: ", par date : {0}/{1}",
            src_err_date_empty: "▲ Filtre de dates ({0}) : 0 sur {1} fichiers ! Ajustez via le bouton « ★ ... »",
            df_title: "◷ Filtrer les fichiers par période (Du / Au)",
            df_chk_enable: "Activer le filtre par dates",
            df_lbl_mode: "Source de date :",
            df_modes: [
                "1. Date de création du fichier (Created)",
                "2. Date de modification du fichier (Modified)",
                "3. Date de prise EXIF (repli : date fichier)",
                "4. Uniquement date EXIF (ignorer sans EXIF)"
            ],
            df_pnl_quick: "Périodes rapides en 1 clic",
            df_quick_btns: ["7 jours", "1 mois", "2 mois", "3 mois", "6 mois", "1 an", "Ce mois", "Dates dossier"],
            df_pnl_from: "Date DU (incluse)",
            df_pnl_to: "Date AU (incluse)",
            df_btn_today: "Auj.",
            df_btn_reset: "Réinitialiser",
            df_btn_apply: "✓ Appliquer le filtre",
            df_months: ["Janvier", "Février", "Mars", "Avril", "Mai", "Juin", "Juillet", "Août", "Septembre", "Octobre", "Novembre", "Décembre"],
            df_weekdays: ["Lu", "Ma", "Me", "Je", "Ve", "Sa", "Di"],
            df_status_off: "ℹ Filtre désactivé — tous les fichiers seront utilisés ({0})",
            df_status_match: "✓ Fichiers retenus : {0} sur {1}{2}",
            df_status_zero: "▲ 0 fichier sur {0} pour cette période !{1}",
            df_status_nodir: "✓ Période : {0} — s'appliquera à l'ouverture d'un dossier",
            df_folder_span: "  |  Dossier : {0} .. {1} (EXIF : {2})",
            df_badge_from: "du {0}",
            df_badge_to: "au {0}",
            scheme_sheets_nup: "✓ Feuilles d'impression ({3}) : {0}  |  {1}  |  {2} poses/feuille{4}",
            scheme_sheets_repeat: "✓ Feuilles d'impression ({3}) : {0}  |  {1}  |  Répétition × {2} par feuille",
            scheme_sides_40: "4+0 ({0} faces)",
            scheme_sides_44: "4+4 ({0} faces)",
            scheme_empty_slots: ", poses vides dern. feuille : {0}",
            btn_impose_sheets: "{0} ({1} f.)",
            scheme_print_ok: "✓ Bloc imposé (sans traits) : {0} × {1} {2}  |  {3} : {4} × {5} {2}",
            scheme_print_err: "▲ Dépasse la feuille {6}×{7} {2} ! Bloc : {0} × {1} {2}  |  {3} : {4} × {5} {2}",
            scheme_full_marks_slug: "Avec traits + info",
            scheme_full_marks_only: "Avec traits (sans info)",
            scheme_full_slug_only: "Sans traits + info",
            scheme_full_none: "Traits et info désact.",
            lbl_multisize: "Multiformat :",
            multisize_modes: [
                "1. Désactivé — Taille unique L×H",
                "2. Auto (dossier / nom / DPI) → Feuilles séparées par format",
                "3. Auto (dossier / nom / DPI) → Amalgame coupe massicot"
            ],
            multisize_short: ["", "Groupes formats", "Coupe massicot"],
            scheme_sheets_multi: "✓ Feuilles ({0}) : {1}  |  {2}  |  Formats : {3} ({4})",
            prev_cell_multi: "Formats ({0}) : {1}  |  F.p. : {2} {3}",
            prev_grid_multi: "Sur feuille : {0} poses ({1})  |  {2}  |  Feuilles : {3}",
            err_multisize_overflow: "Le format {0} {1} dépasse la feuille {2}×{3} {1} !",
            btn_browse_pdf: "PDF...",
            btn_browse_dir: "Dossier...",
            btn_rescan: "↻",
            tip_rescan: "Réanalyser le fichier PDF ou le dossier sélectionné",
            btn_check: "✓ Tout vérifier",
            tip_check: "Vérifier l'intégrité et la cohérence des tailles de tous les fichiers",
            no_source_pdf: "Aucun PDF — collez le chemin ou cliquez sur « PDF... »",
            no_source_dir: "Aucun dossier — collez le chemin ou cliquez sur « Dossier... »",
            pnl_scheme: "2. Schéma d'imposition et impression recto-verso",
            lbl_scheme: "Schéma :",
            schemes: [
                "1. Séquentiel N-Up (1, 2, 3, 4...)",
                "2. Jeux — Répétition sur feuille (Step & Repeat)",
                "3. Jeux — Pile continue (Cut & Stack)"
            ],
            short_schemes: ["Séquentiel", "Step & Repeat", "Cut & Stack"],
            lbl_sides: "Impression :",
            sides: [
                "4+0 (Recto seul Simplex)",
                "4+4 (Paires Recto/Verso : 1-2, 3-4...)",
                "4+4 (Verso commun : dernière page/fichier)"
            ],
            chk_rot_back: "Verso 180°",
            lbl_copies: "Exemplaires :",
            lbl_total_items: "Pages à traiter :",
            pnl_card: "3. Taille de cellule (fond perdu inclus) et mise à l'échelle",
            lbl_card_w: "Cellule L :",
            lbl_card_h: "× H :",
            btn_from_src: "Du fichier",
            tip_from_src: "Lire les dimensions du PDF actif ou du 1er fichier du dossier",
            lbl_photo_presets: "Photo (+f.perdu):",
            lbl_photo_bleed_tag: "(+2×{0} {1} f.p.)",
            tip_photo_preset: "Format fini {0}×{1} {4} + fond perdu (2×{2}) = cellule {3} {4}",
            lbl_fit: "Ajustement :",
            fits: [
                "Remplir proportionnellement (Fill)",
                "Ajuster entièrement sans rogner (Fit)",
                "Avec marge intérieure (Inset)",
                "100 % sans mise à l'échelle (Centré)"
            ],
            lbl_inset: "Marge int. :",
            lbl_autorot: "Rot. auto :",
            autorots: ["Sens antihoraire (–90°)", "Sens horaire (+90°)", "Désactivé (0°)"],
            pnl_sheet: "4. Feuille d'impression, grille et traits de coupe",
            lbl_sheet_w: "Feuille L :",
            lbl_sheet_h: "H :",
            chk_auto_grid: "Grille auto",
            lbl_cols: "Col. :",
            lbl_rows: "× Lgn :",
            btn_auto_grid: "⚡ Auto",
            lbl_gaps: "Écart X/Y :",
            lbl_margins: "Marge X/Y :",
            btn_center: "Centrer",
            chk_marks: "Traits coupe",
            lbl_bleed: "F. perdu :",
            tip_bleed_preset: "Fond perdu : {0} mm",
            lbl_offset: "Décal. :",
            lbl_mark_len: "Long. :",
            lbl_mark_wt: "Épais. :",
            chk_slug: "Ligne info",
            lbl_theme: "Thème aperçu :",
            themes: ["Sombre", "Clair"],
            btn_flip_sheet: "⇄ Feuille L↔H",
            btn_cancel: "Fermer",
            btn_impose: "► IMPOSER SUR FEUILLE",
            nav_sheet: "Feuille ",
            nav_of: " sur ",
            nav_front: "Face 1 (Recto)",
            nav_back: "Face 2 (Verso)",
            default_presets: [
                "Carte visite 94×54 SRA3 (Auto)",
                "Photo 10×15 (+2mm) SRA3",
                "Jeux A5 152×214 SRA3 4+4",
                "Pile A6 109×152 SRA3 (Cut&Stack)"
            ],
            err_dims_zero: "Les dimensions de cellule et de feuille doivent être > 0 !",
            err_bleed_neg: "Le fond perdu ne peut pas être négatif !",
            err_bleed_exceeds: "Le fond perdu ({0}×2) dépasse la taille de cellule ({1}×{2}) !",
            err_inset_exceeds: "La marge intérieure dépasse la moitié de la cellule !",
            warn_inset_lt_bleed: "La marge intérieure est inférieure au fond perdu",
            hint_flip_sheet: " (Pivotez la feuille ⇄ !)",
            err_grid_overflow: "La grille {0}×{1} ({2}×{3}) dépasse la feuille {4}×{5} {6} (+{7}/+{8}){9}",
            warn_marks_edge: "Les traits de coupe ({0} {1}) dépassent le bord (marges {2}/{3})",
            warn_odd_parity: "Nombre impair de pages ({0}) en 4+4 paires — dernier verso vide",
            warn_broken_files: "Fichiers corrompus/vides dans le dossier : {0}",
            warn_mixed_dims: "Tailles de fichiers mixtes dans le dossier ({0}) — mis à l'échelle",
            status_warn_sheets: "▲ {0}  |  Feuilles : {1}",
            status_duplex_flats: " ({0} faces 4+4)",
            status_ok_summary: "✓ Grille {0}×{1} ({2} poses)  |  Marges : {3} / {4} {5}  |  Papier : {6} f.{7}",
            prev_sheet_overflow: "▲ DÉBORDEMENT ({0}×{1} {2}) : grille {3}×{4}",
            prev_sheet_info: "Feuille : {0} × {1} {2}  |  Marges : {3} / {4} {2}",
            prev_cell_info: "Cellule : {0}×{1} {2} (fini {3}×{4}, f.p. {5})",
            prev_grid_info: "Grille : {0}×{1} ({2} poses)  |  {3}  |  Feuilles : {4}",
            src_info_pdf: "ℹ Sélectionnez un fichier PDF à imposer (aperçu en mode démo)",
            src_err_pdf: "▲ Impossible de lire le PDF : {0}",
            src_ok_pdf: "✓ PDF : {0}  |  Pages : {1}  |  Taille (avec f.p.) : {2} × {3} {4}",
            src_info_dir: "ℹ Sélectionnez un dossier contenant des PDF ou images (JPG, PNG, TIF, PSD)",
            src_err_dir_empty: "▲ Aucun fichier pris en charge (PDF, JPG, PNG, TIF, PSD, AI) dans le dossier !",
            src_dpi_note: " [auto 300 DPI de {0}×{1}px]",
            src_raster_lbl: ", Images : ",
            src_pages_lbl: ", pages : ",
            src_rot_lbl: ", ↻90°: ",
            warn_better_orient: "Conseil : pivotez la feuille ⇄ pour {0} poses au lieu de {1} !",
            src_warn_dir: "▲ Fichiers : {0} ({1}) | Différents/corrompus : {2}",
            src_ok_dir: "✓ Fichiers : {0} ({1})  |  Taille : {2}×{3} {4}{5}",
            dlg_select_pdf: "Sélectionner un fichier PDF pour l'imposition",
            dlg_select_dir: "Sélectionner un dossier avec des PDF ou images",
            title_preflight: "Contrôle en amont (Pre-Flight)",
            msg_preflight_ok: "Vérification réussie !\n\n• Fichiers vérifiés : {0}\n• Pages à imposer : {1}\n• Fichiers corrompus : 0\n• Écarts de taille : 0 (tous les fichiers correspondent !)",
            msg_preflight_broken: "Fichiers corrompus/vides ({0}) :\n  • {1}",
            msg_preflight_mismatch: "Fichiers de taille différente ({0}) :\n  • {1}",
            msg_preflight_tip: "\nConseil : en mode « Fill » ou « Fit », les fichiers différents seront automatiquement mis à l'échelle.",
            prompt_preset_name: "Nom du préréglage de travail :",
            confirm_preset_upd: "Mettre à jour le préréglage « {0} » avec les réglages actuels ?",
            confirm_preset_del: "Supprimer le préréglage « {0} » ?",
            err_no_valid_dir: "Aucun fichier graphique/PDF valide dans le dossier sélectionné !",
            warn_impose_broken: "• Fichiers corrompus ignorés : {0}\n  {1}",
            warn_impose_mismatch: "• Fichiers de taille différente : {0}\n  {1}",
            confirm_impose_scale: "\nPoursuivre l'imposition en les mettant à l'échelle ?",
            err_no_pages: "La source sélectionnée ne contient aucune page valide !",
            title_preflight_err: "Erreur Pre-Flight",
            err_geom_prefix: "Erreur de géométrie d'imposition :\n\n• ",
            confirm_warn_prefix: "Veuillez confirmer :\n\n• ",
            confirm_warn_suffix: "\n\nPoursuivre l'imposition ?"
        },
        es: {
            title: "PDF & Photo Imposer " + SCRIPT_VERSION + " — Imposición rápida de PDF y carpetas de fotos",
            unit_mm: "mm",
            unit_in: "in",
            lbl_units: "Unidades:",
            lbl_lang: "Idioma:",
            pnl_presets: "★ Ajustes preestablecidos de imposición — 1 clic",
            lbl_preset: "Ajuste:",
            btn_preset_save: "+ Guardar...",
            btn_preset_upd: "↻ Actual.",
            btn_preset_pin: "★ Slot 1",
            tip_preset_del: "Eliminar el ajuste seleccionado",
            slot_empty: "+ Slot ",
            pnl_source: "1. Origen (PDF multipágina o Carpeta de PDFs / imágenes)",
            rdo_pdf: "Archivo PDF único",
            rdo_folder: "Carpeta (PDF + JPG/PNG/TIF/PSD/AI)",
            chk_subfolders: "+ Subcarpetas (3 niv.)",
            tip_subfolders: "Buscar también archivos compatibles en subcarpetas (hasta 3 niveles)",
            tip_source_path: "Pegue la ruta de archivo o carpeta (Ctrl+V) y pulse Intro, o use el botón",
            src_err_path_not_found: "▲ Ruta no encontrada: {0}",
            src_subdirs_lbl: ", subcarp.: ",
            src_fb_common_lbl: ", cara/dorso: {0}+1 común",
            src_fb_paired_lbl: ", cara/dorso: {0}/{1} pares",
            warn_unmatched_backs: "No se encontró dorso por nombre en carpeta 'back' para {0} elem.: {1}",
            warn_large_batch: "Gran cantidad de páginas a imponer: {0} (pliegos: {1}) — la creación del documento puede tardar un poco",
            btn_date_filter: "◷ Filtro fechas...",
            tip_date_filter: "Filtrar archivos por fecha de creación/modificación o captura EXIF (Desde / Hasta)",
            src_date_filtered_lbl: ", fechas: {0}/{1}",
            src_err_date_empty: "▲ ¡Filtro de fechas ({0}): 0 de {1} archivos! Ajuste en el botón '★ ...'",
            df_title: "◷ Filtrar archivos por rango de fechas (Desde / Hasta)",
            df_chk_enable: "Activar filtro por fechas",
            df_lbl_mode: "Origen de fecha:",
            df_modes: [
                "1. Fecha de creación del archivo (Created)",
                "2. Fecha de modificación (Modified)",
                "3. Fecha captura EXIF (reserva: archivo)",
                "4. Solo fecha EXIF (omitir sin EXIF)"
            ],
            df_pnl_quick: "Selección rápida de período",
            df_quick_btns: ["7 días", "1 mes", "2 meses", "3 meses", "6 meses", "1 año", "Este mes", "Fechas carp."],
            df_pnl_from: "Fecha DESDE (inclusive)",
            df_pnl_to: "Fecha HASTA (inclusive)",
            df_btn_today: "Hoy",
            df_btn_reset: "Restablecer filtro",
            df_btn_apply: "✓ Aplicar filtro",
            df_months: ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"],
            df_weekdays: ["Lu", "Ma", "Mi", "Ju", "Vi", "Sá", "Do"],
            df_status_off: "ℹ Filtro desactivado — se usarán todos los archivos ({0})",
            df_status_match: "✓ Archivos coincidentes: {0} de {1}{2}",
            df_status_zero: "▲ ¡0 de {0} archivos coinciden con el período!{1}",
            df_status_nodir: "✓ Período: {0} — se aplicará al elegir carpeta",
            df_folder_span: "  |  En carpeta: {0} .. {1} (EXIF: {2})",
            df_badge_from: "desde {0}",
            df_badge_to: "hasta {0}",
            scheme_sheets_nup: "✓ Pliegos de impresión ({3}): {0}  |  {1}  |  {2} pos./pliego{4}",
            scheme_sheets_repeat: "✓ Pliegos de impresión ({3}): {0}  |  {1}  |  Repetición × {2} por pliego",
            scheme_sides_40: "4+0 ({0} caras)",
            scheme_sides_44: "4+4 ({0} caras)",
            scheme_empty_slots: ", huecos libres últ. pliego: {0}",
            btn_impose_sheets: "{0} ({1} pl.)",
            scheme_print_ok: "✓ Bloque impuesto (sin marcas): {0} × {1} {2}  |  {3}: {4} × {5} {2}",
            scheme_print_err: "▲ ¡Excede pliego {6}×{7} {2}! Bloque: {0} × {1} {2}  |  {3}: {4} × {5} {2}",
            scheme_full_marks_slug: "Con marcas + info",
            scheme_full_marks_only: "Con marcas (sin info)",
            scheme_full_slug_only: "Sin marcas + info",
            scheme_full_none: "Marcas e info desact.",
            lbl_multisize: "Multitamaño:",
            multisize_modes: [
                "1. Desact. — Tamaño único An×Al",
                "2. Auto (carpeta / nombre / DPI) → Pliegos separados por tamaño",
                "3. Auto (carpeta / nombre / DPI) → Pliego mixto para guillotina"
            ],
            multisize_short: ["", "Grupos tamaño", "Corte guillotina"],
            scheme_sheets_multi: "✓ Pliegos ({0}): {1}  |  {2}  |  Formatos: {3} ({4})",
            prev_cell_multi: "Formatos ({0}): {1}  |  Sangr.: {2} {3}",
            prev_grid_multi: "En pliego: {0} pzs ({1})  |  {2}  |  Pliegos: {3}",
            err_multisize_overflow: "¡El formato {0} {1} excede el pliego {2}×{3} {1}!",
            btn_browse_pdf: "PDF...",
            btn_browse_dir: "Carpeta...",
            btn_rescan: "↻",
            tip_rescan: "Volver a escanear el archivo PDF o carpeta",
            btn_check: "✓ Verificar todo",
            tip_check: "Verificar integridad y coincidencia de tamaño de todos los archivos",
            no_source_pdf: "Ningún PDF — pegue la ruta o pulse 'PDF...'",
            no_source_dir: "Ninguna carpeta — pegue la ruta o pulse 'Carpeta...'",
            pnl_scheme: "2. Esquema de imposición e impresión dúplex",
            lbl_scheme: "Esquema:",
            schemes: [
                "1. Secuencial N-Up (1, 2, 3, 4...)",
                "2. Juegos — Repetición en pliego (Step & Repeat)",
                "3. Juegos — Pila continua (Cut & Stack)"
            ],
            short_schemes: ["Secuencial", "Step & Repeat", "Cut & Stack"],
            lbl_sides: "Impresión:",
            sides: [
                "4+0 (Una cara Simplex)",
                "4+4 (Pares Tiro/Retiro: 1-2, 3-4...)",
                "4+4 (Retiro común: última pág./archivo)"
            ],
            chk_rot_back: "Retiro 180°",
            lbl_copies: "Copias c/u:",
            lbl_total_items: "Págs. a usar:",
            pnl_card: "3. Tamaño de celda (con sangrado) y escala",
            lbl_card_w: "Celda An:",
            lbl_card_h: "× Al:",
            btn_from_src: "Del archivo",
            tip_from_src: "Leer dimensiones del PDF activo o del 1.er archivo de la carpeta",
            lbl_photo_presets: "Foto (+sangr.):",
            lbl_photo_bleed_tag: "(+2×{0} {1} sangr.)",
            tip_photo_preset: "Corte {0}×{1} {4} + sangrado (2×{2}) = celda {3} {4}",
            lbl_fit: "Ajuste:",
            fits: [
                "Rellenar proporcionalmente (Fill)",
                "Encajar completo sin recortar (Fit)",
                "Con margen interior seguro (Inset)",
                "100% escala original (Centrado)"
            ],
            lbl_inset: "Margen:",
            lbl_autorot: "Rot. auto:",
            autorots: ["Antihorario (–90°)", "Horario (+90°)", "Desactivado (0°)"],
            pnl_sheet: "4. Pliego de impresión, cuadrícula y marcas de corte",
            lbl_sheet_w: "Pliego An:",
            lbl_sheet_h: "Al:",
            chk_auto_grid: "Cuadr. auto",
            lbl_cols: "Col.:",
            lbl_rows: "× Fil.:",
            btn_auto_grid: "⚡ Auto",
            lbl_gaps: "Sep. X/Y:",
            lbl_margins: "Marg. X/Y:",
            btn_center: "Centro",
            chk_marks: "Marcas corte",
            lbl_bleed: "Sangr.:",
            tip_bleed_preset: "Sangrado: {0} mm",
            lbl_offset: "Despl.:",
            lbl_mark_len: "Long.:",
            lbl_mark_wt: "Gros.:",
            chk_slug: "Línea info",
            lbl_theme: "Tema vista:",
            themes: ["Oscuro", "Claro"],
            btn_flip_sheet: "⇄ Pliego An↔Al",
            btn_cancel: "Cerrar",
            btn_impose: "► IMPONER EN PLIEGO",
            nav_sheet: "Pliego ",
            nav_of: " de ",
            nav_front: "Cara 1 (Tiro)",
            nav_back: "Cara 2 (Retiro)",
            default_presets: [
                "Tarjeta 94×54 SRA3 (Auto)",
                "Foto 10×15 (+2mm) SRA3",
                "Juegos A5 152×214 SRA3 4+4",
                "Pila A6 109×152 SRA3 (Cut&Stack)"
            ],
            err_dims_zero: "¡Las dimensiones de celda y pliego deben ser > 0!",
            err_bleed_neg: "¡El sangrado no puede ser negativo!",
            err_bleed_exceeds: "¡El sangrado ({0}×2) supera el tamaño de celda ({1}×{2})!",
            err_inset_exceeds: "¡El margen interior supera la mitad de la celda!",
            warn_inset_lt_bleed: "El margen interior es menor que el sangrado",
            hint_flip_sheet: " (¡Gire el pliego ⇄!)",
            err_grid_overflow: "La cuadrícula {0}×{1} ({2}×{3}) excede el pliego {4}×{5} {6} (+{7}/+{8}){9}",
            warn_marks_edge: "Las marcas de corte ({0} {1}) salen del borde del papel (márgenes {2}/{3})",
            warn_odd_parity: "Número impar de páginas ({0}) en modo 4+4 pares — último retiro vacío",
            warn_broken_files: "Archivos dañados/vacíos en carpeta: {0}",
            warn_mixed_dims: "Tamaños distintos en carpeta ({0}) — se escalarán según Ajuste",
            status_warn_sheets: "▲ {0}  |  Pliegos: {1}",
            status_duplex_flats: " ({0} caras 4+4)",
            status_ok_summary: "✓ Cuadr. {0}×{1} ({2} pos.)  |  Márgenes: {3} / {4} {5}  |  Papel: {6} pl.{7}",
            prev_sheet_overflow: "▲ DESBORDE DE PLIEGO ({0}×{1} {2}): cuadr. {3}×{4}",
            prev_sheet_info: "Pliego: {0} × {1} {2}  |  Márgenes: {3} / {4} {2}",
            prev_cell_info: "Celda: {0}×{1} {2} (corte {3}×{4}, sangr. {5})",
            prev_grid_info: "Cuadrícula: {0}×{1} ({2} pos.)  |  {3}  |  Pliegos: {4}",
            src_info_pdf: "ℹ Seleccione un archivo PDF para imponer (vista previa en modo demo)",
            src_err_pdf: "▲ Error al leer PDF: {0}",
            src_ok_pdf: "✓ PDF: {0}  |  Páginas: {1}  |  Tamaño (con sangr.): {2} × {3} {4}",
            src_info_dir: "ℹ Seleccione una carpeta con PDFs o imágenes (JPG, PNG, TIF, PSD)",
            src_err_dir_empty: "▲ ¡No hay archivos compatibles (PDF, JPG, PNG, TIF, PSD, AI) en la carpeta!",
            src_dpi_note: " [auto 300 DPI de {0}×{1}px]",
            src_raster_lbl: ", Imagen: ",
            src_pages_lbl: ", págs.: ",
            src_rot_lbl: ", ↻90°: ",
            warn_better_orient: "Consejo: ¡gire el pliego ⇄ para {0} en vez de {1}!",
            src_warn_dir: "▲ Archivos: {0} ({1}) | Distintos/dañados: {2}",
            src_ok_dir: "✓ Archivos: {0} ({1})  |  Tamaño: {2}×{3} {4}{5}",
            dlg_select_pdf: "Seleccionar archivo PDF para imposición",
            dlg_select_dir: "Seleccionar carpeta con PDFs o imágenes",
            title_preflight: "Comprobación Pre-Flight",
            msg_preflight_ok: "¡Comprobación completada con éxito!\n\n• Archivos verificados: {0}\n• Páginas a imponer: {1}\n• Archivos dañados: 0\n• Diferencias de tamaño: 0 (¡todos coinciden!)",
            msg_preflight_broken: "Archivos dañados/vacíos ({0}):\n  • {1}",
            msg_preflight_mismatch: "Archivos de distinto tamaño ({0}):\n  • {1}",
            msg_preflight_tip: "\nConsejo: con 'Fill' o 'Fit' se escalarán automáticamente al tamaño de la celda.",
            prompt_preset_name: "Nombre del ajuste de trabajo:",
            confirm_preset_upd: "¿Actualizar el ajuste '{0}' con la configuración actual?",
            confirm_preset_del: "¿Eliminar el ajuste '{0}'?",
            err_no_valid_dir: "¡No se encontraron archivos gráficos/PDF válidos en la carpeta!",
            warn_impose_broken: "• Archivos dañados omitidos: {0}\n  {1}",
            warn_impose_mismatch: "• Archivos de otro tamaño: {0}\n  {1}",
            confirm_impose_scale: "\n¿Continuar la imposición escalándolos a la celda?",
            err_no_pages: "¡El origen seleccionado no contiene páginas válidas!",
            title_preflight_err: "Error Pre-Flight",
            err_geom_prefix: "Error de geometría de imposición:\n\n• ",
            confirm_warn_prefix: "Por favor, confirme:\n\n• ",
            confirm_warn_suffix: "\n\n¿Continuar con la imposición?"
        },
        it: {
            title: "PDF & Photo Imposer " + SCRIPT_VERSION + " — Imposizione rapida PDF e cartelle foto",
            unit_mm: "mm",
            unit_in: "in",
            lbl_units: "Unità:",
            lbl_lang: "Lingua:",
            pnl_presets: "★ Preset di imposizione — richiamo in 1 clic",
            lbl_preset: "Preset:",
            btn_preset_save: "+ Salva...",
            btn_preset_upd: "↻ Aggiorna",
            btn_preset_pin: "★ Slot 1",
            tip_preset_del: "Elimina il preset selezionato",
            slot_empty: "+ Slot ",
            pnl_source: "1. Sorgente (PDF multipagina o Cartella di PDF / immagini)",
            rdo_pdf: "Singolo file PDF",
            rdo_folder: "Cartella (PDF + JPG/PNG/TIF/PSD/AI)",
            chk_subfolders: "+ Sottocartelle (3 liv.)",
            tip_subfolders: "Cerca file supportati anche nelle sottocartelle (fino a 3 livelli)",
            tip_source_path: "Incolla il percorso di un file o cartella (Ctrl+V) e premi Invio, o usa il pulsante",
            src_err_path_not_found: "▲ Percorso non trovato: {0}",
            src_subdirs_lbl: ", sottocart.: ",
            src_fb_common_lbl: ", fronte/retro: {0}+1 com.",
            src_fb_paired_lbl: ", fronte/retro: {0}/{1} coppie",
            warn_unmatched_backs: "Nessun retro corrispondente per nome nella cartella 'back' per {0} elem.: {1}",
            warn_large_batch: "Elevato numero di pagine da imporre: {0} (fogli: {1}) — la creazione del documento potrebbe richiedere tempo",
            btn_date_filter: "◷ Filtro date...",
            tip_date_filter: "Filtra i file per data di creazione/modifica o scatto EXIF (Dal / Al)",
            src_date_filtered_lbl: ", per data: {0}/{1}",
            src_err_date_empty: "▲ Filtro date ({0}): 0 su {1} file! Modifica dal pulsante '★ ...'",
            df_title: "◷ Filtra file per intervallo di date (Dal / Al)",
            df_chk_enable: "Attiva filtro per date",
            df_lbl_mode: "Origine data:",
            df_modes: [
                "1. Data creazione file (Created)",
                "2. Data modifica file (Modified)",
                "3. Data scatto EXIF (riserva: data file)",
                "4. Solo data EXIF (salta senza EXIF)"
            ],
            df_pnl_quick: "Selezione rapida periodo",
            df_quick_btns: ["7 gg", "1 mese", "2 mesi", "3 mesi", "6 mesi", "1 anno", "Questo mese", "Date cartella"],
            df_pnl_from: "Data DAL (inclusa)",
            df_pnl_to: "Data AL (inclusa)",
            df_btn_today: "Oggi",
            df_btn_reset: "Azzera filtro",
            df_btn_apply: "✓ Applica filtro",
            df_months: ["Gennaio", "Febbraio", "Marzo", "Aprile", "Maggio", "Giugno", "Luglio", "Agosto", "Settembre", "Ottobre", "Novembre", "Dicembre"],
            df_weekdays: ["Lu", "Ma", "Me", "Gi", "Ve", "Sa", "Do"],
            df_status_off: "ℹ Filtro disattivato — verranno usati tutti i file ({0})",
            df_status_match: "✓ File idonei: {0} su {1}{2}",
            df_status_zero: "▲ 0 su {0} file corrispondono al periodo!{1}",
            df_status_nodir: "✓ Periodo: {0} — verrà applicato all'apertura cartella",
            df_folder_span: "  |  In cartella: {0} .. {1} (EXIF: {2})",
            df_badge_from: "dal {0}",
            df_badge_to: "al {0}",
            scheme_sheets_nup: "✓ Fogli di stampa ({3}): {0}  |  {1}  |  {2} pose/foglio{4}",
            scheme_sheets_repeat: "✓ Fogli di stampa ({3}): {0}  |  {1}  |  Ripetizione × {2} per foglio",
            scheme_sides_40: "4+0 ({0} lati)",
            scheme_sides_44: "4+4 ({0} lati)",
            scheme_empty_slots: ", spazi vuoti ult. foglio: {0}",
            btn_impose_sheets: "{0} ({1} fg.)",
            scheme_print_ok: "✓ Blocco imposto (senza crocini): {0} × {1} {2}  |  {3}: {4} × {5} {2}",
            scheme_print_err: "▲ Supera foglio {6}×{7} {2}! Blocco: {0} × {1} {2}  |  {3}: {4} × {5} {2}",
            scheme_full_marks_slug: "Con crocini + info",
            scheme_full_marks_only: "Con crocini (no info)",
            scheme_full_slug_only: "Senza crocini + info",
            scheme_full_none: "Crocini e info off",
            lbl_multisize: "Multiformato:",
            multisize_modes: [
                "1. Disatt. — Dimensione unica L×A",
                "2. Auto (cartella / nome / DPI) → Fogli separati per formato",
                "3. Auto (cartella / nome / DPI) → Foglio misto taglio ghigliottina"
            ],
            multisize_short: ["", "Gruppi formato", "Taglio ghigliottina"],
            scheme_sheets_multi: "✓ Fogli ({0}): {1}  |  {2}  |  Formati: {3} ({4})",
            prev_cell_multi: "Formati ({0}): {1}  |  Abb.: {2} {3}",
            prev_grid_multi: "Sul foglio: {0} pz ({1})  |  {2}  |  Fogli: {3}",
            err_multisize_overflow: "Il formato {0} {1} supera il foglio {2}×{3} {1}!",
            btn_browse_pdf: "PDF...",
            btn_browse_dir: "Cartella...",
            btn_rescan: "↻",
            tip_rescan: "Scansiona nuovamente il file PDF o la cartella",
            btn_check: "✓ Verifica tutto",
            tip_check: "Verifica integrità e coerenza delle dimensioni di tutti i file",
            no_source_pdf: "Nessun PDF — incolla percorso o clicca 'PDF...'",
            no_source_dir: "Nessuna cartella — incolla percorso o clicca 'Cartella...'",
            pnl_scheme: "2. Schema di imposizione e stampa fronte/retro",
            lbl_scheme: "Schema:",
            schemes: [
                "1. Sequenziale N-Up (1, 2, 3, 4...)",
                "2. Set — Ripetizione sul foglio (Step & Repeat)",
                "3. Set — Pila continua (Cut & Stack)"
            ],
            short_schemes: ["Sequenziale", "Step & Repeat", "Cut & Stack"],
            lbl_sides: "Stampa:",
            sides: [
                "4+0 (Solo fronte Simplex)",
                "4+4 (Coppie Fronte/Retro: 1-2, 3-4...)",
                "4+4 (Retro comune: ultima pag./file)"
            ],
            chk_rot_back: "Retro 180°",
            lbl_copies: "Copie cad.:",
            lbl_total_items: "Pag. totali:",
            pnl_card: "3. Dimensione cella (abbondanza incl.) e scala",
            lbl_card_w: "Cella L:",
            lbl_card_h: "× A:",
            btn_from_src: "Da file",
            tip_from_src: "Leggi dimensioni dal PDF attivo o dal 1° file nella cartella",
            lbl_photo_presets: "Foto (+abbond.):",
            lbl_photo_bleed_tag: "(+2×{0} {1} abb.)",
            tip_photo_preset: "Rifilo {0}×{1} {4} + abbondanza (2×{2}) = cella {3} {4}",
            lbl_fit: "Adattam.:",
            fits: [
                "Riempi proporzionalmente (Fill)",
                "Adatta interamente senza tagli (Fit)",
                "Con margine interno sicuro (Inset)",
                "100% scala originale (Centrato)"
            ],
            lbl_inset: "Margine:",
            lbl_autorot: "Rot. auto:",
            autorots: ["Antiorario (–90°)", "Orario (+90°)", "Disattivo (0°)"],
            pnl_sheet: "4. Foglio di stampa, griglia e crocini di taglio",
            lbl_sheet_w: "Foglio L:",
            lbl_sheet_h: "A:",
            chk_auto_grid: "Griglia auto",
            lbl_cols: "Col.:",
            lbl_rows: "× Righ.:",
            btn_auto_grid: "⚡ Auto",
            lbl_gaps: "Spaz. X/Y:",
            lbl_margins: "Marg. X/Y:",
            btn_center: "Centro",
            chk_marks: "Crocini taglio",
            lbl_bleed: "Abbond.:",
            tip_bleed_preset: "Abbondanza: {0} mm",
            lbl_offset: "Scost.:",
            lbl_mark_len: "Lungh.:",
            lbl_mark_wt: "Spess.:",
            chk_slug: "Riga info",
            lbl_theme: "Tema antepr.:",
            themes: ["Scuro", "Chiaro"],
            btn_flip_sheet: "⇄ Foglio L↔A",
            btn_cancel: "Chiudi",
            btn_impose: "► IMPONI SU FOGLIO",
            nav_sheet: "Foglio ",
            nav_of: " di ",
            nav_front: "Lato 1 (Fronte)",
            nav_back: "Lato 2 (Retro)",
            default_presets: [
                "Biglietto 94×54 SRA3 (Auto)",
                "Foto 10×15 (+2mm) SRA3",
                "Set A5 152×214 SRA3 4+4",
                "Pila A6 109×152 SRA3 (Cut&Stack)"
            ],
            err_dims_zero: "Le dimensioni di cella e foglio devono essere > 0!",
            err_bleed_neg: "L'abbondanza non può essere negativa!",
            err_bleed_exceeds: "L'abbondanza ({0}×2) supera la cella ({1}×{2})!",
            err_inset_exceeds: "Il margine interno supera metà cella!",
            warn_inset_lt_bleed: "Il margine interno è inferiore all'abbondanza",
            hint_flip_sheet: " (Ruota foglio ⇄!)",
            err_grid_overflow: "La griglia {0}×{1} ({2}×{3}) supera il foglio {4}×{5} {6} (+{7}/+{8}){9}",
            warn_marks_edge: "I crocini ({0} {1}) escono dal bordo del foglio (margini {2}/{3})",
            warn_odd_parity: "Numero dispari di pagine ({0}) in 4+4 coppie — ultimo retro vuoto",
            warn_broken_files: "File danneggiati/vuoti nella cartella: {0}",
            warn_mixed_dims: "Dimensioni miste nella cartella ({0}) — adattati in scala",
            status_warn_sheets: "▲ {0}  |  Fogli: {1}",
            status_duplex_flats: " ({0} lati 4+4)",
            status_ok_summary: "✓ Griglia {0}×{1} ({2} pos.)  |  Margini: {3} / {4} {5}  |  Carta: {6} fg.{7}",
            prev_sheet_overflow: "▲ FUORI FOGLIO ({0}×{1} {2}): griglia {3}×{4}",
            prev_sheet_info: "Foglio: {0} × {1} {2}  |  Margini: {3} / {4} {2}",
            prev_cell_info: "Cella: {0}×{1} {2} (rifil. {3}×{4}, abb. {5})",
            prev_grid_info: "Griglia: {0}×{1} ({2} pos.)  |  {3}  |  Fogli: {4}",
            src_info_pdf: "ℹ Seleziona un file PDF da imporre (anteprima in modalità demo)",
            src_err_pdf: "▲ Impossibile leggere il PDF: {0}",
            src_ok_pdf: "✓ PDF: {0}  |  Pagine: {1}  |  Formato (con abb.): {2} × {3} {4}",
            src_info_dir: "ℹ Seleziona una cartella con PDF o immagini (JPG, PNG, TIF, PSD)",
            src_err_dir_empty: "▲ Nessun file supportato (PDF, JPG, PNG, TIF, PSD, AI) nella cartella!",
            src_dpi_note: " [auto 300 DPI da {0}×{1}px]",
            src_raster_lbl: ", Raster: ",
            src_pages_lbl: ", pag.: ",
            src_rot_lbl: ", ↻90°: ",
            warn_better_orient: "Consiglio: ruota il foglio ⇄ per {0} pose invece di {1}!",
            src_warn_dir: "▲ File: {0} ({1}) | Diversi/danneggiati: {2}",
            src_ok_dir: "✓ File: {0} ({1})  |  Formato: {2}×{3} {4}{5}",
            dlg_select_pdf: "Seleziona file PDF per imposizione",
            dlg_select_dir: "Seleziona cartella con PDF o immagini",
            title_preflight: "Controllo Pre-Flight",
            msg_preflight_ok: "Controllo completato con successo!\n\n• File verificati: {0}\n• Pagine da imporre: {1}\n• File danneggiati: 0\n• Differenze di formato: 0 (tutti i file coincidono!)",
            msg_preflight_broken: "File danneggiati/vuoti ({0}):\n  • {1}",
            msg_preflight_mismatch: "File di dimensioni diverse ({0}):\n  • {1}",
            msg_preflight_tip: "\nConsiglio: con 'Fill' o 'Fit' verranno scalati automaticamente alla cella.",
            prompt_preset_name: "Inserisci nome del preset:",
            confirm_preset_upd: "Aggiornare il preset '{0}' con le impostazioni attuali?",
            confirm_preset_del: "Eliminare il preset '{0}'?",
            err_no_valid_dir: "Nessun file grafico/PDF valido nella cartella selezionata!",
            warn_impose_broken: "• File danneggiati saltati: {0}\n  {1}",
            warn_impose_mismatch: "• File di formato diverso: {0}\n  {1}",
            confirm_impose_scale: "\nContinuare l'imposizione adattandoli alla cella?",
            err_no_pages: "La sorgente selezionata non contiene pagine valide!",
            title_preflight_err: "Errore Pre-Flight",
            err_geom_prefix: "Errore geometria di imposizione:\n\n• ",
            confirm_warn_prefix: "Confermare:\n\n• ",
            confirm_warn_suffix: "\n\nContinuare con l'imposizione?"
        },
        pt: {
            title: "PDF & Photo Imposer " + SCRIPT_VERSION + " — Imposição rápida de PDF e pastas de fotos",
            unit_mm: "mm",
            unit_in: "in",
            lbl_units: "Unidades:",
            lbl_lang: "Idioma:",
            pnl_presets: "★ Predefinições de imposição — 1 clique",
            lbl_preset: "Predef.:",
            btn_preset_save: "+ Guardar...",
            btn_preset_upd: "↻ Atualiz.",
            btn_preset_pin: "★ Slot 1",
            tip_preset_del: "Eliminar predefinição selecionada",
            slot_empty: "+ Slot ",
            pnl_source: "1. Origem (PDF multipágina ou Pasta de PDFs / imagens)",
            rdo_pdf: "Ficheiro PDF único",
            rdo_folder: "Pasta (PDF + JPG/PNG/TIF/PSD/AI)",
            chk_subfolders: "+ Subpastas (3 nív.)",
            tip_subfolders: "Procurar também ficheiros suportados em subpastas (até 3 níveis)",
            tip_source_path: "Cole o caminho do ficheiro ou pasta (Ctrl+V) e prima Enter, ou use o botão",
            src_err_path_not_found: "▲ Caminho não encontrado: {0}",
            src_subdirs_lbl: ", subpastas: ",
            src_fb_common_lbl: ", frente/verso: {0}+1 com.",
            src_fb_paired_lbl: ", frente/verso: {0}/{1} pares",
            warn_unmatched_backs: "Nenhum verso correspondente por nome na pasta 'back' para {0} item(ns): {1}",
            warn_large_batch: "Grande número de páginas a impor: {0} (folhas: {1}) — a criação do documento pode demorar algum tempo",
            btn_date_filter: "◷ Filtro datas...",
            tip_date_filter: "Filtrar ficheiros por data de criação/modificação ou captura EXIF (De / Até)",
            src_date_filtered_lbl: ", datas: {0}/{1}",
            src_err_date_empty: "▲ Filtro de datas ({0}): 0 de {1} ficheiros! Ajuste no botão '★ ...'",
            df_title: "◷ Filtrar ficheiros por intervalo de datas (De / Até)",
            df_chk_enable: "Ativar filtro por datas",
            df_lbl_mode: "Origem da data:",
            df_modes: [
                "1. Data de criação do ficheiro (Created)",
                "2. Data de modificação (Modified)",
                "3. Data captura EXIF (reserva: ficheiro)",
                "4. Apenas data EXIF (ignorar sem EXIF)"
            ],
            df_pnl_quick: "Seleção rápida de período",
            df_quick_btns: ["7 dias", "1 mês", "2 meses", "3 meses", "6 meses", "1 ano", "Este mês", "Datas pasta"],
            df_pnl_from: "Data DE (inclusive)",
            df_pnl_to: "Data ATÉ (inclusive)",
            df_btn_today: "Hoje",
            df_btn_reset: "Repor filtro",
            df_btn_apply: "✓ Aplicar filtro",
            df_months: ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"],
            df_weekdays: ["2ª", "3ª", "4ª", "5ª", "6ª", "Sá", "Do"],
            df_status_off: "ℹ Filtro desativado — serão usados todos os ficheiros ({0})",
            df_status_match: "✓ Ficheiros correspondentes: {0} de {1}{2}",
            df_status_zero: "▲ 0 de {0} ficheiros correspondem ao período!{1}",
            df_status_nodir: "✓ Período: {0} — será aplicado ao abrir uma pasta",
            df_folder_span: "  |  Na pasta: {0} .. {1} (EXIF: {2})",
            df_badge_from: "de {0}",
            df_badge_to: "até {0}",
            scheme_sheets_nup: "✓ Folhas de impressão ({3}): {0}  |  {1}  |  {2} pos./folha{4}",
            scheme_sheets_repeat: "✓ Folhas de impressão ({3}): {0}  |  {1}  |  Repetição × {2} por folha",
            scheme_sides_40: "4+0 ({0} lados)",
            scheme_sides_44: "4+4 ({0} lados)",
            scheme_empty_slots: ", espaços vazios últ. folha: {0}",
            btn_impose_sheets: "{0} ({1} fl.)",
            scheme_print_ok: "✓ Bloco imposto (sem marcas): {0} × {1} {2}  |  {3}: {4} × {5} {2}",
            scheme_print_err: "▲ Excede folha {6}×{7} {2}! Bloco: {0} × {1} {2}  |  {3}: {4} × {5} {2}",
            scheme_full_marks_slug: "Com marcas + info",
            scheme_full_marks_only: "Com marcas (sem info)",
            scheme_full_slug_only: "Sem marcas + info",
            scheme_full_none: "Marcas e info desat.",
            lbl_multisize: "Multiformato:",
            multisize_modes: [
                "1. Deslig. — Tamanho único L×A",
                "2. Auto (pasta / nome / DPI) → Folhas separadas por formato",
                "3. Auto (pasta / nome / DPI) → Folha mista corte guilhotina"
            ],
            multisize_short: ["", "Grupos formato", "Corte guilhotina"],
            scheme_sheets_multi: "✓ Folhas ({0}): {1}  |  {2}  |  Formatos: {3} ({4})",
            prev_cell_multi: "Formatos ({0}): {1}  |  Sangr.: {2} {3}",
            prev_grid_multi: "Na folha: {0} un ({1})  |  {2}  |  Folhas: {3}",
            err_multisize_overflow: "O formato {0} {1} excede a folha {2}×{3} {1}!",
            btn_browse_pdf: "PDF...",
            btn_browse_dir: "Pasta...",
            btn_rescan: "↻",
            tip_rescan: "Reexaminar ficheiro PDF ou pasta selecionada",
            btn_check: "✓ Verificar tudo",
            tip_check: "Verificar integridade e consistência de tamanho de todos os ficheiros",
            no_source_pdf: "Nenhum PDF — cole o caminho ou clique em 'PDF...'",
            no_source_dir: "Nenhuma pasta — cole o caminho ou clique em 'Pasta...'",
            pnl_scheme: "2. Esquema de imposição e impressão frente/verso",
            lbl_scheme: "Esquema:",
            schemes: [
                "1. Sequencial N-Up (1, 2, 3, 4...)",
                "2. Conjuntos — Repetição na folha (Step & Repeat)",
                "3. Conjuntos — Pilha contínua (Cut & Stack)"
            ],
            short_schemes: ["Sequencial", "Step & Repeat", "Cut & Stack"],
            lbl_sides: "Impressão:",
            sides: [
                "4+0 (Só frente Simplex)",
                "4+4 (Pares Frente/Verso: 1-2, 3-4...)",
                "4+4 (Verso comum: última pág./ficheiro)"
            ],
            chk_rot_back: "Verso 180°",
            lbl_copies: "Cópias c/u:",
            lbl_total_items: "Págs. total:",
            pnl_card: "3. Tamanho da célula (com sangria) e escala",
            lbl_card_w: "Célula L:",
            lbl_card_h: "× A:",
            btn_from_src: "Do fich.",
            tip_from_src: "Ler dimensões do PDF ativo ou do 1.º ficheiro da pasta",
            lbl_photo_presets: "Foto (+sangr.):",
            lbl_photo_bleed_tag: "(+2×{0} {1} sangr.)",
            tip_photo_preset: "Final {0}×{1} {4} + sangria (2×{2}) = célula {3} {4}",
            lbl_fit: "Ajuste:",
            fits: [
                "Preencher proporcionalmente (Fill)",
                "Ajustar totalmente sem cortar (Fit)",
                "Com margem interna segura (Inset)",
                "100% escala original (Centrado)"
            ],
            lbl_inset: "Margem:",
            lbl_autorot: "Rot. auto:",
            autorots: ["Anti-horário (–90°)", "Horário (+90°)", "Desligado (0°)"],
            pnl_sheet: "4. Folha de impressão, grelha e marcas de corte",
            lbl_sheet_w: "Folha L:",
            lbl_sheet_h: "A:",
            chk_auto_grid: "Grelha auto",
            lbl_cols: "Col.:",
            lbl_rows: "× Lin.:",
            btn_auto_grid: "⚡ Auto",
            lbl_gaps: "Esp. X/Y:",
            lbl_margins: "Marg. X/Y:",
            btn_center: "Centro",
            chk_marks: "Marcas corte",
            lbl_bleed: "Sangr.:",
            tip_bleed_preset: "Sangria: {0} mm",
            lbl_offset: "Desloc.:",
            lbl_mark_len: "Compr.:",
            lbl_mark_wt: "Espes.:",
            chk_slug: "Linha info",
            lbl_theme: "Tema pré-vis.:",
            themes: ["Escuro", "Claro"],
            btn_flip_sheet: "⇄ Folha L↔A",
            btn_cancel: "Fechar",
            btn_impose: "► IMPOR NA FOLHA",
            nav_sheet: "Folha ",
            nav_of: " de ",
            nav_front: "Lado 1 (Frente)",
            nav_back: "Lado 2 (Verso)",
            default_presets: [
                "Cartão 94×54 SRA3 (Auto)",
                "Foto 10×15 (+2mm) SRA3",
                "Conjuntos A5 152×214 SRA3 4+4",
                "Pilha A6 109×152 SRA3 (Cut&Stack)"
            ],
            err_dims_zero: "As dimensões da célula e da folha devem ser > 0!",
            err_bleed_neg: "A sangria não pode ser negativa!",
            err_bleed_exceeds: "A sangria ({0}×2) excede o tamanho da célula ({1}×{2})!",
            err_inset_exceeds: "A margem interna excede metade da célula!",
            warn_inset_lt_bleed: "A margem interna é menor que a sangria",
            hint_flip_sheet: " (Rode a folha ⇄!)",
            err_grid_overflow: "A grelha {0}×{1} ({2}×{3}) excede a folha {4}×{5} {6} (+{7}/+{8}){9}",
            warn_marks_edge: "Marcas de corte ({0} {1}) saem da borda do papel (margens {2}/{3})",
            warn_odd_parity: "Número ímpar de páginas ({0}) em 4+4 pares — último verso vazio",
            warn_broken_files: "Ficheiros danificados/vazios na pasta: {0}",
            warn_mixed_dims: "Tamanhos mistos na pasta ({0}) — escalados pelo modo Ajuste",
            status_warn_sheets: "▲ {0}  |  Folhas: {1}",
            status_duplex_flats: " ({0} lados 4+4)",
            status_ok_summary: "✓ Grelha {0}×{1} ({2} pos.)  |  Margens: {3} / {4} {5}  |  Papel: {6} fl.{7}",
            prev_sheet_overflow: "▲ EXCESSO NA FOLHA ({0}×{1} {2}): grelha {3}×{4}",
            prev_sheet_info: "Folha: {0} × {1} {2}  |  Margens: {3} / {4} {2}",
            prev_cell_info: "Célula: {0}×{1} {2} (final {3}×{4}, sangr. {5})",
            prev_grid_info: "Grelha: {0}×{1} ({2} pos.)  |  {3}  |  Folhas: {4}",
            src_info_pdf: "ℹ Selecione um ficheiro PDF para impor (pré-visualização demo)",
            src_err_pdf: "▲ Falha ao ler PDF: {0}",
            src_ok_pdf: "✓ PDF: {0}  |  Páginas: {1}  |  Tamanho (c/ sangr.): {2} × {3} {4}",
            src_info_dir: "ℹ Selecione uma pasta com PDFs ou imagens (JPG, PNG, TIF, PSD)",
            src_err_dir_empty: "▲ Nenhum ficheiro suportado (PDF, JPG, PNG, TIF, PSD, AI) na pasta!",
            src_dpi_note: " [auto 300 DPI de {0}×{1}px]",
            src_raster_lbl: ", Imagem: ",
            src_pages_lbl: ", págs.: ",
            src_rot_lbl: ", ↻90°: ",
            warn_better_orient: "Dica: rode a folha ⇄ para caber {0} em vez de {1}!",
            src_warn_dir: "▲ Ficheiros: {0} ({1}) | Diferentes/danificados: {2}",
            src_ok_dir: "✓ Ficheiros: {0} ({1})  |  Tamanho: {2}×{3} {4}{5}",
            dlg_select_pdf: "Selecionar ficheiro PDF para imposição",
            dlg_select_dir: "Selecionar pasta com PDFs ou imagens",
            title_preflight: "Verificação Pre-Flight",
            msg_preflight_ok: "Verificação concluída com sucesso!\n\n• Ficheiros verificados: {0}\n• Páginas a impor: {1}\n• Ficheiros danificados: 0\n• Diferenças de tamanho: 0 (todos coincidem!)",
            msg_preflight_broken: "Ficheiros danificados/vazios ({0}):\n  • {1}",
            msg_preflight_mismatch: "Ficheiros com dimensões diferentes ({0}):\n  • {1}",
            msg_preflight_tip: "\nDica: com 'Fill' ou 'Fit' serão escalados automaticamente para a célula.",
            prompt_preset_name: "Nome da predefinição:",
            confirm_preset_upd: "Atualizar a predefinição '{0}' com as definições atuais?",
            confirm_preset_del: "Eliminar a predefinição '{0}'?",
            err_no_valid_dir: "Nenhum ficheiro gráfico/PDF válido na pasta selecionada!",
            warn_impose_broken: "• Ficheiros danificados ignorados: {0}\n  {1}",
            warn_impose_mismatch: "• Ficheiros de outro tamanho: {0}\n  {1}",
            confirm_impose_scale: "\nContinuar a imposição escalando para a célula?",
            err_no_pages: "A origem selecionada não contém páginas válidas!",
            title_preflight_err: "Erro Pre-Flight",
            err_geom_prefix: "Erro de geometria de imposição:\n\n• ",
            confirm_warn_prefix: "Por favor confirme:\n\n• ",
            confirm_warn_suffix: "\n\nContinuar com a imposição?"
        },
        pl: {
            title: "PDF & Photo Imposer " + SCRIPT_VERSION + " — Szybka impozycja PDF i folderów ze zdjęciami",
            unit_mm: "mm",
            unit_in: "in",
            lbl_units: "Jednostki:",
            lbl_lang: "Język:",
            pnl_presets: "★ Presety impozycji — 1 kliknięcie",
            lbl_preset: "Preset:",
            btn_preset_save: "+ Zapisz...",
            btn_preset_upd: "↻ Aktual.",
            btn_preset_pin: "★ Slot 1",
            tip_preset_del: "Usuń wybrany preset",
            slot_empty: "+ Slot ",
            pnl_source: "1. Źródło (Wielostronicowy PDF lub Folder PDF / obrazów)",
            rdo_pdf: "Pojedynczy plik PDF",
            rdo_folder: "Folder (PDF + JPG/PNG/TIF/PSD/AI)",
            chk_subfolders: "+ Podfoldery (3 poz.)",
            tip_subfolders: "Szukaj obsługiwanych plików także w podfolderach (do 3 poziomów)",
            tip_source_path: "Wklej ścieżkę do pliku lub folderu (Ctrl+V) i naciśnij Enter lub wybierz przyciskiem",
            src_err_path_not_found: "▲ Nie znaleziono ścieżki: {0}",
            src_subdirs_lbl: ", podfold.: ",
            src_fb_common_lbl: ", przód/tył: {0}+1 wspól.",
            src_fb_paired_lbl: ", przód/tył: {0}/{1} par",
            warn_unmatched_backs: "Brak pasującego tyłu wg nazwy pliku w folderze 'back' dla {0} szt.: {1}",
            warn_large_batch: "Duża liczba stron do impozycji: {0} szt. (arkuszy: {1}) — generowanie dokumentu może chwilę potrwać",
            btn_date_filter: "◷ Filtr dat...",
            tip_date_filter: "Filtruj pliki według daty utworzenia/modyfikacji lub daty zdjęcia EXIF (Od / Do)",
            src_date_filtered_lbl: ", wg dat: {0}/{1}",
            src_err_date_empty: "▲ Filtr dat ({0}): 0 z {1} plików! Zmień zakres przyciskiem '★ ...'",
            df_title: "◷ Filtrowanie plików według zakresu dat (Od / Do)",
            df_chk_enable: "Włącz filtr zakresu dat",
            df_lbl_mode: "Źródło daty:",
            df_modes: [
                "1. Data utworzenia pliku (Created)",
                "2. Data modyfikacji pliku (Modified)",
                "3. Data zdjęcia EXIF (zapas: data pliku)",
                "4. Tylko data EXIF (pomiń bez EXIF)"
            ],
            df_pnl_quick: "Szybki wybór okresu",
            df_quick_btns: ["7 dni", "1 mies.", "2 mies.", "3 mies.", "6 mies.", "1 rok", "Ten mies.", "Daty folderu"],
            df_pnl_from: "Data OD (włącznie)",
            df_pnl_to: "Data DO (włącznie)",
            df_btn_today: "Dziś",
            df_btn_reset: "Resetuj filtr",
            df_btn_apply: "✓ Zastosuj filtr",
            df_months: ["Styczeń", "Luty", "Marzec", "Kwiecień", "Maj", "Czerwiec", "Lipiec", "Sierpień", "Wrzesień", "Październik", "Listopad", "Grudzień"],
            df_weekdays: ["Pn", "Wt", "Śr", "Cz", "Pt", "So", "Nd"],
            df_status_off: "ℹ Filtr wyłączony — użyte zostaną wszystkie pliki ({0})",
            df_status_match: "✓ Pasujące pliki: {0} z {1}{2}",
            df_status_zero: "▲ 0 z {0} plików pasuje do wybranego okresu!{1}",
            df_status_nodir: "✓ Okres: {0} — zostanie zastosowany po wyborze folderu",
            df_folder_span: "  |  W folderze: {0} .. {1} (EXIF: {2})",
            df_badge_from: "od {0}",
            df_badge_to: "do {0}",
            scheme_sheets_nup: "✓ Arkusze druku ({3}): {0} szt.  |  {1}  |  {2} użyt./arkusz{4}",
            scheme_sheets_repeat: "✓ Arkusze druku ({3}): {0} szt.  |  {1}  |  Powtórzenie × {2} na arkuszu",
            scheme_sides_40: "4+0 ({0} str.)",
            scheme_sides_44: "4+4 ({0} str.)",
            scheme_empty_slots: ", wolne miejsca na ost. arkuszu: {0}",
            btn_impose_sheets: "{0} ({1} ark.)",
            scheme_print_ok: "✓ Blok impozycji (bez znaczn.): {0} × {1} {2}  |  {3}: {4} × {5} {2}",
            scheme_print_err: "▲ Przekracza arkusz {6}×{7} {2}! Blok: {0} × {1} {2}  |  {3}: {4} × {5} {2}",
            scheme_full_marks_slug: "Ze znacznikami + info",
            scheme_full_marks_only: "Ze znacznikami (bez info)",
            scheme_full_slug_only: "Bez znaczników + info",
            scheme_full_none: "Znaczniki i info wył.",
            lbl_multisize: "Multiformat:",
            multisize_modes: [
                "1. Wył. — Jednolity rozmiar użytku S×W",
                "2. Auto (folder / nazwa / DPI) → Osobne arkusze wg formatu",
                "3. Auto (folder / nazwa / DPI) → Arkusz zbiorczy pod gilotynę"
            ],
            multisize_short: ["", "Grupy formatów", "Cięcie gilotyną"],
            scheme_sheets_multi: "✓ Arkusze ({0}): {1} szt.  |  {2}  |  Formaty: {3} ({4})",
            prev_cell_multi: "Formaty ({0}): {1}  |  Spad: {2} {3}",
            prev_grid_multi: "Na arkuszu: {0} szt. ({1})  |  {2}  |  Arkusze: {3}",
            err_multisize_overflow: "Format {0} {1} przekracza arkusz {2}×{3} {1}!",
            btn_browse_pdf: "PDF...",
            btn_browse_dir: "Folder...",
            btn_rescan: "↻",
            tip_rescan: "Przeskanuj ponownie wybrany plik PDF lub folder",
            btn_check: "✓ Sprawdź all",
            tip_check: "Sprawdź wszystkie pliki w folderze pod kątem błędów i rozmiarów",
            no_source_pdf: "Nie wybrano PDF — wklej ścieżkę lub kliknij 'PDF...'",
            no_source_dir: "Nie wybrano folderu — wklej ścieżkę lub kliknij 'Folder...'",
            pnl_scheme: "2. Schemat rozkładu i druk dwustronny",
            lbl_scheme: "Schemat:",
            schemes: [
                "1. Kolejno N-Up (1, 2, 3, 4...)",
                "2. Komplety — powtórzenie na arkuszu (Step & Repeat)",
                "3. Komplety — stos ciągły (Cut & Stack)"
            ],
            short_schemes: ["Kolejno", "Step & Repeat", "Cut & Stack"],
            lbl_sides: "Druk:",
            sides: [
                "4+0 (Jednostronny Simplex)",
                "4+4 (Pary Awers/Rewers: 1-2, 3-4...)",
                "4+4 (Wspólny rewers: ostatnia str./plik)"
            ],
            chk_rot_back: "Rewers 180°",
            lbl_copies: "Kopii szt.:",
            lbl_total_items: "Stron łącznie:",
            pnl_card: "3. Rozmiar użytku (ze spadem) i skalowanie",
            lbl_card_w: "Użytek S:",
            lbl_card_h: "× W:",
            btn_from_src: "Z pliku",
            tip_from_src: "Pobierz wymiary z wybranego PDF lub 1. pliku w folderze",
            lbl_photo_presets: "Foto (+spad):",
            lbl_photo_bleed_tag: "(+2×{0} {1} spad)",
            tip_photo_preset: "Format {0}×{1} {4} + spad (2×{2}) = użytek {3} {4}",
            lbl_fit: "Dopasow.:",
            fits: [
                "Wypełnij proporcjonalnie (Fill)",
                "Dopasuj całość bez kadrowania (Fit)",
                "Z bezpiecznym marginesem (Inset)",
                "100% bez skalowania (Wyśrodkuj)"
            ],
            lbl_inset: "Marg.:",
            lbl_autorot: "Auto-obrót:",
            autorots: ["Przeciwnie do zegara (–90°)", "Zgodnie z zegarem (+90°)", "Wył. (0°)"],
            pnl_sheet: "4. Arkusz druku, siatka i znaczniki cięcia",
            lbl_sheet_w: "Arkusz S:",
            lbl_sheet_h: "W:",
            chk_auto_grid: "Auto-siatka",
            lbl_cols: "Kol.:",
            lbl_rows: "× Wrs.:",
            btn_auto_grid: "⚡ Auto",
            lbl_gaps: "Odst. X/Y:",
            lbl_margins: "Marg. X/Y:",
            btn_center: "Środek",
            chk_marks: "Znaczniki",
            lbl_bleed: "Spad:",
            tip_bleed_preset: "Spad: {0} mm",
            lbl_offset: "Odsun.:",
            lbl_mark_len: "Dług.:",
            lbl_mark_wt: "Grub.:",
            chk_slug: "Pasek info",
            lbl_theme: "Motyw podgl.:",
            themes: ["Ciemny", "Jasny"],
            btn_flip_sheet: "⇄ Arkusz S↔W",
            btn_cancel: "Zamknij",
            btn_impose: "► WYKONAJ IMPOZYCJĘ",
            nav_sheet: "Arkusz ",
            nav_of: " z ",
            nav_front: "Strona 1 (Awers)",
            nav_back: "Strona 2 (Rewers)",
            default_presets: [
                "Wizytówka 94×54 SRA3 (Auto)",
                "Foto 10×15 (+2mm) SRA3",
                "Komplety A5 152×214 SRA3 4+4",
                "Stos A6 109×152 SRA3 (Cut&Stack)"
            ],
            err_dims_zero: "Wymiary użytku i arkusza muszą być większe od 0!",
            err_bleed_neg: "Spad nie może być ujemny!",
            err_bleed_exceeds: "Spad ({0}×2) przekracza rozmiar użytku ({1}×{2})!",
            err_inset_exceeds: "Margines wewnętrzny przekracza połowę użytku!",
            warn_inset_lt_bleed: "Margines wewnętrzny jest mniejszy niż spad",
            hint_flip_sheet: " (Obróć arkusz ⇄!)",
            err_grid_overflow: "Siatka {0}×{1} ({2}×{3}) nie mieści się na arkuszu {4}×{5} {6} (+{7}/+{8}){9}",
            warn_marks_edge: "Znaczniki cięcia ({0} {1}) wychodzą poza krawędź (marginesy {2}/{3})",
            warn_odd_parity: "Nieparzysta liczba stron ({0}) w trybie par 4+4 — ostatni rewers pusty",
            warn_broken_files: "Uszkodzone/puste pliki w folderze: {0}",
            warn_mixed_dims: "Różne wymiary plików w folderze ({0}) — zostaną przeskalowane",
            status_warn_sheets: "▲ {0}  |  Arkusze: {1}",
            status_duplex_flats: " ({0} stron 4+4)",
            status_ok_summary: "✓ Siatka {0}×{1} ({2} użyt.)  |  Marginesy: {3} / {4} {5}  |  Papier: {6} ark.{7}",
            prev_sheet_overflow: "▲ PRZEPEŁNIENIE ({0}×{1} {2}): siatka {3}×{4}",
            prev_sheet_info: "Arkusz: {0} × {1} {2}  |  Marginesy: {3} / {4} {2}",
            prev_cell_info: "Użytek: {0}×{1} {2} (netto {3}×{4}, spad {5})",
            prev_grid_info: "Siatka: {0}×{1} ({2} użyt.)  |  {3}  |  Arkusze: {4}",
            src_info_pdf: "ℹ Wybierz plik PDF do impozycji (podgląd w trybie demo)",
            src_err_pdf: "▲ Nie udało się odczytać PDF: {0}",
            src_ok_pdf: "✓ PDF: {0}  |  Stron: {1}  |  Rozmiar (ze spadem): {2} × {3} {4}",
            src_info_dir: "ℹ Wybierz folder z plikami PDF lub obrazami (JPG, PNG, TIF, PSD)",
            src_err_dir_empty: "▲ Brak obsługiwanych plików (PDF, JPG, PNG, TIF, PSD, AI) w folderze!",
            src_dpi_note: " [auto 300 DPI z {0}×{1}px]",
            src_raster_lbl: ", Raster: ",
            src_pages_lbl: ", stron: ",
            src_rot_lbl: ", ↻90°: ",
            warn_better_orient: "Wskazówka: obróć arkusz ⇄ — zmieści się {0} zamiast {1}!",
            src_warn_dir: "▲ Pliki: {0} ({1}) | Różne/uszkodzone: {2}",
            src_ok_dir: "✓ Pliki: {0} ({1})  |  Rozmiar: {2}×{3} {4}{5}",
            dlg_select_pdf: "Wybierz plik PDF do impozycji",
            dlg_select_dir: "Wybierz folder z plikami PDF lub obrazami",
            title_preflight: "Kontrola Pre-Flight",
            msg_preflight_ok: "Kontrola zakończona pomyślnie!\n\n• Sprawdzonych plików: {0}\n• Stron do impozycji: {1}\n• Uszkodzonych plików: 0\n• Różnic rozmiaru: 0 (wszystkie pliki są zgodne!)",
            msg_preflight_broken: "Uszkodzone/puste pliki ({0}):\n  • {1}",
            msg_preflight_mismatch: "Pliki o innym rozmiarze ({0}):\n  • {1}",
            msg_preflight_tip: "\nWskazówka: w trybie 'Fill' lub 'Fit' zostaną automatycznie dopasowane do użytku.",
            prompt_preset_name: "Podaj nazwę presetu:",
            confirm_preset_upd: "Zaktualizować preset '{0}' bieżącymi ustawieniami?",
            confirm_preset_del: "Usunąć preset '{0}'?",
            err_no_valid_dir: "Brak prawidłowych plików graficznych/PDF w wybranym folderze!",
            warn_impose_broken: "• Pominięte uszkodzone pliki: {0}\n  {1}",
            warn_impose_mismatch: "• Pliki o innym rozmiarze: {0}\n  {1}",
            confirm_impose_scale: "\nKontynuować impozycję ze skalowaniem do użytku?",
            err_no_pages: "Wybrane źródło nie zawiera żadnych stron!",
            title_preflight_err: "Błąd Pre-Flight",
            err_geom_prefix: "Błąd geometrii impozycji:\n\n• ",
            confirm_warn_prefix: "Proszę potwierdzić:\n\n• ",
            confirm_warn_suffix: "\n\nKontynuować impozycję?"
        },
        zh: {
            title: "PDF & Photo Imposer " + SCRIPT_VERSION + " — 快速 PDF 与照片文件夹拼版",
            unit_mm: "mm",
            unit_in: "in",
            lbl_units: "单位:",
            lbl_lang: "语言:",
            pnl_presets: "★ 拼版预设 — 一键调用",
            lbl_preset: "预设:",
            btn_preset_save: "+ 保存...",
            btn_preset_upd: "↻ 更新",
            btn_preset_pin: "★ 置顶 1",
            tip_preset_del: "删除所选预设",
            slot_empty: "+ 槽位 ",
            pnl_source: "1. 文件源 (多页 PDF 或包含 PDF / 图片的文件夹)",
            rdo_pdf: "单个 PDF 文件",
            rdo_folder: "文件夹 (PDF + JPG/PNG/TIF/PSD/AI)",
            chk_subfolders: "+ 含子文件夹 (3层)",
            tip_subfolders: "同时扫描嵌套子文件夹中的支持文件（最多 3 层深度）",
            tip_source_path: "粘贴文件或文件夹路径 (Ctrl+V) 并按回车，或点击右侧按钮选择",
            src_err_path_not_found: "▲ 未找到路径: {0}",
            src_subdirs_lbl: ", 子文件夹: ",
            src_fb_common_lbl: ", 正/背面: {0}+1 共用",
            src_fb_paired_lbl: ", 正/背面: {0}/{1} 对",
            warn_unmatched_backs: "'back' 文件夹中未按文件名找到匹配的背面（共 {0} 项）: {1}",
            warn_large_batch: "待拼版总页数较多: {0} 页（共 {1} 张印张）— 生成文档可能需要一些时间",
            btn_date_filter: "◷ 日期筛选...",
            tip_date_filter: "按文件创建/修改日期或 EXIF 拍摄日期筛选要打印的文件（起 / 止）",
            src_date_filtered_lbl: ", 按日期: {0}/{1}",
            src_err_date_empty: "▲ 日期筛选 ({0}) 匹配 0 / {1} 个文件！请点击“★ ...”按钮调整日期",
            df_title: "◷ 按日期范围筛选打印文件（起 / 止）",
            df_chk_enable: "启用按日期范围筛选",
            df_lbl_mode: "日期来源:",
            df_modes: [
                "1. 文件创建日期 (Created)",
                "2. 文件修改日期 (Modified)",
                "3. EXIF 拍摄日期 (无 EXIF 则用文件日期)",
                "4. 仅限 EXIF 拍摄日期 (无 EXIF 则跳过)"
            ],
            df_pnl_quick: "一键快捷时间段",
            df_quick_btns: ["近7天", "近1个月", "近2个月", "近3个月", "近6个月", "近1年", "本月", "文件夹全范围"],
            df_pnl_from: "起始日期（含当天）",
            df_pnl_to: "截止日期（含当天）",
            df_btn_today: "今天",
            df_btn_reset: "重置筛选",
            df_btn_apply: "✓ 应用筛选",
            df_months: ["1月", "2月", "3月", "4月", "5月", "6月", "7月", "8月", "9月", "10月", "11月", "12月"],
            df_weekdays: ["一", "二", "三", "四", "五", "六", "日"],
            df_status_off: "ℹ 筛选已关闭 — 将使用全部文件 ({0})",
            df_status_match: "✓ 符合条件的文件: {0} / {1}{2}",
            df_status_zero: "▲ 所选时间段匹配 0 / {0} 个文件！{1}",
            df_status_nodir: "✓ 已选时间段: {0} — 选择文件夹后自动生效",
            df_folder_span: "  |  文件夹范围: {0} .. {1} (含 EXIF: {2})",
            df_badge_from: "{0} 起",
            df_badge_to: "至 {0}",
            scheme_sheets_nup: "✓ 印刷印张数 ({3}): {0} 张  |  {1}  |  每张 {2} 拼{4}",
            scheme_sheets_repeat: "✓ 印刷印张数 ({3}): {0} 张  |  {1}  |  每页整张重复 × {2} 拼",
            scheme_sides_40: "4+0 ({0} 面)",
            scheme_sides_44: "4+4 ({0} 面)",
            scheme_empty_slots: "，末张空位: {0}",
            btn_impose_sheets: "{0} ({1} 张)",
            scheme_print_ok: "✓ 拼版净块 (无裁切线): {0} × {1} {2}  |  {3}: {4} × {5} {2}",
            scheme_print_err: "▲ 超出印张 {6}×{7} {2}！拼版块: {0} × {1} {2}  |  {3}: {4} × {5} {2}",
            scheme_full_marks_slug: "含裁切线 + 信息条",
            scheme_full_marks_only: "含裁切线 (无信息条)",
            scheme_full_slug_only: "无裁切线 + 信息条",
            scheme_full_none: "裁切线与信息条关闭",
            lbl_multisize: "多尺寸拼版:",
            multisize_modes: [
                "1. 关闭 — 统一单元尺寸 宽×高",
                "2. 自动 (文件夹 / 文件名 / DPI) → 按尺寸分组独立印张",
                "3. 自动 (文件夹 / 文件名 / DPI) → 断头刀一刀切合版印张"
            ],
            multisize_short: ["", "按尺寸分张", "断头刀合版"],
            scheme_sheets_multi: "✓ 印刷印张数 ({0}): {1} 张  |  {2}  |  规格数: {3} ({4})",
            prev_cell_multi: "规格 ({0}): {1}  |  出血: {2} {3}",
            prev_grid_multi: "当前印张: {0} 拼 ({1})  |  {2}  |  印张: {3}",
            err_multisize_overflow: "规格 {0} {1} 超出印张尺寸 {2}×{3} {1}！",
            btn_browse_pdf: "PDF...",
            btn_browse_dir: "文件夹...",
            btn_rescan: "↻",
            tip_rescan: "重新扫描所选 PDF 文件或文件夹",
            btn_check: "✓ 全部检查",
            tip_check: "检查文件夹中所有文件的完整性和尺寸一致性",
            no_source_pdf: "未选择 PDF — 请粘贴路径或点击“PDF...”",
            no_source_dir: "未选择文件夹 — 请粘贴路径或点击“文件夹...”",
            pnl_scheme: "2. 拼版方案与双面打印",
            lbl_scheme: "方案:",
            schemes: [
                "1. 顺序连拼 (1, 2, 3, 4...)",
                "2. 整张重复拼版 (Step & Repeat)",
                "3. 切堆顺序拼版 (Cut & Stack)"
            ],
            short_schemes: ["顺序连拼", "整张重复", "切堆拼版"],
            lbl_sides: "印刷:",
            sides: [
                "4+0 (单面印刷)",
                "4+4 (正反成对: 1-2, 3-4...)",
                "4+4 (共用背面: 最后一页/文件)"
            ],
            chk_rot_back: "背面旋转 180°",
            lbl_copies: "每款份数:",
            lbl_total_items: "总页数:",
            pnl_card: "3. 拼版单元尺寸 (含出血) 与缩放",
            lbl_card_w: "单元 宽:",
            lbl_card_h: "× 高:",
            btn_from_src: "读取尺寸",
            tip_from_src: "从所选 PDF 或文件夹第 1 个文件读取尺寸",
            lbl_photo_presets: "照片 (+出血):",
            lbl_photo_bleed_tag: "(+2×{0} {1} 出血)",
            tip_photo_preset: "成品 {0}×{1} {4} + 出血 (2×{2}) = 单元 {3} {4}",
            lbl_fit: "适配方式:",
            fits: [
                "按比例填满单元 (Fill)",
                "完整适应不裁切 (Fit)",
                "按安全内边距缩放 (Inset)",
                "100% 原始比例 (居中)"
            ],
            lbl_inset: "内边距:",
            lbl_autorot: "自动旋转:",
            autorots: ["逆时针 (–90°)", "顺时针 (+90°)", "关闭 (0°)"],
            pnl_sheet: "4. 印张尺寸、网格与裁切线",
            lbl_sheet_w: "印张 宽:",
            lbl_sheet_h: "高:",
            chk_auto_grid: "自动网格",
            lbl_cols: "列:",
            lbl_rows: "× 行:",
            btn_auto_grid: "⚡ 自动",
            lbl_gaps: "间距 X/Y:",
            lbl_margins: "边距 X/Y:",
            btn_center: "居中",
            chk_marks: "裁切线",
            lbl_bleed: "出血:",
            tip_bleed_preset: "出血: {0} mm",
            lbl_offset: "偏移:",
            lbl_mark_len: "长度:",
            lbl_mark_wt: "线宽:",
            chk_slug: "信息条",
            lbl_theme: "预览主题:",
            themes: ["深色", "浅色"],
            btn_flip_sheet: "⇄ 印张 宽↔高",
            btn_cancel: "关闭",
            btn_impose: "► 开始拼版",
            nav_sheet: "印张 ",
            nav_of: " / ",
            nav_front: "正面 (第 1 面)",
            nav_back: "背面 (第 2 面)",
            default_presets: [
                "名片 94×54 SRA3 (自动)",
                "照片 10×15 (+2mm) SRA3",
                "A5 套装 152×214 SRA3 4+4",
                "A6 切堆 109×152 SRA3 (Cut&Stack)"
            ],
            err_dims_zero: "单元和印张尺寸必须大于 0！",
            err_bleed_neg: "出血值不能为负数！",
            err_bleed_exceeds: "出血 ({0}×2) 大于或等于单元尺寸 ({1}×{2})！",
            err_inset_exceeds: "内边距超过单元尺寸的一半！",
            warn_inset_lt_bleed: "内边距小于出血值",
            hint_flip_sheet: " (请尝试旋转印张 ⇄！)",
            err_grid_overflow: "网格 {0}×{1} ({2}×{3}) 超出印张 {4}×{5} {6} (+{7}/+{8}){9}",
            warn_marks_edge: "裁切线 ({0} {1}) 超出纸张边缘 (边距 {2}/{3})",
            warn_odd_parity: "4+4 成对模式下页数为奇数 ({0}) — 最后一面背面为空白",
            warn_broken_files: "文件夹中损坏/空文件数: {0}",
            warn_mixed_dims: "文件夹中文件尺寸不一致 ({0} 个) — 将按适配方式缩放",
            status_warn_sheets: "▲ {0}  |  印张: {1}",
            status_duplex_flats: " ({0} 面 4+4)",
            status_ok_summary: "✓ 网格 {0}×{1} ({2} 拼)  |  边距: {3} / {4} {5}  |  用纸: {6} 张{7}",
            prev_sheet_overflow: "▲ 超出印张 ({0}×{1} {2}): 网格 {3}×{4}",
            prev_sheet_info: "印张: {0} × {1} {2}  |  边距: {3} / {4} {2}",
            prev_cell_info: "单元: {0}×{1} {2} (成品 {3}×{4}, 出血 {5})",
            prev_grid_info: "网格: {0}×{1} ({2} 拼)  |  {3}  |  印张: {4}",
            src_info_pdf: "ℹ 请选择要拼版的 PDF 文件 (当前为演示预览)",
            src_err_pdf: "▲ 无法读取 PDF: {0}",
            src_ok_pdf: "✓ PDF: {0}  |  页数: {1}  |  尺寸 (含出血): {2} × {3} {4}",
            src_info_dir: "ℹ 请选择包含 PDF 或位图图片 (JPG, PNG, TIF, PSD) 的文件夹",
            src_err_dir_empty: "▲ 所选文件夹中没有支持的文件 (PDF, JPG, PNG, TIF, PSD, AI)！",
            src_dpi_note: " [自动 300 DPI，原 {0}×{1}px]",
            src_raster_lbl: ", 图片: ",
            src_pages_lbl: ", 页数: ",
            src_rot_lbl: ", ↻90°: ",
            warn_better_orient: "提示：旋转印张 ⇄ 可排 {0} 拼 (当前 {1} 拼)！",
            src_warn_dir: "▲ 文件: {0} ({1}) | 尺寸不同/损坏: {2}",
            src_ok_dir: "✓ 文件: {0} ({1})  |  尺寸: {2}×{3} {4}{5}",
            dlg_select_pdf: "选择要拼版的 PDF 文件",
            dlg_select_dir: "选择包含 PDF 或图片的文件夹",
            title_preflight: "预检 (Pre-Flight)",
            msg_preflight_ok: "预检通过！\n\n• 已检查文件总数: {0}\n• 待拼版总页数: {1}\n• 损坏文件: 0\n• 尺寸差异: 0 (所有文件尺寸一致！)",
            msg_preflight_broken: "损坏/空文件 ({0}):\n  • {1}",
            msg_preflight_mismatch: "尺寸不同的文件 ({0}):\n  • {1}",
            msg_preflight_tip: "\n提示：选择“填满 (Fill)”或“适应 (Fit)”模式时，不同尺寸的文件将自动缩放至单元大小。",
            prompt_preset_name: "请输入预设名称:",
            confirm_preset_upd: "使用当前设置更新预设“{0}”？",
            confirm_preset_del: "删除预设“{0}”？",
            err_no_valid_dir: "所选文件夹中没有有效的图像/PDF 文件！",
            warn_impose_broken: "• 已跳过损坏文件: {0}\n  {1}",
            warn_impose_mismatch: "• 尺寸不同的文件: {0}\n  {1}",
            confirm_impose_scale: "\n是否继续拼版并缩放至单元尺寸？",
            err_no_pages: "所选来源不包含有效页面！",
            title_preflight_err: "预检错误",
            err_geom_prefix: "拼版几何错误:\n\n• ",
            confirm_warn_prefix: "请确认:\n\n• ",
            confirm_warn_suffix: "\n\n是否继续拼版？"
        },
        ja: {
            title: "PDF & Photo Imposer " + SCRIPT_VERSION + " — 高速 PDF・写真フォルダ面付け",
            unit_mm: "mm",
            unit_in: "in",
            lbl_units: "単位:",
            lbl_lang: "言語:",
            pnl_presets: "★ 面付けプリセット — ワンクリック呼出",
            lbl_preset: "プリセット:",
            btn_preset_save: "+ 保存...",
            btn_preset_upd: "↻ 更新",
            btn_preset_pin: "★ スロット1",
            tip_preset_del: "選択したプリセットを削除",
            slot_empty: "+ スロット ",
            pnl_source: "1. データソース (複数ページ PDF または PDF / 画像フォルダ)",
            rdo_pdf: "単一 PDF ファイル",
            rdo_folder: "フォルダ (PDF + JPG/PNG/TIF/PSD/AI)",
            chk_subfolders: "+ サブフォルダ (3階層)",
            tip_subfolders: "サブフォルダ内の対応ファイルも検索します（最大 3 階層まで）",
            tip_source_path: "ファイルまたはフォルダのパスを貼り付け (Ctrl+V) て Enter を押すか、右のボタンで選択",
            src_err_path_not_found: "▲ パスが見つかりません: {0}",
            src_subdirs_lbl: ", サブ: ",
            src_fb_common_lbl: ", 表/裏: {0}+1 共通",
            src_fb_paired_lbl: ", 表/裏: {0}/{1} 組",
            warn_unmatched_backs: "'back' フォルダ内にファイル名が一致する裏面が見つかりません（{0} 件）: {1}",
            warn_large_batch: "面付け対象が多数あります: {0} 点（印刷用紙: {1} 枚）— ドキュメント生成に時間がかかる場合があります",
            btn_date_filter: "◷ 日付フィルタ...",
            tip_date_filter: "ファイル作成日・更新日または EXIF 撮影日で印刷対象を絞り込みます（開始 / 終了）",
            src_date_filtered_lbl: ", 日付絞込: {0}/{1}",
            src_err_date_empty: "▲ 日付フィルタ ({0}) に一致: {1} 件中 0 件！「★ ...」ボタンで期間を変更してください",
            df_title: "◷ 日付範囲で印刷ファイルを絞り込み（開始 / 終了）",
            df_chk_enable: "日付フィルタを有効にする",
            df_lbl_mode: "日付の基準:",
            df_modes: [
                "1. ファイル作成日 (Created)",
                "2. ファイル更新日 (Modified)",
                "3. EXIF 撮影日 (なければファイル日付)",
                "4. EXIF 撮影日のみ (EXIF なしは除外)"
            ],
            df_pnl_quick: "ワンクリック期間選択",
            df_quick_btns: ["直近7日", "直近1ヶ月", "直近2ヶ月", "直近3ヶ月", "直近6ヶ月", "直近1年", "今月", "フォルダ全期間"],
            df_pnl_from: "開始日（当日を含む）",
            df_pnl_to: "終了日（当日を含む）",
            df_btn_today: "今日",
            df_btn_reset: "フィルタ解除",
            df_btn_apply: "✓ フィルタ適用",
            df_months: ["1月", "2月", "3月", "4月", "5月", "6月", "7月", "8月", "9月", "10月", "11月", "12月"],
            df_weekdays: ["月", "火", "水", "木", "金", "土", "日"],
            df_status_off: "ℹ フィルタ無効 — 全ファイルを使用します ({0})",
            df_status_match: "✓ 対象ファイル: {0} / {1} 件{2}",
            df_status_zero: "▲ 指定期間に一致するファイルが {0} 件中 0 件です！{1}",
            df_status_nodir: "✓ 選択期間: {0} — フォルダ選択時に適用されます",
            df_folder_span: "  |  フォルダ内: {0} .. {1} (EXIF有: {2})",
            df_badge_from: "{0}〜",
            df_badge_to: "〜{0}",
            scheme_sheets_nup: "✓ 印刷用紙枚数 ({3}): {0} 枚  |  {1}  |  1枚あたり {2} 面{4}",
            scheme_sheets_repeat: "✓ 印刷用紙枚数 ({3}): {0} 枚  |  {1}  |  各ページ × {2} 面繰り返し",
            scheme_sides_40: "4+0 ({0} 面)",
            scheme_sides_44: "4+4 ({0} 面)",
            scheme_empty_slots: "、最終用紙の空き: {0}",
            btn_impose_sheets: "{0} ({1} 枚)",
            scheme_print_ok: "✓ 面付けブロック (トンボなし): {0} × {1} {2}  |  {3}: {4} × {5} {2}",
            scheme_print_err: "▲ 用紙 {6}×{7} {2} 超過！ブロック: {0} × {1} {2}  |  {3}: {4} × {5} {2}",
            scheme_full_marks_slug: "トンボ + 情報あり",
            scheme_full_marks_only: "トンボのみ (情報なし)",
            scheme_full_slug_only: "トンボなし + 情報",
            scheme_full_none: "トンボ・情報オフ",
            lbl_multisize: "混在サイズ:",
            multisize_modes: [
                "1. オフ — 単一セルサイズ 幅×高",
                "2. 自動 (フォルダ / 名前 / DPI) → サイズ別に用紙を分ける",
                "3. 自動 (フォルダ / 名前 / DPI) → 断裁機対応・混在面付け"
            ],
            multisize_short: ["", "サイズ別用紙", "断裁機対応混在"],
            scheme_sheets_multi: "✓ 印刷用紙枚数 ({0}): {1} 枚  |  {2}  |  サイズ種別: {3} ({4})",
            prev_cell_multi: "サイズ ({0}): {1}  |  塗足し: {2} {3}",
            prev_grid_multi: "この用紙: {0} 面 ({1})  |  {2}  |  用紙: {3}",
            err_multisize_overflow: "サイズ {0} {1} が印刷用紙 {2}×{3} {1} を超えています！",
            btn_browse_pdf: "PDF...",
            btn_browse_dir: "フォルダ...",
            btn_rescan: "↻",
            tip_rescan: "選択した PDF またはフォルダを再スキャン",
            btn_check: "✓ すべて確認",
            tip_check: "フォルダ内全ファイルの整合性とサイズ一致を確認",
            no_source_pdf: "PDF 未選択 — パスを貼付または「PDF...」をクリック",
            no_source_dir: "フォルダ未選択 — パスを貼付または「フォルダ...」をクリック",
            pnl_scheme: "2. 面付け方式と両面印刷",
            lbl_scheme: "方式:",
            schemes: [
                "1. 連番面付け N-Up (1, 2, 3, 4...)",
                "2. 同一面繰り返し (Step & Repeat)",
                "3. 丁合カットスタック (Cut & Stack)"
            ],
            short_schemes: ["連番 N-Up", "Step & Repeat", "Cut & Stack"],
            lbl_sides: "印刷:",
            sides: [
                "4+0 (片面印刷)",
                "4+4 (表裏ペア: 1-2, 3-4...)",
                "4+4 (共通裏面: 最終ページ/ファイル)"
            ],
            chk_rot_back: "裏面 180°",
            lbl_copies: "各部数:",
            lbl_total_items: "対象ページ:",
            pnl_card: "3. セルサイズ (裁ち落とし含む) と拡大縮小",
            lbl_card_w: "セル 幅:",
            lbl_card_h: "× 高:",
            btn_from_src: "ファイルから",
            tip_from_src: "選択中の PDF または先頭ファイルからサイズを取得",
            lbl_photo_presets: "写真 (+塗足し):",
            lbl_photo_bleed_tag: "(+2×{0} {1} 塗足し)",
            tip_photo_preset: "仕上 {0}×{1} {4} + 塗足し (2×{2}) = セル {3} {4}",
            lbl_fit: "配置方法:",
            fits: [
                "縦横比を維持して満たす (Fill)",
                "切り抜きなしで全体収容 (Fit)",
                "安全内余白で収容 (Inset)",
                "100% 原寸配置 (中央)"
            ],
            lbl_inset: "内余白:",
            lbl_autorot: "自動回転:",
            autorots: ["反時計回り (–90°)", "時計回り (+90°)", "オフ (0°)"],
            pnl_sheet: "4. 印刷用紙、グリッド、トンボ設定",
            lbl_sheet_w: "用紙 幅:",
            lbl_sheet_h: "高:",
            chk_auto_grid: "自動グリッド",
            lbl_cols: "列:",
            lbl_rows: "× 行:",
            btn_auto_grid: "⚡ 自動",
            lbl_gaps: "間隔 X/Y:",
            lbl_margins: "余白 X/Y:",
            btn_center: "中央",
            chk_marks: "トンボ",
            lbl_bleed: "塗足し:",
            tip_bleed_preset: "裁ち落とし: {0} mm",
            lbl_offset: "オフセット:",
            lbl_mark_len: "長さ:",
            lbl_mark_wt: "線幅:",
            chk_slug: "情報スラッグ",
            lbl_theme: "プレビュー:",
            themes: ["ダーク", "ライト"],
            btn_flip_sheet: "⇄ 用紙 幅↔高",
            btn_cancel: "閉じる",
            btn_impose: "► 面付けを実行",
            nav_sheet: "用紙 ",
            nav_of: " / ",
            nav_front: "面 1 (表面)",
            nav_back: "面 2 (裏面)",
            default_presets: [
                "名刺 94×54 SRA3 (自動)",
                "写真 10×15 (+2mm) SRA3",
                "A5 セット 152×214 SRA3 4+4",
                "A6 スタック 109×152 SRA3 (Cut&Stack)"
            ],
            err_dims_zero: "セルと用紙のサイズは 0 より大きくしてください！",
            err_bleed_neg: "裁ち落としは負の値にできません！",
            err_bleed_exceeds: "裁ち落とし ({0}×2) がセルサイズ ({1}×{2}) を超えています！",
            err_inset_exceeds: "内余白 (Inset) がセルの半分を超えています！",
            warn_inset_lt_bleed: "内余白が裁ち落としより小さいです",
            hint_flip_sheet: " (用紙を回転 ⇄ してみてください！)",
            err_grid_overflow: "グリッド {0}×{1} ({2}×{3}) が用紙 {4}×{5} {6} (+{7}/+{8}) を超過しています{9}",
            warn_marks_edge: "トンボ ({0} {1}) が用紙端からはみ出します (余白 {2}/{3})",
            warn_odd_parity: "4+4 ペアモードでページ数が奇数 ({0}) です — 最終裏面は空白になります",
            warn_broken_files: "破損/空ファイル数: {0}",
            warn_mixed_dims: "サイズの異なるファイルが混在 ({0} 件) — 配置方法で調整されます",
            status_warn_sheets: "▲ {0}  |  用紙: {1}",
            status_duplex_flats: " ({0} 面 4+4)",
            status_ok_summary: "✓ {0}×{1} ({2} 面)  |  余白: {3} / {4} {5}  |  用紙: {6} 枚{7}",
            prev_sheet_overflow: "▲ 用紙はみ出し ({0}×{1} {2}): グリッド {3}×{4}",
            prev_sheet_info: "用紙: {0} × {1} {2}  |  余白: {3} / {4} {2}",
            prev_cell_info: "セル: {0}×{1} {2} (仕上 {3}×{4}, 塗足し {5})",
            prev_grid_info: "グリッド: {0}×{1} ({2} 面)  |  {3}  |  用紙: {4}",
            src_info_pdf: "ℹ 面付けする PDF を選択してください (デモプレビュー表示中)",
            src_err_pdf: "▲ PDF の読み込みに失敗しました: {0}",
            src_ok_pdf: "✓ PDF: {0}  |  ページ: {1}  |  サイズ (塗足し込): {2} × {3} {4}",
            src_info_dir: "ℹ PDF または画像 (JPG, PNG, TIF, PSD) のフォルダを選択してください",
            src_err_dir_empty: "▲ 対応ファイル (PDF, JPG, PNG, TIF, PSD, AI) が見つかりません！",
            src_dpi_note: " [自動 300 DPI ({0}×{1}px)]",
            src_raster_lbl: ", 画像: ",
            src_pages_lbl: ", ページ: ",
            src_rot_lbl: ", ↻90°: ",
            warn_better_orient: "ヒント: 用紙を回転 ⇄ すると {1} 面 → {0} 面入ります！",
            src_warn_dir: "▲ ファイル: {0} ({1}) | サイズ違い/破損: {2}",
            src_ok_dir: "✓ ファイル: {0} ({1})  |  サイズ: {2}×{3} {4}{5}",
            dlg_select_pdf: "面付け用 PDF ファイルを選択",
            dlg_select_dir: "PDF または画像フォルダを選択",
            title_preflight: "プリフライト確認",
            msg_preflight_ok: "確認が完了しました！\n\n• 確認ファイル数: {0}\n• 面付け対象ページ数: {1}\n• 破損ファイル: 0\n• サイズ不一致: 0 (すべて一致しています！)",
            msg_preflight_broken: "破損/空ファイル ({0}):\n  • {1}",
            msg_preflight_mismatch: "サイズが異なるファイル ({0}):\n  • {1}",
            msg_preflight_tip: "\nヒント: 「Fill」または「Fit」モードでは自動的にセルサイズへ調整されます。",
            prompt_preset_name: "プリセット名を入力してください:",
            confirm_preset_upd: "プリセット「{0}」を現在の設定で更新しますか？",
            confirm_preset_del: "プリセット「{0}」を削除しますか？",
            err_no_valid_dir: "選択したフォルダに有効な画像/PDF ファイルがありません！",
            warn_impose_broken: "• スキップされた破損ファイル: {0}\n  {1}",
            warn_impose_mismatch: "• サイズが異なるファイル: {0}\n  {1}",
            confirm_impose_scale: "\nセルサイズに合わせて拡大縮小し、面付けを続行しますか？",
            err_no_pages: "選択したソースに有効なページがありません！",
            title_preflight_err: "プリフライトエラー",
            err_geom_prefix: "面付けレイアウトエラー:\n\n• ",
            confirm_warn_prefix: "ご確認ください:\n\n• ",
            confirm_warn_suffix: "\n\n面付けを続行しますか？"
        }
    };

    function getLangIndex(code) {
        for (var i = 0; i < LANG_LIST.length; i++) {
            if (LANG_LIST[i].code === code) return i;
        }
        return 0;
    }

    function detectSystemLang() {
        var defLang = "en";
        try {
            if (typeof Locale !== "undefined" && typeof app !== "undefined") {
                var loc = app.locale;
                if (loc == Locale.RUSSIAN_LOCALE) defLang = "ru";
                else if (loc == Locale.GERMAN_LOCALE) defLang = "de";
                else if (loc == Locale.FRENCH_LOCALE) defLang = "fr";
                else if (loc == Locale.SPANISH_LOCALE) defLang = "es";
                else if (loc == Locale.ITALIAN_LOCALE) defLang = "it";
                else if (loc == Locale.PORTUGUESE_LOCALE || loc == Locale.BRAZILIAN_PORTUGUESE_LOCALE) defLang = "pt";
                else if (loc == Locale.POLISH_LOCALE) defLang = "pl";
                else if (loc == Locale.SIMPLIFIED_CHINESE_LOCALE || loc == Locale.TRADITIONAL_CHINESE_LOCALE) defLang = "zh";
                else if (loc == Locale.JAPANESE_LOCALE) defLang = "ja";
            }
        } catch (eL) {}
        return defLang;
    }

    var CARD_PRESETS_MM = [["216", "303"], ["152", "214"], ["150", "110"], ["94", "54"]];
    var SHEET_PRESETS_MM = [["320", "450"], ["450", "320"], ["320", "470"], ["210", "297"]];
    var CARD_PRESETS_IN = [["8.5", "11"], ["5.5", "8.5"], ["4", "6"], ["3.5", "2"]];
    var SHEET_PRESETS_IN = [["13", "19"], ["19", "13"], ["12", "18"], ["8.5", "11"]];

    // Popular Photo Trim Sizes: 9x12, 10x15, 13x18, 15x15 (sq), 15x20, 20x30, 30x30 (sq), 30x40 cm (Bleed 2*bleed added on 1-click!)
    var PHOTO_TRIM_MM = [[90, 120], [100, 150], [130, 180], [150, 150], [150, 200], [200, 300], [300, 300], [300, 400]];
    var PHOTO_TRIM_IN = [[3.5, 5], [4, 6], [5, 7], [6, 6], [6, 8], [8, 12], [12, 12], [12, 16]];

    var DEFAULT_JOB_PRESETS = [
        {
            name: "Визитка 94×54 SRA3 (Авто)",
            unit: "mm", schemeIdx: 0, sidesIdx: 0, rotBack180: false, copies: 1,
            cardW: 94, cardH: 54, fitIdx: 0, inset: 5, autoRotIdx: 0,
            sheetW: 320, sheetH: 450, autoGrid: true, cols: 3, rows: 8,
            gapX: 0, gapY: 0, marginX: "Auto", marginY: "Auto",
            drawMarks: true, bleed: 2, offset: 0, markLen: 3, markWeight: 0.25, drawSlug: true
        },
        {
            name: "Фото 10×15 (+2мм) SRA3",
            unit: "mm", schemeIdx: 0, sidesIdx: 0, rotBack180: false, copies: 1,
            cardW: 104, cardH: 154, fitIdx: 0, inset: 5, autoRotIdx: 0,
            sheetW: 450, sheetH: 320, autoGrid: true, cols: 4, rows: 2,
            gapX: 0, gapY: 0, marginX: "Auto", marginY: "Auto",
            drawMarks: true, bleed: 2, offset: 0, markLen: 3, markWeight: 0.25, drawSlug: true
        },
        {
            name: "Комплекты А5 152×214 SRA3 4+4",
            unit: "mm", schemeIdx: 1, sidesIdx: 1, rotBack180: false, copies: 1,
            cardW: 152, cardH: 214, fitIdx: 0, inset: 5, autoRotIdx: 0,
            sheetW: 450, sheetH: 320, autoGrid: true, cols: 2, rows: 1,
            gapX: 0, gapY: 0, marginX: "Auto", marginY: "Auto",
            drawMarks: true, bleed: 2, offset: 1, markLen: 3, markWeight: 0.25, drawSlug: true
        },
        {
            name: "Стопа А6 109×152 SRA3 (Cut&Stack)",
            unit: "mm", schemeIdx: 2, sidesIdx: 0, rotBack180: false, copies: 1,
            cardW: 109, cardH: 152, fitIdx: 0, inset: 5, autoRotIdx: 0,
            sheetW: 450, sheetH: 320, autoGrid: true, cols: 4, rows: 2,
            gapX: 0, gapY: 0, marginX: "Auto", marginY: "Auto",
            drawMarks: true, bleed: 2, offset: 0, markLen: 3, markWeight: 0.25, drawSlug: true
        }
    ];

    // ------------------------------------------------------------------------
    // 3. PERSISTENT SETTINGS & PRESETS STORAGE
    // ------------------------------------------------------------------------
    function getScriptFolder() {
        try {
            if (typeof app !== "undefined" && app.activeScript) {
                var f = new File(app.activeScript);
                if (f && f.parent && f.parent.exists) return f.parent;
            }
        } catch (e) {}
        try {
            var f2 = new File($.fileName);
            if (f2 && f2.parent && f2.parent.exists) return f2.parent;
        } catch (e2) {}
        return Folder.temp;
    }

    var scriptDir = getScriptFolder();
    var presetsFile = new File(scriptDir.fsName + "/PDF_Imposition_presets.json");

    function localizeDefaultPresets(stateObj, langCode) {
        if (!stateObj || !stateObj.jobPresets || !(stateObj.jobPresets instanceof Array)) return;
        var targetDict = (langCode && LOC[langCode]) ? LOC[langCode] : LOC.en;
        var targetNames = (targetDict && targetDict.default_presets) ? targetDict.default_presets : LOC.en.default_presets;
        if (!targetNames || targetNames.length === 0) return;

        for (var pi = 0; pi < stateObj.jobPresets.length; pi++) {
            var jp = stateObj.jobPresets[pi];
            if (!jp || !jp.name) continue;
            var matchedIdx = -1;
            for (var li = 0; li < LANG_LIST.length && matchedIdx < 0; li++) {
                var d = LOC[LANG_LIST[li].code];
                if (!d || !d.default_presets) continue;
                for (var di = 0; di < d.default_presets.length; di++) {
                    if (jp.name === d.default_presets[di]) {
                        matchedIdx = di;
                        break;
                    }
                }
            }
            if (matchedIdx < 0) {
                for (var dj = 0; dj < DEFAULT_JOB_PRESETS.length; dj++) {
                    if (jp.name === DEFAULT_JOB_PRESETS[dj].name) {
                        matchedIdx = dj;
                        break;
                    }
                }
            }
            if (matchedIdx >= 0 && matchedIdx < targetNames.length) {
                var oldName = jp.name;
                var newName = targetNames[matchedIdx];
                if (oldName !== newName) {
                    jp.name = newName;
                    if (stateObj.selectedPreset === oldName) {
                        stateObj.selectedPreset = newName;
                    }
                }
            }
        }
    }

    function loadAppState() {
        var data = null;
        if (presetsFile.exists) {
            try {
                presetsFile.encoding = "UTF-8";
                if (presetsFile.open("r")) {
                    var txt = presetsFile.read();
                    presetsFile.close();
                    data = JSONLite.parse(txt);
                }
            } catch (e) {}
        }
        if (!data) {
            try {
                var lbl = app.extractLabel("PDF_Imposition_v8_State");
                if (lbl) data = JSONLite.parse(lbl);
            } catch (e2) {}
        }
        if (!data || typeof data !== "object") data = {};

        // Migrate legacy v7 folder/settings if upgrading
        if (!data.lastSettings) {
            try {
                var legF = app.extractLabel("PDF_Imposition_Folder_Settings");
                var legP = app.extractLabel("PDF_Imposition_Settings");
                var leg = legF ? JSONLite.parse(legF) : (legP ? JSONLite.parse(legP) : null);
                if (leg) {
                    data.lastSettings = {
                        unit: leg.unit || "mm",
                        sourceMode: leg.folderPath ? "folder" : "pdf",
                        folderPath: leg.folderPath || "",
                        cardW: parseNum(leg.cardW, 94),
                        cardH: parseNum(leg.cardH, 54),
                        sheetW: parseNum(leg.sheetW, 320),
                        sheetH: parseNum(leg.sheetH, 450),
                        bleed: parseNum(leg.bleed, 2),
                        offset: parseNum(leg.offset, 0),
                        markLen: parseNum(leg.markLen, 3),
                        gapX: parseNum(leg.gapX, 0),
                        gapY: parseNum(leg.gapY, 0),
                        marginX: leg.marginX || "Auto",
                        marginY: leg.marginY || "Auto"
                    };
                }
            } catch (eLeg) {}
        }

        if (!data.lang || !LOC[data.lang]) {
            data.lang = detectSystemLang();
        }
        if (!data.jobPresets || !(data.jobPresets instanceof Array) || data.jobPresets.length === 0) {
            var defNames = (LOC[data.lang] && LOC[data.lang].default_presets) ? LOC[data.lang].default_presets : LOC.en.default_presets;
            data.jobPresets = [];
            for (var dp = 0; dp < DEFAULT_JOB_PRESETS.length; dp++) {
                var clone = {};
                for (var dk in DEFAULT_JOB_PRESETS[dp]) {
                    if (DEFAULT_JOB_PRESETS[dp].hasOwnProperty(dk)) clone[dk] = DEFAULT_JOB_PRESETS[dp][dk];
                }
                if (defNames && defNames[dp]) clone.name = defNames[dp];
                data.jobPresets.push(clone);
            }
        } else {
            localizeDefaultPresets(data, data.lang);
        }
        return data;
    }

    function saveAppState(stateObj) {
        var jsonStr = JSONLite.stringify(stateObj);
        try {
            presetsFile.encoding = "UTF-8";
            if (presetsFile.open("w")) {
                presetsFile.write(jsonStr);
                presetsFile.close();
            }
        } catch (e) {}
        try {
            app.insertLabel("PDF_Imposition_v8_State", jsonStr);
        } catch (e2) {}
    }

    // ------------------------------------------------------------------------
    // 4. GRAPHIC / PDF INSPECTION, BINARY PAGE COUNTER & FOLDER SCANNER
    // ------------------------------------------------------------------------
    var SUPPORTED_FILE_RE = /\.(pdf|jpg|jpeg|png|tif|tiff|psd|ai|eps|bmp|webp)$/i;
    var RASTER_FILE_RE    = /\.(jpg|jpeg|png|tif|tiff|psd|bmp|webp)$/i;
    var PDF_LIKE_RE       = /\.(pdf|ai)$/i;

    function isPdfLikeFile(file) {
        return Boolean(file && PDF_LIKE_RE.test(file.name));
    }

    function isRasterFile(file) {
        return Boolean(file && RASTER_FILE_RE.test(file.name));
    }

    function naturalCompareFiles(a, b) {
        var nameA = "";
        var nameB = "";
        try { nameA = File.decode(a.name).toLowerCase(); } catch (e1) { nameA = String(a.name).toLowerCase(); }
        try { nameB = File.decode(b.name).toLowerCase(); } catch (e2) { nameB = String(b.name).toLowerCase(); }
        var re = /(\d+)|(\D+)/g;
        var tokensA = nameA.match(re) || [];
        var tokensB = nameB.match(re) || [];
        while (tokensA.length > 0 && tokensB.length > 0) {
            var aPart = tokensA.shift();
            var bPart = tokensB.shift();
            var aNum = parseFloat(aPart);
            var bNum = parseFloat(bPart);
            var aIsNum = !isNaN(aNum) && /^\d+$/.test(aPart);
            var bIsNum = !isNaN(bNum) && /^\d+$/.test(bPart);
            if (aIsNum && bIsNum) {
                if (aNum !== bNum) return aNum - bNum;
            } else if (aPart !== bPart) {
                return (aPart < bPart) ? -1 : 1;
            }
        }
        return tokensA.length - tokensB.length;
    }

    var SANITIZED_FILE_CACHE = {};

    function quickHashStr(s) {
        var h = 2166136261;
        var str = String(s || "");
        for (var i = 0; i < str.length; i++) {
            h ^= str.charCodeAt(i);
            h = (h * 16777619) >>> 0;
        }
        return h.toString(16);
    }

    // Lossless binary sanitizer for WhatsApp/Messenger progressive JPEGs (strips illegal empty 2-byte DHT/DQT markers FF C4 00 02
    // that trigger InDesign Error 54/7181 "Unable to read JPEG") and misnamed PNG/WebP/GIF/BMP/TIFF files saved with .jpg extension.
    function sanitizeRasterForInDesign(srcFile) {
        if (!srcFile || !srcFile.exists) return null;
        var key = srcFile.fsName;
        if (SANITIZED_FILE_CACHE[key] && SANITIZED_FILE_CACHE[key].exists) {
            return SANITIZED_FILE_CACHE[key];
        }

        var cacheDir = new Folder(Folder.temp.fsName + "/PDF_Imposition_cache");
        if (!cacheDir.exists) {
            try { cacheDir.create(); } catch (eCD) { return null; }
        }

        var cleanBase = String(srcFile.name || "image").replace(/\.[^.]+$/, "").replace(/[^a-zA-Z0-9_\-]/g, "_");
        var fileLen = 0;
        try { fileLen = srcFile.length || 0; } catch (eL) {}
        var tag = cleanBase + "_" + quickHashStr(key) + "_" + fileLen;

        // Fast disk cache hit without re-reading multi-megabyte source
        var cachedJpg = new File(cacheDir.fsName + "/" + tag + "_fixed.jpg");
        if (cachedJpg.exists && cachedJpg.length > 0) {
            SANITIZED_FILE_CACHE[key] = cachedJpg;
            return cachedJpg;
        }

        var rf = new File(key);
        var raw = "";
        var opened = false;
        try {
            rf.encoding = "BINARY";
            if (!rf.open("r")) return null;
            opened = true;
            raw = rf.read();
            rf.close();
            opened = false;
        } catch (eRead) {
            if (opened) { try { rf.close(); } catch (eC1) {} }
            return null;
        }
        if (!raw || raw.length < 16) return null;

        var b0 = raw.charCodeAt(0) & 0xFF;
        var b1 = raw.charCodeAt(1) & 0xFF;
        var b2 = raw.charCodeAt(2) & 0xFF;
        var b3 = raw.charCodeAt(3) & 0xFF;

        // 1. Misnamed non-JPEG formats saved with .jpg/.jpeg extension by messengers/browsers
        var trueExt = "";
        if (b0 === 0x89 && b1 === 0x50 && b2 === 0x4E && b3 === 0x47) trueExt = "png";
        else if (raw.substring(0, 4) === "RIFF" && raw.substring(8, 12) === "WEBP") trueExt = "webp";
        else if (raw.substring(0, 4) === "GIF8") trueExt = "gif";
        else if (b0 === 0x42 && b1 === 0x4D) trueExt = "bmp";
        else if ((b0 === 0x49 && b1 === 0x49 && b2 === 0x2A && b3 === 0x00) || (b0 === 0x4D && b1 === 0x4D && b2 === 0x00 && b3 === 0x2A)) trueExt = "tif";

        if (trueExt) {
            var retypedOut = new File(cacheDir.fsName + "/" + tag + "_retyped." + trueExt);
            try {
                retypedOut.encoding = "BINARY";
                if (retypedOut.open("w")) {
                    retypedOut.write(raw);
                    retypedOut.close();
                    SANITIZED_FILE_CACHE[key] = retypedOut;
                    return retypedOut;
                }
            } catch (eRT) {}
            return null;
        }

        // 2. JPEG repair: strip leading junk before FF D8 + lossless removal of empty 2-byte DHT (FF C4 00 02) / DQT (FF DB 00 02)
        var soiPos = 0;
        if (b0 !== 0xFF || b1 !== 0xD8) {
            soiPos = raw.indexOf("\xFF\xD8");
            if (soiPos < 0 || soiPos > 4096) return null;
        }

        var pos = soiPos + 2;
        var n = raw.length;
        var keepParts = ["\xFF\xD8"];
        var changed = (soiPos > 0);

        while (pos < n - 1) {
            if ((raw.charCodeAt(pos) & 0xFF) !== 0xFF) break;
            var segStart = pos;
            while (pos < n && (raw.charCodeAt(pos) & 0xFF) === 0xFF) pos++;
            if (pos >= n) break;
            var marker = raw.charCodeAt(pos) & 0xFF;
            pos++;

            if (marker === 0xD9) {
                keepParts.push("\xFF\xD9");
                pos = n;
                break;
            }
            if (marker === 0x01 || (marker >= 0xD0 && marker <= 0xD7)) {
                keepParts.push(raw.substring(segStart, pos));
                continue;
            }
            if (pos + 2 > n) break;
            var segLen = ((raw.charCodeAt(pos) & 0xFF) << 8) | (raw.charCodeAt(pos + 1) & 0xFF);
            if (segLen < 2 || pos + segLen > n) break;

            if (marker === 0xDA) {
                // First SOS reached! Between progressive scans no APPn metadata exists, and entropy bytes stuff 0xFF as 0xFF 0x00.
                var tail = raw.substring(segStart);
                if (tail.indexOf("\xFF\xC4\x00\x02") !== -1) {
                    tail = tail.split("\xFF\xC4\x00\x02").join("");
                    changed = true;
                }
                if (tail.indexOf("\xFF\xDB\x00\x02") !== -1) {
                    tail = tail.split("\xFF\xDB\x00\x02").join("");
                    changed = true;
                }
                keepParts.push(tail);
                pos = n;
                break;
            }

            if ((marker === 0xC4 || marker === 0xDB) && segLen === 2) {
                changed = true;
            } else {
                keepParts.push(raw.substring(segStart, pos + segLen));
            }
            pos += segLen;
        }

        if (!changed) return null;

        try {
            cachedJpg.encoding = "BINARY";
            if (!cachedJpg.open("w")) return null;
            cachedJpg.write(keepParts.join(""));
            cachedJpg.close();
            SANITIZED_FILE_CACHE[key] = cachedJpg;
            return cachedJpg;
        } catch (eWr) {
            try { cachedJpg.close(); } catch (eC2) {}
            return null;
        }
    }

    function safePlaceGraphic(rect, file, pgNum) {
        var placeTarget = (file && file.fsName) ? new File(file.fsName) : file;
        if (isPdfLikeFile(placeTarget)) {
            app.pdfPlacePreferences.pageNumber = pgNum || 1;
            try {
                app.pdfPlacePreferences.pdfCrop = PDFCrop.CROP_BLEED;
                return rect.place(placeTarget)[0];
            } catch (e1) {}
            try {
                app.pdfPlacePreferences.pdfCrop = PDFCrop.CROP_MEDIA;
                return rect.place(placeTarget)[0];
            } catch (e2) {}
            try {
                app.pdfPlacePreferences.pdfCrop = PDFCrop.cropBleed;
                return rect.place(placeTarget)[0];
            } catch (e3) {}
            try {
                app.pdfPlacePreferences.pdfCrop = PDFCrop.cropMedia;
                return rect.place(placeTarget)[0];
            } catch (e4) {}
        }

        if (placeTarget && placeTarget.fsName && SANITIZED_FILE_CACHE[placeTarget.fsName] && SANITIZED_FILE_CACHE[placeTarget.fsName].exists) {
            return rect.place(SANITIZED_FILE_CACHE[placeTarget.fsName])[0];
        }

        try {
            return rect.place(placeTarget)[0];
        } catch (eRaster) {
            var healed = sanitizeRasterForInDesign(placeTarget);
            if (healed && healed.exists) {
                return rect.place(healed)[0];
            }
            throw eRaster;
        }
    }

    function createHiddenProbeDoc() {
        var d = app.documents.add(false);
        d.viewPreferences.horizontalMeasurementUnits = MeasurementUnits.MILLIMETERS;
        d.viewPreferences.verticalMeasurementUnits = MeasurementUnits.MILLIMETERS;
        d.viewPreferences.rulerOrigin = RulerOrigin.PAGE_ORIGIN;
        try { d.zeroPoint = [0, 0]; } catch (e) {}
        return d;
    }

    function extractPdfPageCandidatesBinary(fileObj) {
        var cands = [];
        var seen = {};
        function pushCand(n) {
            var v = parseInt(n, 10);
            if (v >= 1 && v <= 50000 && !seen[v]) {
                seen[v] = true;
                cands.push(v);
            }
        }

        var f = null;
        var opened = false;
        try {
            if (!fileObj) return cands;
            f = (typeof fileObj === "string") ? new File(fileObj) : (fileObj.fsName ? new File(fileObj.fsName) : fileObj);
            if (!f || !f.exists) return cands;

            var fileLen = 0;
            try { fileLen = Number(f.length) || 0; } catch (eLen) { fileLen = 0; }

            f.encoding = "BINARY";
            if (!f.open("r")) return cands;
            opened = true;

            var headStr = "";
            var tailStr = "";
            if (fileLen > 0 && fileLen <= 262144) {
                headStr = f.read(fileLen) || "";
            } else {
                headStr = f.read(65536) || "";
                if (fileLen > 65536 && typeof f.seek === "function") {
                    var tailRead = Math.min(196608, fileLen - 65536);
                    if (tailRead > 0) {
                        f.seek(fileLen - tailRead, 0);
                        tailStr = f.read(tailRead) || "";
                    }
                }
            }
            f.close();
            opened = false;

            var mLin = headStr.substring(0, 4096).match(/\/Linearized\b[\s\S]{0,450}?\/N\s+(\d+)/);
            if (mLin && mLin[1]) pushCand(mLin[1]);

            var buf = tailStr ? (headStr + "\n" + tailStr) : headStr;
            var pagesCounts = [];
            var rePagesType = /\/Type\s*\/Pages\b/g;
            var mt;
            while ((mt = rePagesType.exec(buf)) !== null) {
                var wStart = Math.max(0, mt.index - 260);
                var wEnd = Math.min(buf.length, mt.index + 320);
                var winStr = buf.substring(wStart, wEnd);
                var relPos = mt.index - wStart;
                var beforeStr = winStr.substring(0, relPos);
                var afterStr = winStr.substring(relPos);
                var endObjBefore = beforeStr.lastIndexOf("endobj");
                if (endObjBefore >= 0) beforeStr = beforeStr.substring(endObjBefore + 6);
                var endObjAfter = afterStr.indexOf("endobj");
                if (endObjAfter >= 0) afterStr = afterStr.substring(0, endObjAfter);
                var dictWin = beforeStr + afterStr;
                var cMatches = dictWin.match(/\/Count\s+(\d+)/g);
                if (cMatches) {
                    for (var ci = 0; ci < cMatches.length; ci++) {
                        var cm = cMatches[ci].match(/(\d+)/);
                        if (cm) pagesCounts.push(parseInt(cm[1], 10));
                    }
                }
            }

            if (pagesCounts.length > 0) {
                pushCand(pagesCounts[pagesCounts.length - 1]);
                var maxPC = 0;
                for (var pi = 0; pi < pagesCounts.length; pi++) {
                    if (pagesCounts[pi] > maxPC) maxPC = pagesCounts[pi];
                }
                if (maxPC > 0) pushCand(maxPC);
            }

            var rawMatches = buf.match(/\/Count\s+(\d+)/g);
            if (rawMatches && rawMatches.length > 0) {
                var maxRaw = 0, lastRaw = 0;
                for (var ri = 0; ri < rawMatches.length; ri++) {
                    var rm = rawMatches[ri].match(/(\d+)/);
                    if (rm) {
                        var rv = parseInt(rm[1], 10);
                        lastRaw = rv;
                        if (rv > maxRaw) maxRaw = rv;
                    }
                }
                if (maxRaw > 0) pushCand(maxRaw);
                if (lastRaw > 0) pushCand(lastRaw);
            }
        } catch (eBin) {
            if (opened && f) { try { f.close(); } catch (eCl) {} }
        }
        return cands;
    }

    function countPdfPagesInProbeRect(probeRect, file, page1AlreadyVerified) {
        if (!isPdfLikeFile(file)) return 1;
        function probePage(pg) {
            var itm = safePlaceGraphic(probeRect, file, pg);
            if (!itm || !itm.pdfAttributes) return -1;
            return itm.pdfAttributes.pageNumber;
        }
        try {
            if (!page1AlreadyVerified) {
                if (probePage(1) < 1) return 1;
            }

            var cands = extractPdfPageCandidatesBinary(file);
            var validLow = 1;
            var invalidHigh = 0;

            // O(1) Verification of binary-predicted page count (1 probe for 1-page PDF, 2 probes for N-page PDF!)
            for (var i = 0; i < cands.length; i++) {
                var c = cands[i];
                if (c < validLow) continue;
                if (invalidHigh > 0 && c >= invalidHigh) continue;

                if (c === 1) {
                    if (probePage(2) !== 2) return 1;
                    validLow = 2;
                    continue;
                }

                if (probePage(c) === c) {
                    if (c > validLow) validLow = c;
                    if (invalidHigh === c + 1) return c;
                    if (probePage(c + 1) !== c + 1) return c;
                    if (c + 1 > validLow) validLow = c + 1;
                } else {
                    if (invalidHigh === 0 || c < invalidHigh) invalidHigh = c;
                    if (validLow === invalidHigh - 1) return validLow;
                }
            }

            // Fast 1-page check if no candidate tested page 2 yet
            if (validLow === 1 && invalidHigh === 0) {
                if (probePage(2) !== 2) return 1;
                validLow = 2;
            }

            // O(log N) fallback for compressed PDF 1.5+ ObjStm
            if (invalidHigh === 0) {
                var step = Math.max(2, validLow);
                while (step <= 16384) {
                    var testPg = step * 2;
                    if (probePage(testPg) === testPg) {
                        validLow = testPg;
                        step = testPg;
                    } else {
                        invalidHigh = testPg;
                        break;
                    }
                }
            }

            var low = validLow + 1;
            var high = (invalidHigh > 0) ? (invalidHigh - 1) : (validLow * 2 - 1);
            var best = validLow;
            while (low <= high) {
                var mid = Math.floor((low + high) / 2);
                if (probePage(mid) === mid) {
                    best = mid;
                    low = mid + 1;
                } else {
                    high = mid - 1;
                }
            }
            return Math.max(1, best);
        } catch (e) {
            return 1;
        }
    }

    function measureGraphicInProbeRect(probeRect, file, pgNum) {
        var info = {
            valid: false,
            widthMM: 94,
            heightMM: 54,
            rawWidthMM: 94,
            rawHeightMM: 54,
            isRaster: isRasterFile(file),
            ppiX: 0,
            ppiY: 0,
            pxW: 0,
            pxH: 0,
            normalized300: false,
            error: ""
        };
        if (!file || !file.exists) {
            info.error = "File missing";
            return info;
        }
        try {
            if (file.length !== undefined && file.length === 0) {
                info.error = "Empty 0-byte file";
                return info;
            }
        } catch (eLen) {}

        try {
            var item = safePlaceGraphic(probeRect, file, pgNum || 1);
            if (!item && probeRect.allGraphics && probeRect.allGraphics.length > 0) {
                item = probeRect.allGraphics[0];
            }
            if (!item) {
                info.error = "Unreadable graphic";
                return info;
            }
            var b = item.geometricBounds; // [T, L, B, R] in mm
            var rw = Math.abs(b[3] - b[1]);
            var rh = Math.abs(b[2] - b[0]);
            if (rw <= 0.05 || rh <= 0.05) {
                info.error = "Zero dimensions";
                return info;
            }

            info.rawWidthMM = Math.round(rw * 100) / 100;
            info.rawHeightMM = Math.round(rh * 100) / 100;
            info.widthMM = Math.round(rw * 10) / 10;
            info.heightMM = Math.round(rh * 10) / 10;

            if (info.isRaster && item.actualPpi && item.actualPpi.length >= 2) {
                var ppiX = parseFloat(item.actualPpi[0]) || 72;
                var ppiY = parseFloat(item.actualPpi[1]) || ppiX;
                info.ppiX = Math.round(ppiX);
                info.ppiY = Math.round(ppiY);
                info.pxW = Math.round((rw / 25.4) * ppiX);
                info.pxH = Math.round((rh / 25.4) * ppiY);

                // Normalize low-DPI web/camera raster images (<= 96 DPI and > 200 mm) to print 300 DPI!
                if (ppiX <= 96.5 && (rw > 200 || rh > 200) && info.pxW > 50 && info.pxH > 50) {
                    info.widthMM = Math.round((info.pxW / 300.0) * 25.4 * 10) / 10;
                    info.heightMM = Math.round((info.pxH / 300.0) * 25.4 * 10) / 10;
                    info.normalized300 = true;
                }
            }
            info.valid = true;
        } catch (ePlace) {
            info.error = ePlace.message || String(ePlace);
        }
        return info;
    }

    // ------------------------------------------------------------------------
    // 4B. DATE PARSING, EXIF CAPTURE DATE READER & DATE RANGE FILTER ENGINE
    // ------------------------------------------------------------------------
    function pad2Digits(n) {
        return (n < 10 ? "0" : "") + n;
    }

    function dateToYMD(d) {
        if (!d || typeof d.getFullYear !== "function" || isNaN(d.getTime())) return "";
        return d.getFullYear() + "-" + pad2Digits(d.getMonth() + 1) + "-" + pad2Digits(d.getDate());
    }

    function msToYMD(ms) {
        if (!ms || ms <= 0) return "";
        return dateToYMD(new Date(ms));
    }

    function daysInMonthCalc(year, month1to12) {
        return (new Date(year, month1to12, 0)).getDate();
    }

    function parseFlexibleDateYMD(str) {
        var s = String(str || "").replace(/^\s+|\s+$/g, "");
        if (!s) return "";
        var y = 0, m = 0, d = 0;
        var mIso = s.match(/^(\d{4})[\-\.\/](\d{1,2})[\-\.\/](\d{1,2})$/);
        if (mIso) {
            y = parseInt(mIso[1], 10);
            m = parseInt(mIso[2], 10);
            d = parseInt(mIso[3], 10);
        } else {
            var mEu = s.match(/^(\d{1,2})[\-\.\/](\d{1,2})[\-\.\/](\d{4})$/);
            if (mEu) {
                d = parseInt(mEu[1], 10);
                m = parseInt(mEu[2], 10);
                y = parseInt(mEu[3], 10);
            } else {
                return "";
            }
        }
        if (y < 1970 || y > 2100 || m < 1 || m > 12) return "";
        var maxD = daysInMonthCalc(y, m);
        if (d < 1 || d > maxD) return "";
        return y + "-" + pad2Digits(m) + "-" + pad2Digits(d);
    }

    function ymdToInt(ymd) {
        var clean = parseFlexibleDateYMD(ymd);
        if (!clean) return 0;
        var parts = clean.split("-");
        return parseInt(parts[0], 10) * 10000 + parseInt(parts[1], 10) * 100 + parseInt(parts[2], 10);
    }

    function msToYmdInt(ms) {
        if (!ms || ms <= 0) return 0;
        var d = new Date(ms);
        if (isNaN(d.getTime())) return 0;
        return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
    }

    function subtractMonthsYMD(baseDate, monthsBack) {
        var y = baseDate.getFullYear();
        var m = baseDate.getMonth() + 1;
        var d = baseDate.getDate();
        var tot = y * 12 + (m - 1) - monthsBack;
        var ny = Math.floor(tot / 12);
        var nm = (tot % 12) + 1;
        if (nm <= 0) { nm += 12; ny -= 1; }
        var nd = Math.min(d, daysInMonthCalc(ny, nm));
        return ny + "-" + pad2Digits(nm) + "-" + pad2Digits(nd);
    }

    function subtractDaysYMD(baseDate, daysBack) {
        var dt = new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate() - daysBack);
        return dateToYMD(dt);
    }

    function ymdToDMY4(ymd) {
        var clean = parseFlexibleDateYMD(ymd);
        if (!clean) return "";
        var p = clean.split("-");
        return p[2] + "." + p[1] + "." + p[0];
    }

    function formatDateRangeShortBadge(df, locObj) {
        if (!df || !df.enabled) return "";
        var f = parseFlexibleDateYMD(df.fromYMD);
        var t = parseFlexibleDateYMD(df.toYMD);
        var dLoc = locObj || L;
        if (f && t) return ymdToDMY4(f) + "–" + ymdToDMY4(t);
        if (f) return fmtLoc((dLoc && dLoc.df_badge_from) || "≥ {0}", ymdToDMY4(f));
        if (t) return fmtLoc((dLoc && dLoc.df_badge_to) || "≤ {0}", ymdToDMY4(t));
        return "EXIF";
    }

    function formatDateRangeFullText(df, locObj) {
        if (!df) return "";
        var f = parseFlexibleDateYMD(df.fromYMD);
        var t = parseFlexibleDateYMD(df.toYMD);
        var dLoc = locObj || L;
        if (f && t) return ymdToDMY4(f) + " – " + ymdToDMY4(t);
        if (f) return fmtLoc((dLoc && dLoc.df_badge_from) || ">= {0}", ymdToDMY4(f));
        if (t) return fmtLoc((dLoc && dLoc.df_badge_to) || "<= {0}", ymdToDMY4(t));
        return "*";
    }

    function parseExifDateStringToMs(rawStr) {
        if (!rawStr || typeof rawStr !== "string") return 0;
        var m = rawStr.match(/(\d{4})[:\-\.\/](\d{2})[:\-\.\/](\d{2})(?:[\sT]+(\d{2}):(\d{2}):(\d{2}))?/);
        if (!m) return 0;
        var y = parseInt(m[1], 10);
        var mo = parseInt(m[2], 10);
        var d = parseInt(m[3], 10);
        if (y < 1970 || y > 2100 || mo < 1 || mo > 12 || d < 1 || d > 31) return 0;
        var hh = m[4] ? parseInt(m[4], 10) : 0;
        var mm = m[5] ? parseInt(m[5], 10) : 0;
        var ss = m[6] ? parseInt(m[6], 10) : 0;
        var dt = new Date(y, mo - 1, d, hh, mm, ss);
        return isNaN(dt.getTime()) ? 0 : dt.getTime();
    }

    // Shared TIFF/EXIF IFD parser for JPEG APP1, PNG eXIf, and TIFF headers (extracts Orientation, DPI, and EXIF Capture Date!)
    function parseTiffExifMetadata(buf, t0) {
        var out = { orient: 1, ppi: 0, hasDpi: false, exifMs: 0 };
        if (!buf || t0 + 8 > buf.length) return out;
        var endian = buf.substring(t0, t0 + 2);
        var le = (endian === "II");
        var be = (endian === "MM");
        if (!le && !be) return out;

        function u16(off) {
            if (off < 0 || off + 2 > buf.length) return 0;
            var a = buf.charCodeAt(off) & 0xFF, b = buf.charCodeAt(off + 1) & 0xFF;
            return le ? (a | (b << 8)) : ((a << 8) | b);
        }
        function u32(off) {
            if (off < 0 || off + 4 > buf.length) return 0;
            var a = buf.charCodeAt(off) & 0xFF, b = buf.charCodeAt(off + 1) & 0xFF,
                c = buf.charCodeAt(off + 2) & 0xFF, d = buf.charCodeAt(off + 3) & 0xFF;
            return le ? (a + (b << 8) + (c << 16) + d * 16777216) : (a * 16777216 + (b << 16) + (c << 8) + d);
        }
        function readAsciiTag(entryOff) {
            var cnt = u32(entryOff + 4);
            if (cnt < 10 || cnt > 64) return "";
            var valOff = (cnt <= 4) ? (entryOff + 8) : (t0 + u32(entryOff + 8));
            if (valOff < 0 || valOff + Math.min(cnt, 19) > buf.length) return "";
            return buf.substring(valOff, valOff + Math.min(cnt, 20)).replace(/\x00+$/, "");
        }

        var ifdOff = u32(t0 + 4);
        var dirStart = t0 + ifdOff;
        if (ifdOff < 8 || dirStart + 2 > buf.length) return out;

        var nEnt = u16(dirStart);
        var resUnit = 2, xResNum = 0, xResDen = 1;
        var dt0132 = "", dt9003 = "", dt9004 = "", exifSubOff = 0;

        for (var ei = 0; ei < nEnt && ei < 128; ei++) {
            var eo = dirStart + 2 + ei * 12;
            if (eo + 12 > buf.length) break;
            var tag = u16(eo);
            if (tag === 0x0112) {
                var ov = u16(eo + 8);
                if (ov >= 1 && ov <= 8) out.orient = ov;
            } else if (tag === 0x0128) {
                resUnit = u16(eo + 8);
            } else if (tag === 0x011A) {
                var ro = t0 + u32(eo + 8);
                if (ro + 8 <= buf.length) {
                    xResNum = u32(ro);
                    xResDen = u32(ro + 4) || 1;
                }
            } else if (tag === 0x0132) {
                dt0132 = readAsciiTag(eo);
            } else if (tag === 0x8769) {
                exifSubOff = u32(eo + 8);
            }
        }

        if (xResNum > 0 && xResDen > 0) {
            var rx = xResNum / xResDen;
            if (resUnit === 2 && rx > 1) { out.ppi = Math.round(rx); out.hasDpi = true; }
            else if (resUnit === 3 && rx > 1) { out.ppi = Math.round(rx * 2.54); out.hasDpi = true; }
        }

        if (exifSubOff > 0 && t0 + exifSubOff + 2 <= buf.length) {
            var subDir = t0 + exifSubOff;
            var nSub = u16(subDir);
            for (var si = 0; si < nSub && si < 128; si++) {
                var seo = subDir + 2 + si * 12;
                if (seo + 12 > buf.length) break;
                var stag = u16(seo);
                if (stag === 0x9003) dt9003 = readAsciiTag(seo);
                else if (stag === 0x9004) dt9004 = readAsciiTag(seo);
            }
        }

        out.exifMs = parseExifDateStringToMs(dt9003 || dt9004 || dt0132);
        return out;
    }

    function fastReadTiffExifDateMs(origFile) {
        if (!origFile || !origFile.exists || !/\.tiff?$/i.test(origFile.name)) return 0;
        var tf = origFile.fsName ? new File(origFile.fsName) : origFile;
        var opened = false;
        try {
            tf.encoding = "BINARY";
            if (!tf.open("r")) return 0;
            opened = true;
            var buf = tf.read(65535);
            tf.close();
            opened = false;
            if (!buf || buf.length < 16) return 0;
            return parseTiffExifMetadata(buf, 0).exifMs || 0;
        } catch (eT) {
            if (opened) { try { tf.close(); } catch (eC) {} }
            return 0;
        }
    }

    function readFileSystemDatesMs(f) {
        var cMs = 0, mMs = 0;
        try { if (f && f.created && typeof f.created.getTime === "function") cMs = f.created.getTime() || 0; } catch (e1) {}
        try { if (f && f.modified && typeof f.modified.getTime === "function") mMs = f.modified.getTime() || 0; } catch (e2) {}
        if (!cMs && mMs) cMs = mMs;
        if (!mMs && cMs) mMs = cMs;
        return { createdMs: cMs, modifiedMs: mMs };
    }

    function getItemDateMsForMode(item, modeIdx) {
        if (!item) return 0;
        var m = parseInt(modeIdx, 10) || 0;
        if (m === 0) return item.createdMs || item.modifiedMs || 0;
        if (m === 1) return item.modifiedMs || item.createdMs || 0;
        if (m === 2) return item.exifMs || item.createdMs || item.modifiedMs || 0;
        if (m === 3) return item.exifMs || 0;
        return item.createdMs || item.modifiedMs || 0;
    }

    function doesItemMatchDateFilter(item, df) {
        if (!df || !df.enabled) return true;
        var ms = getItemDateMsForMode(item, df.modeIdx);
        var itemInt = msToYmdInt(ms);
        if (itemInt <= 0) return false;
        var fromInt = ymdToInt(df.fromYMD);
        var toInt = ymdToInt(df.toYMD);
        if (fromInt > 0 && itemInt < fromInt) return false;
        if (toInt > 0 && itemInt > toInt) return false;
        return true;
    }

    // Ultra-fast binary JPEG (SOF + JFIF + EXIF Orientation 1..8 + EXIF Date) & PNG (IHDR + pHYs + eXIf/tIME) header inspector (~0.1ms/photo!)
    function fastMeasureJpegOrPng(origFile) {
        if (!origFile || !origFile.exists || !/\.(jpe?g|png)$/i.test(origFile.name)) return null;
        var file = origFile.fsName ? new File(origFile.fsName) : origFile;
        try {
            if (file.length !== undefined && file.length === 0) {
                return { valid: false, error: "Empty 0-byte file" };
            }
        } catch (eL) {}

        var pxW = 0, pxH = 0, ppiX = 72, ppiY = 72, exifOrient = 1, exifMs = 0;
        var opened = false;
        try {
            file.encoding = "BINARY";
            if (!file.open("r")) return null;
            opened = true;
            var head = file.read(32);
            if (!head || head.length < 24) { file.close(); return null; }

            // 1. PNG Signature: 89 50 4E 47 0D 0A 1A 0A + IHDR
            if ((head.charCodeAt(0) & 0xFF) === 0x89 && head.charCodeAt(1) === 0x50 &&
                head.charCodeAt(2) === 0x4E && head.charCodeAt(3) === 0x47 &&
                head.substring(12, 16) === "IHDR") {
                pxW = ((head.charCodeAt(16) & 0xFF) * 16777216) + ((head.charCodeAt(17) & 0xFF) << 16) + ((head.charCodeAt(18) & 0xFF) << 8) + (head.charCodeAt(19) & 0xFF);
                pxH = ((head.charCodeAt(20) & 0xFF) * 16777216) + ((head.charCodeAt(21) & 0xFF) << 16) + ((head.charCodeAt(22) & 0xFF) << 8) + (head.charCodeAt(23) & 0xFF);

                var more = head + (file.read(4096) || "");
                var pos = 8;
                while (pos + 12 <= more.length) {
                    var cLen = ((more.charCodeAt(pos) & 0xFF) * 16777216) + ((more.charCodeAt(pos + 1) & 0xFF) << 16) + ((more.charCodeAt(pos + 2) & 0xFF) << 8) + (more.charCodeAt(pos + 3) & 0xFF);
                    var cType = more.substring(pos + 4, pos + 8);
                    if (cType === "pHYs" && cLen === 9 && pos + 17 <= more.length) {
                        var ppuX = ((more.charCodeAt(pos + 8) & 0xFF) * 16777216) + ((more.charCodeAt(pos + 9) & 0xFF) << 16) + ((more.charCodeAt(pos + 10) & 0xFF) << 8) + (more.charCodeAt(pos + 11) & 0xFF);
                        var ppuY = ((more.charCodeAt(pos + 12) & 0xFF) * 16777216) + ((more.charCodeAt(pos + 13) & 0xFF) << 16) + ((more.charCodeAt(pos + 14) & 0xFF) << 8) + (more.charCodeAt(pos + 15) & 0xFF);
                        var unitSpec = more.charCodeAt(pos + 16) & 0xFF;
                        if (unitSpec === 1 && ppuX > 0) {
                            ppiX = Math.round(ppuX * 0.0254);
                            ppiY = (ppuY > 0) ? Math.round(ppuY * 0.0254) : ppiX;
                        }
                    } else if (cType === "eXIf" && cLen >= 14 && pos + 8 + cLen <= more.length) {
                        var pEx = parseTiffExifMetadata(more.substring(pos + 8, pos + 8 + cLen), 0);
                        if (pEx.exifMs > 0) exifMs = pEx.exifMs;
                    } else if (cType === "tIME" && cLen === 7 && pos + 15 <= more.length && !exifMs) {
                        var ty = ((more.charCodeAt(pos + 8) & 0xFF) << 8) | (more.charCodeAt(pos + 9) & 0xFF);
                        var tmo = more.charCodeAt(pos + 10) & 0xFF;
                        var td = more.charCodeAt(pos + 11) & 0xFF;
                        if (ty >= 1970 && ty <= 2100 && tmo >= 1 && tmo <= 12 && td >= 1 && td <= 31) {
                            exifMs = (new Date(ty, tmo - 1, td)).getTime() || 0;
                        }
                    }
                    if (cType === "IDAT" || cType === "IEND" || cLen < 0) break;
                    pos += 12 + cLen;
                }
                file.close();
                opened = false;
            }
            // 2. JPEG Signature: FF D8
            else if ((head.charCodeAt(0) & 0xFF) === 0xFF && (head.charCodeAt(1) & 0xFF) === 0xD8) {
                if (typeof file.seek === "function") file.seek(2);
                else { file.close(); file.open("r"); file.read(2); }

                var hasExifDpi = false;
                var guard = 0;
                while (guard++ < 256) {
                    var mh = file.read(2);
                    if (!mh || mh.length < 2) break;
                    var b0 = mh.charCodeAt(0) & 0xFF;
                    var marker = mh.charCodeAt(1) & 0xFF;
                    while (b0 !== 0xFF) {
                        b0 = marker;
                        var nb = file.read(1);
                        if (!nb || nb.length < 1) { marker = 0xD9; break; }
                        marker = nb.charCodeAt(0) & 0xFF;
                    }
                    while (marker === 0xFF) {
                        var nb2 = file.read(1);
                        if (!nb2 || nb2.length < 1) { marker = 0xD9; break; }
                        marker = nb2.charCodeAt(0) & 0xFF;
                    }
                    if (marker === 0xD9 || marker === 0xDA) break;
                    if (marker === 0x01 || (marker >= 0xD0 && marker <= 0xD7)) continue;

                    var lb = file.read(2);
                    if (!lb || lb.length < 2) break;
                    var segLen = ((lb.charCodeAt(0) & 0xFF) << 8) | (lb.charCodeAt(1) & 0xFF);
                    if (segLen < 2) break;
                    var bodyLen = segLen - 2;

                    var isSof = (marker >= 0xC0 && marker <= 0xCF && marker !== 0xC4 && marker !== 0xC8 && marker !== 0xCC);
                    if (isSof && bodyLen >= 5) {
                        var sof = file.read(bodyLen);
                        if (sof && sof.length >= 5) {
                            pxH = ((sof.charCodeAt(1) & 0xFF) << 8) | (sof.charCodeAt(2) & 0xFF);
                            pxW = ((sof.charCodeAt(3) & 0xFF) << 8) | (sof.charCodeAt(4) & 0xFF);
                        }
                        break;
                    } else if (marker === 0xE0 && bodyLen >= 12) {
                        var app0 = file.read(bodyLen);
                        if (app0 && app0.length >= 12 && app0.substring(0, 5) === "JFIF\x00" && !hasExifDpi) {
                            var jUnits = app0.charCodeAt(7) & 0xFF;
                            var jX = ((app0.charCodeAt(8) & 0xFF) << 8) | (app0.charCodeAt(9) & 0xFF);
                            var jY = ((app0.charCodeAt(10) & 0xFF) << 8) | (app0.charCodeAt(11) & 0xFF);
                            if (jUnits === 1 && jX > 0) { ppiX = jX; ppiY = jY || jX; }
                            else if (jUnits === 2 && jX > 0) { ppiX = Math.round(jX * 2.54); ppiY = Math.round((jY || jX) * 2.54); }
                        }
                    } else if (marker === 0xE1 && bodyLen >= 14) {
                        var readCap = Math.min(bodyLen, 65535);
                        var app1 = file.read(readCap);
                        if (bodyLen > readCap) {
                            if (typeof file.seek === "function") file.seek(bodyLen - readCap, 1);
                            else file.read(bodyLen - readCap);
                        }
                        if (app1 && app1.length >= 14 && app1.substring(0, 6) === "Exif\x00\x00") {
                            var exMeta = parseTiffExifMetadata(app1, 6);
                            if (exMeta.orient >= 1 && exMeta.orient <= 8) exifOrient = exMeta.orient;
                            if (exMeta.hasDpi && exMeta.ppi > 1) {
                                ppiX = exMeta.ppi;
                                ppiY = exMeta.ppi;
                                hasExifDpi = true;
                            }
                            if (exMeta.exifMs > 0) exifMs = exMeta.exifMs;
                        }
                    } else {
                        if (typeof file.seek === "function") file.seek(bodyLen, 1);
                        else file.read(bodyLen);
                    }
                }
                file.close();
                opened = false;
            } else {
                file.close();
                return null;
            }
        } catch (eBin) {
            if (opened) { try { file.close(); } catch (eCl) {} }
            return null;
        }

        if (pxW <= 0 || pxH <= 0) return null;
        if (exifOrient >= 5 && exifOrient <= 8) {
            var tmpPx = pxW;
            pxW = pxH;
            pxH = tmpPx;
        }
        if (ppiX <= 0) ppiX = 72;
        if (ppiY <= 0) ppiY = ppiX;

        var rw = (pxW / ppiX) * 25.4;
        var rh = (pxH / ppiY) * 25.4;
        var norm300 = false;
        var wMM = Math.round(rw * 10) / 10;
        var hMM = Math.round(rh * 10) / 10;

        if (ppiX <= 96.5 && (rw > 200 || rh > 200) && pxW > 50 && pxH > 50) {
            wMM = Math.round((pxW / 300.0) * 25.4 * 10) / 10;
            hMM = Math.round((pxH / 300.0) * 25.4 * 10) / 10;
            norm300 = true;
        }

        return {
            valid: true,
            widthMM: wMM,
            heightMM: hMM,
            rawWidthMM: Math.round(rw * 100) / 100,
            rawHeightMM: Math.round(rh * 100) / 100,
            isRaster: true,
            ppiX: ppiX,
            ppiY: ppiY,
            pxW: pxW,
            pxH: pxH,
            exifOrient: exifOrient,
            exifMs: exifMs,
            normalized300: norm300,
            error: ""
        };
    }

    function willItemAutoRotate(item, cellW, cellH, autoRotStr) {
        if (!item || !item.wMM || !item.hMM || autoRotStr === "off") return false;
        if (Math.abs(cellW - cellH) <= 0.5 || Math.abs(item.wMM - item.hMM) <= 0.5) return false;
        return (cellW > cellH) !== (item.wMM > item.hMM);
    }

    function inspectSinglePdfSource(pdfFile) {
        var res = {
            valid: false,
            file: pdfFile,
            pageCount: 0,
            firstDim: null,
            items: [],
            pdfCount: 0,
            rasterCount: 0,
            errors: []
        };
        if (!pdfFile || !pdfFile.exists) return res;

        var probeDoc = createHiddenProbeDoc();
        try {
            var probeRect = probeDoc.pages.item(0).rectangles.add();
            var m = measureGraphicInProbeRect(probeRect, pdfFile, 1);
            if (!m.valid) {
                res.errors.push(pdfFile.name + ": " + (m.error || "Invalid PDF"));
                return res;
            }
            var pgCount = countPdfPagesInProbeRect(probeRect, pdfFile, true);
            res.valid = true;
            res.pageCount = pgCount;
            res.firstDim = m;
            res.pdfCount = 1;
            var cleanName = "";
            try { cleanName = File.decode(pdfFile.name); } catch (eD) { cleanName = pdfFile.name; }
            for (var p = 1; p <= pgCount; p++) {
                res.items.push({
                    file: pdfFile,
                    pageNum: p,
                    isRaster: m.isRaster,
                    wMM: m.widthMM,
                    hMM: m.heightMM,
                    label: cleanName + " [p." + p + "]",
                    shortNum: p
                });
            }
        } finally {
            try { probeDoc.close(SaveOptions.NO); } catch (eC) {}
        }
        return res;
    }

    var MAX_SUBFOLDER_DEPTH = 3;
    var LARGE_BATCH_WARN_THRESHOLD = 100;

    function sanitizeInputPath(rawStr) {
        if (!rawStr || typeof rawStr !== "string") return "";
        return rawStr.replace(/^\s+|\s+$/g, "").replace(/^["']+|["']+$/g, "").replace(/^\s+|\s+$/g, "");
    }

    function detectExistingPathKind(rawPath) {
        var clean = sanitizeInputPath(rawPath);
        if (!clean || clean.length < 2) return null;
        var f = new File(clean);
        var d = new Folder(clean);
        if (!f.exists && !d.exists) return null;

        // In ExtendScript, Folder(dir).getFiles() returns an Array whereas Folder(file).getFiles() is null
        var dirListing = null;
        try { if (d.exists) dirListing = d.getFiles(); } catch (eD) { dirListing = null; }
        if (dirListing && typeof dirListing.length === "number") {
            return { kind: "folder", folder: d, fsName: d.fsName };
        }
        if (f.exists) {
            var flen = -1;
            try { flen = f.length; } catch (eL) { flen = 0; }
            if (flen >= 0) {
                return { kind: "file", file: f, fsName: f.fsName };
            }
        }
        return null;
    }

    var FACE_SUBDIR_RE = /^(face|faces|front|fronts|\u043b\u0438\u0446\u043e|\u043b\u0438\u0446\u0430|\u0430\u0432\u0435\u0440\u0441)$/i;
    var BACK_SUBDIR_RE = /^(back|backs|rear|reverse|\u043e\u0431\u043e\u0440\u043e\u0442|\u043e\u0431\u043e\u0440\u043e\u0442\u044b|\u0440\u0435\u0432\u0435\u0440\u0441)$/i;
    var SIDE_AFFIX_PREFIX_RE = /^[\s_\-.]*(?:face|faces|front|fronts|\u043b\u0438\u0446\u043e|\u0430\u0432\u0435\u0440\u0441|back|backs|rear|reverse|\u043e\u0431\u043e\u0440\u043e\u0442|\u0440\u0435\u0432\u0435\u0440\u0441)[\s_\-.]+/i;
    var SIDE_AFFIX_SUFFIX_RE = /[\s_\-.]+(?:face|faces|front|fronts|\u043b\u0438\u0446\u043e|\u0430\u0432\u0435\u0440\u0441|back|backs|rear|reverse|\u043e\u0431\u043e\u0440\u043e\u0442|\u0440\u0435\u0432\u0435\u0440\u0441)[\s_\-.]*$/i;

    function detectFaceBackSubfolders(rootFolder) {
        if (!rootFolder || !rootFolder.exists) return null;
        var all = null;
        try { all = rootFolder.getFiles(); } catch (eGF) { all = null; }
        if (!all || !all.length) return null;

        var faceDir = null, backDir = null;
        var faceLabel = "", backLabel = "";

        for (var i = 0; i < all.length; i++) {
            var entry = all[i];
            if (!entry || entry.hidden) continue;
            var nm = String(entry.name || "");
            if (!nm || nm.indexOf(".") === 0 || nm.indexOf("._") === 0 || nm === "__MACOSX") continue;

            var isDir = (entry instanceof Folder);
            if (!isDir) {
                try {
                    if (entry.length === -1) {
                        var subChk = new Folder(entry.fsName).getFiles();
                        if (subChk && typeof subChk.length === "number") isDir = true;
                    }
                } catch (eChkD) {}
            }
            if (!isDir) continue;

            var cleanNm = "";
            try { cleanNm = File.decode(nm); } catch (eDN) { cleanNm = nm; }
            var trimmed = String(cleanNm || "").replace(/^[\s_\-.]+|[\s_\-.]+$/g, "");
            if (!trimmed) continue;

            var dirObj = (entry instanceof Folder) ? entry : new Folder(entry.fsName);
            if (!faceDir && FACE_SUBDIR_RE.test(trimmed)) {
                faceDir = dirObj;
                faceLabel = cleanNm;
            } else if (!backDir && BACK_SUBDIR_RE.test(trimmed)) {
                backDir = dirObj;
                backLabel = cleanNm;
            }
        }

        if (faceDir && backDir) {
            return {
                faceFolder: faceDir,
                backFolder: backDir,
                faceLabel: faceLabel,
                backLabel: backLabel
            };
        }
        return null;
    }

    function extractFaceBackStemKeys(relPathStr) {
        var norm = String(relPathStr || "").replace(/\\/g, "/").replace(/^\s+|\s+$/g, "");
        var noExt = norm.replace(/\.[^.\/]+$/, "");
        var relStem = noExt.toLowerCase().replace(/\u0451/g, "\u0435");
        var slashIdx = relStem.lastIndexOf("/");
        var baseStem = (slashIdx >= 0) ? relStem.substring(slashIdx + 1) : relStem;
        var stripped = baseStem.replace(SIDE_AFFIX_PREFIX_RE, "").replace(SIDE_AFFIX_SUFFIX_RE, "").replace(/^\s+|\s+$/g, "");
        return {
            relStem: relStem,
            baseStem: baseStem,
            strippedStem: stripped || baseStem
        };
    }

    function cloneInspectedItem(it, newShortNum) {
        return {
            file: it.file,
            fileKey: it.fileKey,
            cleanName: it.cleanName,
            relPrefix: it.relPrefix,
            sideRelName: it.sideRelName || "",
            fbRole: it.fbRole || "",
            depth: it.depth,
            pageNum: it.pageNum,
            isRaster: it.isRaster,
            measuredDim: it.measuredDim,
            wMM: it.wMM,
            hMM: it.hMM,
            pxW: it.pxW,
            pxH: it.pxH,
            exifMs: it.exifMs,
            createdMs: it.createdMs,
            modifiedMs: it.modifiedMs,
            label: it.label,
            shortNum: (newShortNum !== undefined) ? newShortNum : it.shortNum,
            hasExplicitBack: false,
            pairedBack: null
        };
    }

    function scanFolderSupportedFiles(rootFolder, maxDepth) {
        var entries = [];
        var subdirsUsed = {};
        if (!rootFolder || !rootFolder.exists) return { entries: entries, subfolderCount: 0 };
        var limitDepth = (maxDepth !== undefined && maxDepth > 0) ? Math.min(MAX_SUBFOLDER_DEPTH, parseInt(maxDepth, 10) || 0) : 0;

        function walk(dir, relPrefix, depth) {
            var all = null;
            try { all = dir.getFiles(); } catch (eGF) { all = null; }
            if (!all || !all.length) return;

            var localFiles = [];
            var localDirs = [];
            for (var i = 0; i < all.length; i++) {
                var entry = all[i];
                if (!entry || entry.hidden) continue;
                var nm = String(entry.name || "");
                if (!nm || nm.indexOf(".") === 0 || nm.indexOf("._") === 0 || nm === "__MACOSX") continue;

                var isDir = (entry instanceof Folder);
                if (!isDir) {
                    try {
                        if (entry.length === -1) {
                            var subChk = new Folder(entry.fsName).getFiles();
                            if (subChk && typeof subChk.length === "number") isDir = true;
                        }
                    } catch (eChkD) {}
                }

                if (isDir) {
                    if (depth < limitDepth) {
                        localDirs.push((entry instanceof Folder) ? entry : new Folder(entry.fsName));
                    }
                } else if (SUPPORTED_FILE_RE.test(nm)) {
                    localFiles.push(entry);
                }
            }

            localFiles.sort(naturalCompareFiles);
            for (var fi = 0; fi < localFiles.length; fi++) {
                if (depth > 0 && relPrefix) subdirsUsed[relPrefix] = true;
                entries.push({
                    file: localFiles[fi],
                    relPrefix: relPrefix,
                    depth: depth
                });
            }

            if (depth < limitDepth && localDirs.length > 0) {
                localDirs.sort(naturalCompareFiles);
                for (var di = 0; di < localDirs.length; di++) {
                    var sub = localDirs[di];
                    var subClean = "";
                    try { subClean = File.decode(sub.name); } catch (eSD) { subClean = sub.name; }
                    var nextPref = relPrefix ? (relPrefix + "/" + subClean) : subClean;
                    walk(sub, nextPref, depth + 1);
                }
            }
        }

        walk(rootFolder, "", 0);
        var sdCount = 0;
        for (var sk in subdirsUsed) {
            if (subdirsUsed.hasOwnProperty(sk)) sdCount++;
        }
        return { entries: entries, subfolderCount: sdCount };
    }

    function inspectFolderSource(folder, deepVerifyAll, autoRotAllowsSwap, maxSubfolderDepth, dateFilterCfg) {
        var res = {
            valid: false,
            folder: folder,
            files: [],
            allItems: [],
            items: [],
            firstDim: null,
            pdfCount: 0,
            rasterCount: 0,
            subfolderCount: 0,
            multiPagePdfs: 0,
            totalScannedFiles: 0,
            matchedFilesCount: 0,
            exifFilesCount: 0,
            isPhotoBatch: false,
            isFaceBackFolders: false,
            faceBackMode: "",
            backItemsCount: 0,
            matchedBackPairsCount: 0,
            unmatchedFaceFiles: [],
            mismatchedFiles: [],
            brokenFiles: []
        };
        if (!folder || !folder.exists) return res;

        var entries = [];
        var fbDirs = detectFaceBackSubfolders(folder);
        if (fbDirs) {
            var innerDepth = (maxSubfolderDepth && maxSubfolderDepth > 1) ? (maxSubfolderDepth - 1) : 0;
            var faceScan = scanFolderSupportedFiles(fbDirs.faceFolder, innerDepth);
            var backScan = scanFolderSupportedFiles(fbDirs.backFolder, innerDepth);
            if (faceScan.entries.length > 0 && backScan.entries.length > 0) {
                res.isFaceBackFolders = true;
                res.subfolderCount = 2 + faceScan.subfolderCount + backScan.subfolderCount;
                for (var fei = 0; fei < faceScan.entries.length; fei++) {
                    var fe = faceScan.entries[fei];
                    var fBase = "";
                    try { fBase = File.decode(fe.file.name); } catch (eFB1) { fBase = fe.file.name; }
                    entries.push({
                        file: fe.file,
                        relPrefix: fe.relPrefix ? (fbDirs.faceLabel + "/" + fe.relPrefix) : fbDirs.faceLabel,
                        sideRelName: fe.relPrefix ? (fe.relPrefix + "/" + fBase) : fBase,
                        fbRole: "face",
                        depth: (fe.depth || 0) + 1
                    });
                }
                for (var bei = 0; bei < backScan.entries.length; bei++) {
                    var be = backScan.entries[bei];
                    var bBase = "";
                    try { bBase = File.decode(be.file.name); } catch (eFB2) { bBase = be.file.name; }
                    entries.push({
                        file: be.file,
                        relPrefix: be.relPrefix ? (fbDirs.backLabel + "/" + be.relPrefix) : fbDirs.backLabel,
                        sideRelName: be.relPrefix ? (be.relPrefix + "/" + bBase) : bBase,
                        fbRole: "back",
                        depth: (be.depth || 0) + 1
                    });
                }
            }
        }

        if (!res.isFaceBackFolders) {
            var scanRes = scanFolderSupportedFiles(folder, maxSubfolderDepth || 0);
            entries = scanRes.entries;
            res.subfolderCount = scanRes.subfolderCount;
        }

        for (var ei = 0; ei < entries.length; ei++) res.files.push(entries[ei].file);
        if (entries.length === 0) return res;

        var probeDoc = null;
        var probeRect = null;
        function ensureProbeRect() {
            if (!probeDoc) {
                probeDoc = createHiddenProbeDoc();
                probeRect = probeDoc.pages.item(0).rectangles.add();
            }
            return probeRect;
        }

        try {
            var seqNum = 1;
            var fallbackFirstDim = null;
            var backProbedCount = 0;

            for (var i = 0; i < entries.length; i++) {
                var entryObj = entries[i];
                var f = entryObj.file;
                var isRast = isRasterFile(f);
                var isBackEntry = (entryObj.fbRole === "back");

                var baseClean = "";
                try { baseClean = File.decode(f.name); } catch (eN) { baseClean = f.name; }
                var cleanName = entryObj.relPrefix ? (entryObj.relPrefix + "/" + baseClean) : baseClean;

                // Fast binary header check works on ALL JPG/PNG files in sub-millisecond time!
                var fastM = isRast ? fastMeasureJpegOrPng(f) : null;
                var shouldProbeInDesign = (!fastM) && ((!fallbackFirstDim) || deepVerifyAll || (i < 12) || (isBackEntry && backProbedCount < 4));
                var m = fastM;
                if (!m && shouldProbeInDesign) {
                    m = measureGraphicInProbeRect(ensureProbeRect(), f, 1);
                    if (isBackEntry) backProbedCount++;
                }

                if (m && !m.valid) {
                    res.brokenFiles.push(cleanName + " (" + (m.error || "broken") + ")");
                    continue;
                }
                if (m && m.valid && !fallbackFirstDim) {
                    fallbackFirstDim = m;
                }

                var fsDates = readFileSystemDatesMs(f);
                var exifMs = (fastM && fastM.exifMs) ? fastM.exifMs : (isRast ? fastReadTiffExifDateMs(f) : 0);
                if (exifMs > 0) res.exifFilesCount++;
                res.totalScannedFiles++;

                var pgCount = isPdfLikeFile(f) ? countPdfPagesInProbeRect(ensureProbeRect(), f, Boolean(m && m.valid)) : 1;
                if (pgCount > 1) res.multiPagePdfs++;

                var itemW = (m && m.valid) ? m.widthMM : (fallbackFirstDim ? fallbackFirstDim.widthMM : 0);
                var itemH = (m && m.valid) ? m.heightMM : (fallbackFirstDim ? fallbackFirstDim.heightMM : 0);

                for (var p = 1; p <= pgCount; p++) {
                    res.allItems.push({
                        file: f,
                        fileKey: f.fsName,
                        cleanName: cleanName,
                        relPrefix: entryObj.relPrefix || "",
                        sideRelName: entryObj.sideRelName || baseClean,
                        fbRole: entryObj.fbRole || "",
                        depth: entryObj.depth || 0,
                        pageNum: p,
                        isRaster: isRast,
                        measuredDim: (m && m.valid) ? m : null,
                        wMM: itemW,
                        hMM: itemH,
                        pxW: (m && m.pxW) ? m.pxW : 0,
                        pxH: (m && m.pxH) ? m.pxH : 0,
                        exifMs: exifMs,
                        createdMs: fsDates.createdMs,
                        modifiedMs: fsDates.modifiedMs,
                        label: cleanName + (pgCount > 1 ? (" [p." + p + "]") : ""),
                        shortNum: seqNum++
                    });
                }
            }
        } finally {
            if (probeDoc) {
                try { probeDoc.close(SaveOptions.NO); } catch (eC) {}
            }
        }

        return filterFolderInspectionByDate(res, dateFilterCfg, autoRotAllowsSwap);
    }

    function filterFolderInspectionByDate(rawRes, dateFilterCfg, autoRotAllowsSwap) {
        if (!rawRes) return rawRes;
        var all = rawRes.allItems || [];
        var dfOn = Boolean(dateFilterCfg && dateFilterCfg.enabled);

        if (rawRes.isFaceBackFolders) {
            var faceMatched = [];
            var backPool = [];
            var seenFBFiles = {};
            var seenFBSubdirs = {};
            var fbPdfCnt = 0, fbRastCnt = 0, fbMatchedFileCnt = 0;
            var fbFirstDim = null, fbPreciseDim = null, fbRefW = 0, fbRefH = 0;
            var fbMismatches = [];
            var seenFBMismatch = {};
            var fbAllNormPhotos = true;
            var faceSeq = 1;

            for (var fbi = 0; fbi < all.length; fbi++) {
                var fbIt = all[fbi];
                var isBackRole = (fbIt.fbRole === "back");
                if (!isBackRole && dfOn && !doesItemMatchDateFilter(fbIt, dateFilterCfg)) continue;

                if (isBackRole) {
                    backPool.push(cloneInspectedItem(fbIt, fbIt.shortNum));
                } else {
                    faceMatched.push(cloneInspectedItem(fbIt, faceSeq++));
                }

                var fbk = fbIt.fileKey || (fbIt.file ? fbIt.file.fsName : String(fbi));
                if (!seenFBFiles[fbk]) {
                    seenFBFiles[fbk] = true;
                    fbMatchedFileCnt++;
                    if (fbIt.isRaster) fbRastCnt++;
                    else {
                        fbPdfCnt++;
                        fbAllNormPhotos = false;
                    }
                    if (fbIt.depth > 0 && fbIt.relPrefix) seenFBSubdirs[fbIt.relPrefix] = true;

                    var fbMd = fbIt.measuredDim;
                    if (fbMd && fbMd.valid) {
                        if (!fbMd.normalized300 || (fbMd.pxW < 1200 && fbMd.pxH < 1200)) {
                            fbAllNormPhotos = false;
                        }
                        if (!fbPreciseDim && !fbMd.normalized300) {
                            fbPreciseDim = fbMd;
                        }
                        if (!fbFirstDim) {
                            fbFirstDim = fbMd;
                            fbRefW = fbMd.widthMM;
                            fbRefH = fbMd.heightMM;
                        }
                    }
                }
            }

            if (fbPreciseDim) {
                fbFirstDim = fbPreciseDim;
                fbRefW = fbPreciseDim.widthMM;
                fbRefH = fbPreciseDim.heightMM;
            }
            if (!fbFirstDim && (faceMatched.length > 0 || backPool.length > 0)) {
                for (var fbf = 0; fbf < all.length; fbf++) {
                    if (all[fbf].measuredDim && all[fbf].measuredDim.valid) {
                        fbFirstDim = all[fbf].measuredDim;
                        fbRefW = fbFirstDim.widthMM;
                        fbRefH = fbFirstDim.heightMM;
                        break;
                    }
                }
            }

            // Check dimension consistency across both face & back files against chosen reference size
            if (fbFirstDim) {
                var activeItems = faceMatched.concat(backPool);
                for (var cmi = 0; cmi < activeItems.length; cmi++) {
                    var cmIt = activeItems[cmi];
                    var cmKey = cmIt.fileKey || cmIt.cleanName;
                    var cmMd = cmIt.measuredDim;
                    if (cmMd && cmMd.valid && !seenFBMismatch[cmKey]) {
                        var okDir = (Math.abs(cmMd.widthMM - fbRefW) <= 1.2 && Math.abs(cmMd.heightMM - fbRefH) <= 1.2);
                        var okRot = autoRotAllowsSwap && (Math.abs(cmMd.widthMM - fbRefH) <= 1.2 && Math.abs(cmMd.heightMM - fbRefW) <= 1.2);
                        if (!okDir && !okRot) {
                            seenFBMismatch[cmKey] = true;
                            fbMismatches.push(cmIt.cleanName + " (" + cmMd.widthMM + "\u00d7" + cmMd.heightMM + " mm)");
                        }
                    }
                }
            }

            // Pair face items with back items:
            // - If backPool has 1 item -> shared common back for every face
            // - Else -> match each face to back by filename stem (ignoring extension / _face / _back suffixes)
            var fbMode = (backPool.length === 1) ? "common" : "by_name";
            var pairedCnt = 0;
            var unmatchedFaces = [];

            if (backPool.length === 1) {
                for (var pfi = 0; pfi < faceMatched.length; pfi++) {
                    faceMatched[pfi].hasExplicitBack = true;
                    faceMatched[pfi].pairedBack = cloneInspectedItem(backPool[0], 1);
                    pairedCnt++;
                }
            } else if (backPool.length > 1) {
                var mapRelPage = {}, mapRelFirst = {};
                var mapBasePage = {}, mapBaseFirst = {};
                var mapStripPage = {}, mapStripFirst = {};

                for (var bi = 0; bi < backPool.length; bi++) {
                    var bItem = backPool[bi];
                    var bKeys = extractFaceBackStemKeys(bItem.sideRelName || bItem.cleanName);
                    var pgSuf = "#" + String(bItem.pageNum || 1);

                    if (bKeys.relStem) {
                        if (!mapRelPage[bKeys.relStem + pgSuf]) mapRelPage[bKeys.relStem + pgSuf] = bItem;
                        if (!mapRelFirst[bKeys.relStem]) mapRelFirst[bKeys.relStem] = bItem;
                    }
                    if (bKeys.baseStem) {
                        if (!mapBasePage[bKeys.baseStem + pgSuf]) mapBasePage[bKeys.baseStem + pgSuf] = bItem;
                        if (!mapBaseFirst[bKeys.baseStem]) mapBaseFirst[bKeys.baseStem] = bItem;
                    }
                    if (bKeys.strippedStem) {
                        if (!mapStripPage[bKeys.strippedStem + pgSuf]) mapStripPage[bKeys.strippedStem + pgSuf] = bItem;
                        if (!mapStripFirst[bKeys.strippedStem]) mapStripFirst[bKeys.strippedStem] = bItem;
                    }
                }

                for (var mfi = 0; mfi < faceMatched.length; mfi++) {
                    var fItem = faceMatched[mfi];
                    var fKeys = extractFaceBackStemKeys(fItem.sideRelName || fItem.cleanName);
                    var fPgSuf = "#" + String(fItem.pageNum || 1);

                    var foundBack =
                        mapRelPage[fKeys.relStem + fPgSuf] ||
                        mapRelFirst[fKeys.relStem] ||
                        mapBasePage[fKeys.baseStem + fPgSuf] ||
                        mapBaseFirst[fKeys.baseStem] ||
                        mapStripPage[fKeys.strippedStem + fPgSuf] ||
                        mapStripFirst[fKeys.strippedStem] ||
                        null;

                    fItem.hasExplicitBack = true;
                    if (foundBack) {
                        fItem.pairedBack = cloneInspectedItem(foundBack, fItem.shortNum);
                        pairedCnt++;
                    } else {
                        fItem.pairedBack = null;
                        unmatchedFaces.push(fItem.sideRelName || fItem.cleanName);
                    }
                }
            }

            var fbSdCnt = 0;
            for (var fbsk in seenFBSubdirs) {
                if (seenFBSubdirs.hasOwnProperty(fbsk)) fbSdCnt++;
            }
            var fbPhotoBatch = Boolean(fbPdfCnt === 0 && fbRastCnt > 0 && fbFirstDim && fbAllNormPhotos);

            return {
                valid: (faceMatched.length > 0 && fbFirstDim !== null),
                folder: rawRes.folder,
                files: rawRes.files,
                allItems: all,
                items: faceMatched,
                firstDim: fbFirstDim,
                pdfCount: fbPdfCnt,
                rasterCount: fbRastCnt,
                subfolderCount: fbSdCnt,
                multiPagePdfs: rawRes.multiPagePdfs,
                totalScannedFiles: rawRes.totalScannedFiles || 0,
                matchedFilesCount: fbMatchedFileCnt,
                exifFilesCount: rawRes.exifFilesCount || 0,
                dateFilterActive: dfOn,
                isPhotoBatch: fbPhotoBatch,
                isFaceBackFolders: true,
                faceBackMode: fbMode,
                backItemsCount: backPool.length,
                matchedBackPairsCount: pairedCnt,
                unmatchedFaceFiles: unmatchedFaces,
                mismatchedFiles: fbPhotoBatch ? [] : fbMismatches,
                brokenFiles: rawRes.brokenFiles || []
            };
        }

        var matched = [];
        var seenFiles = {};
        var seenSubdirs = {};
        var pdfCnt = 0, rastCnt = 0, matchedFileCnt = 0;
        var firstDim = null, refW = 0, refH = 0;
        var rawMismatches = [];
        var seenMismatchFile = {};
        var allNormCameraPhotos = true;
        var seq = 1;

        for (var i = 0; i < all.length; i++) {
            var it = all[i];
            if (dfOn && !doesItemMatchDateFilter(it, dateFilterCfg)) continue;

            var cloneIt = {
                file: it.file,
                fileKey: it.fileKey,
                cleanName: it.cleanName,
                relPrefix: it.relPrefix,
                depth: it.depth,
                pageNum: it.pageNum,
                isRaster: it.isRaster,
                measuredDim: it.measuredDim,
                wMM: it.wMM,
                hMM: it.hMM,
                pxW: it.pxW,
                pxH: it.pxH,
                exifMs: it.exifMs,
                createdMs: it.createdMs,
                modifiedMs: it.modifiedMs,
                label: it.label,
                shortNum: seq++
            };
            matched.push(cloneIt);

            var fk = it.fileKey || (it.file ? it.file.fsName : String(i));
            if (!seenFiles[fk]) {
                seenFiles[fk] = true;
                matchedFileCnt++;
                if (it.isRaster) rastCnt++;
                else {
                    pdfCnt++;
                    allNormCameraPhotos = false;
                }
                if (it.depth > 0 && it.relPrefix) seenSubdirs[it.relPrefix] = true;

                var md = it.measuredDim;
                if (md && md.valid) {
                    if (!md.normalized300 || (md.pxW < 1200 && md.pxH < 1200)) {
                        allNormCameraPhotos = false;
                    }
                    if (!firstDim) {
                        firstDim = md;
                        refW = md.widthMM;
                        refH = md.heightMM;
                    } else if (!seenMismatchFile[fk]) {
                        var sameDirect = (Math.abs(md.widthMM - refW) <= 1.2 && Math.abs(md.heightMM - refH) <= 1.2);
                        var sameRotated = autoRotAllowsSwap && (Math.abs(md.widthMM - refH) <= 1.2 && Math.abs(md.heightMM - refW) <= 1.2);
                        if (!sameDirect && !sameRotated) {
                            seenMismatchFile[fk] = true;
                            rawMismatches.push(it.cleanName + " (" + md.widthMM + "×" + md.heightMM + " mm)");
                        }
                    }
                }
            }
        }

        // Fallback if first matched file wasn't deep-probed yet (e.g. non-JPG/PNG file > index 12)
        if (!firstDim && matched.length > 0) {
            for (var fi = 0; fi < all.length; fi++) {
                if (all[fi].measuredDim && all[fi].measuredDim.valid) {
                    firstDim = all[fi].measuredDim;
                    break;
                }
            }
        }

        var sdCnt = 0;
        for (var sk in seenSubdirs) {
            if (seenSubdirs.hasOwnProperty(sk)) sdCnt++;
        }

        var isPhotoBatch = Boolean(pdfCnt === 0 && rastCnt > 0 && firstDim && allNormCameraPhotos);
        return {
            valid: (matched.length > 0 && firstDim !== null),
            folder: rawRes.folder,
            files: rawRes.files,
            allItems: all,
            items: matched,
            firstDim: firstDim,
            pdfCount: pdfCnt,
            rasterCount: rastCnt,
            subfolderCount: sdCnt,
            multiPagePdfs: rawRes.multiPagePdfs,
            totalScannedFiles: rawRes.totalScannedFiles || 0,
            matchedFilesCount: matchedFileCnt,
            exifFilesCount: rawRes.exifFilesCount || 0,
            dateFilterActive: dfOn,
            isPhotoBatch: isPhotoBatch,
            isFaceBackFolders: false,
            faceBackMode: "",
            backItemsCount: 0,
            matchedBackPairsCount: 0,
            unmatchedFaceFiles: [],
            mismatchedFiles: isPhotoBatch ? [] : rawMismatches,
            brokenFiles: rawRes.brokenFiles || []
        };
    }

    // ------------------------------------------------------------------------
    // 5. IMPOSITION LAYOUT ENGINE (CLASSIC UNIFORM + MULTI-SIZE GUILLOTINE)
    //    SEQUENTIAL / STEP & REPEAT / CUT & STACK + 4+0 / 4+4 DUPLEX
    // ------------------------------------------------------------------------
    var STANDARD_TRIM_MM = [
        [50, 90], [55, 85], [90, 120], [100, 150], [105, 148],
        [130, 180], [148, 210], [150, 150], [150, 200],
        [200, 300], [210, 297], [300, 300], [300, 400]
    ];

    function parseSizeTokenMM(textStr, preferInches) {
        if (!textStr || typeof textStr !== "string") return null;
        var s = textStr;

        // Check ISO A-series tags (A6, A5, A4 — Latin or Cyrillic A)
        var mIso = s.match(/(?:^|[^0-9a-zA-Z\u0410-\u044F])[aA\u0410\u0430]([456])(?=$|[^0-9a-zA-Z\u0410-\u044F])/);
        if (mIso) {
            var aNum = parseInt(mIso[1], 10);
            if (aNum === 6) return { minMM: 105, maxMM: 148, fromTag: true };
            if (aNum === 5) return { minMM: 148, maxMM: 210, fromTag: true };
            if (aNum === 4) return { minMM: 210, maxMM: 297, fromTag: true };
        }

        // Match WxH tokens (e.g. 100x150, 10x15, 150х200, 200*300, 13x18cm, 4x6in)
        var re = /(?:^|[^0-9a-zA-Z\u0410-\u044F])(\d{1,4}(?:[.,]\d)?)\s*[xX\u0445\u0425\u00D7*]\s*(\d{1,4}(?:[.,]\d)?)\s*(mm|\u043C\u043C|cm|\u0441\u043C|in)?(?=$|[^0-9a-zA-Z\u0410-\u044F])/g;
        var m;
        var best = null;
        while ((m = re.exec(s)) !== null) {
            var v1 = parseFloat(m[1].replace(",", "."));
            var v2 = parseFloat(m[2].replace(",", "."));
            var uTag = (m[3] || "").toLowerCase();
            if (isNaN(v1) || isNaN(v2) || v1 <= 0 || v2 <= 0) continue;
            // Ignore huge pixel resolutions like 4000x3000 or 1920x1080
            if (!uTag && (v1 > 700 || v2 > 700)) continue;

            var aMM = v1, bMM = v2;
            if (uTag === "cm" || uTag === "\u0441\u043C") {
                aMM = v1 * 10.0; bMM = v2 * 10.0;
            } else if (uTag === "in") {
                aMM = v1 * 25.4; bMM = v2 * 25.4;
            } else if (uTag === "mm" || uTag === "\u043C\u043C") {
                aMM = v1; bMM = v2;
            } else {
                if (preferInches && v1 <= 24 && v2 <= 24) {
                    aMM = v1 * 25.4; bMM = v2 * 25.4;
                } else if (v1 >= 6 && v1 <= 45 && v2 >= 6 && v2 <= 45) {
                    // Standard centimeter photo notation: 9x12, 10x15, 13x18, 15x15, 15x20, 20x30, 30x30, 30x40
                    aMM = v1 * 10.0; bMM = v2 * 10.0;
                } else if (v1 >= 2 && v1 < 9 && v2 >= 2 && v2 <= 18) {
                    // Inch photo notation like 4x6, 5x7, 3.5x5
                    aMM = v1 * 25.4; bMM = v2 * 25.4;
                }
            }

            if (aMM >= 25 && bMM >= 25 && aMM <= 1000 && bMM <= 1000) {
                best = {
                    minMM: Math.round(Math.min(aMM, bMM) * 10) / 10,
                    maxMM: Math.round(Math.max(aMM, bMM) * 10) / 10,
                    fromTag: true
                };
            }
        }
        return best;
    }

    function resolveAutoCellSizeForItem(item, opts) {
        var useIn = Boolean(opts.useInches);
        var bleedU = Math.max(0, parseFloat(opts.bleed) || 0);
        var bleedMM = useIn ? (bleedU * 25.4) : bleedU;
        var defW_U = Math.max(1, parseFloat(opts.cardW) || (useIn ? 4 : 104));
        var defH_U = Math.max(1, parseFloat(opts.cardH) || (useIn ? 6 : 154));
        var defMinMM = Math.min(defW_U, defH_U) * (useIn ? 25.4 : 1.0);
        var defMaxMM = Math.max(defW_U, defH_U) * (useIn ? 25.4 : 1.0);

        var detected = null;
        if (item) {
            // Priority 1: Subfolder name or Filename tag (e.g. "100x150/IMG_1.jpg" or "photo_15x20.jpg")
            if (item.relPrefix) {
                detected = parseSizeTokenMM(item.relPrefix, useIn);
            }
            if (!detected && item.relDir) {
                detected = parseSizeTokenMM(item.relDir, useIn);
            }
            if (!detected && item.cleanName) {
                detected = parseSizeTokenMM(item.cleanName, useIn);
            }
            if (!detected && item.file && item.file.name) {
                var decNm = item.file.name;
                try { decNm = File.decode(decNm); } catch (eDN) {}
                detected = parseSizeTokenMM(decNm, useIn);
            }
            if (!detected && item.file && item.file.parent && item.file.parent.name) {
                var decParent = item.file.parent.name;
                try { decParent = File.decode(decParent); } catch (eDP) {}
                detected = parseSizeTokenMM(decParent, useIn);
            }
        }

        var cellMinMM = 0, cellMaxMM = 0, trimMinMM = 0, trimMaxMM = 0;

        if (detected) {
            var dMin = detected.minMM, dMax = detected.maxMM;
            var alreadyHasBleed = false;
            if (bleedMM > 0.05) {
                for (var si = 0; si < STANDARD_TRIM_MM.length; si++) {
                    var st = STANDARD_TRIM_MM[si];
                    if (Math.abs(dMin - (st[0] + bleedMM * 2)) <= 0.6 && Math.abs(dMax - (st[1] + bleedMM * 2)) <= 0.6) {
                        alreadyHasBleed = true;
                        trimMinMM = st[0];
                        trimMaxMM = st[1];
                        break;
                    }
                }
            }
            if (alreadyHasBleed) {
                cellMinMM = dMin;
                cellMaxMM = dMax;
            } else {
                trimMinMM = dMin;
                trimMaxMM = dMax;
                cellMinMM = dMin + bleedMM * 2;
                cellMaxMM = dMax + bleedMM * 2;
            }
        } else if (item && item.wMM > 0 && item.hMM > 0) {
            // Priority 2: Image / PDF Physical Metadata Dimensions (DPI)
            var mMin = Math.min(item.wMM, item.hMM);
            var mMax = Math.max(item.wMM, item.hMM);
            var md = item.measuredDim;
            var isNormRawPhoto = Boolean(md && md.normalized300);

            var matchedStdTrim = null;
            var matchedStdBleed = null;
            for (var s2 = 0; s2 < STANDARD_TRIM_MM.length; s2++) {
                var st2 = STANDARD_TRIM_MM[s2];
                if (Math.abs(mMin - st2[0]) <= 1.8 && Math.abs(mMax - st2[1]) <= 1.8) {
                    matchedStdTrim = st2;
                    break;
                }
                if (bleedMM > 0.05 && Math.abs(mMin - (st2[0] + bleedMM * 2)) <= 1.8 && Math.abs(mMax - (st2[1] + bleedMM * 2)) <= 1.8) {
                    matchedStdBleed = st2;
                    break;
                }
            }

            if (matchedStdBleed) {
                trimMinMM = matchedStdBleed[0];
                trimMaxMM = matchedStdBleed[1];
                cellMinMM = trimMinMM + bleedMM * 2;
                cellMaxMM = trimMaxMM + bleedMM * 2;
            } else if (matchedStdTrim) {
                trimMinMM = matchedStdTrim[0];
                trimMaxMM = matchedStdTrim[1];
                // Add bleed for trim-sized raster photos; keep exact size if bleed==0
                cellMinMM = trimMinMM + bleedMM * 2;
                cellMaxMM = trimMaxMM + bleedMM * 2;
            } else if (!isNormRawPhoto) {
                // Explicit print DPI (>96 DPI) or vector/PDF physical page dimensions! Round to 0.5 mm to cluster jitter.
                cellMinMM = Math.round(mMin * 2.0) / 2.0;
                cellMaxMM = Math.round(mMax * 2.0) / 2.0;
                trimMinMM = Math.max(0, cellMinMM - bleedMM * 2);
                trimMaxMM = Math.max(0, cellMaxMM - bleedMM * 2);
            } else if (opts.sourceLabel) {
                // Priority 2b: Check root folder name (e.g. folder "10x15") for untagged camera photos
                var rootDet = parseSizeTokenMM(opts.sourceLabel, useIn);
                if (rootDet) {
                    trimMinMM = rootDet.minMM;
                    trimMaxMM = rootDet.maxMM;
                    cellMinMM = trimMinMM + bleedMM * 2;
                    cellMaxMM = trimMaxMM + bleedMM * 2;
                }
            }
        }

        // Priority 3: Fallback to Panel 3 cell dimensions W x H
        if (cellMinMM <= 0 || cellMaxMM <= 0) {
            cellMinMM = defMinMM;
            cellMaxMM = defMaxMM;
            trimMinMM = Math.max(0, cellMinMM - bleedMM * 2);
            trimMaxMM = Math.max(0, cellMaxMM - bleedMM * 2);
        }

        var conv = useIn ? (1.0 / 25.4) : 1.0;
        var dec = useIn ? 3 : 1;
        var cMinU = parseFloat(fmtNum(cellMinMM * conv, dec));
        var cMaxU = parseFloat(fmtNum(cellMaxMM * conv, dec));
        var tMinU = parseFloat(fmtNum(trimMinMM * conv, useIn ? 2 : 0));
        var tMaxU = parseFloat(fmtNum(trimMaxMM * conv, useIn ? 2 : 0));

        var groupKey = fmtNum(cMinU, dec) + "x" + fmtNum(cMaxU, dec);
        var trimLabel = (tMinU > 0 && tMaxU > 0) ? (tMinU + "×" + tMaxU) : (cMinU + "×" + cMaxU);
        return {
            minU: cMinU,
            maxU: cMaxU,
            trimLabel: trimLabel,
            cellLabel: cMinU + "×" + cMaxU,
            groupKey: groupKey
        };
    }

    function fitBestUniformGridOnSheet(dimMin, dimMax, sheetW, sheetH, gapX, gapY, markSpace, allowRot) {
        var availW = sheetW - markSpace * 2;
        var availH = sheetH - markSpace * 2;
        function calcG(cw, ch) {
            if (cw <= 0 || ch <= 0 || availW < cw - 0.001 || availH < ch - 0.001) return { cols: 0, rows: 0, count: 0, cellW: cw, cellH: ch };
            var mc = Math.max(0, Math.floor((availW + gapX + 0.001) / (cw + gapX)));
            var mr = Math.max(0, Math.floor((availH + gapY + 0.001) / (ch + gapY)));
            return { cols: mc, rows: mr, count: mc * mr, cellW: cw, cellH: ch };
        }
        var g1 = calcG(dimMin, dimMax);
        if (!allowRot || Math.abs(dimMax - dimMin) <= 0.05) return g1;
        var g2 = calcG(dimMax, dimMin);
        return (g2.count > g1.count) ? g2 : g1;
    }

    // 2-Stage Guillotine Packer for a single mixed sheet:
    // Evaluates BOTH Stage-1 Horizontal Through-Cut Strips ("H") AND Stage-1 Vertical Through-Cut Columns ("V"),
    // strongly prioritizing shared strip heights / column widths so every cut goes straight edge-to-edge on a guillotine!
    function packOneGuillotineSheet(pool, availW, availH, gapX, gapY, allowRot) {
        function simulateAxis(axis) {
            // In "H" mode: primary dimension = Y (availP = availH, gapP = gapY), secondary along strip = X (availS = availW, gapS = gapX)
            // In "V" mode: primary dimension = X (availP = availW, gapP = gapX), secondary along column = Y (availS = availH, gapS = gapY)
            var isH = (axis === "H");
            var availP = isH ? availH : availW;
            var availS = isH ? availW : availH;
            var gapP = isH ? gapY : gapX;
            var gapS = isH ? gapX : gapY;

            function getCandidateStripSizes(usedMap, remP) {
                var cMap = {};
                var cList = [];
                for (var i = 0; i < pool.length; i++) {
                    if (usedMap[i]) continue;
                    var rec = pool[i];
                    var orients = [[rec.minU, rec.maxU]];
                    if (allowRot && Math.abs(rec.maxU - rec.minU) > 0.05) {
                        orients.push([rec.maxU, rec.minU]);
                    }
                    for (var oi = 0; oi < orients.length; oi++) {
                        var w = orients[oi][0], h = orients[oi][1];
                        var pDim = isH ? h : w;
                        var sDim = isH ? w : h;
                        if (pDim <= remP + 0.001 && sDim <= availS + 0.001) {
                            var cKey = String(Math.round(pDim * 100));
                            if (!cMap[cKey]) {
                                cMap[cKey] = true;
                                cList.push(pDim);
                            }
                        }
                    }
                }
                return cList;
            }

            function runSheetTrial(forcedFirstSize) {
                var used = {};
                var strips = [];
                var posP = 0;
                var totalScore = 0;
                var totalArea = 0;
                var placedIndices = [];

                while (true) {
                    var remP = availP - posP;
                    if (remP <= 0.01) break;

                    var candList = (strips.length === 0 && forcedFirstSize !== null) ?
                        [forcedFirstSize] :
                        getCandidateStripSizes(used, remP);
                    if (candList.length === 0) break;

                    // Evaluate each candidate strip size pSize and pick the highest-scoring guillotine strip
                    var bestStrip = null;
                    for (var ci = 0; ci < candList.length; ci++) {
                        var pSize = candList[ci];
                        var posS = 0;
                        var stripCells = [];
                        var tempUsed = {};
                        var stripScore = 0;
                        var stripArea = 0;

                        // Pass 1: Exact strip size matches (|pDim - pSize| <= 0.15) sorted by largest sDim first!
                        var exactCands = [];
                        for (var eIdx = 0; eIdx < pool.length; eIdx++) {
                            if (used[eIdx]) continue;
                            var eRec = pool[eIdx];
                            var eOrients = [[eRec.minU, eRec.maxU]];
                            if (allowRot && Math.abs(eRec.maxU - eRec.minU) > 0.05) eOrients.push([eRec.maxU, eRec.minU]);
                            var chosenO = null;
                            for (var eo = 0; eo < eOrients.length; eo++) {
                                var ew = eOrients[eo][0], eh = eOrients[eo][1];
                                var ep = isH ? eh : ew;
                                var es = isH ? ew : eh;
                                if (Math.abs(ep - pSize) <= 0.15 && es <= availS + 0.001) {
                                    if (!chosenO || es > chosenO.sDim) chosenO = { w: ew, h: eh, pDim: ep, sDim: es };
                                }
                            }
                            if (chosenO) exactCands.push({ idx: eIdx, rec: eRec, o: chosenO });
                        }
                        exactCands.sort(function (a, b) { return b.o.sDim - a.o.sDim; });

                        for (var ec = 0; ec < exactCands.length; ec++) {
                            var cand = exactCands[ec];
                            var needS = (stripCells.length > 0 ? gapS : 0) + cand.o.sDim;
                            if (posS + needS <= availS + 0.001) {
                                var startS = posS + (stripCells.length > 0 ? gapS : 0);
                                stripCells.push({
                                    poolIdx: cand.idx,
                                    rec: cand.rec,
                                    x: isH ? startS : posP,
                                    y: isH ? posP : startS,
                                    w: cand.o.w,
                                    h: cand.o.h
                                });
                                tempUsed[cand.idx] = true;
                                posS = startS + cand.o.sDim;
                                var ar = cand.o.w * cand.o.h;
                                stripArea += ar;
                                stripScore += ar * 1.18; // Reward shared single-cut trim alignment!
                            }
                        }

                        // Pass 2: Fill remaining secondary space along the strip with smaller pDim < pSize items (still 100% 2-stage guillotine!)
                        var subCands = [];
                        for (var sIdx = 0; sIdx < pool.length; sIdx++) {
                            if (used[sIdx] || tempUsed[sIdx]) continue;
                            var sRec = pool[sIdx];
                            var sOrients = [[sRec.minU, sRec.maxU]];
                            if (allowRot && Math.abs(sRec.maxU - sRec.minU) > 0.05) sOrients.push([sRec.maxU, sRec.minU]);
                            var bestSubO = null;
                            for (var so = 0; so < sOrients.length; so++) {
                                var sw = sOrients[so][0], sh = sOrients[so][1];
                                var sp = isH ? sh : sw;
                                var ss = isH ? sw : sh;
                                if (sp <= pSize + 0.001 && ss <= (availS - posS) + 0.001) {
                                    if (!bestSubO || sp > bestSubO.pDim || (Math.abs(sp - bestSubO.pDim) < 0.1 && ss > bestSubO.sDim)) {
                                        bestSubO = { w: sw, h: sh, pDim: sp, sDim: ss };
                                    }
                                }
                            }
                            if (bestSubO) subCands.push({ idx: sIdx, rec: sRec, o: bestSubO });
                        }
                        subCands.sort(function (a, b) { return (b.o.pDim * b.o.sDim) - (a.o.pDim * a.o.sDim); });

                        for (var sc = 0; sc < subCands.length; sc++) {
                            var scItem = subCands[sc];
                            if (tempUsed[scItem.idx]) continue;
                            var needS2 = (stripCells.length > 0 ? gapS : 0) + scItem.o.sDim;
                            if (posS + needS2 <= availS + 0.001) {
                                var startS2 = posS + (stripCells.length > 0 ? gapS : 0);
                                stripCells.push({
                                    poolIdx: scItem.idx,
                                    rec: scItem.rec,
                                    x: isH ? startS2 : posP,
                                    y: isH ? posP : startS2,
                                    w: scItem.o.w,
                                    h: scItem.o.h
                                });
                                tempUsed[scItem.idx] = true;
                                posS = startS2 + scItem.o.sDim;
                                var ar2 = scItem.o.w * scItem.o.h;
                                stripArea += ar2;
                                stripScore += ar2;
                            }
                        }

                        if (stripCells.length > 0) {
                            var stripDensity = stripScore / Math.max(1, pSize * availS);
                            var evalRank = stripScore + stripDensity * 500;
                            if (!bestStrip || evalRank > bestStrip.evalRank) {
                                bestStrip = {
                                    pos: posP,
                                    size: pSize,
                                    spanS: posS,
                                    cells: stripCells,
                                    area: stripArea,
                                    score: stripScore,
                                    evalRank: evalRank
                                };
                            }
                        }
                    }

                    if (!bestStrip) break;
                    for (var bi = 0; bi < bestStrip.cells.length; bi++) {
                        var pIdx = bestStrip.cells[bi].poolIdx;
                        used[pIdx] = true;
                        placedIndices.push(pIdx);
                    }
                    strips.push(bestStrip);
                    totalArea += bestStrip.area;
                    totalScore += bestStrip.score;
                    posP += bestStrip.size + gapP;
                }

                var blockW = 0, blockH = 0, allPlacements = [];
                for (var stI = 0; stI < strips.length; stI++) {
                    var stObj = strips[stI];
                    for (var clI = 0; clI < stObj.cells.length; clI++) {
                        var cl = stObj.cells[clI];
                        if (cl.x + cl.w > blockW) blockW = cl.x + cl.w;
                        if (cl.y + cl.h > blockH) blockH = cl.y + cl.h;
                        allPlacements.push(cl);
                    }
                }

                // Strongly reward clearing 100% of remaining pool on this single sheet!
                var clearsAllBonus = (placedIndices.length === pool.length && pool.length > 0) ? (availP * availS * 0.5) : 0;
                return {
                    axis: axis,
                    strips: strips,
                    placements: allPlacements,
                    placedIndices: placedIndices,
                    blockW: blockW,
                    blockH: blockH,
                    totalArea: totalArea,
                    totalScore: totalScore + clearsAllBonus
                };
            }

            // Evaluate whole-sheet outcome for every distinct initial strip height/column width so multi-strip sheets pack optimally!
            var initCands = getCandidateStripSizes({}, availP);
            if (initCands.length === 0) return runSheetTrial(null);
            var bestOutcome = null;
            for (var fi = 0; fi < initCands.length; fi++) {
                var trial = runSheetTrial(initCands[fi]);
                if (!bestOutcome || trial.totalScore > bestOutcome.totalScore + 0.1) {
                    bestOutcome = trial;
                }
            }
            return bestOutcome;
        }

        var candH = simulateAxis("H");
        var candV = simulateAxis("V");
        if (candV.placedIndices.length === 0) return candH;
        if (candH.placedIndices.length === 0) return candV;
        return (candV.totalScore > candH.totalScore + 0.5) ? candV : candH;
    }

    function summarizeFlatFormats(placements) {
        var counts = {};
        var order = [];
        for (var i = 0; i < placements.length; i++) {
            var lbl = placements[i].trimLabel || placements[i].cellLabel || "";
            if (!counts[lbl]) {
                counts[lbl] = 0;
                order.push(lbl);
            }
            counts[lbl]++;
        }
        var parts = [];
        for (var j = 0; j < order.length; j++) {
            parts.push(order[j] + "×" + counts[order[j]]);
        }
        return parts.join(" + ");
    }

    function buildMultiSizeImpositionPlan(usable, opts) {
        var copies = Math.max(1, parseInt(opts.copies, 10) || 1);
        var schemeIdx = opts.schemeIdx || 0;
        var sidesIdx = opts.sidesIdx || 0;
        var multiMode = opts.multiSizeMode || 1; // 1 = Separate sheets per size group, 2 = Guillotine mixed sheets
        var sheetW = Math.max(1, parseFloat(opts.sheetW) || 320);
        var sheetH = Math.max(1, parseFloat(opts.sheetH) || 450);
        var gapX = parseFloat(opts.gapX) || 0;
        var gapY = parseFloat(opts.gapY) || 0;
        var markSpace = parseFloat(opts.markSpace) || 0;
        var allowRot = (opts.autoRotate !== "off");
        var availW = sheetW - markSpace * 2;
        var availH = sheetH - markSpace * 2;
        var sheetArea = Math.max(1, availW * availH);

        // 1. Resolve target cell dimensions for each usable item & assign color kindId per format group!
        var groupMap = {};
        var groupOrder = [];
        var itemSpecs = [];
        for (var ui = 0; ui < usable.length; ui++) {
            var spec = resolveAutoCellSizeForItem(usable[ui], opts);
            if (!groupMap[spec.groupKey]) {
                groupMap[spec.groupKey] = {
                    groupKey: spec.groupKey,
                    kindId: groupOrder.length,
                    minU: spec.minU,
                    maxU: spec.maxU,
                    trimLabel: spec.trimLabel,
                    cellLabel: spec.cellLabel,
                    itemCount: 0,
                    records: []
                };
                groupOrder.push(groupMap[spec.groupKey]);
            }
            itemSpecs.push({ item: usable[ui], spec: spec, group: groupMap[spec.groupKey] });
        }

        // 2. Pair Front/Back records (preserving size group!) and expand by Copies
        var oddParityWarning = false;
        var hasExplicitMultiFB = Boolean(itemSpecs.length > 0 && itemSpecs[0].item && itemSpecs[0].item.hasExplicitBack);
        if (sidesIdx === 0) {
            for (var s0 = 0; s0 < itemSpecs.length; s0++) {
                var isp0 = itemSpecs[s0];
                for (var cp0 = 0; cp0 < copies; cp0++) {
                    isp0.group.records.push({
                        front: isp0.item,
                        back: null,
                        kindId: isp0.group.kindId,
                        minU: isp0.spec.minU,
                        maxU: isp0.spec.maxU,
                        trimLabel: isp0.spec.trimLabel,
                        cellLabel: isp0.spec.cellLabel
                    });
                    isp0.group.itemCount++;
                }
            }
        } else if (hasExplicitMultiFB) {
            for (var sfbM = 0; sfbM < itemSpecs.length; sfbM++) {
                var ispFB = itemSpecs[sfbM];
                for (var cpFB = 0; cpFB < copies; cpFB++) {
                    ispFB.group.records.push({
                        front: ispFB.item,
                        back: ispFB.item.pairedBack || null,
                        kindId: ispFB.group.kindId,
                        minU: ispFB.spec.minU,
                        maxU: ispFB.spec.maxU,
                        trimLabel: ispFB.spec.trimLabel,
                        cellLabel: ispFB.spec.cellLabel
                    });
                    ispFB.group.itemCount++;
                }
            }
        } else if (sidesIdx === 1) {
            // Pair items within each format group (1-2, 3-4...) so Front and Back always have matching dimensions!
            var byGrp = {};
            for (var s1 = 0; s1 < itemSpecs.length; s1++) {
                var gk1 = itemSpecs[s1].group.groupKey;
                if (!byGrp[gk1]) byGrp[gk1] = [];
                byGrp[gk1].push(itemSpecs[s1]);
            }
            for (var gi1 = 0; gi1 < groupOrder.length; gi1++) {
                var grp1 = groupOrder[gi1];
                var arr1 = byGrp[grp1.groupKey] || [];
                if (arr1.length % 2 !== 0) oddParityWarning = true;
                for (var p1 = 0; p1 < arr1.length; p1 += 2) {
                    var fIt = arr1[p1].item;
                    var bIt = (p1 + 1 < arr1.length) ? arr1[p1 + 1].item : null;
                    for (var cp1 = 0; cp1 < copies; cp1++) {
                        grp1.records.push({
                            front: fIt,
                            back: bIt,
                            kindId: grp1.kindId,
                            minU: grp1.minU,
                            maxU: grp1.maxU,
                            trimLabel: grp1.trimLabel,
                            cellLabel: grp1.cellLabel
                        });
                        grp1.itemCount++;
                    }
                }
            }
        } else {
            // 4+4 Common Back (last item = shared back)
            var commonB = (itemSpecs.length > 0) ? itemSpecs[itemSpecs.length - 1].item : null;
            var endIdx = (itemSpecs.length > 1) ? (itemSpecs.length - 1) : itemSpecs.length;
            for (var s2 = 0; s2 < endIdx; s2++) {
                var isp2 = itemSpecs[s2];
                for (var cp2 = 0; cp2 < copies; cp2++) {
                    isp2.group.records.push({
                        front: isp2.item,
                        back: commonB,
                        kindId: isp2.group.kindId,
                        minU: isp2.spec.minU,
                        maxU: isp2.spec.maxU,
                        trimLabel: isp2.spec.trimLabel,
                        cellLabel: isp2.spec.cellLabel
                    });
                    isp2.group.itemCount++;
                }
            }
        }

        // 3. Check sheet fit for every format group & build sheets
        var isDuplex = (sidesIdx > 0);
        var flats = [];
        var numPhysSheets = 0;
        var totalRecords = 0;
        var oversizedFormats = [];
        var remainderPool = [];

        function appendUniformGroupFlats(grp, recsToPack) {
            if (!recsToPack || recsToPack.length === 0) return;
            var bestG = grp.bestGrid;
            var gCols = Math.max(1, bestG.cols);
            var gRows = Math.max(1, bestG.rows);
            var gPerSheet = gCols * gRows;
            var cw = bestG.cellW;
            var ch = bestG.cellH;
            var bW = gCols * cw + (gCols - 1) * gapX;
            var bH = gRows * ch + (gRows - 1) * gapY;

            if (schemeIdx === 1) {
                // Step & Repeat within group
                for (var sr = 0; sr < recsToPack.length; sr++) {
                    numPhysSheets++;
                    var recSR = recsToPack[sr];
                    var fPlSR = [], bPlSR = [];
                    for (var r1 = 0; r1 < gRows; r1++) {
                        for (var c1 = 0; c1 < gCols; c1++) {
                            var px1 = c1 * (cw + gapX), py1 = r1 * (ch + gapY);
                            if (recSR.front) fPlSR.push({ item: recSR.front, kindId: recSR.kindId, x: px1, y: py1, w: cw, h: ch, trimLabel: recSR.trimLabel, cellLabel: recSR.cellLabel });
                            if (isDuplex && recSR.back) bPlSR.push({ item: recSR.back, kindId: recSR.kindId, x: bW - px1 - cw, y: py1, w: cw, h: ch, trimLabel: recSR.trimLabel, cellLabel: recSR.cellLabel });
                        }
                    }
                    var sumSR = summarizeFlatFormats(fPlSR);
                    flats.push({ sheetNum: numPhysSheets, isBack: false, isUniformGrid: true, isMixedGuillotine: false, cols: gCols, rows: gRows, cellW: cw, cellH: ch, blockW: bW, blockH: bH, placements: fPlSR, summaryLabel: sumSR });
                    if (isDuplex) {
                        flats.push({ sheetNum: numPhysSheets, isBack: true, isUniformGrid: true, isMixedGuillotine: false, cols: gCols, rows: gRows, cellW: cw, cellH: ch, blockW: bW, blockH: bH, placements: bPlSR, summaryLabel: sumSR });
                    }
                }
            } else {
                var grpSheets = Math.max(1, Math.ceil(recsToPack.length / gPerSheet));
                for (var sh = 0; sh < grpSheets; sh++) {
                    numPhysSheets++;
                    var fPl = [], bPl = [];
                    for (var r = 0; r < gRows; r++) {
                        for (var c = 0; c < gCols; c++) {
                            var slot = r * gCols + c;
                            var recIdx = (schemeIdx === 2) ? (slot * grpSheets + sh) : (sh * gPerSheet + slot);
                            if (recIdx < recsToPack.length) {
                                var rec = recsToPack[recIdx];
                                var px = c * (cw + gapX), py = r * (ch + gapY);
                                if (rec.front) fPl.push({ item: rec.front, kindId: rec.kindId, x: px, y: py, w: cw, h: ch, trimLabel: rec.trimLabel, cellLabel: rec.cellLabel });
                                if (isDuplex && rec.back) bPl.push({ item: rec.back, kindId: rec.kindId, x: bW - px - cw, y: py, w: cw, h: ch, trimLabel: rec.trimLabel, cellLabel: rec.cellLabel });
                            }
                        }
                    }
                    var sumLbl = summarizeFlatFormats(fPl);
                    flats.push({ sheetNum: numPhysSheets, isBack: false, isUniformGrid: true, isMixedGuillotine: false, cols: gCols, rows: gRows, cellW: cw, cellH: ch, blockW: bW, blockH: bH, placements: fPl, summaryLabel: sumLbl });
                    if (isDuplex) {
                        flats.push({ sheetNum: numPhysSheets, isBack: true, isUniformGrid: true, isMixedGuillotine: false, cols: gCols, rows: gRows, cellW: cw, cellH: ch, blockW: bW, blockH: bH, placements: bPl, summaryLabel: sumLbl });
                    }
                }
            }
        }

        for (var gi = 0; gi < groupOrder.length; gi++) {
            var grp = groupOrder[gi];
            totalRecords += grp.records.length;
            if (grp.records.length === 0) continue;

            grp.bestGrid = fitBestUniformGridOnSheet(grp.minU, grp.maxU, sheetW, sheetH, gapX, gapY, markSpace, allowRot);
            if (grp.bestGrid.count <= 0) {
                oversizedFormats.push(grp.cellLabel);
                // Still emit 1x1 overflow preview flat so user sees red overflow indicator on preview canvas!
                grp.bestGrid = { cols: 1, rows: 1, count: 1, cellW: grp.minU, cellH: grp.maxU };
                appendUniformGroupFlats(grp, grp.records);
                continue;
            }

            if (multiMode === 1 || schemeIdx === 1) {
                // Mode 1: Separate pure-grid sheets for every format group!
                appendUniformGroupFlats(grp, grp.records);
            } else {
                // Mode 2: Guillotine Combined Mode!
                // Full high-density sheets (>= 68% sheet utilization) pack as pure fast-cut grids;
                // low-utilization formats (e.g. 1-up large photo with half empty sheet) + all partial remainders enter the 2-Stage Guillotine pool!
                var pureAreaRatio = (grp.bestGrid.count * grp.minU * grp.maxU) / sheetArea;
                if (pureAreaRatio >= 0.68 && grp.records.length >= grp.bestGrid.count) {
                    var fullSheetCount = Math.floor(grp.records.length / grp.bestGrid.count);
                    var fullCount = fullSheetCount * grp.bestGrid.count;
                    appendUniformGroupFlats(grp, grp.records.slice(0, fullCount));
                    for (var remI = fullCount; remI < grp.records.length; remI++) {
                        remainderPool.push(grp.records[remI]);
                    }
                } else {
                    for (var allI = 0; allI < grp.records.length; allI++) {
                        remainderPool.push(grp.records[allI]);
                    }
                }
            }
        }

        // 4. Pack Remainder / Mixed Pool using 2-Stage Guillotine Strip/Column Optimizer!
        var safetyGuard = 0;
        while (remainderPool.length > 0 && safetyGuard++ < 5000) {
            var packed = packOneGuillotineSheet(remainderPool, availW, availH, gapX, gapY, allowRot);
            if (!packed || packed.placedIndices.length === 0) {
                // Fallback for oversized item
                var fbRec = remainderPool.shift();
                numPhysSheets++;
                var fbPl = [{ item: fbRec.front, kindId: fbRec.kindId, x: 0, y: 0, w: fbRec.minU, h: fbRec.maxU, trimLabel: fbRec.trimLabel, cellLabel: fbRec.cellLabel }];
                flats.push({ sheetNum: numPhysSheets, isBack: false, isUniformGrid: true, isMixedGuillotine: false, cols: 1, rows: 1, cellW: fbRec.minU, cellH: fbRec.maxU, blockW: fbRec.minU, blockH: fbRec.maxU, placements: fbPl, summaryLabel: fbRec.trimLabel });
                if (isDuplex) {
                    var fbBack = fbRec.back ? [{ item: fbRec.back, kindId: fbRec.kindId, x: 0, y: 0, w: fbRec.minU, h: fbRec.maxU, trimLabel: fbRec.trimLabel, cellLabel: fbRec.cellLabel }] : [];
                    flats.push({ sheetNum: numPhysSheets, isBack: true, isUniformGrid: true, isMixedGuillotine: false, cols: 1, rows: 1, cellW: fbRec.minU, cellH: fbRec.maxU, blockW: fbRec.minU, blockH: fbRec.maxU, placements: fbBack, summaryLabel: fbRec.trimLabel });
                }
                continue;
            }

            numPhysSheets++;
            var fMix = [], bMix = [];
            var bWMix = packed.blockW, bHMix = packed.blockH;
            for (var pi = 0; pi < packed.placements.length; pi++) {
                var pc = packed.placements[pi];
                var rObj = pc.rec;
                if (rObj.front) {
                    fMix.push({
                        item: rObj.front,
                        kindId: rObj.kindId,
                        x: pc.x,
                        y: pc.y,
                        w: pc.w,
                        h: pc.h,
                        trimLabel: rObj.trimLabel,
                        cellLabel: rObj.cellLabel
                    });
                }
                if (isDuplex && rObj.back) {
                    bMix.push({
                        item: rObj.back,
                        kindId: rObj.kindId,
                        x: bWMix - pc.x - pc.w,
                        y: pc.y,
                        w: pc.w,
                        h: pc.h,
                        trimLabel: rObj.trimLabel,
                        cellLabel: rObj.cellLabel
                    });
                }
            }

            // Build mirrored strips metadata for Back flat crop marks
            var backStrips = [];
            for (var bsi = 0; bsi < packed.strips.length; bsi++) {
                var origSt = packed.strips[bsi];
                backStrips.push({
                    pos: (packed.axis === "V") ? (bWMix - origSt.pos - origSt.size) : origSt.pos,
                    size: origSt.size
                });
            }

            var mixSummary = summarizeFlatFormats(fMix);
            flats.push({
                sheetNum: numPhysSheets,
                isBack: false,
                isUniformGrid: false,
                isMixedGuillotine: true,
                primaryAxis: packed.axis,
                strips: packed.strips,
                blockW: bWMix,
                blockH: bHMix,
                placements: fMix,
                summaryLabel: mixSummary
            });
            if (isDuplex) {
                flats.push({
                    sheetNum: numPhysSheets,
                    isBack: true,
                    isUniformGrid: false,
                    isMixedGuillotine: true,
                    primaryAxis: packed.axis,
                    strips: backStrips,
                    blockW: bWMix,
                    blockH: bHMix,
                    placements: bMix,
                    summaryLabel: mixSummary
                });
            }

            // Remove placed indices from remainderPool
            var rmMap = {};
            for (var ri2 = 0; ri2 < packed.placedIndices.length; ri2++) rmMap[packed.placedIndices[ri2]] = true;
            var nextPool = [];
            for (var np = 0; np < remainderPool.length; np++) {
                if (!rmMap[np]) nextPool.push(remainderPool[np]);
            }
            remainderPool = nextPool;
        }

        // Format groups breakdown summary (e.g. "100×150: 100, 150×200: 30, 200×300: 20")
        var groupSummaries = [];
        for (var gs = 0; gs < groupOrder.length; gs++) {
            var gItem = groupOrder[gs];
            if (gItem.itemCount > 0) {
                groupSummaries.push({
                    kindId: gItem.kindId,
                    trimLabel: gItem.trimLabel,
                    cellLabel: gItem.cellLabel,
                    count: gItem.itemCount
                });
            }
        }

        var firstFlat = flats.length > 0 ? flats[0] : null;
        return {
            isMultiSize: true,
            multiSizeMode: multiMode,
            groups: groupSummaries,
            oversizedFormats: oversizedFormats,
            cols: (firstFlat && firstFlat.cols) ? firstFlat.cols : 1,
            rows: (firstFlat && firstFlat.rows) ? firstFlat.rows : 1,
            perSheet: (firstFlat && firstFlat.placements) ? firstFlat.placements.length : 1,
            isDuplex: isDuplex,
            totalRecords: totalRecords,
            physicalSheets: numPhysSheets,
            flats: flats,
            oddParityWarning: oddParityWarning
        };
    }

    function buildImpositionPlan(rawItems, opts) {
        // opts: { totalLimit, copies, schemeIdx, sidesIdx, cols, rows, multiSizeMode, ... }
        var cols = Math.max(1, parseInt(opts.cols, 10) || 1);
        var rows = Math.max(1, parseInt(opts.rows, 10) || 1);
        var perSheet = cols * rows;
        var copies = Math.max(1, parseInt(opts.copies, 10) || 1);
        var schemeIdx = opts.schemeIdx || 0; // 0=Sequential, 1=Step&Repeat, 2=Cut&Stack
        var sidesIdx = opts.sidesIdx || 0;   // 0=4+0, 1=4+4 Pairs, 2=4+4 Common Back

        var usable = [];
        if (rawItems && rawItems.length > 0) {
            var limit = (opts.totalLimit && opts.totalLimit > 0) ? Math.min(opts.totalLimit, rawItems.length) : rawItems.length;
            for (var i = 0; i < limit; i++) usable.push(rawItems[i]);
        } else {
            // Virtual preview placeholders when no file/folder is loaded yet
            var virtualCount = Math.max(1, parseInt(opts.totalLimit, 10) || 8);
            var isMultiDemo = Boolean(opts.multiSizeMode && opts.multiSizeMode > 0);
            var demoTags = ["100x150", "100x150", "100x150", "100x150", "150x200", "150x200", "200x300", "90x120"];
            for (var v = 1; v <= virtualCount; v++) {
                var dTag = isMultiDemo ? ("_" + demoTags[(v - 1) % demoTags.length]) : "";
                usable.push({ file: null, pageNum: v, isRaster: false, cleanName: "Demo" + dTag, label: "Page " + v, shortNum: v });
            }
        }

        if (opts.multiSizeMode && opts.multiSizeMode > 0) {
            return buildMultiSizeImpositionPlan(usable, opts);
        }

        // 1. Pair items into Front/Back logical records
        var baseRecords = [];
        var oddParityWarning = false;
        var hasExplicitFaceBack = Boolean(usable.length > 0 && usable[0] && usable[0].hasExplicitBack);

        if (sidesIdx === 0) {
            // 4+0 Simplex
            for (var s0 = 0; s0 < usable.length; s0++) {
                baseRecords.push({ front: usable[s0], back: null, kindId: s0 });
            }
        } else if (hasExplicitFaceBack) {
            // 4+4 Explicit Face/Back subfolder pairing (1 shared back OR matched by filename)
            for (var sfb = 0; sfb < usable.length; sfb++) {
                baseRecords.push({
                    front: usable[sfb],
                    back: usable[sfb].pairedBack || null,
                    kindId: sfb
                });
            }
        } else if (sidesIdx === 1) {
            // 4+4 Pairs (1-2, 3-4, ...)
            if (usable.length % 2 !== 0) oddParityWarning = true;
            for (var s1 = 0; s1 < usable.length; s1 += 2) {
                baseRecords.push({
                    front: usable[s1],
                    back: (s1 + 1 < usable.length) ? usable[s1 + 1] : null,
                    kindId: Math.floor(s1 / 2)
                });
            }
        } else {
            // 4+4 Common Back (last item = shared back; items 0..N-2 = fronts)
            if (usable.length === 1) {
                baseRecords.push({ front: usable[0], back: usable[0], kindId: 0 });
            } else {
                var commonBack = usable[usable.length - 1];
                for (var s2 = 0; s2 < usable.length - 1; s2++) {
                    baseRecords.push({ front: usable[s2], back: commonBack, kindId: s2 });
                }
            }
        }

        // 2. Expand by Copies multiplier
        var records = [];
        for (var rIdx = 0; rIdx < baseRecords.length; rIdx++) {
            for (var cp = 0; cp < copies; cp++) {
                records.push(baseRecords[rIdx]);
            }
        }

        // 3. Map records onto physical sheets & flats according to schemeIdx
        var isDuplex = (sidesIdx > 0);
        var flats = [];
        var numPhysSheets = 0;

        if (records.length === 0) {
            numPhysSheets = 0;
        } else if (schemeIdx === 1) {
            // Scheme 1: Step & Repeat Sets (every cell on sheet m gets records[m]!)
            numPhysSheets = records.length;
            for (var sh1 = 0; sh1 < numPhysSheets; sh1++) {
                var rec1 = records[sh1];
                var fGrid1 = [];
                var bGrid1 = [];
                for (var r1 = 0; r1 < rows; r1++) {
                    var fRow1 = [];
                    var bRow1 = [];
                    for (var c1 = 0; c1 < cols; c1++) {
                        fRow1.push(rec1.front ? { item: rec1.front, kindId: rec1.kindId } : null);
                        bRow1.push(rec1.back ? { item: rec1.back, kindId: rec1.kindId } : null);
                    }
                    fGrid1.push(fRow1);
                    bGrid1.push(bRow1);
                }
                flats.push({ sheetNum: sh1 + 1, isBack: false, grid: fGrid1 });
                if (isDuplex) {
                    flats.push({ sheetNum: sh1 + 1, isBack: true, grid: bGrid1 });
                }
            }
        } else {
            // Scheme 0 (Sequential N-Up) & Scheme 2 (Cut & Stack)
            numPhysSheets = Math.max(1, Math.ceil(records.length / perSheet));
            for (var sh = 0; sh < numPhysSheets; sh++) {
                var fGrid = [];
                var bGrid = [];
                for (var rr = 0; rr < rows; rr++) {
                    var fRow = [];
                    var bRow = [];
                    for (var cc = 0; cc < cols; cc++) {
                        fRow.push(null);
                        bRow.push(null);
                    }
                    fGrid.push(fRow);
                    bGrid.push(bRow);
                }

                for (var r = 0; r < rows; r++) {
                    for (var c = 0; c < cols; c++) {
                        var slot = r * cols + c;
                        var recIndex = (schemeIdx === 2) ?
                            (slot * numPhysSheets + sh) : // Cut & Stack: down through pile!
                            (sh * perSheet + slot);       // Sequential: left-to-right, top-to-bottom!

                        if (recIndex < records.length) {
                            var rec = records[recIndex];
                            if (rec.front) {
                                fGrid[r][c] = { item: rec.front, kindId: rec.kindId };
                            }
                            if (isDuplex && rec.back) {
                                // Mirror columns horizontally on Back so front & back register after side-flip!
                                var mirrorCol = cols - 1 - c;
                                bGrid[r][mirrorCol] = { item: rec.back, kindId: rec.kindId };
                            }
                        }
                    }
                }

                flats.push({ sheetNum: sh + 1, isBack: false, grid: fGrid });
                if (isDuplex) {
                    flats.push({ sheetNum: sh + 1, isBack: true, grid: bGrid });
                }
            }
        }

        return {
            cols: cols,
            rows: rows,
            perSheet: perSheet,
            isDuplex: isDuplex,
            totalRecords: records.length,
            physicalSheets: numPhysSheets,
            flats: flats,
            oddParityWarning: oddParityWarning
        };
    }

    // ------------------------------------------------------------------------
    // 6. CUSTOM SCRIPTUI VECTOR DRAWING HELPERS (PILLS, BADGES, PREVIEW)
    // ------------------------------------------------------------------------
    var PREVIEW_PALETTE = [
        [0.85, 0.92, 1.00, 0.92],
        [0.84, 0.96, 0.88, 0.92],
        [1.00, 0.92, 0.81, 0.92],
        [0.93, 0.87, 1.00, 0.92],
        [1.00, 0.86, 0.89, 0.92],
        [0.82, 0.95, 0.95, 0.92],
        [0.98, 0.96, 0.81, 0.92],
        [0.88, 0.96, 0.83, 0.92]
    ];

    function detectIsDarkUI() {
        try {
            if (typeof app !== "undefined" && app.properties && app.properties.kuiBrightnessLevel !== undefined) {
                var kui = String(app.properties.kuiBrightnessLevel).toLowerCase();
                if (kui.indexOf("light") !== -1) return false;
                if (kui.indexOf("dark") !== -1) return true;
            }
        } catch (e1) {}
        try {
            if (typeof app !== "undefined" && app.generalPreferences && app.generalPreferences.uiBrightnessPreference !== undefined) {
                var pref = app.generalPreferences.uiBrightnessPreference;
                var pStr = String(pref).toLowerCase();
                if (pStr.indexOf("light") !== -1) return false;
                if (pStr.indexOf("dark") !== -1) return true;
            }
        } catch (e2) {}
        return true;
    }

    function drawChamferedPillPath(g, x, y, w, h, r) {
        var cr = Math.min(r, h / 2.0, w / 2.0);
        var c2 = cr * 0.45;
        g.newPath();
        g.moveTo(x + cr, y);
        g.lineTo(x + w - cr, y);
        g.lineTo(x + w - c2, y + c2);
        g.lineTo(x + w, y + cr);
        g.lineTo(x + w, y + h - cr);
        g.lineTo(x + w - c2, y + h - c2);
        g.lineTo(x + w - cr, y + h);
        g.lineTo(x + cr, y + h);
        g.lineTo(x + c2, y + h - c2);
        g.lineTo(x, y + h - cr);
        g.lineTo(x, y + cr);
        g.lineTo(x + c2, y + c2);
        g.closePath();
    }

    function openURL(url) {
        try {
            var tf = new File(Folder.temp + "/pdf_impose_redirect.html");
            tf.encoding = "UTF-8";
            tf.open("w");
            tf.write('<html><head><title>Redirecting...</title><script>window.location.replace("' + url + '");</script></head><body></body></html>');
            tf.close();
            tf.execute();
        } catch (e) {}
    }

    function makeAnimatedBadgeLink(parent, baseLabel, themeKey, getUrlFn) {
        var darkUI = detectIsDarkUI();
        var palettes = {
            "gh": {
                fillRest: darkUI ? [0.16, 0.78, 0.48, 0.15] : [0.08, 0.62, 0.36, 0.13],
                fillHover: darkUI ? [0.20, 0.86, 0.54, 0.29] : [0.08, 0.62, 0.36, 0.25],
                borderRest: darkUI ? [0.22, 0.82, 0.52, 0.50] : [0.08, 0.58, 0.32, 0.52],
                borderHover: [0.38, 0.96, 0.66, 0.98],
                textRest: darkUI ? [0.52, 0.94, 0.70, 1.0] : [0.04, 0.46, 0.24, 1.0],
                textHover: darkUI ? [0.80, 1.00, 0.88, 1.0] : [0.02, 0.34, 0.16, 1.0],
                dot: [0.26, 0.88, 0.56, 1.0],
                sheen: darkUI ? [0.62, 0.98, 0.78, 0.22] : [0.88, 1.00, 0.92, 0.45]
            },
            "ai": {
                fillRest: darkUI ? [1.00, 0.58, 0.08, 0.16] : [1.00, 0.60, 0.10, 0.15],
                fillHover: darkUI ? [1.00, 0.62, 0.12, 0.30] : [1.00, 0.60, 0.08, 0.28],
                borderRest: darkUI ? [1.00, 0.62, 0.16, 0.52] : [0.88, 0.44, 0.02, 0.55],
                borderHover: [1.00, 0.74, 0.24, 0.98],
                textRest: darkUI ? [1.00, 0.76, 0.32, 1.0] : [0.76, 0.34, 0.00, 1.0],
                textHover: darkUI ? [1.00, 0.90, 0.58, 1.0] : [0.58, 0.22, 0.00, 1.0],
                dot: [1.00, 0.62, 0.12, 1.0],
                sheen: darkUI ? [1.00, 0.88, 0.55, 0.22] : [1.00, 0.95, 0.80, 0.45]
            },
            "id": {
                fillRest: darkUI ? [0.96, 0.22, 0.48, 0.16] : [0.92, 0.18, 0.44, 0.13],
                fillHover: darkUI ? [0.98, 0.26, 0.52, 0.30] : [0.92, 0.18, 0.44, 0.25],
                borderRest: darkUI ? [0.96, 0.30, 0.55, 0.52] : [0.82, 0.14, 0.38, 0.55],
                borderHover: [1.00, 0.46, 0.68, 0.98],
                textRest: darkUI ? [1.00, 0.54, 0.72, 1.0] : [0.74, 0.08, 0.32, 1.0],
                textHover: darkUI ? [1.00, 0.76, 0.86, 1.0] : [0.56, 0.04, 0.24, 1.0],
                dot: [0.98, 0.28, 0.54, 1.0],
                sheen: darkUI ? [1.00, 0.68, 0.82, 0.22] : [1.00, 0.90, 0.95, 0.45]
            },
            "tools": {
                fillRest: darkUI ? [0.14, 0.62, 0.98, 0.14] : [0.08, 0.50, 0.88, 0.12],
                fillHover: darkUI ? [0.18, 0.68, 1.00, 0.28] : [0.08, 0.50, 0.88, 0.24],
                borderRest: darkUI ? [0.22, 0.68, 1.00, 0.48] : [0.08, 0.48, 0.84, 0.50],
                borderHover: [0.38, 0.82, 1.00, 0.98],
                textRest: darkUI ? [0.46, 0.82, 1.00, 1.0] : [0.04, 0.38, 0.72, 1.0],
                textHover: darkUI ? [0.76, 0.93, 1.00, 1.0] : [0.02, 0.26, 0.56, 1.0],
                dot: [0.22, 0.74, 1.00, 1.0],
                sheen: darkUI ? [0.65, 0.90, 1.00, 0.22] : [0.88, 0.97, 1.00, 0.45]
            }
        };
        var pal = palettes[themeKey] || palettes["tools"];
        var badgeW = Math.max(106, Math.round(baseLabel.length * 6.8 + 34));
        var badgeH = 22;
        var link = parent.add("button", undefined, baseLabel);
        link.preferredSize = [badgeW, badgeH];
        link.minimumSize = [badgeW, badgeH];
        link.maximumSize = [badgeW, badgeH];

        var st = { hover: false, pressed: false, shimmerX: 0.35, tick: 0 };
        function invalidateBadge() {
            try {
                if (typeof link.notify === "function") {
                    link.notify("onDraw");
                    return;
                }
            } catch (eN) {}
            st.tick = (st.tick + 1) % 2;
            try { link.text = baseLabel + (st.tick === 1 ? " " : ""); } catch (e) {}
        }

        link.onDraw = function () {
            try {
                var g = this.graphics;
                var w = (this.size && this.size[0] > 10) ? this.size[0] : badgeW;
                var h = (this.size && this.size[1] > 8) ? this.size[1] : badgeH;
                var py = st.pressed ? 1 : 0;

                drawChamferedPillPath(g, 1, 1 + py, w - 2, h - 2, 5);
                g.fillPath(g.newBrush(g.BrushType.SOLID_COLOR, st.hover ? pal.fillHover : pal.fillRest));

                if (st.hover) {
                    var shW = Math.max(24, w * 0.32);
                    var shX = Math.max(3, Math.min(w - shW - 3, st.shimmerX * w - shW / 2));
                    g.newPath();
                    g.rectPath(shX, 2 + py, shW, h - 4);
                    g.fillPath(g.newBrush(g.BrushType.SOLID_COLOR, pal.sheen));
                }

                drawChamferedPillPath(g, 1, 1 + py, w - 2, h - 2, 5);
                g.strokePath(g.newPen(g.PenType.SOLID_COLOR, st.hover ? pal.borderHover : pal.borderRest, st.hover ? 1.5 : 1.0));

                if (st.hover) {
                    g.newPath();
                    g.moveTo(10, h - 2.2 + py);
                    g.lineTo(w - 10, h - 2.2 + py);
                    g.strokePath(g.newPen(g.PenType.SOLID_COLOR, pal.borderHover, 1.6));
                }

                var dotR = st.hover ? 3.0 : 2.3;
                g.newPath();
                g.ellipsePath(10 - dotR, h / 2.0 + py - dotR, dotR * 2, dotR * 2);
                g.fillPath(g.newBrush(g.BrushType.SOLID_COLOR, pal.dot));

                var textPen = g.newPen(g.PenType.SOLID_COLOR, st.hover ? pal.textHover : pal.textRest, 1);
                var tDim = g.measureString ? g.measureString(baseLabel, g.font) : { width: baseLabel.length * 6.5, height: 12 };
                g.drawString(baseLabel, textPen, 18, Math.max(1, (h - tDim.height) / 2.0 - 0.5) + py, g.font);

                var liftX = st.hover ? 1.6 : 0;
                var liftY = st.hover ? -1.6 : 0;
                var ax = w - 13 + liftX;
                var ay = h / 2.0 + 2.5 + py + liftY;
                var arrPen = g.newPen(g.PenType.SOLID_COLOR, st.hover ? pal.textHover : pal.textRest, 1.35);
                g.newPath();
                g.moveTo(ax - 3.5, ay + 1.5);
                g.lineTo(ax + 2.5, ay - 4.5);
                g.moveTo(ax - 1.5, ay - 4.5);
                g.lineTo(ax + 2.5, ay - 4.5);
                g.lineTo(ax + 2.5, ay - 0.5);
                g.strokePath(arrPen);
            } catch (eD) {}
        };

        link.addEventListener("mouseover", function (ev) {
            st.hover = true;
            st.shimmerX = (ev && ev.clientX !== undefined) ? Math.max(0, Math.min(1, ev.clientX / badgeW)) : 0.3;
            invalidateBadge();
        });
        link.addEventListener("mousemove", function (ev) {
            st.hover = true;
            st.shimmerX = (ev && ev.clientX !== undefined) ? Math.max(0.05, Math.min(0.95, ev.clientX / badgeW)) : ((st.shimmerX + 0.14) % 1.0);
            invalidateBadge();
        });
        link.addEventListener("mouseout", function () { st.hover = false; st.pressed = false; invalidateBadge(); });
        link.addEventListener("mousedown", function () { st.pressed = true; invalidateBadge(); });
        link.addEventListener("mouseup", function () { st.pressed = false; invalidateBadge(); });
        link.onClick = function () {
            var u = (typeof getUrlFn === "function") ? getUrlFn() : getUrlFn;
            openURL(u);
        };
        return link;
    }

    function makeColoredStatusStrip(parent, widthPx, heightPx, defaultKind) {
        var darkUI = detectIsDarkUI();
        var ctrl = parent.add("statictext", undefined, "");
        ctrl.preferredSize = [widthPx, heightPx];
        ctrl.minimumSize = [Math.min(widthPx, 240), heightPx];
        ctrl.maximumSize = [2000, heightPx];
        ctrl.alignment = ["fill", "top"];
        var state = { text: "", kind: defaultKind || "info", tick: 0 };

        ctrl.getKind = function () {
            return state.kind;
        };

        ctrl.setStatus = function (txt, kind) {
            var nextT = String(txt || "");
            var nextK = kind || "info";
            if (state.text === nextT && state.kind === nextK) return;
            state.text = nextT;
            state.kind = nextK;
            state.tick = (state.tick + 1) % 2;
            try { ctrl.text = nextT + (state.tick === 1 ? " " : ""); } catch (eS) {}
        };

        ctrl.onDraw = function () {
            try {
                var g = this.graphics;
                var w = (this.size && this.size[0] > 20) ? this.size[0] : widthPx;
                var h = (this.size && this.size[1] > 8) ? this.size[1] : heightPx;
                var bg = null, brd = null;
                var fg = darkUI ? [0.80, 0.84, 0.88, 1] : [0.22, 0.25, 0.30, 1];

                if (state.kind === "ok") {
                    bg = darkUI ? [0.08, 0.55, 0.24, 0.16] : [0.10, 0.65, 0.28, 0.12];
                    brd = darkUI ? [0.18, 0.76, 0.36, 0.42] : [0.12, 0.62, 0.26, 0.40];
                    fg = darkUI ? [0.42, 0.94, 0.56, 1] : [0.06, 0.48, 0.18, 1];
                } else if (state.kind === "warn") {
                    bg = darkUI ? [0.88, 0.56, 0.08, 0.18] : [0.92, 0.58, 0.08, 0.13];
                    brd = darkUI ? [0.98, 0.68, 0.18, 0.52] : [0.84, 0.50, 0.06, 0.48];
                    fg = darkUI ? [1.00, 0.78, 0.34, 1] : [0.68, 0.36, 0.00, 1];
                } else if (state.kind === "error") {
                    bg = darkUI ? [0.88, 0.16, 0.16, 0.22] : [0.92, 0.16, 0.16, 0.14];
                    brd = darkUI ? [0.98, 0.32, 0.32, 0.65] : [0.85, 0.15, 0.15, 0.55];
                    fg = darkUI ? [1.00, 0.52, 0.52, 1] : [0.76, 0.08, 0.08, 1];
                } else if (state.kind === "summary") {
                    bg = darkUI ? [0.12, 0.48, 0.88, 0.16] : [0.10, 0.45, 0.85, 0.11];
                    brd = darkUI ? [0.24, 0.64, 0.98, 0.42] : [0.12, 0.48, 0.86, 0.38];
                    fg = darkUI ? [0.54, 0.84, 1.00, 1] : [0.05, 0.34, 0.68, 1];
                }

                if (bg) {
                    drawChamferedPillPath(g, 0.5, 0.5, w - 1, h - 1, 4);
                    g.fillPath(g.newBrush(g.BrushType.SOLID_COLOR, bg));
                }
                if (brd) {
                    drawChamferedPillPath(g, 0.5, 0.5, w - 1, h - 1, 4);
                    g.strokePath(g.newPen(g.PenType.SOLID_COLOR, brd, 1.0));
                }
                if (state.text) {
                    var pen = g.newPen(g.PenType.SOLID_COLOR, fg, 1);
                    var dim = g.measureString ? g.measureString(state.text, g.font) : { width: state.text.length * 6.5, height: 12 };
                    g.drawString(state.text, pen, 8, Math.max(0, (h - dim.height) / 2.0 - 0.5), g.font);
                }
            } catch (eDS) {}
        };
        return ctrl;
    }

    // Vector Bezier Digit Renderer for Crisp Live Preview Numbers at Any Scale
    function bezierTo(g, X, Y, x0, y0, cx1, cy1, cx2, cy2, x3, y3) {
        var steps = 7;
        for (var i = 1; i <= steps; i++) {
            var t = i / steps, u = 1 - t;
            var px = u * u * u * x0 + 3 * u * u * t * cx1 + 3 * u * t * t * cx2 + t * t * t * x3;
            var py = u * u * u * y0 + 3 * u * u * t * cy1 + 3 * u * t * t * cy2 + t * t * t * y3;
            g.lineTo(X(px), Y(py));
        }
    }

    function drawVectorDigit(g, digit, x, y, scale, digitW, pen) {
        var sx = digitW / 100.0, sy = scale;
        function X(v) { return x + v * sx; }
        function Y(v) { return y + v * sy; }
        g.newPath();
        switch (digit) {
            case "0":
                g.moveTo(X(50), Y(5));
                bezierTo(g, X, Y, 50, 5, 20, 5, 5, 30, 5, 80);
                bezierTo(g, X, Y, 5, 80, 5, 130, 20, 155, 50, 155);
                bezierTo(g, X, Y, 50, 155, 80, 155, 95, 130, 95, 80);
                bezierTo(g, X, Y, 95, 80, 95, 30, 80, 5, 50, 5);
                break;
            case "1":
                g.moveTo(X(25), Y(35)); g.lineTo(X(50), Y(5)); g.lineTo(X(50), Y(155));
                g.moveTo(X(25), Y(155)); g.lineTo(X(75), Y(155));
                break;
            case "2":
                g.moveTo(X(10), Y(35));
                bezierTo(g, X, Y, 10, 35, 15, 15, 30, 5, 50, 5);
                bezierTo(g, X, Y, 50, 5, 80, 5, 95, 25, 95, 50);
                bezierTo(g, X, Y, 95, 50, 95, 75, 80, 90, 60, 110);
                g.lineTo(X(10), Y(155)); g.lineTo(X(95), Y(155));
                break;
            case "3":
                g.moveTo(X(10), Y(15));
                bezierTo(g, X, Y, 10, 15, 25, 5, 45, 5, 60, 5);
                bezierTo(g, X, Y, 60, 5, 90, 5, 95, 25, 95, 45);
                bezierTo(g, X, Y, 95, 45, 95, 65, 80, 78, 60, 80);
                bezierTo(g, X, Y, 60, 80, 80, 82, 95, 95, 95, 120);
                bezierTo(g, X, Y, 95, 120, 95, 145, 80, 155, 50, 155);
                bezierTo(g, X, Y, 50, 155, 30, 155, 15, 150, 5, 140);
                break;
            case "4":
                g.moveTo(X(70), Y(5)); g.lineTo(X(10), Y(100)); g.lineTo(X(95), Y(100));
                g.moveTo(X(70), Y(5)); g.lineTo(X(70), Y(155));
                break;
            case "5":
                g.moveTo(X(90), Y(5)); g.lineTo(X(20), Y(5)); g.lineTo(X(10), Y(75));
                bezierTo(g, X, Y, 10, 75, 25, 65, 40, 60, 55, 60);
                bezierTo(g, X, Y, 55, 60, 85, 60, 95, 80, 95, 110);
                bezierTo(g, X, Y, 95, 110, 95, 140, 75, 155, 50, 155);
                bezierTo(g, X, Y, 50, 155, 30, 155, 15, 150, 5, 140);
                break;
            case "6":
                g.moveTo(X(80), Y(10));
                bezierTo(g, X, Y, 80, 10, 60, 5, 35, 15, 20, 40);
                bezierTo(g, X, Y, 20, 40, 5, 65, 5, 105, 20, 130);
                bezierTo(g, X, Y, 20, 130, 35, 155, 65, 160, 85, 145);
                bezierTo(g, X, Y, 85, 145, 100, 130, 100, 100, 85, 85);
                bezierTo(g, X, Y, 85, 85, 70, 70, 45, 70, 25, 85);
                break;
            case "7":
                g.moveTo(X(5), Y(5)); g.lineTo(X(95), Y(5)); g.lineTo(X(40), Y(155));
                break;
            case "8":
                g.moveTo(X(50), Y(5));
                bezierTo(g, X, Y, 50, 5, 20, 5, 8, 20, 8, 42);
                bezierTo(g, X, Y, 8, 42, 8, 62, 22, 75, 50, 80);
                bezierTo(g, X, Y, 50, 80, 78, 75, 92, 62, 92, 42);
                bezierTo(g, X, Y, 92, 42, 92, 20, 80, 5, 50, 5);
                g.moveTo(X(50), Y(80));
                bezierTo(g, X, Y, 50, 80, 20, 85, 8, 100, 8, 122);
                bezierTo(g, X, Y, 8, 122, 8, 145, 22, 155, 50, 155);
                bezierTo(g, X, Y, 50, 155, 78, 155, 92, 145, 92, 122);
                bezierTo(g, X, Y, 92, 122, 92, 100, 80, 85, 50, 80);
                break;
            case "9":
                g.moveTo(X(20), Y(150));
                bezierTo(g, X, Y, 20, 150, 40, 155, 65, 145, 80, 120);
                bezierTo(g, X, Y, 80, 120, 95, 95, 95, 55, 80, 30);
                bezierTo(g, X, Y, 80, 30, 65, 5, 35, 0, 15, 15);
                bezierTo(g, X, Y, 15, 15, 0, 30, 0, 60, 15, 75);
                bezierTo(g, X, Y, 15, 75, 30, 90, 55, 90, 75, 75);
                break;
            default:
                g.moveTo(X(18), Y(80)); g.lineTo(X(82), Y(80));
                break;
        }
        g.strokePath(pen);
    }

    function drawBoxVectorNumber(g, strVal, boxX, boxY, boxW, boxH, colorRgba) {
        var str = String(strVal);
        if (boxW < 5 || boxH < 5) return;
        var dWR = 0.62, gapR = 0.14;
        var totalR = str.length * dWR + Math.max(0, str.length - 1) * gapR;
        var numH = Math.min(boxH * 0.72, (boxW * 0.84) / Math.max(0.5, totalR));
        numH = Math.max(5.0, Math.min(64.0, numH));
        var dW = numH * dWR, gap = numH * gapR;
        var totW = str.length * dW + Math.max(0, str.length - 1) * gap;
        var sx = boxX + (boxW - totW) / 2.0;
        var sy = boxY + (boxH - numH) / 2.0;
        var pen = g.newPen(g.PenType.SOLID_COLOR, colorRgba || [0.08, 0.09, 0.12, 0.94], Math.max(1.0, Math.min(4.2, numH * 0.095)));
        for (var i = 0; i < str.length; i++) {
            drawVectorDigit(g, str.charAt(i), sx, sy, numH / 160.0, dW, pen);
            sx += dW + gap;
        }
    }

    function drawVectorLetterA(g, boxX, boxY, boxW, boxH, angleOrFlip, colorRgba) {
        var sz = Math.min(boxW, boxH);
        if (sz < 6) return;
        var cx = boxX + boxW / 2.0;
        var cy = boxY + boxH / 2.0;
        var deg = 0;
        if (typeof angleOrFlip === "boolean") {
            deg = angleOrFlip ? 180 : 0;
        } else if (typeof angleOrFlip === "number") {
            deg = angleOrFlip;
        }
        var rad = (deg * Math.PI) / 180.0;
        var cosA = Math.cos(rad);
        var sinA = Math.sin(rad);
        function P(nx, ny) {
            return [
                cx + (nx * cosA - ny * sinA) * sz,
                cy + (nx * sinA + ny * cosA) * sz
            ];
        }
        var pen = g.newPen(g.PenType.SOLID_COLOR, colorRgba || [0.26, 0.34, 0.48, 0.88], Math.max(1.0, Math.min(3.5, sz * 0.09)));
        var p1 = P(-0.34, 0.38), p2 = P(0, -0.40), p3 = P(0.34, 0.38);
        var b1 = P(-0.19, 0.11), b2 = P(0.19, 0.11);
        g.newPath();
        g.moveTo(p1[0], p1[1]);
        g.lineTo(p2[0], p2[1]);
        g.lineTo(p3[0], p3[1]);
        g.strokePath(pen);
        g.newPath();
        g.moveTo(b1[0], b1[1]);
        g.lineTo(b2[0], b2[1]);
        g.strokePath(pen);
    }

    function drawVectorAutoRotateBadge(g, cellX, cellY, cellW, cellH, isCW) {
        var r = Math.max(2.6, Math.min(5.5, Math.min(cellW, cellH) * 0.11));
        if (cellW < 18 || cellH < 18) return;
        var cx = cellX + cellW - r - 3.5;
        var cy = cellY + r + 3.5;
        var pen = g.newPen(g.PenType.SOLID_COLOR, [0.06, 0.48, 0.44, 0.92], 1.25);
        g.newPath();
        if (isCW) {
            g.moveTo(cx - r * 0.85, cy + r * 0.3);
            g.lineTo(cx - r * 0.55, cy - r * 0.7);
            g.lineTo(cx + r * 0.55, cy - r * 0.7);
            g.lineTo(cx + r * 0.85, cy + r * 0.25);
            g.moveTo(cx + r * 0.35, cy - r * 0.1);
            g.lineTo(cx + r * 0.85, cy + r * 0.32);
            g.lineTo(cx + r * 1.15, cy - r * 0.18);
        } else {
            g.moveTo(cx + r * 0.85, cy + r * 0.3);
            g.lineTo(cx + r * 0.55, cy - r * 0.7);
            g.lineTo(cx - r * 0.55, cy - r * 0.7);
            g.lineTo(cx - r * 0.85, cy + r * 0.25);
            g.moveTo(cx - r * 0.35, cy - r * 0.1);
            g.lineTo(cx - r * 0.85, cy + r * 0.32);
            g.lineTo(cx - r * 1.15, cy - r * 0.18);
        }
        g.strokePath(pen);
    }

    // ------------------------------------------------------------------------
    // 7. INDESIGN DOCUMENT IMPOSITION EXECUTION ENGINE
    // ------------------------------------------------------------------------
    function applyNoStrokeNoFill(frame, doc) {
        if (!frame) return;
        try { frame.strokeWeight = 0; } catch (e) {}
        try {
            var noneSw = doc.swatches.item("None");
            if (noneSw && noneSw.isValid) {
                frame.strokeColor = noneSw;
                frame.fillColor = noneSw;
            }
        } catch (e2) {}
    }

    function rotate180Center(obj) {
        try {
            var mat = app.transformationMatrices.add({ counterclockwiseRotationAngle: 180 });
            obj.transform(CoordinateSpaces.PASTEBOARD_COORDINATES, AnchorPoint.CENTER_ANCHOR, mat);
        } catch (e) {
            try { obj.rotationAngle = 180; } catch (e2) {}
        }
    }

    function rotateItemsAroundSheetCenter(targetPage, itemsList, sheetW, sheetH, layerObj) {
        if (!itemsList || itemsList.length === 0) return;
        var valid = [];
        var seen = {};
        for (var i = 0; i < itemsList.length; i++) {
            var it = itemsList[i];
            if (it && it.isValid && !seen[it.id]) {
                seen[it.id] = true;
                valid.push(it);
            }
        }
        if (valid.length === 0) return;

        var symRect = null;
        try {
            // Exact sheet-centered symmetric bounding box (fits comfortably inside 20 mm pasteboard!)
            var padSym = (sheetW < 30 && sheetH < 30) ? 0.5 : 14;
            symRect = layerObj ? targetPage.rectangles.add(layerObj) : targetPage.rectangles.add();
            symRect.geometricBounds = [-padSym, -padSym, sheetH + padSym, sheetW + padSym];
            applyNoStrokeNoFill(symRect, targetPage.parent.parent);
            valid.push(symRect);

            var grp = targetPage.groups.add(valid);
            rotate180Center(grp);
            grp.ungroup();
        } catch (eRot) {
        } finally {
            try { if (symRect && symRect.isValid) symRect.remove(); } catch (eRem) {}
        }
    }

    function placeGraphicCardOnPage(page, layer, doc, itemObj, x, y, w, h, p) {
        var useInset = (p.fitIdx === 2) && (p.inset > 0) && (w > p.inset * 2) && (h > p.inset * 2);
        var initBounds = useInset ?
            [y + p.inset, x + p.inset, y + h - p.inset, x + w - p.inset] :
            [y, x, y + h, x + w];

        var rect = page.rectangles.add(layer);
        rect.geometricBounds = initBounds;
        try { rect.frameFittingOptions.autoFit = false; } catch (eAF) {}
        applyNoStrokeNoFill(rect, doc);

        var placed = null;
        try {
            placed = safePlaceGraphic(rect, itemObj.file, itemObj.pageNum);
        } catch (ePlaceFatal) {
            try { if (rect && rect.isValid) rect.remove(); } catch (eRm) {}
            throw ePlaceFatal;
        }
        if (!placed && rect.allGraphics && rect.allGraphics.length > 0) {
            placed = rect.allGraphics[0];
        }
        if (!placed && rect.pdfs && rect.pdfs.length > 0) {
            placed = rect.pdfs[0];
        }

        if (placed && p.autoRotate !== "off") {
            var b = placed.geometricBounds;
            var itemW = Math.abs(b[3] - b[1]);
            var itemH = Math.abs(b[2] - b[0]);
            if (Math.abs(w - h) > 0.5 && Math.abs(itemW - itemH) > 0.5 && (w > h) !== (itemW > itemH)) {
                // Relative matrix transform around CENTER_ANCHOR preserves camera EXIF orientation cleanly!
                var deltaDeg = (p.autoRotate === "cw") ? -90 : 90;
                try {
                    var rotMat = app.transformationMatrices.add({ counterclockwiseRotationAngle: deltaDeg });
                    placed.transform(CoordinateSpaces.PASTEBOARD_COORDINATES, AnchorPoint.CENTER_ANCHOR, rotMat);
                } catch (eRot90) {
                    try { placed.rotationAngle = (placed.rotationAngle || 0) + deltaDeg; } catch (eR2) {}
                }
            }
        }

        if (useInset) {
            try { rect.fit(FitOptions.PROPORTIONALLY); } catch (e1) {}
            try { rect.fit(FitOptions.CENTER_CONTENT); } catch (e2) {}
            rect.geometricBounds = [y, x, y + h, x + w];
        } else if (p.fitIdx === 0) {
            // Fill Proportionally (ideal for raster images & full-bleed cards)
            try { rect.fit(FitOptions.FILL_PROPORTIONALLY); } catch (e3) {
                try { rect.fit(FitOptions.PROPORTIONALLY); } catch (e3b) {}
            }
            try { rect.fit(FitOptions.CENTER_CONTENT); } catch (e4) {}
        } else if (p.fitIdx === 1) {
            // Fit Entirely Proportionally
            try { rect.fit(FitOptions.PROPORTIONALLY); } catch (e5) {}
            try { rect.fit(FitOptions.CENTER_CONTENT); } catch (e6) {}
        } else {
            // 100% Original Scale, Centered
            try { rect.fit(FitOptions.CENTER_CONTENT); } catch (e7) {}
        }

        return rect;
    }

    function drawMarksAndSlugOnFlat(page, marksLayer, regColor, xStart, yStart, p, cols, rows, flatIdx, totalFlats, isBack) {
        var created = [];
        var w = p.cardW, h = p.cardH;
        var gapX = p.gapX, gapY = p.gapY;
        var bleed = p.bleed, offset = p.offset, len = p.markLen;
        var strokePt = (p.markWeight > 0) ? (p.markWeight + "pt") : "0.25pt";
        var gridW = cols * w + (cols - 1) * gapX;
        var gridH = rows * h + (rows - 1) * gapY;
        var xEnd = xStart + gridW;
        var yEnd = yStart + gridH;

        function addLine(x1, y1, x2, y2) {
            if (Math.abs(x2 - x1) < 0.0005 && Math.abs(y2 - y1) < 0.0005) return;
            var l = page.graphicLines.add(marksLayer);
            l.paths[0].pathPoints[0].anchor = [x1, y1];
            l.paths[0].pathPoints[1].anchor = [x2, y2];
            l.strokeWeight = strokePt;
            if (regColor) l.strokeColor = regColor;
            created.push(l);
        }

        if (p.drawMarks && len > 0) {
            // 1. External Vertical Marks (Top & Bottom)
            for (var c = 0; c < cols; c++) {
                var cellLeft = xStart + c * (w + gapX);
                var trimLeft = cellLeft + bleed;
                var trimRight = cellLeft + w - bleed;

                addLine(trimLeft, yStart - offset, trimLeft, yStart - offset - len);
                addLine(trimLeft, yEnd + offset, trimLeft, yEnd + offset + len);

                if (Math.abs(trimRight - trimLeft) > 0.01) {
                    addLine(trimRight, yStart - offset, trimRight, yStart - offset - len);
                    addLine(trimRight, yEnd + offset, trimRight, yEnd + offset + len);
                }
            }

            // 2. External Horizontal Marks (Left & Right)
            for (var r = 0; r < rows; r++) {
                var cellTop = yStart + r * (h + gapY);
                var trimTop = cellTop + bleed;
                var trimBottom = cellTop + h - bleed;

                addLine(xStart - offset, trimTop, xStart - offset - len, trimTop);
                addLine(xEnd + offset, trimTop, xEnd + offset + len, trimTop);

                if (Math.abs(trimBottom - trimTop) > 0.01) {
                    addLine(xStart - offset, trimBottom, xStart - offset - len, trimBottom);
                    addLine(xEnd + offset, trimBottom, xEnd + offset + len, trimBottom);
                }
            }

            // 3. Internal Horizontal Ticks inside Column Gaps
            if (gapX > 0 && cols > 1) {
                var availGapX = (gapX - offset * 2) / 2.0;
                var gapLenX = Math.min(len, Math.max(0, availGapX));
                if (gapLenX > 0.08) {
                    for (var cg = 0; cg < cols - 1; cg++) {
                        var gLeft = xStart + cg * (w + gapX) + w;
                        var gRight = gLeft + gapX;
                        for (var rg = 0; rg < rows; rg++) {
                            var cT = yStart + rg * (h + gapY);
                            var tT = cT + bleed;
                            var tB = cT + h - bleed;
                            addLine(gLeft + offset, tT, gLeft + offset + gapLenX, tT);
                            addLine(gRight - offset, tT, gRight - offset - gapLenX, tT);
                            if (Math.abs(tB - tT) > 0.01) {
                                addLine(gLeft + offset, tB, gLeft + offset + gapLenX, tB);
                                addLine(gRight - offset, tB, gRight - offset - gapLenX, tB);
                            }
                        }
                    }
                }
            }

            // 4. Internal Vertical Ticks inside Row Gaps
            if (gapY > 0 && rows > 1) {
                var availGapY = (gapY - offset * 2) / 2.0;
                var gapLenY = Math.min(len, Math.max(0, availGapY));
                if (gapLenY > 0.08) {
                    for (var rg2 = 0; rg2 < rows - 1; rg2++) {
                        var gTop = yStart + rg2 * (h + gapY) + h;
                        var gBot = gTop + gapY;
                        for (var cg2 = 0; cg2 < cols; cg2++) {
                            var cL = xStart + cg2 * (w + gapX);
                            var tL = cL + bleed;
                            var tR = cL + w - bleed;
                            addLine(tL, gTop + offset, tL, gTop + offset + gapLenY);
                            addLine(tL, gBot - offset, tL, gBot - offset - gapLenY);
                            if (Math.abs(tR - tL) > 0.01) {
                                addLine(tR, gTop + offset, tR, gTop + offset + gapLenY);
                                addLine(tR, gBot - offset, tR, gBot - offset - gapLenY);
                            }
                        }
                    }
                }
            }
        }

        if (p.drawSlug) {
            try {
                var uFactor = p.useInches ? (1.0 / 25.4) : 1.0;
                var slugH = 3.2 * uFactor;
                var slugW = Math.min(gridW, 180 * uFactor);
                var slugTop = yStart - (p.drawMarks ? (offset + len) : 0) - slugH - (0.5 * uFactor);
                if (slugTop < 0.5 * uFactor) slugTop = 0.5 * uFactor;
                var slugLeft = xStart + bleed;

                var schemeNames = ["Sequential", "Step&Repeat", "Cut&Stack"];
                var sideTag = isBack ? "Back" : "Front";
                var now = new Date();
                var pad2 = function (n) { return (n < 10 ? "0" : "") + n; };
                var dtStr = now.getFullYear() + "-" + pad2(now.getMonth() + 1) + "-" + pad2(now.getDate()) + " " + pad2(now.getHours()) + ":" + pad2(now.getMinutes());
                var gridDesc = p.slugExtra ? p.slugExtra : (cols + "x" + rows + " (" + (schemeNames[p.schemeIdx] || "N-Up") + ")");
                var slugStr = (p.sourceLabel || "Imposition") + "  |  Flat " + (flatIdx + 1) + "/" + totalFlats + " (" + sideTag + ")  |  " +
                    gridDesc + "  |  " + dtStr;

                var tf = page.textFrames.add(marksLayer);
                tf.geometricBounds = [slugTop, slugLeft, slugTop + slugH, slugLeft + Math.max(30 * uFactor, slugW)];
                tf.contents = slugStr;
                var para = tf.parentStory.paragraphs.item(0);
                para.pointSize = 6.5;
                if (regColor) {
                    try { para.fillColor = regColor; } catch (eRC) {}
                }
                try { para.appliedFont = app.fonts.item("Arial"); } catch (eF) {}
                created.push(tf);
            } catch (eSlug) {}
        }

        return created;
    }

    // Guillotine-safe crop marks & info slug for mixed-size 2-stage guillotine flats (zero lines ever cross any photo!)
    function drawGuillotineMixedMarksAndSlug(page, marksLayer, regColor, xStart, yStart, flat, p, flatIdx, totalFlats) {
        var created = [];
        var bleed = p.bleed, offset = p.offset, len = p.markLen;
        var strokePt = (p.markWeight > 0) ? (p.markWeight + "pt") : "0.25pt";
        var blockW = flat.blockW || 0, blockH = flat.blockH || 0;
        var xEnd = xStart + blockW, yEnd = yStart + blockH;
        var pls = flat.placements || [];
        var seenLines = {};

        function overlapsAnyCell(x1, y1, x2, y2) {
            var minX = Math.min(x1, x2), maxX = Math.max(x1, x2);
            var minY = Math.min(y1, y2), maxY = Math.max(y1, y2);
            for (var i = 0; i < pls.length; i++) {
                var c = pls[i];
                var cx1 = xStart + c.x + 0.05, cy1 = yStart + c.y + 0.05;
                var cx2 = xStart + c.x + c.w - 0.05, cy2 = yStart + c.y + c.h - 0.05;
                if (maxX > cx1 && minX < cx2 && maxY > cy1 && minY < cy2) return true;
            }
            return false;
        }

        function addSafeLine(x1, y1, x2, y2) {
            if (Math.abs(x2 - x1) < 0.0005 && Math.abs(y2 - y1) < 0.0005) return;
            if (overlapsAnyCell(x1, y1, x2, y2)) return;
            var key = Math.round(x1 * 100) + "," + Math.round(y1 * 100) + "," + Math.round(x2 * 100) + "," + Math.round(y2 * 100);
            if (seenLines[key]) return;
            seenLines[key] = true;
            var l = page.graphicLines.add(marksLayer);
            l.paths[0].pathPoints[0].anchor = [x1, y1];
            l.paths[0].pathPoints[1].anchor = [x2, y2];
            l.strokeWeight = strokePt;
            if (regColor) l.strokeColor = regColor;
            created.push(l);
        }

        if (p.drawMarks && len > 0) {
            // 1. Primary Stage-1 Guillotine Through-Cut Marks along the outer block perimeter
            var strips = flat.strips || [];
            for (var si = 0; si < strips.length; si++) {
                var st = strips[si];
                if (flat.primaryAxis === "H") {
                    var stTop = yStart + st.pos + bleed;
                    var stBot = yStart + st.pos + st.size - bleed;
                    addSafeLine(xStart - offset, stTop, xStart - offset - len, stTop);
                    addSafeLine(xEnd + offset, stTop, xEnd + offset + len, stTop);
                    if (Math.abs(stBot - stTop) > 0.01) {
                        addSafeLine(xStart - offset, stBot, xStart - offset - len, stBot);
                        addSafeLine(xEnd + offset, stBot, xEnd + offset + len, stBot);
                    }
                } else {
                    var stLeft = xStart + st.pos + bleed;
                    var stRight = xStart + st.pos + st.size - bleed;
                    addSafeLine(stLeft, yStart - offset, stLeft, yStart - offset - len);
                    addSafeLine(stLeft, yEnd + offset, stLeft, yEnd + offset + len);
                    if (Math.abs(stRight - stLeft) > 0.01) {
                        addSafeLine(stRight, yStart - offset, stRight, yStart - offset - len);
                        addSafeLine(stRight, yEnd + offset, stRight, yEnd + offset + len);
                    }
                }
            }

            // 2. Per-cell secondary trim marks wherever empty margin or gutter space is adjacent!
            var gapTickX = (p.gapX > 0) ? Math.min(len, Math.max(0, (p.gapX - offset * 2) / 2.0)) : 0;
            var gapTickY = (p.gapY > 0) ? Math.min(len, Math.max(0, (p.gapY - offset * 2) / 2.0)) : 0;

            for (var pi = 0; pi < pls.length; pi++) {
                var c = pls[pi];
                var cx = xStart + c.x, cy = yStart + c.y;
                var tL = cx + bleed, tR = cx + c.w - bleed;
                var tT = cy + bleed, tB = cy + c.h - bleed;

                // Try full external tick first; if blocked by neighbor cell and gap > 0, draw internal gap tick
                addSafeLine(tL, cy - offset, tL, cy - offset - len);
                addSafeLine(tL, cy + c.h + offset, tL, cy + c.h + offset + len);
                if (gapTickY > 0.08) {
                    addSafeLine(tL, cy - offset, tL, cy - offset - gapTickY);
                    addSafeLine(tL, cy + c.h + offset, tL, cy + c.h + offset + gapTickY);
                }
                if (Math.abs(tR - tL) > 0.01) {
                    addSafeLine(tR, cy - offset, tR, cy - offset - len);
                    addSafeLine(tR, cy + c.h + offset, tR, cy + c.h + offset + len);
                    if (gapTickY > 0.08) {
                        addSafeLine(tR, cy - offset, tR, cy - offset - gapTickY);
                        addSafeLine(tR, cy + c.h + offset, tR, cy + c.h + offset + gapTickY);
                    }
                }

                addSafeLine(cx - offset, tT, cx - offset - len, tT);
                addSafeLine(cx + c.w + offset, tT, cx + c.w + offset + len, tT);
                if (gapTickX > 0.08) {
                    addSafeLine(cx - offset, tT, cx - offset - gapTickX, tT);
                    addSafeLine(cx + c.w + offset, tT, cx + c.w + offset + gapTickX, tT);
                }
                if (Math.abs(tB - tT) > 0.01) {
                    addSafeLine(cx - offset, tB, cx - offset - len, tB);
                    addSafeLine(cx + c.w + offset, tB, cx + c.w + offset + len, tB);
                    if (gapTickX > 0.08) {
                        addSafeLine(cx - offset, tB, cx - offset - gapTickX, tB);
                        addSafeLine(cx + c.w + offset, tB, cx + c.w + offset + gapTickX, tB);
                    }
                }
            }
        }

        if (p.drawSlug) {
            try {
                var uFactor = p.useInches ? (1.0 / 25.4) : 1.0;
                var slugH = 3.2 * uFactor;
                var slugW = Math.min(blockW, 195 * uFactor);
                var slugTop = yStart - (p.drawMarks ? (offset + len) : 0) - slugH - (0.5 * uFactor);
                if (slugTop < 0.5 * uFactor) slugTop = 0.5 * uFactor;
                var slugLeft = xStart + bleed;

                var cutTag = (flat.primaryAxis === "H") ? "Guillotine-H" : "Guillotine-V";
                var sideTag2 = flat.isBack ? "Back" : "Front";
                var now2 = new Date();
                var pad2b = function (n) { return (n < 10 ? "0" : "") + n; };
                var dtStr2 = now2.getFullYear() + "-" + pad2b(now2.getMonth() + 1) + "-" + pad2b(now2.getDate()) + " " + pad2b(now2.getHours()) + ":" + pad2b(now2.getMinutes());
                var slugStr2 = (p.sourceLabel || "Imposition") + "  |  Flat " + (flatIdx + 1) + "/" + totalFlats + " (" + sideTag2 + ")  |  " +
                    cutTag + " [" + (flat.summaryLabel || "") + "]  |  " + dtStr2;

                var tf2 = page.textFrames.add(marksLayer);
                tf2.geometricBounds = [slugTop, slugLeft, slugTop + slugH, slugLeft + Math.max(30 * uFactor, slugW)];
                tf2.contents = slugStr2;
                var para2 = tf2.parentStory.paragraphs.item(0);
                para2.pointSize = 6.5;
                if (regColor) {
                    try { para2.fillColor = regColor; } catch (eRC2) {}
                }
                try { para2.appliedFont = app.fonts.item("Arial"); } catch (eF2) {}
                created.push(tf2);
            } catch (eSlug2) {}
        }

        return created;
    }

    function calcSheetPrintFootprint(p, plan, flatIdx) {
        var uFactor = p.useInches ? (1.0 / 25.4) : 1.0;
        var isAutoX = (String(p.marginX).toLowerCase() === "auto" || String(p.marginX).toLowerCase() === "авто" || String(p.marginX) === "");
        var isAutoY = (String(p.marginY).toLowerCase() === "auto" || String(p.marginY).toLowerCase() === "авто" || String(p.marginY) === "");
        var drawM = Boolean(p.drawMarks && p.markLen > 0);
        var mSpace = drawM ? Math.max(0, p.offset + p.markLen) : 0;
        var drawS = Boolean(p.drawSlug);
        var slugTopExtra = drawS ? (3.7 * uFactor) : 0;

        function measureOneFlat(bW, bH) {
            var ox = isAutoX ? ((p.sheetW - bW) / 2.0) : parseNum(p.marginX, 0);
            var oy = isAutoY ? ((p.sheetH - bH) / 2.0) : parseNum(p.marginY, 0);
            var extraL = mSpace;
            var slugSpanW = drawS ? (Math.max(0, p.bleed) + Math.max(30 * uFactor, Math.min(bW, 180 * uFactor))) : 0;
            var extraR = Math.max(mSpace, drawS ? Math.max(0, slugSpanW - bW) : 0);
            var extraT = mSpace + slugTopExtra;
            var extraB = mSpace;

            var fW = (bW > 0) ? (bW + extraL + extraR) : 0;
            var fH = (bH > 0) ? (bH + extraT + extraB) : 0;

            var fitsBlock = (bW > 0 && bH > 0 && p.sheetW > 0 && p.sheetH > 0) &&
                (bW <= p.sheetW + 0.05) && (bH <= p.sheetH + 0.05) &&
                (ox >= -0.05) && (oy >= -0.05) &&
                (ox + bW <= p.sheetW + 0.05) && (oy + bH <= p.sheetH + 0.05);

            var fitsFull = fitsBlock &&
                (fW <= p.sheetW + 0.05) && (fH <= p.sheetH + 0.05) &&
                (ox - extraL >= -0.05) && (oy - extraT >= -0.05) &&
                (ox + bW + extraR <= p.sheetW + 0.05) && (oy + bH + extraB <= p.sheetH + 0.05);

            return {
                blockW: bW,
                blockH: bH,
                fullW: fW,
                fullH: fH,
                extraL: extraL,
                extraR: extraR,
                extraT: extraT,
                extraB: extraB,
                ox: ox,
                oy: oy,
                fitsBlock: fitsBlock,
                fitsFull: fitsFull
            };
        }

        if (plan && plan.isMultiSize) {
            var flats = plan.flats || [];
            var idx = (flatIdx !== undefined && flats[flatIdx]) ? flatIdx : 0;
            var actFlat = flats[idx] || { blockW: 0, blockH: 0 };
            var res = measureOneFlat(actFlat.blockW || 0, actFlat.blockH || 0);
            if (plan.oversizedFormats && plan.oversizedFormats.length > 0) {
                res.fitsBlock = false;
                res.fitsFull = false;
            }
            for (var fi = 0; fi < flats.length; fi++) {
                var m = measureOneFlat(flats[fi].blockW || 0, flats[fi].blockH || 0);
                if (!m.fitsBlock) res.fitsBlock = false;
                if (!m.fitsFull) res.fitsFull = false;
            }
            return res;
        }

        var cols = (plan && plan.cols) ? plan.cols : Math.max(1, p.cols || 1);
        var rows = (plan && plan.rows) ? plan.rows : Math.max(1, p.rows || 1);
        var gW = (p.cardW > 0) ? (cols * p.cardW + (cols - 1) * p.gapX) : 0;
        var gH = (p.cardH > 0) ? (rows * p.cardH + (rows - 1) * p.gapY) : 0;
        return measureOneFlat(gW, gH);
    }

    function executeFastImposition(plan, p) {
        var cols = plan.cols;
        var rows = plan.rows;
        var gridW = cols * p.cardW + (cols - 1) * p.gapX;
        var gridH = rows * p.cardH + (rows - 1) * p.gapY;

        var isAutoX = (String(p.marginX).toLowerCase() === "auto" || String(p.marginX).toLowerCase() === "авто" || String(p.marginX) === "");
        var isAutoY = (String(p.marginY).toLowerCase() === "auto" || String(p.marginY).toLowerCase() === "авто" || String(p.marginY) === "");
        var finalOX = isAutoX ? ((p.sheetW - gridW) / 2.0) : parseNum(p.marginX, 0);
        var finalOY = isAutoY ? ((p.sheetH - gridH) / 2.0) : parseNum(p.marginY, 0);

        var targetUnits = p.useInches ? MeasurementUnits.INCHES : MeasurementUnits.MILLIMETERS;
        var doc = app.documents.add(true);
        doc.viewPreferences.horizontalMeasurementUnits = targetUnits;
        doc.viewPreferences.verticalMeasurementUnits = targetUnits;
        doc.viewPreferences.rulerOrigin = RulerOrigin.PAGE_ORIGIN;
        try { doc.zeroPoint = [0, 0]; } catch (eZ) {}
        var compactPB = p.useInches ? mmToIn(20, 3) : 20;
        try {
            var buildPB = (p.rotBack180 && p.markSpace + 4 > compactPB) ? (p.markSpace + 6) : compactPB;
            doc.pasteboardPreferences.pasteboardMargins = [buildPB, buildPB];
        } catch (ePB) {}

        var totalFlats = plan.flats.length;
        doc.documentPreferences.facingPages = false;
        doc.documentPreferences.pageWidth = p.sheetW;
        doc.documentPreferences.pageHeight = p.sheetH;
        doc.documentPreferences.pagesPerDocument = Math.max(1, totalFlats);

        var artworkLayer = doc.layers.item(0);
        try { artworkLayer.name = "Artwork"; } catch (eL1) {}
        var marksLayer = null;
        try {
            marksLayer = doc.layers.add({ name: "CropMarks" });
            marksLayer.move(LocationOptions.AT_BEGINNING);
        } catch (eL2) {
            marksLayer = artworkLayer;
        }

        var regColor = null;
        try { regColor = doc.colors.itemByName("Registration"); } catch (eR1) {}
        if (!regColor || !regColor.isValid) {
            try { regColor = doc.colors.item("Registration"); } catch (eR2) {}
        }

        var skippedErrors = [];
        app.scriptPreferences.enableRedraw = false;
        try {
            for (var f = 0; f < totalFlats; f++) {
                var flat = plan.flats[f];
                var page = doc.pages.item(f);
                page.marginPreferences.top = 0;
                page.marginPreferences.bottom = 0;
                page.marginPreferences.left = 0;
                page.marginPreferences.right = 0;

                var artworkItems = [];
                var placedTemplates = {}; // Fast frame.duplicate() cache per flat (keyed by file + page + exact cell WxH)!
                var markItems = [];

                if (plan.isMultiSize && flat.placements) {
                    var bW = flat.blockW || 0;
                    var bH = flat.blockH || 0;
                    var flatOX = isAutoX ? ((p.sheetW - bW) / 2.0) : (flat.isBack ? (p.sheetW - parseNum(p.marginX, 0) - bW) : parseNum(p.marginX, 0));
                    var flatOY = isAutoY ? ((p.sheetH - bH) / 2.0) : parseNum(p.marginY, 0);

                    for (var pi2 = 0; pi2 < flat.placements.length; pi2++) {
                        var pl = flat.placements[pi2];
                        if (!pl || !pl.item || !pl.item.file) continue;

                        var pCellX = flatOX + pl.x;
                        var pCellY = flatOY + pl.y;
                        var mTplKey = pl.item.file.fsName + "::" + pl.item.pageNum + "::" + Math.round(pl.w * 100) + "x" + Math.round(pl.h * 100);

                        if (placedTemplates[mTplKey] && placedTemplates[mTplKey].rect && placedTemplates[mTplKey].rect.isValid) {
                            try {
                                var mTpl = placedTemplates[mTplKey];
                                var mDup = mTpl.rect.duplicate(undefined, [pCellX - mTpl.x, pCellY - mTpl.y]);
                                artworkItems.push(mDup);
                                continue;
                            } catch (eMDup) {}
                        }

                        try {
                            var mPlacedRect = placeGraphicCardOnPage(page, artworkLayer, doc, pl.item, pCellX, pCellY, pl.w, pl.h, p);
                            artworkItems.push(mPlacedRect);
                            if (!placedTemplates[mTplKey]) {
                                placedTemplates[mTplKey] = { rect: mPlacedRect, x: pCellX, y: pCellY };
                            }
                        } catch (eMCellErr) {
                            skippedErrors.push((pl.item.label || pl.item.file.name) + ": " + (eMCellErr.message || String(eMCellErr)));
                        }
                    }

                    if (flat.isUniformGrid) {
                        var subP = {};
                        for (var pk in p) { if (p.hasOwnProperty(pk)) subP[pk] = p[pk]; }
                        subP.cardW = flat.cellW;
                        subP.cardH = flat.cellH;
                        subP.slugExtra = flat.cols + "x" + flat.rows + " [" + (flat.summaryLabel || "") + "]";
                        markItems = drawMarksAndSlugOnFlat(page, marksLayer, regColor, flatOX, flatOY, subP, flat.cols, flat.rows, f, totalFlats, flat.isBack);
                    } else {
                        markItems = drawGuillotineMixedMarksAndSlug(page, marksLayer, regColor, flatOX, flatOY, flat, p, f, totalFlats);
                    }
                } else {
                    for (var r = 0; r < rows; r++) {
                        for (var c = 0; c < cols; c++) {
                            var cell = flat.grid[r][c];
                            if (!cell || !cell.item || !cell.item.file) continue;

                            var cellX = finalOX + c * (p.cardW + p.gapX);
                            var cellY = finalOY + r * (p.cardH + p.gapY);
                            var tplKey = cell.item.file.fsName + "::" + cell.item.pageNum;

                            if (placedTemplates[tplKey] && placedTemplates[tplKey].rect && placedTemplates[tplKey].rect.isValid) {
                                try {
                                    var tpl = placedTemplates[tplKey];
                                    var dup = tpl.rect.duplicate(undefined, [cellX - tpl.x, cellY - tpl.y]);
                                    artworkItems.push(dup);
                                    continue;
                                } catch (eDup) {}
                            }

                            try {
                                var placedRect = placeGraphicCardOnPage(page, artworkLayer, doc, cell.item, cellX, cellY, p.cardW, p.cardH, p);
                                artworkItems.push(placedRect);
                                if (!placedTemplates[tplKey]) {
                                    placedTemplates[tplKey] = { rect: placedRect, x: cellX, y: cellY };
                                }
                            } catch (eCellErr) {
                                skippedErrors.push((cell.item.label || cell.item.file.name) + ": " + (eCellErr.message || String(eCellErr)));
                            }
                        }
                    }

                    markItems = drawMarksAndSlugOnFlat(page, marksLayer, regColor, finalOX, finalOY, p, cols, rows, f, totalFlats, flat.isBack);
                }

                if (flat.isBack && p.rotBack180) {
                    rotateItemsAroundSheetCenter(page, artworkItems, p.sheetW, p.sheetH, artworkLayer);
                    rotateItemsAroundSheetCenter(page, markItems, p.sheetW, p.sheetH, marksLayer);
                }
            }
            try {
                doc.pasteboardPreferences.pasteboardMargins = [compactPB, compactPB];
            } catch (ePB2) {}
        } finally {
            app.scriptPreferences.enableRedraw = true;
        }

        try {
            if (doc.layoutWindows && doc.layoutWindows.length > 0) {
                doc.layoutWindows[0].zoom(ZoomOptions.FIT_PAGE);
            }
        } catch (eZm) {}

        if (skippedErrors.length > 0) {
            try {
                alert(fmtLoc(L.msg_preflight_broken, skippedErrors.length, skippedErrors.slice(0, 10).join("\n  • ")), L.title_preflight_err);
            } catch (eAl) {}
        }

        return doc;
    }

    // Export core functions on $.global for automated Node/ExtendScript test verification
    try {
        $.global.__PDFImpositionV8 = {
            buildImpositionPlan: buildImpositionPlan,
            buildMultiSizeImpositionPlan: buildMultiSizeImpositionPlan,
            parseSizeTokenMM: parseSizeTokenMM,
            resolveAutoCellSizeForItem: resolveAutoCellSizeForItem,
            packOneGuillotineSheet: packOneGuillotineSheet,
            calcSheetPrintFootprint: calcSheetPrintFootprint,
            executeFastImposition: executeFastImposition,
            detectFaceBackSubfolders: detectFaceBackSubfolders,
            extractFaceBackStemKeys: extractFaceBackStemKeys,
            inspectFolderSource: inspectFolderSource,
            filterFolderInspectionByDate: filterFolderInspectionByDate,
            doesItemMatchDateFilter: doesItemMatchDateFilter,
            parseFlexibleDateYMD: parseFlexibleDateYMD,
            subtractMonthsYMD: subtractMonthsYMD,
            subtractDaysYMD: subtractDaysYMD,
            inspectSinglePdfSource: inspectSinglePdfSource,
            extractPdfPageCandidatesBinary: extractPdfPageCandidatesBinary,
            countPdfPagesInProbeRect: countPdfPagesInProbeRect,
            fastMeasureJpegOrPng: fastMeasureJpegOrPng,
            sanitizeRasterForInDesign: sanitizeRasterForInDesign,
            detectExistingPathKind: detectExistingPathKind,
            willItemAutoRotate: willItemAutoRotate,
            PHOTO_TRIM_MM: PHOTO_TRIM_MM,
            PHOTO_TRIM_IN: PHOTO_TRIM_IN,
            LOC: LOC,
            LANG_LIST: LANG_LIST,
            MAX_SUBFOLDER_DEPTH: MAX_SUBFOLDER_DEPTH,
            LARGE_BATCH_WARN_THRESHOLD: LARGE_BATCH_WARN_THRESHOLD
        };
    } catch (eExp) {}

    // ------------------------------------------------------------------------
    // 8. BUILD UNIFIED DIALOGUE INTERFACE (SCRIPTUI)
    // ------------------------------------------------------------------------
    var appState = loadAppState();
    var currentLang = (appState.lang && LOC[appState.lang]) ? appState.lang : detectSystemLang();
    var L = LOC[currentLang];
    var ls = appState.lastSettings || {};

    var currentUnit = (ls.unit === "in") ? "in" : "mm";
    var sourceMode = (ls.sourceMode === "folder") ? "folder" : "pdf";
    var includeSubfolders = Boolean(ls.includeSubfolders);
    var dateFilterState = {
        enabled: false,
        modeIdx: (ls.dateModeIdx !== undefined && ls.dateModeIdx >= 0 && ls.dateModeIdx < 4) ? parseInt(ls.dateModeIdx, 10) : 2,
        fromYMD: ls.dateFromYMD ? parseFlexibleDateYMD(ls.dateFromYMD) : "",
        toYMD: ls.dateToYMD ? parseFlexibleDateYMD(ls.dateToYMD) : ""
    };
    var lastRawFolderRes = null;
    // Do NOT auto-load or scan previous PDF/folder on startup (instant launch; scan only after user selects source)
    var lastRememberedPdfPath = ls.pdfPath || "";
    var lastRememberedFolderPath = ls.folderPath || "";
    var currentPdfFile = null;
    var currentFolder = null;

    var sourceState = {
        allItems: [],
        items: [],
        firstDim: null,
        pdfCount: 0,
        rasterCount: 0,
        subfolderCount: 0,
        multiPagePdfs: 0,
        totalScannedFiles: 0,
        matchedFilesCount: 0,
        exifFilesCount: 0,
        dateFilterActive: false,
        isPhotoBatch: false,
        isFaceBackFolders: false,
        faceBackMode: "",
        backItemsCount: 0,
        matchedBackPairsCount: 0,
        unmatchedFaceFiles: [],
        mismatchedFiles: [],
        brokenFiles: [],
        deepChecked: false
    };

    var previewFlatIdx = 0;
    var currentPlan = null;
    var QUICK_SLOT_COUNT = 4;

    var win = new Window("dialog", L.title);
    win.orientation = "row";
    win.alignChildren = ["fill", "top"];
    win.spacing = 14;
    win.margins = 12;

    // ========================================================================
    // LEFT COLUMN: LIVE VECTOR PREVIEW (405 px)
    // ========================================================================
    var previewCol = win.add("group");
    previewCol.orientation = "column";
    previewCol.alignChildren = ["fill", "top"];
    previewCol.spacing = 5;
    previewCol.preferredSize.width = 405;
    previewCol.minimumSize.width = 405;

    var grpPrevInfo = previewCol.add("group");
    grpPrevInfo.orientation = "column";
    grpPrevInfo.alignChildren = ["left", "top"];
    grpPrevInfo.spacing = 2;

    var lblPrevSheet = grpPrevInfo.add("statictext", undefined, "");
    lblPrevSheet.preferredSize.width = 405;
    var lblPrevCell = grpPrevInfo.add("statictext", undefined, "");
    lblPrevCell.preferredSize.width = 405;
    var lblPrevGrid = grpPrevInfo.add("statictext", undefined, "");
    lblPrevGrid.preferredSize.width = 405;

    var canvasW = 405;
    var canvasH = 465;
    var previewCanvas = previewCol.add("group");
    previewCanvas.preferredSize = [canvasW, canvasH];
    previewCanvas.minimumSize = [canvasW, canvasH];
    previewCanvas.maximumSize = [canvasW, canvasH];
    previewCanvas.size = [canvasW, canvasH];
    previewCanvas.alignment = ["center", "top"];

    var grpPrevNav = previewCol.add("group");
    grpPrevNav.orientation = "row";
    grpPrevNav.alignChildren = ["center", "center"];
    grpPrevNav.alignment = ["center", "top"];
    grpPrevNav.spacing = 8;

    var btnFirstFlat = grpPrevNav.add("button", undefined, "«"); btnFirstFlat.preferredSize = [28, 24];
    var btnPrevFlat  = grpPrevNav.add("button", undefined, "◀"); btnPrevFlat.preferredSize = [28, 24];
    var lblFlatNav   = grpPrevNav.add("statictext", undefined, "");
    lblFlatNav.preferredSize.width = 246;
    lblFlatNav.justify = "center";
    var btnNextFlat  = grpPrevNav.add("button", undefined, "▶"); btnNextFlat.preferredSize = [28, 24];
    var btnLastFlat  = grpPrevNav.add("button", undefined, "»"); btnLastFlat.preferredSize = [28, 24];

    var grpPrevBottom = previewCol.add("group");
    grpPrevBottom.orientation = "row";
    grpPrevBottom.alignChildren = ["center", "center"];
    grpPrevBottom.alignment = ["fill", "top"];
    grpPrevBottom.spacing = 8;

    var lblTheme = grpPrevBottom.add("statictext", undefined, L.lbl_theme);
    lblTheme.preferredSize.width = 96;
    var ddlTheme = grpPrevBottom.add("dropdownlist", undefined, L.themes);
    ddlTheme.preferredSize = [108, 23];
    ddlTheme.selection = (ls.themeIdx === 1) ? 1 : 0;

    var grpPrevSpacer = grpPrevBottom.add("group");
    grpPrevSpacer.alignment = ["fill", "center"];

    var btnFlipSheetPrev = grpPrevBottom.add("button", undefined, L.btn_flip_sheet);
    btnFlipSheetPrev.preferredSize = [116, 23];

    // ========================================================================
    // RIGHT COLUMN: STREAMLINED CONTROLS (675 px)
    // ========================================================================
    var rightCol = win.add("group");
    rightCol.orientation = "column";
    rightCol.alignChildren = ["fill", "top"];
    rightCol.spacing = 6;
    rightCol.preferredSize.width = 675;
    rightCol.minimumSize.width = 670;

    // 0. Top Header Bar (Units + Language)
    var grpHeader = rightCol.add("group");
    grpHeader.orientation = "row";
    grpHeader.alignment = ["fill", "top"];
    grpHeader.alignChildren = ["left", "center"];
    grpHeader.spacing = 8;

    var lblUnits = grpHeader.add("statictext", undefined, L.lbl_units);
    var rdoMM = grpHeader.add("radiobutton", undefined, "mm");
    var rdoIN = grpHeader.add("radiobutton", undefined, "in");
    rdoMM.value = (currentUnit === "mm");
    rdoIN.value = (currentUnit === "in");

    var grpHeadSpacer = grpHeader.add("group");
    grpHeadSpacer.alignment = ["fill", "center"];

    var grpLangBox = grpHeader.add("group");
    grpLangBox.orientation = "row";
    grpLangBox.alignment = ["right", "center"];
    grpLangBox.alignChildren = ["right", "center"];
    grpLangBox.spacing = 6;

    var lblLang = grpLangBox.add("statictext", undefined, L.lbl_lang);
    var langDisplayNames = [];
    for (var li = 0; li < LANG_LIST.length; li++) langDisplayNames.push(LANG_LIST[li].name);
    var ddlLang = grpLangBox.add("dropdownlist", undefined, langDisplayNames);
    ddlLang.preferredSize = [138, 23];
    ddlLang.maximumSize = [150, 23];
    ddlLang.selection = getLangIndex(currentLang);

    // 1-Click Presets Panel
    var pnlPresets = rightCol.add("panel", undefined, L.pnl_presets);
    pnlPresets.orientation = "column";
    pnlPresets.alignChildren = ["fill", "top"];
    pnlPresets.spacing = 5;
    pnlPresets.margins = [10, 12, 10, 7];

    var grpQuickSlots = pnlPresets.add("group");
    grpQuickSlots.orientation = "row";
    grpQuickSlots.alignChildren = ["fill", "center"];
    grpQuickSlots.spacing = 6;

    var quickSlotBtns = [];
    for (var q = 0; q < QUICK_SLOT_COUNT; q++) {
        var qb = grpQuickSlots.add("button", undefined, L.slot_empty + (q + 1));
        qb.preferredSize = [156, 23];
        quickSlotBtns.push(qb);
    }

    var grpPresetRow = pnlPresets.add("group");
    grpPresetRow.orientation = "row";
    grpPresetRow.alignChildren = ["left", "center"];
    grpPresetRow.spacing = 6;

    var lblPreset = grpPresetRow.add("statictext", undefined, L.lbl_preset);
    var ddlPresets = grpPresetRow.add("dropdownlist", undefined, []);
    ddlPresets.preferredSize = [245, 23];

    var btnSavePreset = grpPresetRow.add("button", undefined, L.btn_preset_save);
    btnSavePreset.preferredSize = [105, 23];
    var btnUpdPreset = grpPresetRow.add("button", undefined, L.btn_preset_upd);
    btnUpdPreset.preferredSize = [94, 23];
    var btnPinPreset = grpPresetRow.add("button", undefined, L.btn_preset_pin);
    btnPinPreset.preferredSize = [88, 23];
    var btnDelPreset = grpPresetRow.add("button", undefined, "−");
    btnDelPreset.preferredSize = [28, 23];
    btnDelPreset.helpTip = L.tip_preset_del;

    // Panel 1: Source (Single PDF or Folder of PDFs + Images)
    var pnlSource = rightCol.add("panel", undefined, L.pnl_source);
    pnlSource.orientation = "column";
    pnlSource.alignChildren = ["fill", "top"];
    pnlSource.spacing = 5;
    pnlSource.margins = [10, 12, 10, 7];

    var grpSrcMode = pnlSource.add("group");
    grpSrcMode.orientation = "row";
    grpSrcMode.alignChildren = ["left", "center"];
    grpSrcMode.spacing = 8;

    var rdoSrcPdf = grpSrcMode.add("radiobutton", undefined, L.rdo_pdf);
    var rdoSrcFolder = grpSrcMode.add("radiobutton", undefined, L.rdo_folder);
    rdoSrcPdf.value = (sourceMode === "pdf");
    rdoSrcFolder.value = (sourceMode === "folder");

    var chkSubfolders = grpSrcMode.add("checkbox", undefined, L.chk_subfolders);
    chkSubfolders.value = includeSubfolders;
    chkSubfolders.helpTip = L.tip_subfolders;

    var grpSrcSpacer = grpSrcMode.add("group");
    grpSrcSpacer.alignment = ["fill", "center"];

    var btnCheckFiles = grpSrcMode.add("button", undefined, L.btn_check);
    btnCheckFiles.preferredSize = [132, 22];
    btnCheckFiles.helpTip = L.tip_check;

    var grpSrcPath = pnlSource.add("group");
    grpSrcPath.orientation = "row";
    grpSrcPath.alignment = ["fill", "top"];
    grpSrcPath.alignChildren = ["left", "center"];
    grpSrcPath.spacing = 6;

    var txtSourcePath = grpSrcPath.add("edittext", undefined, "");
    txtSourcePath.alignment = ["fill", "center"];
    txtSourcePath.minimumSize = [220, 23];
    txtSourcePath.preferredSize = [350, 23];
    txtSourcePath.maximumSize = [1600, 23];
    txtSourcePath.readonly = false;
    txtSourcePath.helpTip = L.tip_source_path;

    var grpSrcBtns = grpSrcPath.add("group");
    grpSrcBtns.orientation = "row";
    grpSrcBtns.alignment = ["right", "center"];
    grpSrcBtns.alignChildren = ["right", "center"];
    grpSrcBtns.spacing = 5;

    var btnBrowseSource = grpSrcBtns.add("button", undefined, sourceMode === "folder" ? L.btn_browse_dir : L.btn_browse_pdf);
    btnBrowseSource.preferredSize = [82, 23];

    var btnRescanSource = grpSrcBtns.add("button", undefined, L.btn_rescan);
    btnRescanSource.preferredSize = [28, 23];
    btnRescanSource.helpTip = L.tip_rescan;

    var btnDateFilter = grpSrcBtns.add("button", undefined, L.btn_date_filter);
    btnDateFilter.preferredSize = [184, 23];
    btnDateFilter.helpTip = L.tip_date_filter;

    var stripSourceStatus = makeColoredStatusStrip(pnlSource, 650, 21, "info");

    // Panel 2: Layout Scheme & Duplex Printing
    var pnlScheme = rightCol.add("panel", undefined, L.pnl_scheme);
    pnlScheme.orientation = "column";
    pnlScheme.alignChildren = ["fill", "top"];
    pnlScheme.spacing = 5;
    pnlScheme.margins = [10, 12, 10, 7];

    var grpSchemeRow1 = pnlScheme.add("group");
    grpSchemeRow1.orientation = "row";
    grpSchemeRow1.alignChildren = ["left", "center"];
    grpSchemeRow1.spacing = 6;

    var lblScheme = grpSchemeRow1.add("statictext", undefined, L.lbl_scheme);
    lblScheme.preferredSize.width = 74;
    var ddlScheme = grpSchemeRow1.add("dropdownlist", undefined, L.schemes);
    ddlScheme.preferredSize = [355, 23];
    ddlScheme.selection = (ls.schemeIdx !== undefined && ls.schemeIdx < 3) ? ls.schemeIdx : 0;

    var grpSchSp1 = grpSchemeRow1.add("group");
    grpSchSp1.alignment = ["fill", "center"];

    var lblCopies = grpSchemeRow1.add("statictext", undefined, L.lbl_copies);
    var editCopies = grpSchemeRow1.add("edittext", undefined, String(ls.copies || 1));
    editCopies.characters = 4;

    var grpSchemeRow2 = pnlScheme.add("group");
    grpSchemeRow2.orientation = "row";
    grpSchemeRow2.alignChildren = ["left", "center"];
    grpSchemeRow2.spacing = 6;

    var lblSides = grpSchemeRow2.add("statictext", undefined, L.lbl_sides);
    lblSides.preferredSize.width = 74;
    var ddlSides = grpSchemeRow2.add("dropdownlist", undefined, L.sides);
    ddlSides.preferredSize = [270, 23];
    ddlSides.selection = (ls.sidesIdx !== undefined && ls.sidesIdx < 3) ? ls.sidesIdx : 0;

    var chkRotBack180 = grpSchemeRow2.add("checkbox", undefined, L.chk_rot_back);
    chkRotBack180.preferredSize.width = 112;
    chkRotBack180.value = Boolean(ls.rotBack180);

    var grpSchSp2 = grpSchemeRow2.add("group");
    grpSchSp2.alignment = ["fill", "center"];

    var lblTotalItems = grpSchemeRow2.add("statictext", undefined, L.lbl_total_items);
    var editTotalItems = grpSchemeRow2.add("edittext", undefined, String(ls.totalItems || 8));
    editTotalItems.characters = 4;

    var stripSchemeSheets = makeColoredStatusStrip(pnlScheme, 650, 21, "summary");
    var stripSchemePrintSize = makeColoredStatusStrip(pnlScheme, 650, 21, "ok");

    // Panel 3: Cell Dimensions & Image/PDF Scaling
    var pnlCard = rightCol.add("panel", undefined, L.pnl_card);
    pnlCard.orientation = "column";
    pnlCard.alignChildren = ["fill", "top"];
    pnlCard.spacing = 5;
    pnlCard.margins = [10, 12, 10, 7];

    var grpCardDims = pnlCard.add("group");
    grpCardDims.orientation = "row";
    grpCardDims.alignChildren = ["left", "center"];
    grpCardDims.spacing = 5;

    var lblCardW = grpCardDims.add("statictext", undefined, L.lbl_card_w);
    lblCardW.preferredSize.width = 74;
    var editCardW = grpCardDims.add("edittext", undefined, String(ls.cardW !== undefined ? ls.cardW : (currentUnit === "in" ? 3.5 : 94)));
    editCardW.characters = 5;

    var btnSwapCard = grpCardDims.add("button", undefined, "⇄");
    btnSwapCard.preferredSize = [26, 22];

    var lblCardH = grpCardDims.add("statictext", undefined, L.lbl_card_h);
    var editCardH = grpCardDims.add("edittext", undefined, String(ls.cardH !== undefined ? ls.cardH : (currentUnit === "in" ? 2.0 : 54)));
    editCardH.characters = 5;

    var btnReadFromSrc = grpCardDims.add("button", undefined, L.btn_from_src);
    btnReadFromSrc.preferredSize = [78, 22];
    btnReadFromSrc.helpTip = L.tip_from_src;

    var grpCardSp = grpCardDims.add("group");
    grpCardSp.alignment = ["fill", "center"];

    var cardPresetBtns = [];
    for (var cpI = 0; cpI < 4; cpI++) {
        var cpb = grpCardDims.add("button", undefined, "");
        cpb.preferredSize = [68, 22];
        cardPresetBtns.push(cpb);
    }

    var grpPhotoPresets = pnlCard.add("group");
    grpPhotoPresets.orientation = "row";
    grpPhotoPresets.alignChildren = ["left", "center"];
    grpPhotoPresets.spacing = 4;

    var lblPhotoPresets = grpPhotoPresets.add("statictext", undefined, L.lbl_photo_presets);
    lblPhotoPresets.preferredSize.width = 88;

    var photoPresetBtns = [];
    for (var ppI = 0; ppI < PHOTO_TRIM_MM.length; ppI++) {
        var ppb = grpPhotoPresets.add("button", undefined, "");
        ppb.preferredSize = [64, 22];
        photoPresetBtns.push(ppb);
    }

    var grpMultiSize = pnlCard.add("group");
    grpMultiSize.orientation = "row";
    grpMultiSize.alignment = ["fill", "top"];
    grpMultiSize.alignChildren = ["left", "center"];
    grpMultiSize.spacing = 5;

    var lblMultiSize = grpMultiSize.add("statictext", undefined, L.lbl_multisize);
    lblMultiSize.preferredSize.width = 88;

    var ddlMultiSize = grpMultiSize.add("dropdownlist", undefined, L.multisize_modes);
    ddlMultiSize.alignment = ["fill", "center"];
    ddlMultiSize.preferredSize = [555, 23];
    ddlMultiSize.selection = (ls.multiSizeMode !== undefined && ls.multiSizeMode >= 0 && ls.multiSizeMode < 3) ? ls.multiSizeMode : 0;

    var grpCardFit = pnlCard.add("group");
    grpCardFit.orientation = "row";
    grpCardFit.alignChildren = ["left", "center"];
    grpCardFit.spacing = 5;

    var lblFit = grpCardFit.add("statictext", undefined, L.lbl_fit);
    lblFit.preferredSize.width = 74;
    var ddlFit = grpCardFit.add("dropdownlist", undefined, L.fits);
    ddlFit.preferredSize = [235, 23];
    ddlFit.selection = (ls.fitIdx !== undefined && ls.fitIdx < 4) ? ls.fitIdx : 0;

    var lblInset = grpCardFit.add("statictext", undefined, L.lbl_inset);
    var editInset = grpCardFit.add("edittext", undefined, String(ls.inset !== undefined ? ls.inset : (currentUnit === "in" ? 0.2 : 5)));
    editInset.characters = 3;
    var lblInsetFormula = grpCardFit.add("statictext", undefined, "");
    lblInsetFormula.preferredSize.width = 80;

    var lblAutoRot = grpCardFit.add("statictext", undefined, L.lbl_autorot);
    var ddlAutoRot = grpCardFit.add("dropdownlist", undefined, L.autorots);
    ddlAutoRot.preferredSize = [130, 23];
    ddlAutoRot.selection = (ls.autoRotIdx !== undefined && ls.autoRotIdx < 3) ? ls.autoRotIdx : 0;

    // Panel 4: Print Sheet, Grid, Gutters & Crop Marks
    var pnlSheet = rightCol.add("panel", undefined, L.pnl_sheet);
    pnlSheet.orientation = "column";
    pnlSheet.alignChildren = ["fill", "top"];
    pnlSheet.spacing = 5;
    pnlSheet.margins = [10, 12, 10, 7];

    var grpSheetDims = pnlSheet.add("group");
    grpSheetDims.orientation = "row";
    grpSheetDims.alignChildren = ["left", "center"];
    grpSheetDims.spacing = 5;

    var lblSheetW = grpSheetDims.add("statictext", undefined, L.lbl_sheet_w);
    lblSheetW.preferredSize.width = 74;
    var editSheetW = grpSheetDims.add("edittext", undefined, String(ls.sheetW !== undefined ? ls.sheetW : (currentUnit === "in" ? 13 : 320)));
    editSheetW.characters = 5;

    var btnSwapSheet = grpSheetDims.add("button", undefined, "⇄");
    btnSwapSheet.preferredSize = [26, 22];

    var lblSheetH = grpSheetDims.add("statictext", undefined, L.lbl_sheet_h);
    var editSheetH = grpSheetDims.add("edittext", undefined, String(ls.sheetH !== undefined ? ls.sheetH : (currentUnit === "in" ? 19 : 450)));
    editSheetH.characters = 5;

    var grpSheetSp = grpSheetDims.add("group");
    grpSheetSp.alignment = ["fill", "center"];

    var sheetPresetBtns = [];
    for (var spI = 0; spI < 4; spI++) {
        var spb = grpSheetDims.add("button", undefined, "");
        spb.preferredSize = [72, 22];
        sheetPresetBtns.push(spb);
    }

    var grpGridGaps = pnlSheet.add("group");
    grpGridGaps.orientation = "row";
    grpGridGaps.alignChildren = ["left", "center"];
    grpGridGaps.spacing = 5;

    var chkAutoGrid = grpGridGaps.add("checkbox", undefined, L.chk_auto_grid);
    chkAutoGrid.value = (ls.autoGrid !== undefined) ? Boolean(ls.autoGrid) : true;

    var lblCols = grpGridGaps.add("statictext", undefined, L.lbl_cols);
    var editCols = grpGridGaps.add("edittext", undefined, String(ls.cols || 3));
    editCols.characters = 3;
    var lblRows = grpGridGaps.add("statictext", undefined, L.lbl_rows);
    lblRows.preferredSize.width = 44;
    var editRows = grpGridGaps.add("edittext", undefined, String(ls.rows || 8));
    editRows.characters = 3;

    var btnCalcAutoGrid = grpGridGaps.add("button", undefined, L.btn_auto_grid);
    btnCalcAutoGrid.preferredSize = [58, 22];

    var lblGaps = grpGridGaps.add("statictext", undefined, L.lbl_gaps);
    var editGapX = grpGridGaps.add("edittext", undefined, String(ls.gapX !== undefined ? ls.gapX : 0));
    editGapX.characters = 3;
    var editGapY = grpGridGaps.add("edittext", undefined, String(ls.gapY !== undefined ? ls.gapY : 0));
    editGapY.characters = 3;
    var btnZeroGaps = grpGridGaps.add("button", undefined, "0/0");
    btnZeroGaps.preferredSize = [34, 22];

    var lblMargins = grpGridGaps.add("statictext", undefined, L.lbl_margins);
    lblMargins.preferredSize.width = 66;
    var editMarginX = grpGridGaps.add("edittext", undefined, String(ls.marginX || "Auto"));
    editMarginX.characters = 4;
    var editMarginY = grpGridGaps.add("edittext", undefined, String(ls.marginY || "Auto"));
    editMarginY.characters = 4;
    var btnCenterMargins = grpGridGaps.add("button", undefined, L.btn_center);
    btnCenterMargins.preferredSize = [52, 22];

    var grpMarksRow = pnlSheet.add("group");
    grpMarksRow.orientation = "row";
    grpMarksRow.alignChildren = ["left", "center"];
    grpMarksRow.spacing = 4;

    var chkMarks = grpMarksRow.add("checkbox", undefined, L.chk_marks);
    chkMarks.value = (ls.drawMarks !== undefined) ? Boolean(ls.drawMarks) : true;

    var lblBleed = grpMarksRow.add("statictext", undefined, L.lbl_bleed);
    var editBleed = grpMarksRow.add("edittext", undefined, String(ls.bleed !== undefined ? ls.bleed : (currentUnit === "in" ? 0.1 : 2)));
    editBleed.characters = 3;

    var btnBleed2 = grpMarksRow.add("button", undefined, "2");
    btnBleed2.preferredSize = [24, 21];
    btnBleed2.helpTip = fmtLoc(L.tip_bleed_preset, "2");
    var btnBleed25 = grpMarksRow.add("button", undefined, "2.5");
    btnBleed25.preferredSize = [30, 21];
    btnBleed25.helpTip = fmtLoc(L.tip_bleed_preset, "2.5");
    var btnBleed3 = grpMarksRow.add("button", undefined, "3");
    btnBleed3.preferredSize = [24, 21];
    btnBleed3.helpTip = fmtLoc(L.tip_bleed_preset, "3");

    var lblOffset = grpMarksRow.add("statictext", undefined, L.lbl_offset);
    var editOffset = grpMarksRow.add("edittext", undefined, String(ls.offset !== undefined ? ls.offset : 0));
    editOffset.characters = 3;

    var lblMarkLen = grpMarksRow.add("statictext", undefined, L.lbl_mark_len);
    var editMarkLen = grpMarksRow.add("edittext", undefined, String(ls.markLen !== undefined ? ls.markLen : (currentUnit === "in" ? 0.1 : 3)));
    editMarkLen.characters = 3;

    var lblMarkWt = grpMarksRow.add("statictext", undefined, L.lbl_mark_wt);
    lblMarkWt.preferredSize.width = 46;
    var editMarkWt = grpMarksRow.add("edittext", undefined, String(ls.markWeight !== undefined ? ls.markWeight : 0.25));
    editMarkWt.characters = 4;
    grpMarksRow.add("statictext", undefined, "pt");

    var grpMarksSp = grpMarksRow.add("group");
    grpMarksSp.alignment = ["fill", "center"];

    var chkSlug = grpMarksRow.add("checkbox", undefined, L.chk_slug);
    chkSlug.value = (ls.drawSlug !== undefined) ? Boolean(ls.drawSlug) : true;

    // 5. Colored Geometry & Pre-Flight Status Strip
    var stripPreflight = makeColoredStatusStrip(rightCol, 675, 22, "summary");

    // 6. Action Buttons + Animated Badges Footer
    var grpActions = rightCol.add("group");
    grpActions.orientation = "row";
    grpActions.alignment = ["fill", "bottom"];
    grpActions.alignChildren = ["left", "center"];
    grpActions.spacing = 5;

    var badgeGh = makeAnimatedBadgeLink(grpActions, "GitHub", "gh", function () {
        return "https://github.com/SaidAuita/indesign-pdf-photo-imposer";
    });
    var badgeAi = makeAnimatedBadgeLink(grpActions, "AI code PRO", "ai", function () {
        return (currentLang === "ru") ? "https://ph-cu-s.com/ru/ai-code-pro" : "https://ph-cu-s.com/ai-code-pro";
    });
    var badgeId = makeAnimatedBadgeLink(grpActions, "ID code PRO", "id", function () {
        return (currentLang === "ru") ? "https://ph-cu-s.com/ru/id-code-pro" : "https://ph-cu-s.com/id-code-pro";
    });
    var badgeTools = makeAnimatedBadgeLink(grpActions, "ph-cu-s.com/tools", "tools", function () {
        return (currentLang === "ru") ? "https://ph-cu-s.com/ru/tools" : "https://ph-cu-s.com/tools";
    });

    var grpActSpacer = grpActions.add("group");
    grpActSpacer.alignment = ["fill", "center"];

    var btnCancel = grpActions.add("button", undefined, L.btn_cancel, { name: "cancel" });
    btnCancel.preferredSize = [78, 27];

    var btnImpose = grpActions.add("button", undefined, L.btn_impose, { name: "ok" });
    btnImpose.preferredSize = [202, 27];

    // ------------------------------------------------------------------------
    // 9. REACTIVE UI LOGIC, PRE-FLIGHT VALIDATION & LIVE PREVIEW RENDERER
    // ------------------------------------------------------------------------
    function updateSizePresetButtonLabels() {
        var isIn = (currentUnit === "in");
        var cArr = isIn ? CARD_PRESETS_IN : CARD_PRESETS_MM;
        var sArr = isIn ? SHEET_PRESETS_IN : SHEET_PRESETS_MM;
        var pArr = isIn ? PHOTO_TRIM_IN : PHOTO_TRIM_MM;
        var bl = Math.max(0, parseNum(editBleed.text, 0));
        var u = isIn ? (L.unit_in || "in") : (L.unit_mm || "mm");
        var dec = isIn ? 3 : 1;
        for (var i = 0; i < 4; i++) {
            cardPresetBtns[i].text = cArr[i][0] + "×" + cArr[i][1];
            sheetPresetBtns[i].text = sArr[i][0] + "×" + sArr[i][1];
        }
        for (var pi = 0; pi < photoPresetBtns.length && pi < pArr.length; pi++) {
            var tw = pArr[pi][0], th = pArr[pi][1];
            var cw = fmtNum(tw + bl * 2, dec), ch = fmtNum(th + bl * 2, dec);
            photoPresetBtns[pi].text = tw + "×" + th;
            photoPresetBtns[pi].helpTip = fmtLoc(L.tip_photo_preset, tw, th, fmtNum(bl, dec), cw + "×" + ch, u);
        }
    }

    function syncControlEnablement() {
        var isDuplex = (ddlSides.selection && ddlSides.selection.index > 0);
        chkRotBack180.enabled = isDuplex;

        var isInset = (ddlFit.selection && ddlFit.selection.index === 2);
        lblInset.enabled = isInset;
        editInset.enabled = isInset;
        lblInsetFormula.enabled = isInset;

        var isMulti = Boolean(ddlMultiSize.selection && ddlMultiSize.selection.index > 0);
        chkAutoGrid.enabled = !isMulti;
        btnCalcAutoGrid.enabled = !isMulti;
        var isAutoG = Boolean(chkAutoGrid.value) || isMulti;
        editCols.enabled = !isAutoG;
        editRows.enabled = !isAutoG;

        var mOn = Boolean(chkMarks.value);
        lblOffset.enabled = mOn;
        editOffset.enabled = mOn;
        lblMarkLen.enabled = mOn;
        editMarkLen.enabled = mOn;
        lblMarkWt.enabled = mOn;
        editMarkWt.enabled = mOn;

        chkSubfolders.enabled = (sourceMode === "folder");
        btnDateFilter.enabled = (sourceMode === "folder");
        var hasRememberedDir = Boolean(lastRememberedFolderPath && !isSourcePlaceholderText(txtSourcePath.text));
        btnCheckFiles.enabled = (sourceMode === "folder" && ((currentFolder !== null && currentFolder.exists) || hasRememberedDir));
    }

    function calcAutoGridDimensions(sW, sH, cW, cH, gX, gY, markSpace) {
        if (cW <= 0 || cH <= 0 || sW <= 0 || sH <= 0) return { cols: 0, rows: 0 };
        var availW = sW - markSpace * 2;
        var availH = sH - markSpace * 2;
        var mc = (availW >= cW - 0.001) ? Math.max(0, Math.floor((availW + gX + 0.001) / (cW + gX))) : 0;
        var mr = (availH >= cH - 0.001) ? Math.max(0, Math.floor((availH + gY + 0.001) / (cH + gY))) : 0;
        return { cols: mc, rows: mr };
    }

    function collectParams() {
        var cW = parseNum(editCardW.text, 0);
        var cH = parseNum(editCardH.text, 0);
        var sW = parseNum(editSheetW.text, 0);
        var sH = parseNum(editSheetH.text, 0);
        var gX = parseNum(editGapX.text, 0);
        var gY = parseNum(editGapY.text, 0);
        var bl = parseNum(editBleed.text, 0);
        var off = parseNum(editOffset.text, 0);
        var mLen = parseNum(editMarkLen.text, 0);
        var mWt = parseNum(editMarkWt.text, 0.25);
        var drawM = Boolean(chkMarks.value);
        var markSpace = drawM ? (off + mLen) : 0;

        var autoFit = calcAutoGridDimensions(sW, sH, cW, cH, gX, gY, markSpace);
        var cols = parseInt(editCols.text, 10) || 1;
        var rows = parseInt(editRows.text, 10) || 1;
        if (chkAutoGrid.value) {
            cols = Math.max(1, autoFit.cols);
            rows = Math.max(1, autoFit.rows);
            editCols.text = String(cols);
            editRows.text = String(rows);
        }

        var autoRotIdx = ddlAutoRot.selection ? ddlAutoRot.selection.index : 0;
        var autoRotStr = (autoRotIdx === 1) ? "cw" : ((autoRotIdx === 2) ? "off" : "ccw");

        var srcLabel = "Document";
        if (sourceMode === "pdf" && currentPdfFile) {
            try { srcLabel = File.decode(currentPdfFile.name); } catch (e1) { srcLabel = currentPdfFile.name; }
        } else if (sourceMode === "folder" && currentFolder) {
            try { srcLabel = File.decode(currentFolder.name); } catch (e2) { srcLabel = currentFolder.name; }
        }

        return {
            unit: currentUnit,
            useInches: (currentUnit === "in"),
            sourceMode: sourceMode,
            sourceLabel: srcLabel,
            schemeIdx: ddlScheme.selection ? ddlScheme.selection.index : 0,
            sidesIdx: ddlSides.selection ? ddlSides.selection.index : 0,
            rotBack180: Boolean(chkRotBack180.value),
            copies: Math.max(1, parseInt(editCopies.text, 10) || 1),
            totalItems: Math.max(1, parseInt(editTotalItems.text, 10) || 1),
            multiSizeMode: ddlMultiSize.selection ? ddlMultiSize.selection.index : 0,
            cardW: cW,
            cardH: cH,
            fitIdx: ddlFit.selection ? ddlFit.selection.index : 0,
            inset: parseNum(editInset.text, 0),
            autoRotIdx: autoRotIdx,
            autoRotate: autoRotStr,
            sheetW: sW,
            sheetH: sH,
            autoGrid: Boolean(chkAutoGrid.value),
            cols: cols,
            rows: rows,
            autoMaxCols: autoFit.cols,
            autoMaxRows: autoFit.rows,
            gapX: gX,
            gapY: gY,
            marginX: editMarginX.text,
            marginY: editMarginY.text,
            drawMarks: drawM,
            bleed: bl,
            offset: off,
            markLen: mLen,
            markWeight: mWt,
            markSpace: markSpace,
            drawSlug: Boolean(chkSlug.value),
            themeIdx: ddlTheme.selection ? ddlTheme.selection.index : 0
        };
    }

    function buildPlanFromParams(items, p) {
        return buildImpositionPlan(items, {
            totalLimit: p.totalItems,
            copies: p.copies,
            schemeIdx: p.schemeIdx,
            sidesIdx: p.sidesIdx,
            cols: p.cols,
            rows: p.rows,
            multiSizeMode: p.multiSizeMode,
            cardW: p.cardW,
            cardH: p.cardH,
            sheetW: p.sheetW,
            sheetH: p.sheetH,
            gapX: p.gapX,
            gapY: p.gapY,
            bleed: p.bleed,
            markSpace: p.markSpace,
            autoRotate: p.autoRotate,
            useInches: p.useInches,
            sourceLabel: p.sourceLabel
        });
    }

    function runPreflightCheck(p, plan) {
        var u = p.useInches ? (L.unit_in || "in") : (L.unit_mm || "mm");
        var errors = [];
        var geomWarnings = [];
        var folderWarnings = [];

        if (p.cardW <= 0 || p.cardH <= 0 || p.sheetW <= 0 || p.sheetH <= 0) {
            errors.push(L.err_dims_zero);
        }

        if (p.bleed < 0) {
            errors.push(L.err_bleed_neg);
        } else if (!plan.isMultiSize && p.cardW > 0 && p.cardH > 0 && (p.bleed * 2 >= p.cardW || p.bleed * 2 >= p.cardH)) {
            errors.push(fmtLoc(L.err_bleed_exceeds, p.bleed, p.cardW, p.cardH));
        }

        if (p.fitIdx === 2) {
            if (!plan.isMultiSize && (p.inset * 2 >= p.cardW || p.inset * 2 >= p.cardH)) {
                errors.push(L.err_inset_exceeds);
            } else if (p.inset < p.bleed) {
                geomWarnings.push(L.warn_inset_lt_bleed);
            }
        }

        var isAutoX = (String(p.marginX).toLowerCase() === "auto" || String(p.marginX).toLowerCase() === "авто" || String(p.marginX) === "");
        var isAutoY = (String(p.marginY).toLowerCase() === "auto" || String(p.marginY).toLowerCase() === "авто" || String(p.marginY) === "");
        var gridW = 0, gridH = 0, ox = 0, oy = 0;

        if (plan.isMultiSize) {
            var activeFlat = (plan.flats && plan.flats[previewFlatIdx]) ? plan.flats[previewFlatIdx] : ((plan.flats && plan.flats.length > 0) ? plan.flats[0] : null);
            gridW = activeFlat ? (activeFlat.blockW || 0) : 0;
            gridH = activeFlat ? (activeFlat.blockH || 0) : 0;
            ox = isAutoX ? ((p.sheetW - gridW) / 2.0) : parseNum(p.marginX, 0);
            oy = isAutoY ? ((p.sheetH - gridH) / 2.0) : parseNum(p.marginY, 0);

            if (plan.oversizedFormats && plan.oversizedFormats.length > 0) {
                errors.push(fmtLoc(L.err_multisize_overflow, plan.oversizedFormats.join(", "), u, fmtNum(p.sheetW, 1), fmtNum(p.sheetH, 1)));
            } else if (p.drawMarks && (ox < p.markSpace - 0.05 || oy < p.markSpace - 0.05)) {
                geomWarnings.push(fmtLoc(L.warn_marks_edge, fmtNum(p.markSpace, 1), u, fmtNum(ox, 1), fmtNum(oy, 1)));
            }
        } else {
            gridW = plan.cols * p.cardW + (plan.cols - 1) * p.gapX;
            gridH = plan.rows * p.cardH + (plan.rows - 1) * p.gapY;
            ox = isAutoX ? ((p.sheetW - gridW) / 2.0) : parseNum(p.marginX, 0);
            oy = isAutoY ? ((p.sheetH - gridH) / 2.0) : parseNum(p.marginY, 0);

            if (gridW > p.sheetW + 0.05 || gridH > p.sheetH + 0.05 || ox < -0.05 || oy < -0.05 || (ox + gridW > p.sheetW + 0.05) || (oy + gridH > p.sheetH + 0.05)) {
                var ovX = Math.max(0, gridW - p.sheetW);
                var ovY = Math.max(0, gridH - p.sheetH);
                var rotFit = calcAutoGridDimensions(p.sheetH, p.sheetW, p.cardW, p.cardH, p.gapX, p.gapY, p.markSpace);
                var rotHint = (rotFit.cols >= 1 && rotFit.rows >= 1 && (p.autoMaxCols === 0 || p.autoMaxRows === 0)) ? L.hint_flip_sheet : "";
                errors.push(fmtLoc(
                    L.err_grid_overflow,
                    plan.cols, plan.rows, fmtNum(gridW, 1), fmtNum(gridH, 1),
                    fmtNum(p.sheetW, 1), fmtNum(p.sheetH, 1), u, fmtNum(ovX, 1), fmtNum(ovY, 1), rotHint
                ));
            } else if (p.drawMarks && (ox < p.markSpace - 0.05 || oy < p.markSpace - 0.05)) {
                geomWarnings.push(fmtLoc(L.warn_marks_edge, fmtNum(p.markSpace, 1), u, fmtNum(ox, 1), fmtNum(oy, 1)));
            }
        }

        if (plan.oddParityWarning && sourceState.items.length > 0) {
            geomWarnings.push(fmtLoc(L.warn_odd_parity, p.totalItems));
        }

        if (sourceMode === "folder") {
            if (sourceState.brokenFiles.length > 0) {
                folderWarnings.push(fmtLoc(L.warn_broken_files, sourceState.brokenFiles.length));
            }
            if (p.sidesIdx > 0 && sourceState.isFaceBackFolders && sourceState.unmatchedFaceFiles && sourceState.unmatchedFaceFiles.length > 0) {
                folderWarnings.push(fmtLoc(L.warn_unmatched_backs, sourceState.unmatchedFaceFiles.length, sourceState.unmatchedFaceFiles.slice(0, 5).join(", ")));
            }
            if (!plan.isMultiSize && sourceState.mismatchedFiles.length > 0) {
                folderWarnings.push(fmtLoc(L.warn_mixed_dims, sourceState.mismatchedFiles.length));
            }
        }

        var warnings = geomWarnings.concat(folderWarnings);

        return {
            ok: (errors.length === 0),
            errors: errors,
            warnings: warnings,
            geomWarnings: geomWarnings,
            folderWarnings: folderWarnings,
            orientTip: (function () {
                if (errors.length > 0 || plan.isMultiSize) return "";
                var altFit = calcAutoGridDimensions(p.sheetH, p.sheetW, p.cardW, p.cardH, p.gapX, p.gapY, p.markSpace);
                var altCount = altFit.cols * altFit.rows;
                var curCount = plan.cols * plan.rows;
                if (altCount > curCount && curCount >= 1) {
                    return fmtLoc(L.warn_better_orient, altCount, curCount);
                }
                return "";
            })(),
            gridW: gridW,
            gridH: gridH,
            ox: ox,
            oy: oy
        };
    }

    function updateDateFilterButtonUI() {
        if (dateFilterState.enabled) {
            btnDateFilter.text = "★ " + formatDateRangeShortBadge(dateFilterState, L);
            var modeLbl = (L.df_modes && L.df_modes[dateFilterState.modeIdx]) ? L.df_modes[dateFilterState.modeIdx] : "";
            btnDateFilter.helpTip = L.tip_date_filter + "\n" + modeLbl + "\n" + formatDateRangeFullText(dateFilterState, L);
        } else {
            btnDateFilter.text = L.btn_date_filter;
            btnDateFilter.helpTip = L.tip_date_filter;
        }
    }

    function updateSourceStatusStrip(p) {
        updateDateFilterButtonUI();
        if (sourceMode === "folder" && currentFolder && currentFolder.exists) {
            if (sourceState.totalScannedFiles > 0 && sourceState.dateFilterActive && sourceState.items.length === 0) {
                stripSourceStatus.setStatus(
                    fmtLoc(L.src_err_date_empty, formatDateRangeFullText(dateFilterState), sourceState.totalScannedFiles),
                    "warn"
                );
                return;
            }
            if (sourceState.items.length > 0 && sourceState.firstDim) {
                var u = p.useInches ? (L.unit_in || "in") : (L.unit_mm || "mm");
                var fw = p.useInches ? mmToIn(sourceState.firstDim.widthMM, 3) : sourceState.firstDim.widthMM;
                var fh = p.useInches ? mmToIn(sourceState.firstDim.heightMM, 3) : sourceState.firstDim.heightMM;
                var dpiNote = sourceState.firstDim.normalized300 ?
                    fmtLoc(L.src_dpi_note, sourceState.firstDim.pxW, sourceState.firstDim.pxH) : "";
                var rotCount = 0;
                var lim = Math.min(p.totalItems, sourceState.items.length);
                var cellW_mm = p.useInches ? (p.cardW * 25.4) : p.cardW;
                var cellH_mm = p.useInches ? (p.cardH * 25.4) : p.cardH;
                for (var ri = 0; ri < lim; ri++) {
                    if (willItemAutoRotate(sourceState.items[ri], cellW_mm, cellH_mm, p.autoRotate)) rotCount++;
                }
                var totalFilesCount = sourceState.pdfCount + sourceState.rasterCount;
                var breakdown = "PDF: " + sourceState.pdfCount + L.src_raster_lbl + sourceState.rasterCount;
                if (sourceState.dateFilterActive && sourceState.totalScannedFiles > 0) {
                    breakdown += fmtLoc(L.src_date_filtered_lbl, sourceState.matchedFilesCount, sourceState.totalScannedFiles);
                }
                if (sourceState.isFaceBackFolders) {
                    if (sourceState.faceBackMode === "common") {
                        breakdown += fmtLoc(L.src_fb_common_lbl, sourceState.items.length);
                    } else {
                        breakdown += fmtLoc(L.src_fb_paired_lbl, sourceState.matchedBackPairsCount, sourceState.items.length);
                    }
                } else {
                    if (sourceState.subfolderCount > 0) {
                        breakdown += L.src_subdirs_lbl + sourceState.subfolderCount;
                    }
                    if (sourceState.items.length !== totalFilesCount) {
                        breakdown += L.src_pages_lbl + sourceState.items.length;
                    }
                }
                if (rotCount > 0 && !(p.multiSizeMode > 0)) {
                    breakdown += L.src_rot_lbl + rotCount;
                }
                var misCount = (p.multiSizeMode > 0) ? 0 : sourceState.mismatchedFiles.length;
                var unmCount = (p.sidesIdx > 0 && sourceState.isFaceBackFolders && sourceState.unmatchedFaceFiles) ? sourceState.unmatchedFaceFiles.length : 0;
                if (sourceState.brokenFiles.length > 0 || misCount > 0 || unmCount > 0) {
                    stripSourceStatus.setStatus(
                        fmtLoc(L.src_warn_dir, totalFilesCount, breakdown, (misCount + sourceState.brokenFiles.length + unmCount)),
                        "warn"
                    );
                } else {
                    stripSourceStatus.setStatus(
                        fmtLoc(L.src_ok_dir, totalFilesCount, breakdown, fw, fh, u, dpiNote),
                        "ok"
                    );
                }
            }
        }
    }

    function updateAllCalculations() {
        syncControlEnablement();
        updateSizePresetButtonLabels();
        var p = collectParams();
        var u = p.useInches ? (L.unit_in || "in") : (L.unit_mm || "mm");

        var cleanAfterTrim = Math.round((p.inset - p.bleed) * 100) / 100;
        lblInsetFormula.text = "(" + fmtNum(p.inset, 1) + "−" + fmtNum(p.bleed, 1) + "=" + fmtNum(cleanAfterTrim, 1) + " " + u + ")";

        updateSourceStatusStrip(p);

        currentPlan = buildPlanFromParams(sourceState.items, p);

        if (previewFlatIdx >= currentPlan.flats.length) previewFlatIdx = 0;
        if (previewFlatIdx < 0) previewFlatIdx = 0;

        var pf = runPreflightCheck(p, currentPlan);
        var activeFlat = (currentPlan.flats && currentPlan.flats.length > 0) ? currentPlan.flats[previewFlatIdx] : { sheetNum: 1, isBack: false };

        // Build Multi-Size group breakdown string if active
        var multiGrpText = "";
        var msModeLabel = (L.multisize_short && L.multisize_short[p.multiSizeMode]) ? L.multisize_short[p.multiSizeMode] : "";
        if (currentPlan.isMultiSize && currentPlan.groups) {
            var gParts = [];
            for (var gi = 0; gi < currentPlan.groups.length; gi++) {
                gParts.push(currentPlan.groups[gi].trimLabel + ": " + currentPlan.groups[gi].count);
            }
            multiGrpText = gParts.join(", ");
        }

        // Update Panel 2 Dedicated Print Sheet Calculation Strip & Impose Button Sheet Badge!
        var schLabel = (L.short_schemes && L.short_schemes[p.schemeIdx]) ? L.short_schemes[p.schemeIdx] : "";
        var sidesTag = currentPlan.isDuplex ?
            fmtLoc(L.scheme_sides_44, currentPlan.flats.length) :
            fmtLoc(L.scheme_sides_40, currentPlan.flats.length);
        if (currentPlan.isMultiSize) {
            stripSchemeSheets.setStatus(
                fmtLoc(L.scheme_sheets_multi, msModeLabel, currentPlan.physicalSheets, sidesTag, (currentPlan.groups ? currentPlan.groups.length : 1), multiGrpText),
                "summary"
            );
        } else if (p.schemeIdx === 1) {
            stripSchemeSheets.setStatus(
                fmtLoc(L.scheme_sheets_repeat, currentPlan.physicalSheets, sidesTag, currentPlan.perSheet, schLabel),
                "summary"
            );
        } else {
            var emptyOnLast = Math.max(0, (currentPlan.physicalSheets * currentPlan.perSheet) - currentPlan.totalRecords);
            var emptyNote = (emptyOnLast > 0) ? fmtLoc(L.scheme_empty_slots, emptyOnLast) : "";
            stripSchemeSheets.setStatus(
                fmtLoc(L.scheme_sheets_nup, currentPlan.physicalSheets, sidesTag, currentPlan.perSheet, schLabel, emptyNote),
                "summary"
            );
        }
        btnImpose.text = fmtLoc(L.btn_impose_sheets, L.btn_impose, currentPlan.physicalSheets);

        // Update Panel 2 Print Block Size Strip (Green when fitting sheet, Red when block or marks+slug exceed sheet)
        var fp = calcSheetPrintFootprint(p, currentPlan, previewFlatIdx);
        var fpDec = p.useInches ? 2 : 1;
        var hasMarks = Boolean(p.drawMarks && p.markLen > 0);
        var hasSlug = Boolean(p.drawSlug);
        var fullModeLbl = (hasMarks && hasSlug) ? L.scheme_full_marks_slug :
            (hasMarks ? L.scheme_full_marks_only :
            (hasSlug ? L.scheme_full_slug_only : L.scheme_full_none));
        if (fp.fitsFull) {
            stripSchemePrintSize.setStatus(
                fmtLoc(
                    L.scheme_print_ok,
                    fmtNum(fp.blockW, fpDec), fmtNum(fp.blockH, fpDec), u,
                    fullModeLbl, fmtNum(fp.fullW, fpDec), fmtNum(fp.fullH, fpDec)
                ),
                "ok"
            );
        } else {
            stripSchemePrintSize.setStatus(
                fmtLoc(
                    L.scheme_print_err,
                    fmtNum(fp.blockW, fpDec), fmtNum(fp.blockH, fpDec), u,
                    fullModeLbl, fmtNum(fp.fullW, fpDec), fmtNum(fp.fullH, fpDec),
                    fmtNum(p.sheetW, fpDec), fmtNum(p.sheetH, fpDec)
                ),
                "error"
            );
        }

        // Update Bottom Pre-Flight Colored Strip
        if (!pf.ok) {
            stripPreflight.setStatus("▲ " + pf.errors[0], "error");
        } else if (pf.warnings.length > 0) {
            stripPreflight.setStatus(fmtLoc(L.status_warn_sheets, pf.warnings[0], currentPlan.physicalSheets), "warn");
        } else if (pf.orientTip) {
            stripPreflight.setStatus(fmtLoc(L.status_warn_sheets, pf.orientTip, currentPlan.physicalSheets), "warn");
        } else if (currentPlan.isMultiSize) {
            stripPreflight.setStatus(
                fmtLoc(L.scheme_sheets_multi, msModeLabel, currentPlan.physicalSheets, sidesTag, (currentPlan.groups ? currentPlan.groups.length : 1), multiGrpText),
                "ok"
            );
        } else {
            var sideCountStr = currentPlan.isDuplex ?
                fmtLoc(L.status_duplex_flats, currentPlan.flats.length) :
                " (4+0)";
            stripPreflight.setStatus(
                fmtLoc(
                    L.status_ok_summary,
                    currentPlan.cols, currentPlan.rows, currentPlan.perSheet,
                    fmtNum(pf.ox, 1), fmtNum(pf.oy, 1), u, currentPlan.physicalSheets, sideCountStr
                ),
                "ok"
            );
        }

        // Update Left Preview Headers & Nav
        if (!pf.ok && (pf.gridW > p.sheetW + 0.05 || pf.gridH > p.sheetH + 0.05)) {
            lblPrevSheet.text = fmtLoc(
                L.prev_sheet_overflow,
                fmtNum(p.sheetW, 1), fmtNum(p.sheetH, 1), u, fmtNum(pf.gridW, 1), fmtNum(pf.gridH, 1)
            );
        } else {
            lblPrevSheet.text = fmtLoc(
                L.prev_sheet_info,
                fmtNum(p.sheetW, 1), fmtNum(p.sheetH, 1), u, fmtNum(pf.ox, 1), fmtNum(pf.oy, 1)
            );
        }

        if (currentPlan.isMultiSize) {
            var actPlCount = (activeFlat && activeFlat.placements) ? activeFlat.placements.length : 0;
            lblPrevCell.text = fmtLoc(
                L.prev_cell_multi,
                (currentPlan.groups ? currentPlan.groups.length : 1), multiGrpText, fmtNum(p.bleed, 1), u
            );
            lblPrevGrid.text = fmtLoc(
                L.prev_grid_multi,
                actPlCount, (activeFlat && activeFlat.summaryLabel) ? activeFlat.summaryLabel : "—", msModeLabel, currentPlan.physicalSheets
            );
        } else {
            var trimW = Math.max(0, p.cardW - p.bleed * 2);
            var trimH = Math.max(0, p.cardH - p.bleed * 2);
            lblPrevCell.text = fmtLoc(
                L.prev_cell_info,
                fmtNum(p.cardW, 1), fmtNum(p.cardH, 1), u, fmtNum(trimW, 1), fmtNum(trimH, 1), fmtNum(p.bleed, 1)
            );
            lblPrevGrid.text = fmtLoc(
                L.prev_grid_info,
                currentPlan.cols, currentPlan.rows, currentPlan.perSheet, schLabel, currentPlan.physicalSheets
            );
        }

        var sideText = activeFlat.isBack ? L.nav_back : L.nav_front;
        lblFlatNav.text = L.nav_sheet + activeFlat.sheetNum + L.nav_of + Math.max(1, currentPlan.physicalSheets) + " — " + sideText;

        btnFirstFlat.enabled = (previewFlatIdx > 0);
        btnPrevFlat.enabled = (previewFlatIdx > 0);
        btnNextFlat.enabled = (previewFlatIdx < currentPlan.flats.length - 1);
        btnLastFlat.enabled = (previewFlatIdx < currentPlan.flats.length - 1);

        try { previewCanvas.hide(); previewCanvas.show(); } catch (ePrev) {}
    }

    // Live Vector Canvas Renderer
    previewCanvas.onDraw = function () {
        try {
            var g = this.graphics;
            var isDark = (!ddlTheme.selection || ddlTheme.selection.index === 0);
            g.newPath();
            g.rectPath(0, 0, canvasW, canvasH);
            g.fillPath(g.newBrush(g.BrushType.SOLID_COLOR, isDark ? [0.24, 0.245, 0.255, 1] : [0.93, 0.935, 0.945, 1]));

            var p = collectParams();
            var plan = currentPlan || buildPlanFromParams(sourceState.items, p);
            var activeFlat = (plan.flats && plan.flats[previewFlatIdx]) ? plan.flats[previewFlatIdx] : ((plan.flats && plan.flats.length > 0) ? plan.flats[0] : null);
            var sW_mm = Math.max(1, p.sheetW || 320);
            var sH_mm = Math.max(1, p.sheetH || 450);
            var cW_mm = Math.max(1, p.cardW || 94);
            var cH_mm = Math.max(1, p.cardH || 54);
            var gridW = (plan.isMultiSize && activeFlat) ? Math.max(1, activeFlat.blockW || cW_mm) : (plan.cols * cW_mm + (plan.cols - 1) * p.gapX);
            var gridH = (plan.isMultiSize && activeFlat) ? Math.max(1, activeFlat.blockH || cH_mm) : (plan.rows * cH_mm + (plan.rows - 1) * p.gapY);

            var isAutoX = (String(p.marginX).toLowerCase() === "auto" || String(p.marginX).toLowerCase() === "авто" || String(p.marginX) === "");
            var isAutoY = (String(p.marginY).toLowerCase() === "auto" || String(p.marginY).toLowerCase() === "авто" || String(p.marginY) === "");
            var ox = isAutoX ? ((sW_mm - gridW) / 2.0) : parseNum(p.marginX, 0);
            var oy = isAutoY ? ((sH_mm - gridH) / 2.0) : parseNum(p.marginY, 0);

            var isOverflow = (gridW > sW_mm + 0.05 || gridH > sH_mm + 0.05 || ox < -0.05 || oy < -0.05 || ox + gridW > sW_mm + 0.05 || oy + gridH > sH_mm + 0.05);

            var envW = Math.max(sW_mm, gridW + 8);
            var envH = Math.max(sH_mm, gridH + 8);
            var pad = 22;
            var scale = Math.min((canvasW - pad * 2) / envW, (canvasH - pad * 2) / envH);

            var sW = sW_mm * scale;
            var sH = sH_mm * scale;
            var sX = (canvasW - sW) / 2.0;
            var sY = (canvasH - sH) / 2.0;

            // Shadow & White Paper Sheet
            g.newPath();
            g.rectPath(sX + 3, sY + 3, sW, sH);
            g.fillPath(g.newBrush(g.BrushType.SOLID_COLOR, [0.06, 0.06, 0.06, 0.45]));

            g.newPath();
            g.rectPath(sX, sY, sW, sH);
            g.fillPath(g.newBrush(g.BrushType.SOLID_COLOR, [1.0, 1.0, 1.0, 1]));
            g.strokePath(g.newPen(g.PenType.SOLID_COLOR, isOverflow ? [0.92, 0.20, 0.20, 1] : [0.42, 0.44, 0.48, 1], isOverflow ? 1.8 : 1.0));

            var isBack = Boolean(activeFlat && activeFlat.isBack);
            var rot180 = Boolean(isBack && p.rotBack180);

            var drawOX = rot180 ? (sW_mm - (ox + gridW)) : ox;
            var drawOY = rot180 ? (sH_mm - (oy + gridH)) : oy;
            var gX0 = sX + drawOX * scale;
            var gY0 = sY + drawOY * scale;

            var emptyBrush = g.newBrush(g.BrushType.SOLID_COLOR, [0.95, 0.95, 0.96, 0.55]);
            var overBrush  = g.newBrush(g.BrushType.SOLID_COLOR, [1.00, 0.78, 0.78, 0.90]);
            var cellPen    = g.newPen(g.PenType.SOLID_COLOR, [0.24, 0.50, 0.85, 0.95], 1.0);
            var trimPen    = g.newPen(g.PenType.SOLID_COLOR, [0.20, 0.62, 0.88, 0.45], 0.8);
            var overPen    = g.newPen(g.PenType.SOLID_COLOR, [0.88, 0.16, 0.16, 1.0], 1.3);
            var unitToMM   = p.useInches ? 25.4 : 1.0;

            if (plan.isMultiSize && activeFlat && activeFlat.placements) {
                // Multi-Size / Guillotine variable-cell renderer
                if (activeFlat.isUniformGrid && activeFlat.cols && activeFlat.rows) {
                    var ugCW = activeFlat.cellW || cW_mm;
                    var ugCH = activeFlat.cellH || cH_mm;
                    for (var ur = 0; ur < activeFlat.rows; ur++) {
                        for (var uc = 0; uc < activeFlat.cols; uc++) {
                            var ucx = gX0 + uc * (ugCW + p.gapX) * scale;
                            var ucy = gY0 + ur * (ugCH + p.gapY) * scale;
                            g.newPath();
                            g.rectPath(ucx, ucy, ugCW * scale, ugCH * scale);
                            g.fillPath(emptyBrush);
                            g.strokePath(cellPen);
                        }
                    }
                }

                for (var pi = 0; pi < activeFlat.placements.length; pi++) {
                    var pl = activeFlat.placements[pi];
                    var relX = rot180 ? (gridW - pl.x - pl.w) : pl.x;
                    var relY = rot180 ? (gridH - pl.y - pl.h) : pl.y;
                    var pcx = gX0 + relX * scale;
                    var pcy = gY0 + relY * scale;
                    var pcw = pl.w * scale;
                    var pch = pl.h * scale;
                    var pOut = (pcx < sX - 0.5 || pcy < sY - 0.5 || pcx + pcw > sX + sW + 0.5 || pcy + pch > sY + sH + 0.5);

                    g.newPath();
                    g.rectPath(pcx, pcy, pcw, pch);
                    var mPalColor = PREVIEW_PALETTE[(pl.kindId || 0) % PREVIEW_PALETTE.length];
                    g.fillPath(pOut ? overBrush : g.newBrush(g.BrushType.SOLID_COLOR, mPalColor));
                    g.strokePath(pOut ? overPen : cellPen);

                    if (p.bleed > 0 && pcw > p.bleed * 2 * scale + 4 && pch > p.bleed * 2 * scale + 4) {
                        var mbPx = p.bleed * scale;
                        g.newPath();
                        g.rectPath(pcx + mbPx, pcy + mbPx, pcw - mbPx * 2, pch - mbPx * 2);
                        g.strokePath(trimPen);
                    }

                    if (pl.item) {
                        var pNumStr = String(pl.item.shortNum || pl.item.pageNum || (pi + 1));
                        var pIsLand = (pcw > pch * 1.15);
                        var pAutoRot = willItemAutoRotate(pl.item, pl.w * unitToMM, pl.h * unitToMM, p.autoRotate);
                        var pDeg = rot180 ? 180 : 0;
                        if (pAutoRot) pDeg += (p.autoRotate === "cw") ? 90 : -90;
                        var pLetterCol = pAutoRot ? [0.06, 0.46, 0.42, 0.94] : [0.26, 0.34, 0.48, 0.88];
                        if (pIsLand) {
                            drawVectorLetterA(g, pcx + pcw * 0.05, pcy + pch * 0.12, pcw * 0.34, pch * 0.76, pDeg, pLetterCol);
                            drawBoxVectorNumber(g, pNumStr, pcx + pcw * 0.42, pcy + pch * 0.10, pcw * 0.53, pch * 0.80);
                        } else {
                            drawVectorLetterA(g, pcx + pcw * 0.12, pcy + pch * 0.07, pcw * 0.76, pch * 0.44, pDeg, pLetterCol);
                            drawBoxVectorNumber(g, pNumStr, pcx + pcw * 0.08, pcy + pch * 0.53, pcw * 0.84, pch * 0.40);
                        }
                        if (pAutoRot) {
                            drawVectorAutoRotateBadge(g, pcx, pcy, pcw, pch, p.autoRotate === "cw");
                        }
                    }
                }

                // Guillotine Stage-1 through-cut visual lines & crop marks
                if (activeFlat.isMixedGuillotine && activeFlat.strips) {
                    var cutLinePen = g.newPen(g.PenType.SOLID_COLOR, [0.86, 0.20, 0.18, 0.55], 1.1);
                    g.newPath();
                    for (var gst = 0; gst < activeFlat.strips.length; gst++) {
                        var stObj = activeFlat.strips[gst];
                        if (activeFlat.primaryAxis === "H") {
                            var sy1 = rot180 ? (gridH - stObj.pos - stObj.size) : stObj.pos;
                            var syTop = gY0 + (sy1 + p.bleed) * scale;
                            var syBot = gY0 + (sy1 + stObj.size - p.bleed) * scale;
                            g.moveTo(sX + 2, syTop); g.lineTo(sX + sW - 2, syTop);
                            g.moveTo(sX + 2, syBot); g.lineTo(sX + sW - 2, syBot);
                        } else {
                            var sx1 = rot180 ? (gridW - stObj.pos - stObj.size) : stObj.pos;
                            var sxLeft = gX0 + (sx1 + p.bleed) * scale;
                            var sxRight = gX0 + (sx1 + stObj.size - p.bleed) * scale;
                            g.moveTo(sxLeft, sY + 2); g.lineTo(sxLeft, sY + sH - 2);
                            g.moveTo(sxRight, sY + 2); g.lineTo(sxRight, sY + sH - 2);
                        }
                    }
                    g.strokePath(cutLinePen);
                } else if (activeFlat.isUniformGrid && p.drawMarks && p.markLen > 0) {
                    var offPxU = p.offset * scale;
                    var lenPxU = Math.max(2.5, p.markLen * scale);
                    var bldPxU = p.bleed * scale;
                    var gWU_px = gridW * scale;
                    var gHU_px = gridH * scale;
                    var mPenU = g.newPen(g.PenType.SOLID_COLOR, [0.12, 0.12, 0.15, 0.88], 1.0);
                    var uCW = activeFlat.cellW || cW_mm;
                    var uCH = activeFlat.cellH || cH_mm;
                    g.newPath();
                    for (var umc = 0; umc < activeFlat.cols; umc++) {
                        var ucL = gX0 + umc * (uCW + p.gapX) * scale;
                        var utL = ucL + bldPxU, utR = ucL + uCW * scale - bldPxU;
                        g.moveTo(utL, gY0 - offPxU - lenPxU); g.lineTo(utL, gY0 - offPxU);
                        g.moveTo(utL, gY0 + gHU_px + offPxU); g.lineTo(utL, gY0 + gHU_px + offPxU + lenPxU);
                        if (Math.abs(utR - utL) > 0.5) {
                            g.moveTo(utR, gY0 - offPxU - lenPxU); g.lineTo(utR, gY0 - offPxU);
                            g.moveTo(utR, gY0 + gHU_px + offPxU); g.lineTo(utR, gY0 + gHU_px + offPxU + lenPxU);
                        }
                    }
                    for (var umr = 0; umr < activeFlat.rows; umr++) {
                        var ucT = gY0 + umr * (uCH + p.gapY) * scale;
                        var utT = ucT + bldPxU, utB = ucT + uCH * scale - bldPxU;
                        g.moveTo(gX0 - offPxU - lenPxU, utT); g.lineTo(gX0 - offPxU, utT);
                        g.moveTo(gX0 + gWU_px + offPxU, utT); g.lineTo(gX0 + gWU_px + offPxU + lenPxU, utT);
                        if (Math.abs(utB - utT) > 0.5) {
                            g.moveTo(gX0 - offPxU - lenPxU, utB); g.lineTo(gX0 - offPxU, utB);
                            g.moveTo(gX0 + gWU_px + offPxU, utB); g.lineTo(gX0 + gWU_px + offPxU + lenPxU, utB);
                        }
                    }
                    g.strokePath(mPenU);
                }
            } else {
                for (var r = 0; r < plan.rows; r++) {
                    for (var c = 0; c < plan.cols; c++) {
                        var srcR = rot180 ? (plan.rows - 1 - r) : r;
                        var srcC = rot180 ? (plan.cols - 1 - c) : c;
                        var cell = (activeFlat && activeFlat.grid && activeFlat.grid[srcR]) ? activeFlat.grid[srcR][srcC] : null;

                        var cx = gX0 + c * (cW_mm + p.gapX) * scale;
                        var cy = gY0 + r * (cH_mm + p.gapY) * scale;
                        var cw = cW_mm * scale;
                        var ch = cH_mm * scale;

                        var cellOut = (cx < sX - 0.5 || cy < sY - 0.5 || cx + cw > sX + sW + 0.5 || cy + ch > sY + sH + 0.5);

                        g.newPath();
                        g.rectPath(cx, cy, cw, ch);
                        if (cell && cell.item) {
                            var palColor = PREVIEW_PALETTE[(cell.kindId || 0) % PREVIEW_PALETTE.length];
                            g.fillPath(cellOut ? overBrush : g.newBrush(g.BrushType.SOLID_COLOR, palColor));
                        } else {
                            g.fillPath(emptyBrush);
                        }
                        g.strokePath(cellOut ? overPen : cellPen);

                        // Inner Trim Box indicator when bleed > 0
                        if (p.bleed > 0 && cw > p.bleed * 2 * scale + 4 && ch > p.bleed * 2 * scale + 4) {
                            var bPx = p.bleed * scale;
                            g.newPath();
                            g.rectPath(cx + bPx, cy + bPx, cw - bPx * 2, ch - bPx * 2);
                            g.strokePath(trimPen);
                        }

                        if (cell && cell.item) {
                            var numStr = String(cell.item.shortNum || cell.item.pageNum || 1);
                            var isLand = (cw > ch * 1.15);
                            var autoRot90 = willItemAutoRotate(cell.item, cW_mm * unitToMM, cH_mm * unitToMM, p.autoRotate);
                            var letterDeg = rot180 ? 180 : 0;
                            if (autoRot90) {
                                letterDeg += (p.autoRotate === "cw") ? 90 : -90;
                            }
                            var letterColor = autoRot90 ? [0.06, 0.46, 0.42, 0.94] : [0.26, 0.34, 0.48, 0.88];
                            if (isLand) {
                                drawVectorLetterA(g, cx + cw * 0.05, cy + ch * 0.12, cw * 0.34, ch * 0.76, letterDeg, letterColor);
                                drawBoxVectorNumber(g, numStr, cx + cw * 0.42, cy + ch * 0.10, cw * 0.53, ch * 0.80);
                            } else {
                                drawVectorLetterA(g, cx + cw * 0.12, cy + ch * 0.07, cw * 0.76, ch * 0.44, letterDeg, letterColor);
                                drawBoxVectorNumber(g, numStr, cx + cw * 0.08, cy + ch * 0.53, cw * 0.84, ch * 0.40);
                            }
                            if (autoRot90) {
                                drawVectorAutoRotateBadge(g, cx, cy, cw, ch, p.autoRotate === "cw");
                            }
                        } else {
                            drawBoxVectorNumber(g, "-", cx, cy, cw, ch, [0.55, 0.55, 0.58, 0.8]);
                        }
                    }
                }

                // Draw Real Crop Marks on Preview Canvas!
                if (p.drawMarks && p.markLen > 0) {
                    var offPx = p.offset * scale;
                    var lenPx = Math.max(2.5, p.markLen * scale);
                    var bldPx = p.bleed * scale;
                    var gW_px = gridW * scale;
                    var gH_px = gridH * scale;
                    var mPen = g.newPen(g.PenType.SOLID_COLOR, [0.12, 0.12, 0.15, 0.88], 1.0);

                    g.newPath();
                    for (var mc = 0; mc < plan.cols; mc++) {
                        var cL = gX0 + mc * (cW_mm + p.gapX) * scale;
                        var tL = cL + bldPx;
                        var tR = cL + cW_mm * scale - bldPx;
                        g.moveTo(tL, gY0 - offPx - lenPx); g.lineTo(tL, gY0 - offPx);
                        g.moveTo(tL, gY0 + gH_px + offPx); g.lineTo(tL, gY0 + gH_px + offPx + lenPx);
                        if (Math.abs(tR - tL) > 0.5) {
                            g.moveTo(tR, gY0 - offPx - lenPx); g.lineTo(tR, gY0 - offPx);
                            g.moveTo(tR, gY0 + gH_px + offPx); g.lineTo(tR, gY0 + gH_px + offPx + lenPx);
                        }
                    }
                    for (var mr = 0; mr < plan.rows; mr++) {
                        var cT = gY0 + mr * (cH_mm + p.gapY) * scale;
                        var tT = cT + bldPx;
                        var tB = cT + cH_mm * scale - bldPx;
                        g.moveTo(gX0 - offPx - lenPx, tT); g.lineTo(gX0 - offPx, tT);
                        g.moveTo(gX0 + gW_px + offPx, tT); g.lineTo(gX0 + gW_px + offPx + lenPx, tT);
                        if (Math.abs(tB - tT) > 0.5) {
                            g.moveTo(gX0 - offPx - lenPx, tB); g.lineTo(gX0 - offPx, tB);
                            g.moveTo(gX0 + gW_px + offPx, tB); g.lineTo(gX0 + gW_px + offPx + lenPx, tB);
                        }
                    }
                    g.strokePath(mPen);
                }
            }

            // Slug preview indicator
            if (p.drawSlug) {
                var slW = Math.min(gridW * scale * 0.55, 110);
                var slX = rot180 ? (gX0 + gridW * scale - slW - p.bleed * scale) : (gX0 + p.bleed * scale);
                var slY = rot180 ? (gY0 + gridH * scale + (p.offset + p.markLen + 1) * scale) : (gY0 - (p.offset + p.markLen + 3) * scale);
                g.newPath();
                g.rectPath(slX, slY, Math.max(16, slW), Math.max(2, 2.2 * scale));
                g.fillPath(g.newBrush(g.BrushType.SOLID_COLOR, [0.35, 0.42, 0.52, 0.55]));
            }
        } catch (eDraw) {}
    };

    // ------------------------------------------------------------------------
    // 10. SOURCE SCANNING & ONE-CLICK PRESETS HANDLERS
    // ------------------------------------------------------------------------
    function applyMeasuredDimToInputs(dimObj) {
        if (!dimObj || !dimObj.valid) return;
        if (currentUnit === "in") {
            editCardW.text = String(mmToIn(dimObj.widthMM, 3));
            editCardH.text = String(mmToIn(dimObj.heightMM, 3));
        } else {
            editCardW.text = String(dimObj.widthMM);
            editCardH.text = String(dimObj.heightMM);
        }
    }

    var prevManualPathLen = 0;

    function isSourcePlaceholderText(txt) {
        var s = String(txt || "").replace(/^\s+|\s+$/g, "");
        if (!s) return true;
        for (var li = 0; li < LANG_LIST.length; li++) {
            var d = LOC[LANG_LIST[li].code];
            if (d && (s === d.no_source_pdf || s === d.no_source_dir)) return true;
        }
        return false;
    }

    function setSourcePathFieldText(nextText) {
        var str = String(nextText || "");
        if (txtSourcePath.text !== str) {
            txtSourcePath.text = str;
        }
        prevManualPathLen = str.length;
    }

    function applyFolderResToSourceState(dirRes, applyDims, deepCheck) {
        sourceState = {
            allItems: dirRes.allItems || [],
            items: dirRes.items || [],
            firstDim: dirRes.firstDim,
            pdfCount: dirRes.pdfCount,
            rasterCount: dirRes.rasterCount,
            subfolderCount: dirRes.subfolderCount || 0,
            multiPagePdfs: dirRes.multiPagePdfs,
            totalScannedFiles: dirRes.totalScannedFiles || 0,
            matchedFilesCount: dirRes.matchedFilesCount || 0,
            exifFilesCount: dirRes.exifFilesCount || 0,
            dateFilterActive: Boolean(dirRes.dateFilterActive),
            isPhotoBatch: Boolean(dirRes.isPhotoBatch),
            isFaceBackFolders: Boolean(dirRes.isFaceBackFolders),
            faceBackMode: dirRes.faceBackMode || "",
            backItemsCount: dirRes.backItemsCount || 0,
            matchedBackPairsCount: dirRes.matchedBackPairsCount || 0,
            unmatchedFaceFiles: dirRes.unmatchedFaceFiles || [],
            mismatchedFiles: dirRes.mismatchedFiles || [],
            brokenFiles: dirRes.brokenFiles || [],
            deepChecked: Boolean(deepCheck)
        };

        if ((dirRes.totalScannedFiles || 0) === 0) {
            editTotalItems.text = "0";
            stripSourceStatus.setStatus(L.src_err_dir_empty, "error");
        } else if (dirRes.dateFilterActive && dirRes.items.length === 0) {
            editTotalItems.text = "0";
            stripSourceStatus.setStatus(
                fmtLoc(L.src_err_date_empty, formatDateRangeFullText(dateFilterState), dirRes.totalScannedFiles),
                "warn"
            );
        } else if (!dirRes.valid || dirRes.items.length === 0) {
            editTotalItems.text = "0";
            stripSourceStatus.setStatus(L.src_err_dir_empty, "error");
        } else {
            editTotalItems.text = String(dirRes.items.length);
            if (applyDims) {
                // Auto-enable 4+4 Duplex mode when a folder with face/back subfolders is selected!
                if (dirRes.isFaceBackFolders && ddlSides) {
                    ddlSides.selection = (dirRes.faceBackMode === "common") ? 2 : 1;
                }
                // Do NOT overwrite user's chosen print cell size (e.g. 10x15 + 2mm bleed = 104x154) when loading raw camera/phone photos!
                if (!dirRes.isPhotoBatch) {
                    applyMeasuredDimToInputs(dirRes.firstDim);
                }
                // For raster folders, default Fitting to "Fill Cell Proportionally" so aspect differences never distort or leave edges
                if (dirRes.rasterCount > 0 && ddlFit.selection && ddlFit.selection.index === 3) {
                    ddlFit.selection = 0;
                }
                // Ensure Auto-Rotate is enabled when opening a photo batch
                if (dirRes.isPhotoBatch && ddlAutoRot.selection && ddlAutoRot.selection.index === 2) {
                    ddlAutoRot.selection = 0;
                }
            }
        }
    }

    function reapplyDateFilterFast() {
        if (sourceMode === "folder" && currentFolder && currentFolder.exists && lastRawFolderRes && lastRawFolderRes.folder && lastRawFolderRes.folder.fsName === currentFolder.fsName) {
            var allowSwap = (!ddlAutoRot.selection || ddlAutoRot.selection.index !== 2);
            var filtered = filterFolderInspectionByDate(lastRawFolderRes, dateFilterState, allowSwap);
            applyFolderResToSourceState(filtered, false, sourceState.deepChecked);
        }
        previewFlatIdx = 0;
        updateAllCalculations();
    }

    function refreshSourceInspection(applyDims, deepCheck) {
        var u = (currentUnit === "in") ? (L.unit_in || "in") : (L.unit_mm || "mm");
        includeSubfolders = Boolean(chkSubfolders.value);
        var activeSubDepth = includeSubfolders ? MAX_SUBFOLDER_DEPTH : 0;

        if (sourceMode === "pdf") {
            btnBrowseSource.text = L.btn_browse_pdf;
            if (!currentPdfFile || !currentPdfFile.exists) {
                var remPdf = lastRememberedPdfPath ? new File(lastRememberedPdfPath) : null;
                setSourcePathFieldText((remPdf && remPdf.exists) ? remPdf.fsName : L.no_source_pdf);
                sourceState = { allItems: [], items: [], firstDim: null, pdfCount: 0, rasterCount: 0, subfolderCount: 0, multiPagePdfs: 0, totalScannedFiles: 0, matchedFilesCount: 0, exifFilesCount: 0, dateFilterActive: false, isPhotoBatch: false, isFaceBackFolders: false, faceBackMode: "", backItemsCount: 0, matchedBackPairsCount: 0, unmatchedFaceFiles: [], mismatchedFiles: [], brokenFiles: [], deepChecked: false };
                stripSourceStatus.setStatus(L.src_info_pdf, "info");
                updateAllCalculations();
                return;
            }

            setSourcePathFieldText(currentPdfFile.fsName);
            var pdfRes = inspectSinglePdfSource(currentPdfFile);
            if (!pdfRes.valid) {
                sourceState.items = [];
                stripSourceStatus.setStatus(fmtLoc(L.src_err_pdf, currentPdfFile.name), "error");
            } else {
                sourceState.items = pdfRes.items;
                sourceState.firstDim = pdfRes.firstDim;
                editTotalItems.text = String(pdfRes.pageCount);
                if (applyDims) applyMeasuredDimToInputs(pdfRes.firstDim);
                var dw = (currentUnit === "in") ? mmToIn(pdfRes.firstDim.widthMM, 3) : pdfRes.firstDim.widthMM;
                var dh = (currentUnit === "in") ? mmToIn(pdfRes.firstDim.heightMM, 3) : pdfRes.firstDim.heightMM;
                var cleanNm = "";
                try { cleanNm = File.decode(currentPdfFile.name); } catch (eD) { cleanNm = currentPdfFile.name; }
                stripSourceStatus.setStatus(
                    fmtLoc(L.src_ok_pdf, cleanNm, pdfRes.pageCount, dw, dh, u),
                    "ok"
                );
            }
        } else {
            btnBrowseSource.text = L.btn_browse_dir;
            if (!currentFolder || !currentFolder.exists) {
                var remDir = lastRememberedFolderPath ? new Folder(lastRememberedFolderPath) : null;
                setSourcePathFieldText((remDir && remDir.exists) ? remDir.fsName : L.no_source_dir);
                lastRawFolderRes = null;
                sourceState = { allItems: [], items: [], firstDim: null, pdfCount: 0, rasterCount: 0, subfolderCount: 0, multiPagePdfs: 0, totalScannedFiles: 0, matchedFilesCount: 0, exifFilesCount: 0, dateFilterActive: false, isPhotoBatch: false, isFaceBackFolders: false, faceBackMode: "", backItemsCount: 0, matchedBackPairsCount: 0, unmatchedFaceFiles: [], mismatchedFiles: [], brokenFiles: [], deepChecked: false };
                stripSourceStatus.setStatus(L.src_info_dir, "info");
                updateAllCalculations();
                return;
            }

            setSourcePathFieldText(currentFolder.fsName);
            var allowSwap = (!ddlAutoRot.selection || ddlAutoRot.selection.index !== 2);
            var dirRes = inspectFolderSource(currentFolder, Boolean(deepCheck), allowSwap, activeSubDepth, dateFilterState);
            lastRawFolderRes = dirRes;
            applyFolderResToSourceState(dirRes, applyDims, deepCheck);
        }
        previewFlatIdx = 0;
        updateAllCalculations();
    }

    function tryApplyManualPathInput(rawStr, showErrInStrip, forceReload) {
        var clean = sanitizeInputPath(rawStr);
        if (!clean || isSourcePlaceholderText(clean)) return false;

        if (!forceReload) {
            if (sourceMode === "folder" && currentFolder && currentFolder.exists && clean.toLowerCase() === currentFolder.fsName.toLowerCase()) {
                return true;
            }
            if (sourceMode === "pdf" && currentPdfFile && currentPdfFile.exists && clean.toLowerCase() === currentPdfFile.fsName.toLowerCase()) {
                return true;
            }
        }

        var det = detectExistingPathKind(clean);
        if (det && det.kind === "folder") {
            if (sourceMode !== "folder") {
                sourceMode = "folder";
                rdoSrcFolder.value = true;
                rdoSrcPdf.value = false;
            }
            currentFolder = det.folder;
            lastRememberedFolderPath = det.folder.fsName;
            refreshSourceInspection(true, false);
            persistCurrentState();
            return true;
        }
        if (det && det.kind === "file") {
            if (isPdfLikeFile(det.file)) {
                if (sourceMode !== "pdf") {
                    sourceMode = "pdf";
                    rdoSrcPdf.value = true;
                    rdoSrcFolder.value = false;
                }
                currentPdfFile = det.file;
                lastRememberedPdfPath = det.file.fsName;
                refreshSourceInspection(true, false);
                persistCurrentState();
                return true;
            }
            if (SUPPORTED_FILE_RE.test(det.file.name) && det.file.parent && det.file.parent.exists) {
                if (sourceMode !== "folder") {
                    sourceMode = "folder";
                    rdoSrcFolder.value = true;
                    rdoSrcPdf.value = false;
                }
                currentFolder = det.file.parent;
                lastRememberedFolderPath = currentFolder.fsName;
                refreshSourceInspection(true, false);
                persistCurrentState();
                return true;
            }
        }

        if (showErrInStrip) {
            stripSourceStatus.setStatus(fmtLoc(L.src_err_path_not_found, clean), "error");
        }
        return false;
    }

    txtSourcePath.addEventListener("focus", function () {
        if (isSourcePlaceholderText(txtSourcePath.text)) {
            txtSourcePath.text = "";
            prevManualPathLen = 0;
        }
    });
    txtSourcePath.addEventListener("blur", function () {
        var clean = sanitizeInputPath(txtSourcePath.text);
        if (!clean) {
            if (sourceMode === "pdf") {
                var remP = lastRememberedPdfPath ? new File(lastRememberedPdfPath) : null;
                setSourcePathFieldText((currentPdfFile && currentPdfFile.exists) ? currentPdfFile.fsName : ((remP && remP.exists) ? remP.fsName : L.no_source_pdf));
            } else {
                var remD = lastRememberedFolderPath ? new Folder(lastRememberedFolderPath) : null;
                setSourcePathFieldText((currentFolder && currentFolder.exists) ? currentFolder.fsName : ((remD && remD.exists) ? remD.fsName : L.no_source_dir));
            }
        } else {
            tryApplyManualPathInput(clean, true, false);
        }
    });
    txtSourcePath.addEventListener("keydown", function (ev) {
        if (ev && (ev.keyName === "Enter" || ev.keyCode === 13)) {
            tryApplyManualPathInput(txtSourcePath.text, true, false);
        }
    });
    txtSourcePath.onChanging = function () {
        var cur = String(txtSourcePath.text || "");
        var delta = Math.abs(cur.length - prevManualPathLen);
        prevManualPathLen = cur.length;
        // Immediate pickup on Ctrl+V paste (delta >= 4) when pasted path exists on disk
        if (delta >= 4 && !isSourcePlaceholderText(cur)) {
            var det = detectExistingPathKind(cur);
            if (det) {
                tryApplyManualPathInput(cur, false, false);
            }
        }
    };
    txtSourcePath.onChange = function () {
        tryApplyManualPathInput(txtSourcePath.text, true, false);
    };

    rdoSrcPdf.onClick = function () {
        sourceMode = "pdf";
        refreshSourceInspection(false, false);
    };
    rdoSrcFolder.onClick = function () {
        sourceMode = "folder";
        refreshSourceInspection(false, false);
    };
    chkSubfolders.onClick = function () {
        includeSubfolders = Boolean(chkSubfolders.value);
        if (sourceMode === "folder" && currentFolder && currentFolder.exists) {
            refreshSourceInspection(false, false);
        } else {
            updateAllCalculations();
        }
        persistCurrentState();
    };

    btnBrowseSource.onClick = function () {
        if (sourceMode === "pdf") {
            var filter = (File.fs === "Windows") ? "*.pdf" : function (f) { return (f instanceof Folder) || /\.pdf$/i.test(f.name); };
            var promptPdf = L.dlg_select_pdf;
            var chosenPdf = null;
            var startPdfDir = null;
            if (currentPdfFile && currentPdfFile.parent && currentPdfFile.parent.exists) {
                startPdfDir = currentPdfFile.parent;
            } else if (lastRememberedPdfPath) {
                var prevPdfObj = new File(lastRememberedPdfPath);
                if (prevPdfObj.parent && prevPdfObj.parent.exists) startPdfDir = prevPdfObj.parent;
            }
            if (startPdfDir && typeof startPdfDir.openDlg === "function") {
                chosenPdf = startPdfDir.openDlg(promptPdf, filter, false);
            } else {
                chosenPdf = File.openDialog(promptPdf, filter);
            }
            if (chosenPdf && chosenPdf.exists) {
                currentPdfFile = chosenPdf;
                lastRememberedPdfPath = chosenPdf.fsName;
                refreshSourceInspection(true, false);
                persistCurrentState();
            }
        } else {
            var startDir = null;
            if (currentFolder && currentFolder.exists) {
                startDir = currentFolder;
            } else if (lastRememberedFolderPath) {
                var prevDirObj = new Folder(lastRememberedFolderPath);
                if (prevDirObj.exists) startDir = prevDirObj;
            } else if (currentPdfFile && currentPdfFile.parent && currentPdfFile.parent.exists) {
                startDir = currentPdfFile.parent;
            } else {
                startDir = Folder.desktop;
            }
            var chosenDir = Folder.selectDialog(L.dlg_select_dir, startDir);
            if (chosenDir && chosenDir.exists) {
                currentFolder = chosenDir;
                lastRememberedFolderPath = chosenDir.fsName;
                refreshSourceInspection(true, false);
                persistCurrentState();
            }
        }
    };

    btnRescanSource.onClick = function () {
        if (!tryApplyManualPathInput(txtSourcePath.text, true, true)) {
            refreshSourceInspection(false, false);
        }
    };

    // Interactive Visual Dual-Calendar Date Filter Popup Window
    function openDateFilterDialog() {
        var darkUI = detectIsDarkUI();
        var today = new Date();
        var todayYMD = dateToYMD(today);
        var todayInt = ymdToInt(todayYMD);

        var initFrom = parseFlexibleDateYMD(dateFilterState.fromYMD) || subtractMonthsYMD(today, 2);
        var initTo   = parseFlexibleDateYMD(dateFilterState.toYMD) || todayYMD;
        var draft = {
            enabled: true, // Opening filter popup pre-checks Enable for 1-click Apply
            modeIdx: (dateFilterState.modeIdx >= 0 && dateFilterState.modeIdx < 4) ? dateFilterState.modeIdx : 2,
            fromYMD: initFrom,
            toYMD: initTo
        };

        var dlg = new Window("dialog", L.df_title);
        dlg.orientation = "column";
        dlg.alignChildren = ["fill", "top"];
        dlg.spacing = 8;
        dlg.margins = 12;

        // 1. Top Row: Enable toggle + Date Source selector
        var grpTop = dlg.add("group");
        grpTop.orientation = "row";
        grpTop.alignChildren = ["left", "center"];
        grpTop.spacing = 8;

        var chkDFEnable = grpTop.add("checkbox", undefined, L.df_chk_enable);
        chkDFEnable.value = draft.enabled;

        var grpTopSp = grpTop.add("group");
        grpTopSp.alignment = ["fill", "center"];

        grpTop.add("statictext", undefined, L.df_lbl_mode);
        var ddlDFMode = grpTop.add("dropdownlist", undefined, L.df_modes);
        ddlDFMode.preferredSize = [260, 23];
        ddlDFMode.selection = draft.modeIdx;

        // 2. One-Click Quick Periods Row (7d, 1m, 2m, 3m, 6m, 1y, This Month, Folder Span)
        var pnlQuick = dlg.add("panel", undefined, L.df_pnl_quick);
        pnlQuick.orientation = "row";
        pnlQuick.alignChildren = ["fill", "center"];
        pnlQuick.spacing = 5;
        pnlQuick.margins = [8, 12, 8, 7];

        var qLabels = L.df_quick_btns || ["7d", "1m", "2m", "3m", "6m", "1y", "Month", "Folder"];
        var quickBtns = [];
        for (var qi = 0; qi < qLabels.length; qi++) {
            var qBtn = pnlQuick.add("button", undefined, qLabels[qi]);
            qBtn.preferredSize = [qi === 7 ? 96 : 60, 23];
            quickBtns.push(qBtn);
        }

        // Helper: scan active folder's file dates for the selected modeIdx (for emerald dots & Folder Span button!)
        function inspectFolderDateDistribution(modeIdx) {
            var dayCounts = {};
            var minMs = 0, maxMs = 0, totalFiles = 0, matchedFiles = 0, exifFiles = 0;
            if (sourceMode === "folder" && currentFolder && currentFolder.exists && lastRawFolderRes && lastRawFolderRes.allItems) {
                var all = lastRawFolderRes.allItems;
                var seen = {};
                var fInt = ymdToInt(draft.fromYMD);
                var tInt = ymdToInt(draft.toYMD);
                for (var i = 0; i < all.length; i++) {
                    var it = all[i];
                    var fk = it.fileKey || String(i);
                    if (seen[fk]) continue;
                    seen[fk] = true;
                    totalFiles++;
                    if (it.exifMs > 0) exifFiles++;

                    var ms = getItemDateMsForMode(it, modeIdx);
                    var dInt = msToYmdInt(ms);
                    if (dInt > 0) {
                        dayCounts[dInt] = (dayCounts[dInt] || 0) + 1;
                        if (minMs === 0 || ms < minMs) minMs = ms;
                        if (maxMs === 0 || ms > maxMs) maxMs = ms;
                        var ok = (!fInt || dInt >= fInt) && (!tInt || dInt <= tInt);
                        if (ok) matchedFiles++;
                    }
                }
            }
            return {
                dayCounts: dayCounts,
                hasFolder: (totalFiles > 0),
                totalFiles: totalFiles,
                matchedFiles: matchedFiles,
                exifFiles: exifFiles,
                minYMD: minMs > 0 ? msToYMD(minMs) : "",
                maxYMD: maxMs > 0 ? msToYMD(maxMs) : ""
            };
        }

        var currentDist = inspectFolderDateDistribution(draft.modeIdx);
        quickBtns[7].enabled = Boolean(currentDist.hasFolder && currentDist.minYMD);

        // 3. Side-by-Side Interactive Dual Visual Calendars (From | To)
        var grpCals = dlg.add("group");
        grpCals.orientation = "row";
        grpCals.alignChildren = ["fill", "top"];
        grpCals.spacing = 12;

        var YEAR_MIN = 1970, YEAR_MAX = Math.max(2045, today.getFullYear() + 10);
        var YEAR_WINDOW = 12; // Compact 12-year sliding window (13-14 items max with ▲/▼ paging, never overflows screen!)

        function clampYearWinStart(startY) {
            return Math.max(YEAR_MIN, Math.min(YEAR_MAX - YEAR_WINDOW + 1, startY));
        }

        function computeCalendarGridCells(viewYear, viewMonth1to12) {
            var firstDow = (new Date(viewYear, viewMonth1to12 - 1, 1).getDay() + 6) % 7; // Monday = 0 .. Sunday = 6
            var cells = [];
            for (var slot = 0; slot < 42; slot++) {
                var dt = new Date(viewYear, viewMonth1to12 - 1, 1 - firstDow + slot);
                var cy = dt.getFullYear();
                var cm = dt.getMonth() + 1;
                var cd = dt.getDate();
                var ymd = cy + "-" + pad2Digits(cm) + "-" + pad2Digits(cd);
                cells.push({
                    y: cy,
                    m: cm,
                    d: cd,
                    ymd: ymd,
                    ymdInt: cy * 10000 + cm * 100 + cd,
                    inMonth: (cy === viewYear && cm === viewMonth1to12),
                    isWeekend: ((slot % 7) >= 5)
                });
            }
            return cells;
        }

        function formatPanelTitleWithYear(baseTitle, ymdStr) {
            var dmy4 = ymdToDMY4(ymdStr);
            return baseTitle + ":  " + (dmy4 ? dmy4 : "—");
        }

        function createVisualCalendarPane(parentGrp, panelTitle, initialYMD, isFromPane, onUserDateChange) {
            var pnl = parentGrp.add("panel", undefined, formatPanelTitleWithYear(panelTitle, initialYMD));
            pnl.orientation = "column";
            pnl.alignChildren = ["fill", "top"];
            pnl.spacing = 5;
            pnl.margins = [9, 12, 9, 8];

            var parsedInit = parseFlexibleDateYMD(initialYMD) || todayYMD;
            var initParts = parsedInit.split("-");
            var initYear = parseInt(initParts[0], 10) || today.getFullYear();
            var state = {
                viewYear: initYear,
                viewMonth: parseInt(initParts[1], 10) || (today.getMonth() + 1),
                winStartYear: clampYearWinStart(initYear - 8),
                yearEntries: [],
                cells: [],
                syncingDDL: false,
                tick: 0
            };
            state.cells = computeCalendarGridCells(state.viewYear, state.viewMonth);

            var grpInput = pnl.add("group");
            grpInput.orientation = "row";
            grpInput.alignChildren = ["left", "center"];
            grpInput.spacing = 5;

            var editDate = grpInput.add("edittext", undefined, initialYMD ? ymdToDMY4(initialYMD) : "");
            editDate.preferredSize = [146, 22];

            var btnClr = grpInput.add("button", undefined, "×");
            btnClr.preferredSize = [26, 22];

            var btnTdy = grpInput.add("button", undefined, L.df_btn_today);
            btnTdy.preferredSize = [76, 22];

            var grpNav = pnl.add("group");
            grpNav.orientation = "row";
            grpNav.alignChildren = ["left", "center"];
            grpNav.spacing = 4;

            var btnPrevM = grpNav.add("button", undefined, "◀");
            btnPrevM.preferredSize = [26, 22];

            var ddlM = grpNav.add("dropdownlist", undefined, L.df_months);
            ddlM.preferredSize = [104, 22];

            var ddlY = grpNav.add("dropdownlist", undefined, []);
            ddlY.preferredSize = [92, 22];

            var btnNextM = grpNav.add("button", undefined, "▶");
            btnNextM.preferredSize = [26, 22];

            var calW = 259, calH = 160, headH = 22, cellW = 37, cellH = 23;
            var calCanvas = pnl.add("statictext", undefined, "", { multiline: true });
            calCanvas.preferredSize = [calW, calH];
            calCanvas.minimumSize = [calW, calH];
            calCanvas.maximumSize = [calW, calH];

            function updateOwnPanelTitle(ymdVal) {
                pnl.text = formatPanelTitleWithYear(panelTitle, ymdVal);
            }

            function rebuildYearDropdownWindow() {
                state.syncingDDL = true;
                ddlY.removeAll();
                state.yearEntries = [];
                var wStart = clampYearWinStart(state.winStartYear);
                state.winStartYear = wStart;
                var wEnd = wStart + YEAR_WINDOW - 1;

                if (wStart > YEAR_MIN) {
                    var prevFrom = Math.max(YEAR_MIN, wStart - 10);
                    var prevTo = wStart - 1;
                    ddlY.add("item", "▲ " + prevFrom + "–" + prevTo);
                    state.yearEntries.push({ role: "prev" });
                }

                var selIdx = 0;
                for (var y = wStart; y <= wEnd; y++) {
                    var idxAdded = state.yearEntries.length;
                    ddlY.add("item", String(y));
                    state.yearEntries.push({ role: "year", year: y });
                    if (y === state.viewYear) selIdx = idxAdded;
                }

                if (wEnd < YEAR_MAX) {
                    var nextFrom = wEnd + 1;
                    var nextTo = Math.min(YEAR_MAX, wEnd + 10);
                    ddlY.add("item", "▼ " + nextFrom + "–" + nextTo);
                    state.yearEntries.push({ role: "next" });
                }

                if (ddlY.items.length > 0) ddlY.selection = selIdx;
                state.syncingDDL = false;
            }

            function syncMonthYearControls() {
                state.syncingDDL = true;
                ddlM.selection = Math.max(0, Math.min(11, state.viewMonth - 1));
                state.syncingDDL = false;

                if (state.yearEntries.length === 0 || state.viewYear < state.winStartYear || state.viewYear > state.winStartYear + YEAR_WINDOW - 1) {
                    state.winStartYear = clampYearWinStart(state.viewYear - 6);
                    rebuildYearDropdownWindow();
                } else {
                    state.syncingDDL = true;
                    for (var yi = 0; yi < state.yearEntries.length; yi++) {
                        if (state.yearEntries[yi].role === "year" && state.yearEntries[yi].year === state.viewYear) {
                            ddlY.selection = yi;
                            break;
                        }
                    }
                    state.syncingDDL = false;
                }
            }

            function repaintCalendar() {
                state.cells = computeCalendarGridCells(state.viewYear, state.viewMonth);
                state.tick = (state.tick + 1) % 2;
                try { calCanvas.text = (state.tick === 1) ? " " : ""; } catch (eT) {}
                try { calCanvas.hide(); calCanvas.show(); } catch (eR) {}
            }

            function setYMDProgrammatically(newYMD, jumpView) {
                var clean = parseFlexibleDateYMD(newYMD);
                editDate.text = clean ? ymdToDMY4(clean) : "";
                updateOwnPanelTitle(clean);
                if (clean && jumpView) {
                    var p = clean.split("-");
                    state.viewYear = parseInt(p[0], 10);
                    state.viewMonth = parseInt(p[1], 10);
                    syncMonthYearControls();
                }
                repaintCalendar();
            }

            calCanvas.onDraw = function () {
                try {
                    var g = this.graphics;
                    var bgCol = darkUI ? [0.18, 0.19, 0.21, 1] : [0.98, 0.985, 0.99, 1];
                    var headBg = darkUI ? [0.23, 0.24, 0.27, 1] : [0.91, 0.93, 0.96, 1];
                    var brdCol = darkUI ? [0.34, 0.36, 0.40, 1] : [0.76, 0.79, 0.84, 1];

                    g.newPath();
                    g.rectPath(0, 0, calW, calH);
                    g.fillPath(g.newBrush(g.BrushType.SOLID_COLOR, bgCol));

                    g.newPath();
                    g.rectPath(0, 0, calW, headH);
                    g.fillPath(g.newBrush(g.BrushType.SOLID_COLOR, headBg));

                    // Weekday headers (Mon..Sun)
                    var wdPen = g.newPen(g.PenType.SOLID_COLOR, darkUI ? [0.74, 0.78, 0.84, 1] : [0.28, 0.32, 0.38, 1], 1);
                    var wkndHeadPen = g.newPen(g.PenType.SOLID_COLOR, darkUI ? [0.96, 0.62, 0.56, 1] : [0.78, 0.26, 0.22, 1], 1);
                    var wds = L.df_weekdays || ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];
                    for (var wc = 0; wc < 7; wc++) {
                        var wStr = wds[wc] || "";
                        var wDim = g.measureString ? g.measureString(wStr, g.font) : { width: wStr.length * 6.5, height: 12 };
                        var wx = wc * cellW + Math.max(2, (cellW - wDim.width) / 2.0);
                        var wy = Math.max(1, (headH - wDim.height) / 2.0 - 0.5);
                        g.drawString(wStr, wc >= 5 ? wkndHeadPen : wdPen, wx, wy, g.font);
                    }

                    var fInt = ymdToInt(draft.fromYMD);
                    var tInt = ymdToInt(draft.toYMD);
                    var ownInt = isFromPane ? fInt : tInt;
                    var otherInt = isFromPane ? tInt : fInt;

                    var rangeBrush = g.newBrush(g.BrushType.SOLID_COLOR, darkUI ? [0.16, 0.52, 0.94, 0.22] : [0.16, 0.54, 0.96, 0.15]);
                    var ownBrush   = g.newBrush(g.BrushType.SOLID_COLOR, [0.15, 0.53, 0.96, 0.95]);
                    var otherBrush = g.newBrush(g.BrushType.SOLID_COLOR, darkUI ? [0.18, 0.50, 0.86, 0.45] : [0.18, 0.52, 0.90, 0.34]);
                    var todayPen   = g.newPen(g.PenType.SOLID_COLOR, [0.24, 0.76, 1.00, 0.90], 1.2);

                    var normPen  = g.newPen(g.PenType.SOLID_COLOR, darkUI ? [0.92, 0.94, 0.97, 1] : [0.12, 0.15, 0.20, 1], 1);
                    var wkndPen  = g.newPen(g.PenType.SOLID_COLOR, darkUI ? [0.98, 0.72, 0.66, 1] : [0.74, 0.22, 0.18, 1], 1);
                    var mutePen  = g.newPen(g.PenType.SOLID_COLOR, darkUI ? [0.46, 0.48, 0.53, 0.8] : [0.62, 0.65, 0.70, 0.85], 1);
                    var selPen   = g.newPen(g.PenType.SOLID_COLOR, [1.0, 1.0, 1.0, 1], 1);

                    var dotGreen = g.newBrush(g.BrushType.SOLID_COLOR, [0.20, 0.88, 0.52, 1.0]);
                    var dotWhite = g.newBrush(g.BrushType.SOLID_COLOR, [1.00, 1.00, 1.00, 0.95]);

                    for (var idx = 0; idx < 42; idx++) {
                        var cell = state.cells[idx];
                        var col = idx % 7;
                        var row = Math.floor(idx / 7);
                        var cx = col * cellW;
                        var cy = headH + row * cellH;
                        var cInt = cell.ymdInt;

                        var inRange = false;
                        if (draft.enabled) {
                            if (fInt > 0 && tInt > 0) inRange = (cInt >= fInt && cInt <= tInt);
                            else if (fInt > 0) inRange = (cInt >= fInt);
                            else if (tInt > 0) inRange = (cInt <= tInt);
                        }
                        var isOwn = (ownInt > 0 && cInt === ownInt);
                        var isOther = (!isOwn && otherInt > 0 && cInt === otherInt);

                        if (inRange && !isOwn) {
                            g.newPath();
                            g.rectPath(cx + 0.5, cy + 1, cellW - 1, cellH - 2);
                            g.fillPath(isOther ? otherBrush : rangeBrush);
                        }
                        if (isOwn) {
                            drawChamferedPillPath(g, cx + 2, cy + 1.5, cellW - 4, cellH - 3, 4);
                            g.fillPath(ownBrush);
                        } else if (cInt === todayInt) {
                            drawChamferedPillPath(g, cx + 2, cy + 1.5, cellW - 4, cellH - 3, 4);
                            g.strokePath(todayPen);
                        }

                        var dStr = String(cell.d);
                        var dDim = g.measureString ? g.measureString(dStr, g.font) : { width: dStr.length * 6.5, height: 12 };
                        var dx = cx + (cellW - dDim.width) / 2.0;
                        var dy = cy + Math.max(0.5, (cellH - dDim.height) / 2.0 - 1.2);
                        var activePen = isOwn ? selPen : (!cell.inMonth ? mutePen : (cell.isWeekend ? wkndPen : normPen));
                        g.drawString(dStr, activePen, dx, dy, g.font);

                        // Emerald dot if active folder contains files on this exact day!
                        if (currentDist.dayCounts[cInt] > 0) {
                            g.newPath();
                            g.ellipsePath(cx + cellW / 2.0 - 1.7, cy + cellH - 4.6, 3.4, 3.4);
                            g.fillPath(isOwn ? dotWhite : dotGreen);
                        }
                    }

                    g.newPath();
                    g.rectPath(0.5, 0.5, calW - 1, calH - 1);
                    g.strokePath(g.newPen(g.PenType.SOLID_COLOR, brdCol, 1.0));
                } catch (eCalDraw) {}
            };

            calCanvas.addEventListener("mousedown", function (ev) {
                if (!ev || ev.clientX === undefined || ev.clientY === undefined) return;
                if (ev.clientY < headH) return;
                var col = Math.floor(ev.clientX / cellW);
                var row = Math.floor((ev.clientY - headH) / cellH);
                if (col < 0 || col > 6 || row < 0 || row > 5) return;
                var picked = state.cells[row * 7 + col];
                if (!picked) return;
                editDate.text = ymdToDMY4(picked.ymd);
                updateOwnPanelTitle(picked.ymd);
                if (!picked.inMonth) {
                    state.viewYear = picked.y;
                    state.viewMonth = picked.m;
                    syncMonthYearControls();
                }
                onUserDateChange(picked.ymd);
            });

            btnPrevM.onClick = function () {
                state.viewMonth--;
                if (state.viewMonth < 1) { state.viewMonth = 12; state.viewYear = Math.max(YEAR_MIN, state.viewYear - 1); }
                syncMonthYearControls();
                repaintCalendar();
            };
            btnNextM.onClick = function () {
                state.viewMonth++;
                if (state.viewMonth > 12) { state.viewMonth = 1; state.viewYear = Math.min(YEAR_MAX, state.viewYear + 1); }
                syncMonthYearControls();
                repaintCalendar();
            };
            ddlM.onChange = function () {
                if (state.syncingDDL || !ddlM.selection) return;
                state.viewMonth = ddlM.selection.index + 1;
                repaintCalendar();
            };
            ddlY.onChange = function () {
                if (state.syncingDDL || !ddlY.selection) return;
                var pickedEntry = state.yearEntries[ddlY.selection.index];
                if (!pickedEntry) return;
                if (pickedEntry.role === "prev") {
                    state.winStartYear = clampYearWinStart(state.winStartYear - 10);
                    state.viewYear = Math.min(state.viewYear, state.winStartYear + YEAR_WINDOW - 1);
                    rebuildYearDropdownWindow();
                    repaintCalendar();
                } else if (pickedEntry.role === "next") {
                    state.winStartYear = clampYearWinStart(state.winStartYear + 10);
                    state.viewYear = Math.max(state.viewYear, state.winStartYear);
                    rebuildYearDropdownWindow();
                    repaintCalendar();
                } else {
                    state.viewYear = pickedEntry.year;
                    repaintCalendar();
                }
            };
            btnClr.onClick = function () {
                editDate.text = "";
                updateOwnPanelTitle("");
                onUserDateChange("");
            };
            btnTdy.onClick = function () {
                setYMDProgrammatically(todayYMD, true);
                onUserDateChange(todayYMD);
            };
            editDate.onChange = function () {
                var raw = String(editDate.text || "").replace(/^\s+|\s+$/g, "");
                if (!raw) {
                    updateOwnPanelTitle("");
                    onUserDateChange("");
                    return;
                }
                var clean = parseFlexibleDateYMD(raw);
                if (clean) {
                    setYMDProgrammatically(clean, true);
                    onUserDateChange(clean);
                }
            };

            syncMonthYearControls();
            return {
                setYMD: setYMDProgrammatically,
                repaint: repaintCalendar,
                editCtrl: editDate
            };
        }

        var stripDF = null;
        var fromPane = null, toPane = null;

        function refreshPopupStatusAndCalendars() {
            draft.enabled = Boolean(chkDFEnable.value);
            draft.modeIdx = ddlDFMode.selection ? ddlDFMode.selection.index : 2;
            currentDist = inspectFolderDateDistribution(draft.modeIdx);
            quickBtns[7].enabled = Boolean(currentDist.hasFolder && currentDist.minYMD);

            if (fromPane) fromPane.repaint();
            if (toPane) toPane.repaint();
            if (!stripDF) return;

            if (currentDist.hasFolder) {
                var spanStr = currentDist.minYMD ?
                    fmtLoc(L.df_folder_span, ymdToDMY4(currentDist.minYMD), ymdToDMY4(currentDist.maxYMD), currentDist.exifFiles) : "";
                var rangeTag = "[" + formatDateRangeFullText(draft, L) + "]  ";
                if (!draft.enabled) {
                    stripDF.setStatus(fmtLoc(L.df_status_off, currentDist.totalFiles) + spanStr, "info");
                } else if (currentDist.matchedFiles > 0) {
                    stripDF.setStatus(rangeTag + fmtLoc(L.df_status_match, currentDist.matchedFiles, currentDist.totalFiles, spanStr), "ok");
                } else {
                    stripDF.setStatus(rangeTag + fmtLoc(L.df_status_zero, currentDist.totalFiles, spanStr), "warn");
                }
            } else {
                if (!draft.enabled) {
                    stripDF.setStatus(fmtLoc(L.df_status_off, "100%"), "info");
                } else {
                    stripDF.setStatus(fmtLoc(L.df_status_nodir, formatDateRangeFullText(draft, L)), "summary");
                }
            }
        }

        fromPane = createVisualCalendarPane(grpCals, L.df_pnl_from, draft.fromYMD, true, function (newFrom) {
            draft.fromYMD = newFrom;
            chkDFEnable.value = true;
            if (newFrom && draft.toYMD && ymdToInt(newFrom) > ymdToInt(draft.toYMD)) {
                draft.toYMD = newFrom;
                toPane.setYMD(newFrom, true);
            }
            refreshPopupStatusAndCalendars();
        });

        toPane = createVisualCalendarPane(grpCals, L.df_pnl_to, draft.toYMD, false, function (newTo) {
            draft.toYMD = newTo;
            chkDFEnable.value = true;
            if (newTo && draft.fromYMD && ymdToInt(newTo) < ymdToInt(draft.fromYMD)) {
                draft.fromYMD = newTo;
                fromPane.setYMD(newTo, true);
            }
            refreshPopupStatusAndCalendars();
        });

        function applyQuickRange(fStr, tStr) {
            chkDFEnable.value = true;
            draft.enabled = true;
            draft.fromYMD = fStr;
            draft.toYMD = tStr;
            fromPane.setYMD(fStr, true);
            toPane.setYMD(tStr, true);
            refreshPopupStatusAndCalendars();
        }

        quickBtns[0].onClick = function () { applyQuickRange(subtractDaysYMD(today, 7), todayYMD); };
        quickBtns[1].onClick = function () { applyQuickRange(subtractMonthsYMD(today, 1), todayYMD); };
        quickBtns[2].onClick = function () { applyQuickRange(subtractMonthsYMD(today, 2), todayYMD); };
        quickBtns[3].onClick = function () { applyQuickRange(subtractMonthsYMD(today, 3), todayYMD); };
        quickBtns[4].onClick = function () { applyQuickRange(subtractMonthsYMD(today, 6), todayYMD); };
        quickBtns[5].onClick = function () { applyQuickRange(subtractMonthsYMD(today, 12), todayYMD); };
        quickBtns[6].onClick = function () {
            var firstOfMonth = today.getFullYear() + "-" + pad2Digits(today.getMonth() + 1) + "-01";
            applyQuickRange(firstOfMonth, todayYMD);
        };
        quickBtns[7].onClick = function () {
            if (currentDist.hasFolder && currentDist.minYMD && currentDist.maxYMD) {
                applyQuickRange(currentDist.minYMD, currentDist.maxYMD);
            }
        };

        chkDFEnable.onClick = refreshPopupStatusAndCalendars;
        ddlDFMode.onChange = refreshPopupStatusAndCalendars;

        // 4. Live Colored Match Preview Strip
        stripDF = makeColoredStatusStrip(dlg, 566, 22, "ok");

        // 5. Action Footer Buttons
        var grpBtns = dlg.add("group");
        grpBtns.orientation = "row";
        grpBtns.alignChildren = ["left", "center"];
        grpBtns.spacing = 8;

        var btnDFReset = grpBtns.add("button", undefined, L.df_btn_reset);
        btnDFReset.preferredSize = [140, 26];

        var grpBtnsSp = grpBtns.add("group");
        grpBtnsSp.alignment = ["fill", "center"];

        var btnDFCancel = grpBtns.add("button", undefined, L.btn_cancel, { name: "cancel" });
        btnDFCancel.preferredSize = [96, 26];

        var btnDFApply = grpBtns.add("button", undefined, L.df_btn_apply, { name: "ok" });
        btnDFApply.preferredSize = [165, 26];

        btnDFReset.onClick = function () {
            dlg.close(2);
        };

        btnDFApply.onClick = function () {
            var typedF = parseFlexibleDateYMD(fromPane.editCtrl.text);
            var typedT = parseFlexibleDateYMD(toPane.editCtrl.text);
            draft.fromYMD = String(fromPane.editCtrl.text || "").replace(/^\s+|\s+$/g, "") ? (typedF || draft.fromYMD) : "";
            draft.toYMD   = String(toPane.editCtrl.text || "").replace(/^\s+|\s+$/g, "") ? (typedT || draft.toYMD) : "";
            if (draft.fromYMD && draft.toYMD && ymdToInt(draft.fromYMD) > ymdToInt(draft.toYMD)) {
                var sw = draft.fromYMD;
                draft.fromYMD = draft.toYMD;
                draft.toYMD = sw;
            }
            draft.enabled = Boolean(chkDFEnable.value) && Boolean(draft.fromYMD || draft.toYMD);
            draft.modeIdx = ddlDFMode.selection ? ddlDFMode.selection.index : 2;
            dlg.close(1);
        };

        refreshPopupStatusAndCalendars();

        var resCode = dlg.show();
        if (resCode === 1) {
            dateFilterState.enabled = draft.enabled;
            dateFilterState.modeIdx = draft.modeIdx;
            dateFilterState.fromYMD = draft.fromYMD;
            dateFilterState.toYMD   = draft.toYMD;
            reapplyDateFilterFast();
            persistCurrentState();
        } else if (resCode === 2) {
            dateFilterState.enabled = false;
            reapplyDateFilterFast();
            persistCurrentState();
        }
    }

    btnDateFilter.onClick = function () {
        tryApplyManualPathInput(txtSourcePath.text, false, false);
        openDateFilterDialog();
    };

    btnCheckFiles.onClick = function () {
        tryApplyManualPathInput(txtSourcePath.text, false, false);
        if (sourceMode !== "folder" || !currentFolder || !currentFolder.exists) return;
        refreshSourceInspection(false, true);
        var unmArr = (sourceState.isFaceBackFolders && sourceState.unmatchedFaceFiles) ? sourceState.unmatchedFaceFiles : [];
        if (sourceState.brokenFiles.length === 0 && sourceState.mismatchedFiles.length === 0 && unmArr.length === 0) {
            alert(
                fmtLoc(L.msg_preflight_ok, (sourceState.pdfCount + sourceState.rasterCount), sourceState.items.length),
                L.title_preflight
            );
        } else {
            var msg = [];
            if (sourceState.brokenFiles.length > 0) {
                msg.push(fmtLoc(L.msg_preflight_broken, sourceState.brokenFiles.length, sourceState.brokenFiles.slice(0, 10).join("\n  • ")));
            }
            if (unmArr.length > 0) {
                msg.push(fmtLoc(L.warn_unmatched_backs, unmArr.length, unmArr.slice(0, 10).join(", ")));
            }
            if (sourceState.mismatchedFiles.length > 0) {
                msg.push(fmtLoc(L.msg_preflight_mismatch, sourceState.mismatchedFiles.length, sourceState.mismatchedFiles.slice(0, 10).join("\n  • ")));
                msg.push(L.msg_preflight_tip);
            }
            alert(msg.join("\n\n"), L.title_preflight);
        }
    };

    btnReadFromSrc.onClick = function () {
        tryApplyManualPathInput(txtSourcePath.text, false, false);
        if (sourceState.firstDim && sourceState.firstDim.valid) {
            applyMeasuredDimToInputs(sourceState.firstDim);
            updateAllCalculations();
        } else {
            btnBrowseSource.onClick();
        }
    };

    // ------------------------------------------------------------------------
    // 11. ONE-CLICK JOB PRESETS MANAGEMENT
    // ------------------------------------------------------------------------
    var isUpdatingPresetsDDL = false;

    function captureJobPreset(nameStr) {
        var p = collectParams();
        return {
            name: nameStr,
            unit: p.unit,
            schemeIdx: p.schemeIdx,
            sidesIdx: p.sidesIdx,
            rotBack180: p.rotBack180,
            copies: p.copies,
            multiSizeMode: p.multiSizeMode,
            cardW: p.cardW,
            cardH: p.cardH,
            fitIdx: p.fitIdx,
            inset: p.inset,
            autoRotIdx: p.autoRotIdx,
            sheetW: p.sheetW,
            sheetH: p.sheetH,
            autoGrid: p.autoGrid,
            cols: p.cols,
            rows: p.rows,
            gapX: p.gapX,
            gapY: p.gapY,
            marginX: p.marginX,
            marginY: p.marginY,
            drawMarks: p.drawMarks,
            bleed: p.bleed,
            offset: p.offset,
            markLen: p.markLen,
            markWeight: p.markWeight,
            drawSlug: p.drawSlug
        };
    }

    function applyJobPreset(jp) {
        if (!jp) return;
        if (jp.unit && jp.unit !== currentUnit) {
            currentUnit = (jp.unit === "in") ? "in" : "mm";
            rdoMM.value = (currentUnit === "mm");
            rdoIN.value = (currentUnit === "in");
            updateSizePresetButtonLabels();
        }
        if (jp.schemeIdx !== undefined && jp.schemeIdx < ddlScheme.items.length) ddlScheme.selection = jp.schemeIdx;
        if (jp.sidesIdx !== undefined && jp.sidesIdx < ddlSides.items.length) ddlSides.selection = jp.sidesIdx;
        if (jp.rotBack180 !== undefined) chkRotBack180.value = Boolean(jp.rotBack180);
        if (jp.copies !== undefined) editCopies.text = String(jp.copies);
        if (jp.multiSizeMode !== undefined && jp.multiSizeMode < ddlMultiSize.items.length) ddlMultiSize.selection = jp.multiSizeMode;
        if (jp.cardW !== undefined) editCardW.text = String(jp.cardW);
        if (jp.cardH !== undefined) editCardH.text = String(jp.cardH);
        if (jp.fitIdx !== undefined && jp.fitIdx < ddlFit.items.length) ddlFit.selection = jp.fitIdx;
        if (jp.inset !== undefined) editInset.text = String(jp.inset);
        if (jp.autoRotIdx !== undefined && jp.autoRotIdx < ddlAutoRot.items.length) ddlAutoRot.selection = jp.autoRotIdx;
        if (jp.sheetW !== undefined) editSheetW.text = String(jp.sheetW);
        if (jp.sheetH !== undefined) editSheetH.text = String(jp.sheetH);
        if (jp.autoGrid !== undefined) chkAutoGrid.value = Boolean(jp.autoGrid);
        if (jp.cols !== undefined) editCols.text = String(jp.cols);
        if (jp.rows !== undefined) editRows.text = String(jp.rows);
        if (jp.gapX !== undefined) editGapX.text = String(jp.gapX);
        if (jp.gapY !== undefined) editGapY.text = String(jp.gapY);
        if (jp.marginX !== undefined) editMarginX.text = String(jp.marginX);
        if (jp.marginY !== undefined) editMarginY.text = String(jp.marginY);
        if (jp.drawMarks !== undefined) chkMarks.value = Boolean(jp.drawMarks);
        if (jp.bleed !== undefined) editBleed.text = String(jp.bleed);
        if (jp.offset !== undefined) editOffset.text = String(jp.offset);
        if (jp.markLen !== undefined) editMarkLen.text = String(jp.markLen);
        if (jp.markWeight !== undefined) editMarkWt.text = String(jp.markWeight);
        if (jp.drawSlug !== undefined) chkSlug.value = Boolean(jp.drawSlug);

        appState.selectedPreset = jp.name;
        previewFlatIdx = 0;
        refreshPresetsUI();
        updateAllCalculations();
        persistCurrentState();
    }

    function refreshPresetsUI() {
        var list = appState.jobPresets || [];
        for (var q = 0; q < QUICK_SLOT_COUNT; q++) {
            var btn = quickSlotBtns[q];
            if (q < list.length) {
                var jp = list[q];
                var act = (appState.selectedPreset === jp.name);
                var nm = jp.name;
                var maxC = act ? 17 : 19;
                if (nm.length > maxC) nm = nm.substring(0, maxC - 1) + "…";
                btn.text = (act ? "★ " : "") + nm;
                btn.helpTip = jp.name + "\n" + jp.cardW + "×" + jp.cardH + " -> " + jp.sheetW + "×" + jp.sheetH + " " + (jp.unit || "mm");
            } else {
                btn.text = L.slot_empty + (q + 1);
                btn.helpTip = "";
            }
        }

        isUpdatingPresetsDDL = true;
        ddlPresets.removeAll();
        var selIdx = 0;
        for (var i = 0; i < list.length; i++) {
            ddlPresets.add("item", (i + 1) + ". " + list[i].name);
            if (list[i].name === appState.selectedPreset) selIdx = i;
        }
        if (list.length > 0) ddlPresets.selection = selIdx;
        isUpdatingPresetsDDL = false;

        btnUpdPreset.enabled = (list.length > 0);
        btnPinPreset.enabled = (list.length > 1);
        btnDelPreset.enabled = (list.length > 0);
    }

    function promptSaveNewPreset() {
        var p = collectParams();
        var schShort = ["N-Up", "Repeat", "CutStack"][p.schemeIdx] || "N-Up";
        var defNm = p.cardW + "×" + p.cardH + " -> " + p.sheetW + "×" + p.sheetH + " (" + schShort + ")";
        var entered = prompt(L.prompt_preset_name, defNm);
        if (!entered) return;
        var clean = entered.replace(/^\s+|\s+$/g, "");
        if (!clean) return;

        var snap = captureJobPreset(clean);
        var found = -1;
        for (var i = 0; i < appState.jobPresets.length; i++) {
            if (appState.jobPresets[i].name === clean) { found = i; break; }
        }
        if (found >= 0) appState.jobPresets[found] = snap;
        else appState.jobPresets.push(snap);
        appState.selectedPreset = clean;
        persistCurrentState();
        refreshPresetsUI();
    }

    for (var qi = 0; qi < QUICK_SLOT_COUNT; qi++) {
        (function (slotIdx) {
            quickSlotBtns[slotIdx].onClick = function () {
                if (appState.jobPresets && slotIdx < appState.jobPresets.length) {
                    applyJobPreset(appState.jobPresets[slotIdx]);
                } else {
                    promptSaveNewPreset();
                }
            };
        })(qi);
    }

    ddlPresets.onChange = function () {
        if (isUpdatingPresetsDDL || !ddlPresets.selection) return;
        var idx = ddlPresets.selection.index;
        if (appState.jobPresets && idx >= 0 && idx < appState.jobPresets.length) {
            applyJobPreset(appState.jobPresets[idx]);
        }
    };

    btnSavePreset.onClick = promptSaveNewPreset;

    btnUpdPreset.onClick = function () {
        if (!ddlPresets.selection || !appState.jobPresets.length) return;
        var idx = ddlPresets.selection.index;
        var target = appState.jobPresets[idx];
        if (!confirm(fmtLoc(L.confirm_preset_upd, target.name))) return;
        appState.jobPresets[idx] = captureJobPreset(target.name);
        appState.selectedPreset = target.name;
        persistCurrentState();
        refreshPresetsUI();
    };

    btnPinPreset.onClick = function () {
        if (!ddlPresets.selection || appState.jobPresets.length <= 1) return;
        var idx = ddlPresets.selection.index;
        if (idx <= 0) return;
        var item = appState.jobPresets.splice(idx, 1)[0];
        appState.jobPresets.unshift(item);
        appState.selectedPreset = item.name;
        persistCurrentState();
        refreshPresetsUI();
    };

    btnDelPreset.onClick = function () {
        if (!ddlPresets.selection || !appState.jobPresets.length) return;
        var idx = ddlPresets.selection.index;
        var target = appState.jobPresets[idx];
        if (!confirm(fmtLoc(L.confirm_preset_del, target.name))) return;
        appState.jobPresets.splice(idx, 1);
        appState.selectedPreset = appState.jobPresets.length ? appState.jobPresets[0].name : "";
        persistCurrentState();
        refreshPresetsUI();
    };

    // ------------------------------------------------------------------------
    // 12. UNIT CONVERSION, LANGUAGE SWITCHING & BUTTON WIRING
    // ------------------------------------------------------------------------
    function convertEditValue(editCtrl, toInches, dec) {
        var t = String(editCtrl.text || "").replace(/^\s+|\s+$/g, "");
        if (!t || t.toLowerCase() === "auto" || t.toLowerCase() === "авто") return;
        var v = parseNum(t, NaN);
        if (isNaN(v)) return;
        editCtrl.text = String(toInches ? mmToIn(v, dec) : inToMm(v, dec));
    }

    function switchUnits(nextUnit) {
        if (nextUnit === currentUnit) return;
        var toIn = (nextUnit === "in");
        currentUnit = nextUnit;
        convertEditValue(editCardW, toIn, toIn ? 3 : 1);
        convertEditValue(editCardH, toIn, toIn ? 3 : 1);
        convertEditValue(editSheetW, toIn, toIn ? 3 : 1);
        convertEditValue(editSheetH, toIn, toIn ? 3 : 1);
        convertEditValue(editInset, toIn, toIn ? 2 : 1);
        convertEditValue(editGapX, toIn, toIn ? 2 : 1);
        convertEditValue(editGapY, toIn, toIn ? 2 : 1);
        convertEditValue(editMarginX, toIn, toIn ? 3 : 1);
        convertEditValue(editMarginY, toIn, toIn ? 3 : 1);
        convertEditValue(editBleed, toIn, toIn ? 2 : 1);
        convertEditValue(editOffset, toIn, toIn ? 2 : 1);
        convertEditValue(editMarkLen, toIn, toIn ? 2 : 1);
        updateSizePresetButtonLabels();
        refreshSourceInspection(false, false);
        updateAllCalculations();
    }

    rdoMM.onClick = function () { switchUnits("mm"); };
    rdoIN.onClick = function () { switchUnits("in"); };

    function rebuildDropdownItems(ddl, itemsArr) {
        var prev = ddl.selection ? ddl.selection.index : 0;
        ddl.removeAll();
        for (var i = 0; i < itemsArr.length; i++) ddl.add("item", itemsArr[i]);
        ddl.selection = (prev >= 0 && prev < ddl.items.length) ? prev : 0;
    }

    function applyLanguage(langCode) {
        currentLang = (langCode && LOC[langCode]) ? langCode : "en";
        appState.lang = currentLang;
        L = LOC[currentLang];
        localizeDefaultPresets(appState, currentLang);

        var prevLoc = null;
        try { if (win.visible && win.location) prevLoc = [win.location[0], win.location[1]]; } catch (e) {}

        win.text = L.title;
        lblUnits.text = L.lbl_units;
        lblLang.text = L.lbl_lang;
        pnlPresets.text = L.pnl_presets;
        lblPreset.text = L.lbl_preset;
        btnSavePreset.text = L.btn_preset_save;
        btnUpdPreset.text = L.btn_preset_upd;
        btnPinPreset.text = L.btn_preset_pin;
        btnDelPreset.helpTip = L.tip_preset_del;

        pnlSource.text = L.pnl_source;
        rdoSrcPdf.text = L.rdo_pdf;
        rdoSrcFolder.text = L.rdo_folder;
        chkSubfolders.text = L.chk_subfolders;
        chkSubfolders.helpTip = L.tip_subfolders;
        txtSourcePath.helpTip = L.tip_source_path;
        btnCheckFiles.text = L.btn_check;
        btnCheckFiles.helpTip = L.tip_check;
        btnBrowseSource.text = (sourceMode === "folder") ? L.btn_browse_dir : L.btn_browse_pdf;
        btnRescanSource.helpTip = L.tip_rescan;
        updateDateFilterButtonUI();

        pnlScheme.text = L.pnl_scheme;
        lblScheme.text = L.lbl_scheme;
        rebuildDropdownItems(ddlScheme, L.schemes);
        lblSides.text = L.lbl_sides;
        rebuildDropdownItems(ddlSides, L.sides);
        chkRotBack180.text = L.chk_rot_back;
        lblCopies.text = L.lbl_copies;
        lblTotalItems.text = L.lbl_total_items;

        pnlCard.text = L.pnl_card;
        lblCardW.text = L.lbl_card_w;
        lblCardH.text = L.lbl_card_h;
        btnReadFromSrc.text = L.btn_from_src;
        btnReadFromSrc.helpTip = L.tip_from_src;
        lblPhotoPresets.text = L.lbl_photo_presets;
        lblMultiSize.text = L.lbl_multisize;
        rebuildDropdownItems(ddlMultiSize, L.multisize_modes);
        lblFit.text = L.lbl_fit;
        rebuildDropdownItems(ddlFit, L.fits);
        lblInset.text = L.lbl_inset;
        lblAutoRot.text = L.lbl_autorot;
        rebuildDropdownItems(ddlAutoRot, L.autorots);

        pnlSheet.text = L.pnl_sheet;
        lblSheetW.text = L.lbl_sheet_w;
        lblSheetH.text = L.lbl_sheet_h;
        chkAutoGrid.text = L.chk_auto_grid;
        lblCols.text = L.lbl_cols;
        lblRows.text = L.lbl_rows;
        btnCalcAutoGrid.text = L.btn_auto_grid;
        lblGaps.text = L.lbl_gaps;
        lblMargins.text = L.lbl_margins;
        btnCenterMargins.text = L.btn_center;
        chkMarks.text = L.chk_marks;
        lblBleed.text = L.lbl_bleed;
        btnBleed2.helpTip = fmtLoc(L.tip_bleed_preset, "2");
        btnBleed25.helpTip = fmtLoc(L.tip_bleed_preset, "2.5");
        btnBleed3.helpTip = fmtLoc(L.tip_bleed_preset, "3");
        lblOffset.text = L.lbl_offset;
        lblMarkLen.text = L.lbl_mark_len;
        lblMarkWt.text = L.lbl_mark_wt;
        chkSlug.text = L.chk_slug;

        lblTheme.text = L.lbl_theme;
        rebuildDropdownItems(ddlTheme, L.themes);
        btnFlipSheetPrev.text = L.btn_flip_sheet;
        btnCancel.text = L.btn_cancel;
        btnImpose.text = L.btn_impose;

        refreshPresetsUI();
        refreshSourceInspection(false, false);
        updateAllCalculations();

        if (win.visible) {
            try { win.layout.layout(true); } catch (eL) {}
            if (prevLoc) { try { win.location = prevLoc; } catch (eSL) {} }
        }
        persistCurrentState();
    }

    ddlLang.onChange = function () {
        if (!ddlLang.selection) return;
        var idx = ddlLang.selection.index;
        if (idx >= 0 && idx < LANG_LIST.length) {
            applyLanguage(LANG_LIST[idx].code);
        }
    };

    for (var cbIdx = 0; cbIdx < 4; cbIdx++) {
        (function (idx) {
            cardPresetBtns[idx].onClick = function () {
                var arr = (currentUnit === "in") ? CARD_PRESETS_IN : CARD_PRESETS_MM;
                editCardW.text = arr[idx][0];
                editCardH.text = arr[idx][1];
                updateAllCalculations();
            };
            sheetPresetBtns[idx].onClick = function () {
                var arr = (currentUnit === "in") ? SHEET_PRESETS_IN : SHEET_PRESETS_MM;
                editSheetW.text = arr[idx][0];
                editSheetH.text = arr[idx][1];
                updateAllCalculations();
            };
        })(cbIdx);
    }

    for (var pbIdx = 0; pbIdx < photoPresetBtns.length; pbIdx++) {
        (function (idx) {
            photoPresetBtns[idx].onClick = function () {
                var isIn = (currentUnit === "in");
                var pArr = isIn ? PHOTO_TRIM_IN : PHOTO_TRIM_MM;
                var bl = Math.max(0, parseNum(editBleed.text, 0));
                var dec = isIn ? 3 : 1;
                var newW = parseFloat(fmtNum(pArr[idx][0] + bl * 2, dec));
                var newH = parseFloat(fmtNum(pArr[idx][1] + bl * 2, dec));
                editCardW.text = String(newW);
                editCardH.text = String(newH);

                // Ensure proportional scaling (Fill) instead of 100% raw scale
                if (ddlFit.selection && ddlFit.selection.index === 3) {
                    ddlFit.selection = 0;
                }
                // Ensure Auto-Rotate is active for mixed portrait/landscape photos
                if (ddlAutoRot.selection && ddlAutoRot.selection.index === 2) {
                    ddlAutoRot.selection = 0;
                }
                // Auto-orient print sheet for maximum photo yield per sheet when Auto-Grid is enabled (and not in Multi-Size)!
                if (chkAutoGrid.value && (!ddlMultiSize.selection || ddlMultiSize.selection.index === 0)) {
                    var sW = parseNum(editSheetW.text, 0);
                    var sH = parseNum(editSheetH.text, 0);
                    var gX = parseNum(editGapX.text, 0);
                    var gY = parseNum(editGapY.text, 0);
                    var mSp = chkMarks.value ? (parseNum(editOffset.text, 0) + parseNum(editMarkLen.text, 0)) : 0;
                    var fCur = calcAutoGridDimensions(sW, sH, newW, newH, gX, gY, mSp);
                    var fRot = calcAutoGridDimensions(sH, sW, newW, newH, gX, gY, mSp);
                    if (fRot.cols * fRot.rows > fCur.cols * fCur.rows) {
                        var tmpS = editSheetW.text;
                        editSheetW.text = editSheetH.text;
                        editSheetH.text = tmpS;
                    }
                }
                updateAllCalculations();
            };
        })(pbIdx);
    }

    btnSwapCard.onClick = function () {
        var t = editCardW.text;
        editCardW.text = editCardH.text;
        editCardH.text = t;
        updateAllCalculations();
    };

    function swapSheetOrientation() {
        var t = editSheetW.text;
        editSheetW.text = editSheetH.text;
        editSheetH.text = t;
        updateAllCalculations();
    }
    btnSwapSheet.onClick = swapSheetOrientation;
    btnFlipSheetPrev.onClick = swapSheetOrientation;

    btnCalcAutoGrid.onClick = function () {
        var p = collectParams();
        var fit1 = calcAutoGridDimensions(p.sheetW, p.sheetH, p.cardW, p.cardH, p.gapX, p.gapY, p.markSpace);
        var fit2 = calcAutoGridDimensions(p.sheetH, p.sheetW, p.cardW, p.cardH, p.gapX, p.gapY, p.markSpace);
        if (fit2.cols * fit2.rows > fit1.cols * fit1.rows) {
            var tmp = editSheetW.text;
            editSheetW.text = editSheetH.text;
            editSheetH.text = tmp;
            fit1 = fit2;
        }
        if (fit1.cols >= 1 && fit1.rows >= 1) {
            editCols.text = String(fit1.cols);
            editRows.text = String(fit1.rows);
        }
        updateAllCalculations();
    };

    function applyQuickBleedMM(mmVal) {
        editBleed.text = (currentUnit === "in") ? String(mmToIn(mmVal, 3)) : String(mmVal);
        updateAllCalculations();
    }
    btnBleed2.onClick  = function () { applyQuickBleedMM(2); };
    btnBleed25.onClick = function () { applyQuickBleedMM(2.5); };
    btnBleed3.onClick  = function () { applyQuickBleedMM(3); };

    btnZeroGaps.onClick = function () {
        editGapX.text = "0";
        editGapY.text = "0";
        updateAllCalculations();
    };

    btnCenterMargins.onClick = function () {
        editMarginX.text = "Auto";
        editMarginY.text = "Auto";
        updateAllCalculations();
    };

    btnFirstFlat.onClick = function () { if (previewFlatIdx > 0) { previewFlatIdx = 0; updateAllCalculations(); } };
    btnPrevFlat.onClick  = function () { if (previewFlatIdx > 0) { previewFlatIdx--; updateAllCalculations(); } };
    btnNextFlat.onClick  = function () { if (currentPlan && previewFlatIdx < currentPlan.flats.length - 1) { previewFlatIdx++; updateAllCalculations(); } };
    btnLastFlat.onClick  = function () { if (currentPlan && currentPlan.flats.length > 0) { previewFlatIdx = currentPlan.flats.length - 1; updateAllCalculations(); } };

    var allInputs = [editCopies, editTotalItems, editCardW, editCardH, editInset, editSheetW, editSheetH, editCols, editRows, editGapX, editGapY, editMarginX, editMarginY, editBleed, editOffset, editMarkLen, editMarkWt];
    for (var ai = 0; ai < allInputs.length; ai++) {
        allInputs[ai].onChange = updateAllCalculations;
        allInputs[ai].onChanging = updateAllCalculations;
    }

    var allToggles = [chkRotBack180, chkAutoGrid, chkMarks, chkSlug];
    for (var ti = 0; ti < allToggles.length; ti++) {
        allToggles[ti].onClick = updateAllCalculations;
    }

    ddlScheme.onChange = function () { previewFlatIdx = 0; updateAllCalculations(); };
    ddlSides.onChange  = function () { previewFlatIdx = 0; updateAllCalculations(); };
    ddlMultiSize.onChange = function () {
        previewFlatIdx = 0;
        var isMultiOn = Boolean(ddlMultiSize.selection && ddlMultiSize.selection.index > 0);
        if (isMultiOn) {
            if (ddlFit.selection && ddlFit.selection.index === 3) ddlFit.selection = 0;
            if (sourceMode === "folder" && currentFolder && currentFolder.exists && !chkSubfolders.value) {
                var hasChildFolder = false;
                try {
                    var subCheck = currentFolder.getFiles();
                    for (var sci = 0; sci < subCheck.length; sci++) {
                        if (subCheck[sci] instanceof Folder) { hasChildFolder = true; break; }
                    }
                } catch (eSC) {}
                if (hasChildFolder) {
                    chkSubfolders.value = true;
                    includeSubfolders = true;
                    refreshSourceInspection(false, false);
                    persistCurrentState();
                    return;
                }
            }
        }
        updateAllCalculations();
        persistCurrentState();
    };
    ddlFit.onChange    = updateAllCalculations;
    ddlAutoRot.onChange = function () { refreshSourceInspection(false, false); };
    ddlTheme.onChange  = function () { updateAllCalculations(); persistCurrentState(); };

    function persistCurrentState() {
        var p = collectParams();
        appState.lang = currentLang;
        appState.lastSettings = {
            unit: p.unit,
            sourceMode: sourceMode,
            includeSubfolders: Boolean(chkSubfolders.value),
            dateModeIdx: dateFilterState.modeIdx,
            dateFromYMD: dateFilterState.fromYMD,
            dateToYMD: dateFilterState.toYMD,
            pdfPath: currentPdfFile ? currentPdfFile.fsName : lastRememberedPdfPath,
            folderPath: currentFolder ? currentFolder.fsName : lastRememberedFolderPath,
            schemeIdx: p.schemeIdx,
            sidesIdx: p.sidesIdx,
            rotBack180: p.rotBack180,
            copies: p.copies,
            totalItems: p.totalItems,
            multiSizeMode: p.multiSizeMode,
            cardW: p.cardW,
            cardH: p.cardH,
            fitIdx: p.fitIdx,
            inset: p.inset,
            autoRotIdx: p.autoRotIdx,
            sheetW: p.sheetW,
            sheetH: p.sheetH,
            autoGrid: p.autoGrid,
            cols: p.cols,
            rows: p.rows,
            gapX: p.gapX,
            gapY: p.gapY,
            marginX: p.marginX,
            marginY: p.marginY,
            drawMarks: p.drawMarks,
            bleed: p.bleed,
            offset: p.offset,
            markLen: p.markLen,
            markWeight: p.markWeight,
            drawSlug: p.drawSlug,
            themeIdx: p.themeIdx
        };
        saveAppState(appState);
    }

    // Validate everything cleanly on "IMPOSE" click before closing dialog (SINGLE consolidated warning popup!)
    btnImpose.onClick = function () {
        // First pick up any manually typed/pasted path in txtSourcePath!
        tryApplyManualPathInput(txtSourcePath.text, false, false);

        if (sourceMode === "pdf") {
            if (!currentPdfFile || !currentPdfFile.exists) {
                btnBrowseSource.onClick();
                if (!currentPdfFile || !currentPdfFile.exists) return;
            }
        } else {
            if (!currentFolder || !currentFolder.exists) {
                btnBrowseSource.onClick();
                if (!currentFolder || !currentFolder.exists) return;
            }
            if (!sourceState.deepChecked) {
                refreshSourceInspection(false, true);
            }
            if (sourceState.items.length === 0) {
                if (sourceState.totalScannedFiles > 0 && sourceState.dateFilterActive) {
                    alert(fmtLoc(L.src_err_date_empty, formatDateRangeFullText(dateFilterState), sourceState.totalScannedFiles));
                } else {
                    alert(L.err_no_valid_dir);
                }
                return;
            }
        }

        if (sourceState.items.length === 0) {
            alert(L.err_no_pages);
            return;
        }

        var p = collectParams();
        var plan = buildPlanFromParams(sourceState.items, p);
        var pf = runPreflightCheck(p, plan);

        if (!pf.ok) {
            alert(L.err_geom_prefix + pf.errors.join("\n• "), L.title_preflight_err);
            return;
        }

        // Consolidate ALL warnings (large batch > 100, broken/mismatched files, geometry warnings) into ONE single dialog!
        var confirmItems = [];
        var itemsToImpose = Math.min(p.totalItems, sourceState.items.length);
        if (itemsToImpose > LARGE_BATCH_WARN_THRESHOLD) {
            confirmItems.push(fmtLoc(L.warn_large_batch, itemsToImpose, plan.physicalSheets));
        }

        if (sourceMode === "folder") {
            if (sourceState.brokenFiles.length > 0) {
                var brkLine = fmtLoc(L.warn_impose_broken, sourceState.brokenFiles.length, sourceState.brokenFiles.slice(0, 5).join(", "));
                confirmItems.push(brkLine.replace(/^[•\s]+/, ""));
            }
            if (p.sidesIdx > 0 && sourceState.isFaceBackFolders && sourceState.unmatchedFaceFiles && sourceState.unmatchedFaceFiles.length > 0) {
                confirmItems.push(fmtLoc(L.warn_unmatched_backs, sourceState.unmatchedFaceFiles.length, sourceState.unmatchedFaceFiles.slice(0, 5).join(", ")));
            }
            if (!plan.isMultiSize && sourceState.mismatchedFiles.length > 0) {
                var misLine = fmtLoc(L.warn_impose_mismatch, sourceState.mismatchedFiles.length, sourceState.mismatchedFiles.slice(0, 5).join(", "));
                confirmItems.push(misLine.replace(/^[•\s]+/, ""));
            }
        }

        if (pf.geomWarnings && pf.geomWarnings.length > 0) {
            for (var gw = 0; gw < pf.geomWarnings.length; gw++) {
                confirmItems.push(pf.geomWarnings[gw]);
            }
        }

        if (confirmItems.length > 0) {
            var proceedW = confirm(L.confirm_warn_prefix + confirmItems.join("\n\n• ") + L.confirm_warn_suffix);
            if (!proceedW) return;
        }

        persistCurrentState();
        win.close(1);
    };

    // Initial UI Render
    updateSizePresetButtonLabels();
    refreshPresetsUI();
    refreshSourceInspection(false, false);
    updateAllCalculations();

    if (win.show() === 1) {
        var finalParams = collectParams();
        var finalPlan = buildPlanFromParams(sourceState.items, finalParams);
        executeFastImposition(finalPlan, finalParams);
    }
})();
