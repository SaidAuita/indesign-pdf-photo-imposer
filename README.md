# PDF & Photo Imposer for Adobe InDesign (`v8.13`)

> **Fast, lightweight, all-in-one PDF & Batch Photo Folder Imposition script (`PDF_Photo_Imposer.jsx`) for Adobe InDesign** — featuring **Live Vector Preview**, **Live Imposed Block & Crop Marks + Info Footprint Indicator**, **Ultra-Fast Hybrid `O(1)` PDF Page Counting** (500-page PDF verified in just 3 probes), **Auto `face`/`back` Duplex Subfolder Pairing**, **Multi-Size 2-Stage Guillotine Through-Cut Packing**, **8 Standard Photo Formats (+Bleed)**, **EXIF-Safe Auto-Rotation**, **Dual-Calendar Date Filter**, **Lossless WhatsApp JPEG Repair**, **Step & Repeat / Cut & Stack / Duplex `4+4`**, **Pre-Flight Checker**, and **10-Language UI**.

[![GitHub release](https://img.shields.io/github/v/release/SaidAuita/indesign-pdf-photo-imposer?style=flat-square&color=2ea44f)](https://github.com/SaidAuita/indesign-pdf-photo-imposer/releases)
[![Adobe InDesign](https://img.shields.io/badge/Adobe%20InDesign-CC%202020%E2%80%932026-ff3366?style=flat-square)](https://ph-cu-s.com/tools/adobe-indesign-pdf-imposition)
[![License](https://img.shields.io/badge/License-Open%20Source-blue?style=flat-square)](https://github.com/SaidAuita/indesign-pdf-photo-imposer)

[🇷🇺 Читать описание на русском языке](#-описание-на-русском-языке-v813)

---

## 🚀 What's New in `v8.09 – v8.13`

* **Live Imposed Block & Marks + Info Footprint Strip (`v8.13`)**: Displays both the **pure imposed block size** (without crop marks) and the **full printable footprint with crop marks + info slug** right below the sheet counter in Panel 2 — highlighted in **green** when everything fits the sheet, or **red** if the block, crop marks, or info slug exceed the paper edges.
* **Ultra-Fast Hybrid `O(1)` PDF Page Counting (`v8.12`)**: Replaces full binary-search probing (`10–18` `place()` calls per PDF) with a `< 1 ms` binary header/tail predictor (`64 KB` head + `192 KB` tail via `f.length`, supporting `/Linearized /N`, `/Type /Pages /Count`, and Acrobat incremental updates) plus `O(1)` verification (**1 probe** for 1-page PDFs, **2 probes** for any N-page PDF — a 500-page PDF is verified in 3 total probes including page 1 measurement), with automatic `O(log N)` fallback for compressed PDF 1.5+ `ObjStm`.
* **Instant Last Folder / PDF Memory (`v8.11`)**: Immediately persists the selected or pasted folder/PDF path and pre-fills it on next launch (keeping startup instant with zero hidden documents).
* **Compact `20 mm` Pasteboard Margins (`v8.10`)**: Reduced newly created imposition document pasteboard margins from `587.5 mm` to a crisp `20 mm` for comfortable vertical page scrolling (with compact `14 mm` helper frames for `180°` back rotation).
* **Automatic `face` / `back` Duplex Subfolder Pairing (`v8.09`)**: Selecting a folder containing `face`/`back` (or `front`/`back`, `лицо`/`оборот`) subfolders automatically enables **`4+4`** duplex mode: if `back/` contains **1 file**, it is applied as a **shared common back** for all fronts; if `back/` contains **multiple files**, each back is automatically matched to its front **by filename** (ignoring extensions and `_face`/`_back` suffixes, warning on unmatched fronts).

---

## 📸 Interface & Real InDesign Output

### 1. Unified Dashboard with Live Vector Preview, Sheet Counter & Print Footprint Strip
![PDF & Photo Imposer v8.13 English Interface](images/PDF_Photo_Imposer_en.png)
*Unified dashboard (`v8.13`, English UI) showing live vector sheet preview, physical sheet count bar, green/red printable footprint indicator (pure imposed block vs. with crop marks + info slug), 8 one-click photo formats, and 10-language selector.*

### 2. Batch Photo Grid (`100×150 mm + 2 mm bleed`) with Auto-Rotation & Proportional Fill
![Batch Photo Grid Output in Adobe InDesign](images/PDF_Photo_Imposer_02.png)
*Ready-to-print sheet generated directly in Adobe InDesign: mixed portrait/landscape camera photos automatically rotated (`±90°` EXIF-safe) and proportionally fitted with bleed, crop marks, and registration info slug.*

### 3. Mixed Multi-Size Sheet with 2-Stage Guillotine Through-Cuts (`100×150` + `130×180`)
![Guillotine Multi-Size Imposition in Adobe InDesign](images/PDF_Photo_Imposer_03.png)
*Mixed photo sizes automatically grouped into clean horizontal/vertical strips so every first-stage guillotine cut goes straight from edge to edge without crossing any adjacent photo, with safe non-overlapping crop marks.*

---

## ✨ Key Features

### 1. Multi-Size Batch Imposition & 2-Stage Guillotine Cutting
Print mixed orders from a single folder or size-named subfolders (e.g., `100×150/`, `150×200/`, `200×300/`) in one pass:
* **Automatic Format Detection**: Reads target print size from **subfolder names** (`100x150/`, `13x18/`, `15x15/`), **filenames** (`IMG_01_100x150.jpg`, `photo_15x20cm.jpg`), or **DPI / PDF physical metadata** (automatically adding `2 × Bleed` to trim sizes without double-bleeding print-ready PDFs).
* **Mode 2 — Separate Sheets per Size Group**: Groups images by format and generates optimal uniform grids for each group.
* **Mode 3 — Combined Guillotine Sheets (2-Stage Through-Cut)**: Packs full high-density sheets cleanly and combines remainders & small batches onto shared sheets using **strict edge-to-edge straight guillotine cuts** (horizontal strips or vertical columns), with red cut-line preview and safe crop marks that never cross neighboring prints.

### 2. Built for Fast Photo Lab & Digital Press Production
* **8 Popular Photo Formats in 1 Click**: `9×12` (`90×120`), `10×15` (`100×150`), `13×18` (`130×180`), `15×15` (`150×150`), `15×20` (`150×200`), `20×30` (`200×300`), `30×30` (`300×300`), `30×40` (`300×400` mm — plus imperial inch equivalents) with automatic **`+ 2 × Bleed`** calculation and 1-click bleed presets (`2`, `2.5`, `3` mm).
* **EXIF-Safe Auto-Rotation (`±90°`) & Proportional Scaling**: Rotates mismatched portrait/landscape photos around `CENTER_ANCHOR` without breaking smartphone EXIF orientation, then applies proportional `Fill`, `Fit`, `Inset`, or `100%` scaling.
* **Ultra-Fast Binary JPEG/EXIF/PNG Scanner**: Reads pixel dimensions, DPI, EXIF Orientation (`1..8`), and EXIF Capture Date directly from file headers (~0.1 ms/file, zero hidden InDesign documents).
* **Automatic Lossless WhatsApp JPEG Repair**: Transparently fixes progressive JPEGs from WhatsApp/messengers that trigger InDesign `Error 54 / 7181: Unable to read JPEG` by stripping illegal empty 2-byte `DHT`/`DQT` markers into a temporary cache without recompressing pixels or touching source files.

### 3. Direct PDF & Folder Source + Auto `face`/`back` Pairing + Visual Date Filter
* **Single PDF or Mixed Folder**: Switch between a multi-page PDF (with instant hybrid `O(1)` binary + 2-probe page count detection) and a folder of `.pdf`, `.jpg`, `.jpeg`, `.png`, `.tif`, `.tiff`, `.psd`, `.ai`, `.eps`, `.bmp`, `.webp` files.
* **Auto `face`/`back` Subfolder Pairing**: Point to a folder with `face/` and `back/` subfolders for instant `4+4` duplex imposition — 1 file in `back/` becomes a common back for all faces, while multiple backs pair automatically by filename.
* **Manual Path Paste (`Ctrl+V`) & Subfolders (up to 3 levels)**: Paste any path directly into the source field (quotes stripped automatically) and optionally include nested subfolders up to 3 levels deep.
* **Interactive Dual-Calendar Date Range Filter (`From / To`)**: Filter photos by **EXIF capture date**, **file creation date**, or **modification date** using quick 1-click periods (`7d`, `1m`, `2m`, `3m`, `6m`, `1y`, `This Month`, `Folder Span`), emerald day indicators showing days with files, and a compact 12-year sliding year selector.

### 4. Layout Schemes, Duplex (`4+0 / 4+4`), Pre-Flight & 10 Languages
* **3 Layout Schemes**:
  1. **Sequential N-Up (`1, 2, 3, 4...`)**
  2. **Sets — Step & Repeat** (accelerated 10× via `frame.duplicate()`)
  3. **Sets — Cut & Stack** (no-collate stack order for guillotine cutting)
* **Duplex Modes**: `4+0 Simplex`, `4+4 Front/Back Pairs (1-2, 3-4...)`, and `4+4 Common Back (last page/file)` with automatic back-side horizontal mirroring and optional `180°` back rotation around exact sheet center.
* **Live Sheet Counter & Pre-Flight Validation**: Real-time physical sheet count in Panel 2 and on the `► IMPOSE TO SHEET (N sh.)` button, consolidated single confirmation dialog before large batches (`> 100` items), and `✓ Check Files` folder integrity scan.
* **1-Click Job Presets & 10-Language UI**: 4 quick preset slots (`PDF_Imposition_presets.json`) that auto-translate across all 10 built-in languages: **English, Русский, Deutsch, Français, Español, Italiano, Português, Polski, 中文 (简体), 日本語**.

---

## 🛠 Installation

1. Download **`PDF_Photo_Imposer.jsx`** from the [Latest Release](https://github.com/SaidAuita/indesign-pdf-photo-imposer/releases) (or clone this repository).
2. Copy `PDF_Photo_Imposer.jsx` into your Adobe InDesign **Scripts Panel** folder:
   * **Windows**: `%APPDATA%\Adobe\InDesign\Version <Ver>\<Locale>\Scripts\Scripts Panel\PDF_Imposition\`
   * **macOS**: `~/Library/Preferences/Adobe InDesign/Version <Ver>/<Locale>/Scripts/Scripts Panel/PDF_Imposition/`
3. In Adobe InDesign, open **Window → Utilities → Scripts**, expand **User → PDF_Imposition**, and double-click **`PDF_Photo_Imposer.jsx`**.

---

## 🇷🇺 Описание на русском языке (`v8.13`)

**PDF & Photo Imposer (`PDF_Photo_Imposer.jsx` v8.13)** — быстрый универсальный скрипт спуска полос и пакетной печати фотографий для **Adobe InDesign**. Проще и оперативнее в настройке, чем тяжёлые системы спуска брошюр, но оснащён **живым векторным превью**, **индикатором габаритов спущенного блока и меток + инфо**, **сверхбыстрым гибридным `O(1)` подсчётом страниц PDF**, **автоспариванием подпапок `face`/`back`**, **мультиразмерной раскладкой под гильотину**, **8 фотоформатами (+вылеты)**, **фильтром по датам с EXIF-календарём**, **автолечением JPEG из WhatsApp** и **интерфейсом на 10 языках**.

![Интерфейс PDF & Photo Imposer v8.13 на русском языке](images/PDF_Photo_Imposer_ru.png)

### 🚀 Что нового в `v8.09 – v8.13`

* **Индикатор печатного размера блока (без обрезных / с обрезными + инфо) (`v8.13`)**: сразу под синей плашкой количества листов выводится чистый размер спущенного блока и полный запечатываемый габарит с обрезными метками и строкой `Инфо-слаг` — подсвечивается **зелёным**, когда всё помещается на лист, и **красным**, если блок, метки реза или инфо-слаг выходят за края бумаги.
* **Сверхбыстрый гибридный `O(1)` подсчёт страниц PDF (`v8.12`)**: вместо полного бинарного перебора (`10–18` проб `place()`) скрипт за `< 1 мс` читает `64 КБ` заголовка + `192 КБ` хвоста PDF (`/Linearized /N`, `/Type /Pages /Count` с учётом инкрементальных правок Acrobat) и проверяет точное число страниц всего за **1 пробу** (для 1-стр. PDF) или **2 пробы** `place(N)` + `place(N+1)` (документ на **500 страниц** определяется за 3 итерации), с автоматическим `O(log N)` откатом для сжатых потоков `PDF 1.5+ ObjStm`.
* **Запоминание последней папки / PDF (`v8.11`)**: выбранный или вставленный путь сохраняется сразу и автоматически подставляется в поле источника при следующем запуске скрипта (старт остаётся мгновенным, `0` скрытых документов).
* **Компактные поля монтажного стола `20 мм` (`v8.10`)**: убран гигантский отступ `587.5 мм` у создаваемых документов — теперь поля `Pasteboard Margins` составляют аккуратные **`20 мм`** для удобного листания страниц.
* **Автораспознавание и спаривание подпапок `face` / `back` (`v8.09`)**: при выборе папки с подпапками `face`/`back` (`front`/`back`, `лицо`/`оборот`) автоматически включается двусторонняя печать **`4+4`**: если в `back` лежит **1 файл**, он становится **общим оборотом** для всех лиц; если **несколько файлов** — они автоматически сопоставляются лицам **по имени файла** (независимо от расширения и суффиксов `_face`/`_back`).

### Ключевые возможности v8.13

1. **Мультиразмерный спуск одной папки или подпапок с учётом гильотинного реза**:
   * Можно положить в одну папку (или разложить по подпапкам `100×150/`, `150×200/`, `200×300/`) разноразмерные фотографии — скрипт сам определит нужный формат по **имени подпапки**, **имени файла** (`IMG_01_100x150.jpg`, `15х20см`) или **метаданным DPI / PDF** (аккуратно добавив `2 × Вылет` к чистому обрезному размеру).
   * **Режим 2 — Отдельные листы по группам**: автоматически группирует фото по размерам и собирает оптимальные чистые сетки для каждой группы.
   * **Режим 3 — Сборный лист под гильотину (2-этапный сквозной рез)**: полные листы кладёт чистой сеткой, а остатки и малотиражные размеры объединяет на общие листы **строго сквозными полосами или колонками от края до края листа** — режется одним прямым резом на гильотине без задевания соседних снимков. Красные направляющие реза видны прямо на превью.
2. **Пакетная печать фотографий в 1 клик**:
   * **8 популярных фотоформатов**: `9×12`, `10×15`, `13×18`, `15×15`, `15×20`, `20×30`, `30×30`, `30×40 см` с автоматическим прибавлением `2 × Вылет` + быстрые кнопки вылетов `2 / 2.5 / 3 мм`.
   * **EXIF-безопасный автоповорот (`±90°`)** несовпадающих по ориентации снимков вокруг центра кадра без потери смартфонного EXIF-поворота и строго пропорциональное вписывание (*Fill*, *Fit*, *Inset*, *100%*).
   * **Сверхбыстрый бинарный сканер JPEG/EXIF/PNG** (~0.1 мс на фото, без создания скрытых документов) и **автоматическое lossless-лечение JPEG из WhatsApp** (устраняет ошибку InDesign `Error 54: Unable to read JPEG` без пережатия пикселей и без изменения исходников клиента).
3. **Удобный источник, подпапки до 3 уровня и визуальный фильтр по датам**:
   * Мгновенный запуск без сканирования прошлой папки, переключение **Один PDF ↔ Папка** (`PDF, JPG, PNG, TIF, PSD, AI, EPS, BMP, WEBP`), ручная вставка пути через `Ctrl+V` и опциональный обход подпапок (`+ Подпапки (3 ур.)`).
   * **Фильтр отбора по датам (`С / По`)** с двумя интерактивными календарями, зелёными точками под днями с реальными файлами, быстрыми периодами (`7 дн.`, `1 мес.`, `2 мес.`, `3 мес.`, `6 мес.`, `1 год`, `Этот мес.`, `Даты папки`), компактным 12-летним списком годов и выбором источника даты (*EXIF съёмки*, *Дата создания*, *Дата изменения*).
4. **3 схемы раскладки, двусторонняя печать `4+0 / 4+4`, Pre-Flight и 10 языков**:
   * **Постранично (`N-Up`)**, **Комплектами (`Step & Repeat` с ускорением `frame.duplicate()`)** и **Сквозная стопа (`Cut & Stack`)**.
   * Режимы `4+0`, `4+4 (Пары 1-2, 3-4...)` и `4+4 (Общий оборот)` с зеркалированием колонок оборота и поворотом оборота `180°`.
   * Наглядный расчёт количества печатных листов в панели схемы и на кнопке **`► СПУСТИТЬ НА ЛИСТ (N л.)`**, единое сводное предупреждение перед крупным спуском (`> 100` полос), 4 слота пресетов в 1 клик и полная локализация на 10 языков.

### Установка (RU)

1. Скачайте **`PDF_Photo_Imposer.jsx`** со страницы [Releases](https://github.com/SaidAuita/indesign-pdf-photo-imposer/releases).
2. Поместите файл в папку пользовательских скриптов Adobe InDesign:
   * **Windows**: `C:\Users\<Имя>\AppData\Roaming\Adobe\InDesign\Version <Версия>\<Локаль>\Scripts\Scripts Panel\PDF_Imposition\`
   * **macOS**: `/Users/<Имя>/Library/Preferences/Adobe InDesign/Version <Версия>/<Локаль>/Scripts/Scripts Panel/PDF_Imposition/`
3. В InDesign откройте **Окно → Утилиты → Скрипты** и дважды кликните `PDF_Photo_Imposer.jsx`.

---

## About the Author

Developed by **Said Auita**.

* **GitHub Repository**: [github.com/SaidAuita/indesign-pdf-photo-imposer](https://github.com/SaidAuita/indesign-pdf-photo-imposer)
* **Tool Page (EN / RU)**: [ph-cu-s.com/tools/adobe-indesign-pdf-imposition](https://ph-cu-s.com/tools/adobe-indesign-pdf-imposition) | [ph-cu-s.com/ru/tools/adobe-indesign-pdf-imposition](https://ph-cu-s.com/ru/tools/adobe-indesign-pdf-imposition)
* **Free Graphic Arts Scripts & Tools**: [ph-cu-s.com/tools](https://ph-cu-s.com/tools)
* **Photoshop ↔ ComfyUI Plugin**: [ph-cu-s.com](https://ph-cu-s.com)

---

## 🛠️ Мои проекты

**[QuickImpose-InDesign](https://github.com/SaidAuita/QuickImpose-InDesign)**
* Профессиональный скрипт для автоматизации спуска полос в Adobe InDesign.

**[ComfyUI Photoshop Plugin (PH-CU-S)](https://github.com/SaidAuita/ComfyUI_PH-CU-S)**
* Мощный плагин для Photoshop на базе ComfyUI, обеспечивающий прямую интеграцию с локальными генеративными моделями.


### 💎 QR код с логотипом произвольной формы

<table>
  <tr>
    <td align="center" width="50%">
      <a href="https://ph-cu-s.com/ru/ai-code-pro">
        <img src="images/ai_code_pro_ru.png" width="130" alt="AI Code PRO - QR код с логотипом произвольной формы" /><br/>
        <b>AI Code PRO</b>
      </a><br/>
      <sub>Генератор векторных штрихкодов (18 стандартов) и дизайнерских QR-кодов для <b>Adobe Illustrator</b></sub><br/><br/>
      <a href="https://ph-cu-s.com/ru/ai-code-pro"><img src="https://img.shields.io/badge/PRO-Расширение%20Illustrator-orange.svg" alt="AI Code PRO" /></a>
    </td>
    <td align="center" width="50%">
      <a href="https://ph-cu-s.com/ru/id-code-pro">
        <img src="images/id_code_pro_ru.png" width="130" alt="ID Code PRO - QR код с логотипом произвольной формы" /><br/>
        <b>ID Code PRO</b>
      </a><br/>
      <sub>Генератор векторных штрихкодов (18 стандартов) и дизайнерских QR-кодов для <b>Adobe InDesign</b></sub><br/><br/>
      <a href="https://ph-cu-s.com/ru/id-code-pro"><img src="https://img.shields.io/badge/PRO-Расширение%20InDesign-purple.svg" alt="ID Code PRO" /></a>
    </td>
  </tr>
</table>
