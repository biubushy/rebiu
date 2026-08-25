// Developed by biubushy in 2026-08. https://github.com/biubushy/rebiu

export default {

  zoomAria: "Preview zoom",

  zoomOut: "Zoom out",

  zoomIn: "Zoom in",

  zoomReset: "Reset zoom",

  copyParsed: "Copy parsed content",

  copyParsedDone: "Parsed content copied",

  copyFailed: "Copy failed",

  noParsed: "No parsed fulltext yet",

  loadParsedFailed: "Could not load parsed content",

  charSummary: "Showing {{shown}} chars{{totalPart}}",

  charTotalPart: " / {{total}} total",

  emptyContent: "Empty content",

  parsedFullAria: "Parsed document fulltext",

  jp2FailedTitle: "Browser cannot preview this JP2 image",

  jp2FailedDesc:

    "This browser does not display JPEG 2000 natively. Download the original or read extracted text in the Parsed tab.",

  tooLargeTitle: "File too large",

  tooLargeDesc: "File exceeds 100MB; online preview unavailable. Download the original.",

  gotenbergDownTitle: "Document conversion unavailable",

  gotenbergDownDesc:

    "Legacy Office (.doc / .ppt / .xls) needs Gotenberg conversion for online preview. Download the original or ask an admin to enable conversion.",

  imageFailedTitle: "Image failed to load",

  imageFailedDesc: "Could not load image preview. Download the original or use the Parsed tab.",

  modes: {

    convertedPdf: "Office to PDF preview",

    htmlSandbox: "HTML sandbox preview",

    direct: "Direct original preview",

    default: "Original preview",

  },

  downloading: "Downloading…",

  download: "Download",

  htmlLoadFailed: "Could not load HTML",

  htmlTitle: "HTML preview: {{filename}}",

  htmlSandboxHint: "Rendered in an isolated sandbox; scripts and form submission are disabled.",

  htmlLoadFailedPrefix: "HTML preview failed:",

  metaLoadFailed: "Could not load preview metadata",

  metaLoadFailedPrefix: "Preview load failed:",

  cardStatusHint: "{{label}} · click to view",

  statusInProgress: "{{label}}…",

  startPrompt: {

    resourceHint:

      "Original preview may download and render large files, using browser and server resources. Click below to start loading.",

    start: "Start preview",

  },

  parsed: {

    emptyExtended:

      "Document is indexed but no fulltext file was found. Try re-indexing or check parse artifacts.",

    loadFailedPrefix: "Failed to load parsed content:",

    truncatedHint:

      "Content truncated to system limit (current max {{max}} characters). Adjust preview_parsed_max_chars under Settings → Preview, save, and reopen the document.",

    fulltextEmpty: "fulltext file is empty",

  },

  warnings: {

    file_large: "Large file; preview may be slow",

    converter_unavailable: "Conversion unavailable for legacy formats; download instead",

  },

} as const;

