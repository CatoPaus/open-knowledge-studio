(function () {
  var DEFAULT_CLIENT_UI = {
    stubConceptInlineNote: "*This OKF concept (`/{id}.md`) is cross-referenced from the primary concept.*",
    backToConcept: "← Back to concept",
    backToPrimaryConcept: "← Back to primary concept",
    checklistDefaultHeading: "Checklist / Action Items",
    checklistDefaultGroup: "General",
    modulePrefix: "Module",
    pillarPrefix: "Pillar",
    casePrefix: "Case",
    scenarioPrefix: "Scenario",
    defaultVerifierActor: "human:reviewer",
    verifierPlaceholder: "human:Name or role",
    verifiedSourcesCount: "{count} verified sources",
    runLabelPrefix: "Run {n}: {title}",
    switchRunAriaLabel: "Switch active course / run",
    switchToRun: "🚀 Switch to Run",
    switchToRunWithId: "🚀 Switch to Run ({id})",
    completedSummary: "{completed} / {total} completed ({pct}%)",
    highlightsHeadingCourse: "### Key Takeaways & Learning Objectives",
    highlightsHeadingAnalysis: "### Key Takeaways & Thesis Highlights",
    tabChecklistCount: "✅ Interactive Checklist ({count})",
    checklistShortTitle: "Interactive Checklist",
    modulesCardTitleCourse: "Training Modules & Lessons",
    modulesCardTitleAnalysis: "Analytical Pillars & Valuation Deep-Dives",
    casesCardTitleCourse: "Case & Action Simulator",
    casesCardTitleAnalysis: "Scenario & Decision Simulator",
    quizShortTitle: "Knowledge Check",
    closeBtn: "Close",
    listenNarration: "🔊 Listen to narration ({desc})",
    stopNarration: "⏹ Stop",
    studioAudioBadge: "🎙️ Studio Audio",
    studioAudioVoicesBadge: "🎙️ Studio Audio ({voices})",
    missingBrowserVoiceHint:
      "⚠️ No browser Web Speech voice installed for {lang} — run Stage 4 (gemini-3.8-flash-tts) for native studio narration",
    checkAllBtn: "✓ Check all",
    resetChecklistBtn: "↺ Reset checklist",
    noModulesEmpty: "No modules or pillars found in Stage 2 artifact.",
    keyPointsCourse: "Key Learning Points & Slide Cues",
    keyPointsAnalysis: "Key Analytical Findings & Evidence",
    actionItemCourse: "⚡ Action Item / Practical Exercise:",
    actionItemAnalysis: "⚡ Recommendation / Decision Directive:",
    prevModuleCourse: "← Previous module",
    prevModuleAnalysis: "← Previous pillar",
    nextModuleCourse: "Next module →",
    nextModuleAnalysis: "Next pillar →",
    quizScoreBadge: "Score: {correct} / {total} correct ({answered} answered)",
    quizCorrect: "✓ Correct!",
    quizIncorrect: "✗ Not quite.",
    caseResponseLabelCourse: "Your proposed action plan (saved live in A2UI Data Model):",
    caseResponseLabelAnalysis: "Your analytical notes / decision stance (saved live in A2UI Data Model):",
    caseResponsePlaceholderCourse: "Write your assessment and recommended steps here...",
    caseResponsePlaceholderAnalysis: "Record committee notes, conditions, or risk mitigations...",
    showRecommendedAction: "Show recommended action",
    hideRecommendedAction: "Hide recommended action",
    recommendedActionHeader: "⚡ Recommended Action & Resolution:",
    copiedFeedback: "✓ Copied!",
    intermissionBannerStage1: "🛡️ Intermission Source Curation & Sign-Off (Stage 1 → Stage 2)",
    intermissionBannerFull: "🛡️ OKF v0.3 Source Curation & Verification",
    activeSourcesChip: "✅ {count} active sources",
    rejectedSourcesChip: "🚫 {count} rejected",
    replacedSourcesChip: "🔀 {count} replaced",
    addedSourcesChip: "➕ {count} added",
    jumpToSourcesBtn: "⬇️ Sources & Replace ({count})",
    verifierLabel: "Verifier:",
    approveAndSendBtn: "🚀 Approve & Send to AGY",
    sendingToAgyBtn: "⏳ Sending to AGY...",
    sentToAgyBtn: "✅ Sent to AGY! (Check chat)",
    copiedPasteInChatBtn: "📋 Copied! Paste in AGY chat",
    copyReplyForAgyBtn: "📋 Copy Reply for AGY",
    copyCliCommandBtn: "💻 Copy CLI Command",
    stage1KnowledgeBaseTitle: "Stage 1 OKF v0.3 Knowledge Base",
    previewOkfMarkdownBtn: "👁 Preview OKF Markdown",
    editOkfMarkdownBtn: "✏️ Edit OKF Markdown (Layer 4)",
    editableMarkdownLabel: "Editable OKF v0.3 Markdown (live-updates A2UI Data Model and Checklist):",
    sourcesAndProvenanceHeading: "Sources & Provenance ({count})",
    stage1SearchQueriesSummary: "🔎 Stage 1 Search Queries ({count} queries)",
    addMissingSourceLabel: "➕ Add Missing Source (URL + optional title)",
    optionalSourceTitlePlaceholder: "Optional title (e.g. Regulatory Standard § 12)",
    addSourceBtn: "➕ Add Source",
    showingSourcesCount: "Showing {visible} of {total} sources",
    filterAllPill: "All ({count})",
    filterReviewPill: "⚠️ Review ({count})",
    filterSourcesPlaceholder: "🔎 Filter sources by filename, URL, title, MIME, or [^id]…",
    resetFilterBtn: "Reset filter",
    rejectedBadge: "🚫 REJECTED",
    addedBadge: "➕ ADDED",
    historicalArchiveBadge: "Historical / archive path",
    domainMismatchPrefix: "Domain mismatch: ",
    citationsWord: "citations",
    soleSourceWarning: "Sole source for {count} claim(s)",
    copyUrlBtn: "📋 Copy URL",
    undoReplaceBtn: "↩ Undo replace",
    closeReplaceBtn: "✕ Close replace",
    replaceSourceBtn: "🔀 Replace source",
    undoRejectBtn: "↩ Undo reject",
    rejectSourceBtn: "🚫 Reject source",
    replaceCitationsWithLabel: "🔀 Replace {count} citation(s) with:",
    letAgyChooseOption: "(Let AGY choose / strip footnote)",
    selectOrPasteSourceOption: "(Select existing source or paste URL below…)",
    pasteCanonicalUrlPlaceholder: "Or paste canonical https:// URL directly (1 step)…",
    useUrlBtn: "Use URL",
    showSoleClaimsSummary: "Show {count} claim(s) backed solely by [^{id}]",
    graphClickHint: "Click an OKF node in the graph to inspect the concept and its citations.",
    sourcesCountHeading: "Sources ({count}):",
    citedByCountHeading: "Cited by ({count}):",
    noGraphNodesEmpty: "No nodes in OKF knowledge graph yet.",
    agyApproveStage1: "I have reviewed a2ui.html and approve all sources — run {cli} and proceed to Stage 2.",
    agyApproveFull: "I have reviewed a2ui.html and approve all sources — run {cli} and refresh the A2UI studio.",
    agyRejectPrefix: "Reject sources: [{list}].",
    agyReplacePrefix: "Replace citations: [{list}].",
    agyAddPrefix: "Add sources: [{list}].",
    agyCurateRunStage1:
      "Run {cli} (use --replace-source oldId=newId_or_URL in cli:verify to re-anchor citations from rejected sources to existing/added sources without rewriting research_summary.md; only edit specific sentences if factual claims must change) and proceed to Stage 2.",
    agyCurateRunFull:
      "Run {cli} (use --replace-source oldId=newId_or_URL in cli:verify to re-anchor citations without rewriting research_summary.md) to refresh the knowledge base and A2UI studio (without re-running Stage 2 unless claims changed).",
    adjudicateApproveSwitch: "Approve Source Switch",
    adjudicateCheckLater: "Check Later",
    adjudicateResolved: "Resolved",
    adjudicateSaveNote: "Save Decision",
    adjudicateNotePlaceholder: "Optional local note or verified value...",
    adjudicateCounterLabel: "{resolved} resolved · {deferred} check later",
    adjudicateOpenSuffix: "{open} open",
    adjudicateReplaceUrlPlaceholder: "Replacement URL (e.g. https://...#sf/...xml)",
    themeLightLabel: "☀️ Light",
    themeDarkLabel: "🌙 Dark",
    themeToggleTitle: "Switch between Light and Dark theme",
    inspectorButtonLabel: "🔍 A2UI Surface & Data Model Inspector",
    themeSwitchToLight: "☀️ Light",
    themeSwitchToDark: "🌙 Dark",
    themeToggleAriaLabel: "Switch between Light and Dark theme",
    verifyPdfBtn: "📄 Verify PDF Text",
    pdfReaderTitle: "📄 PDF Source Verification Reader",
    pdfSearchPlaceholder: "🔎 Filter / highlight in extracted PDF text...",
    pdfMatchesCount: "{count} matches",
    pdfNextMatchBtn: "Next ↓",
    pdfCitedClaimsHeading: "Cited Claims in Concept ({count})",
    pdfSandboxNotice:
      "Embedded IDE previews sandbox Chrome’s native PDF plugin (ERR_BLOCKED_BY_CLIENT). Verify the extracted PDF text and cryptographic SHA-256 digest below, or copy the URL to view original page layout in an external browser tab.",
    pdfScannedNotice:
      "This PDF contains scanned or vector graphics without an embedded selectable text layer. Copy the URL above to view the pages in an external browser tab.",
    pdfUnavailableNotice:
      "Extracted PDF text is not cached for this source yet. Copy the URL above to open the PDF in an external browser tab.",
    openExternalPdfBtn: "↗ Open PDF",
    pdfGroundedSpanPageBadge: "🎯 Grounded Span · Page {page} · char [{start}..{end}]",
    pdfGroundedSpanBadge: "🎯 Grounded Span · char [{start}..{end}]",
    verdictCardTitle: "⚖️ Executive Verdict & Compliance Scorecard",
    verdictStatusPass: "PASS",
    verdictStatusConditional: "PARTIAL / VERIFY",
    verdictStatusFail: "ACTION REQUIRED",
    verdictStatusInfo: "INFO / N/A",
    verdictCountPass: "{count} Pass",
    verdictCountConditional: "{count} Verify",
    verdictCountFail: "{count} Action Required",
    verdictActionPrefix: "Action:",
  };

  var DEFAULT_CLIENT_PROSODY = {
    to: "to",
    minus: "minus",
    negative: "negative",
    plus: "plus",
    approximately: "approximately",
    plusOrMinus: "plus or minus",
    lessOrEqual: "less than or equal to",
    greaterOrEqual: "greater than or equal to",
    notEqual: "not equal to",
    times: "times",
    dividedBy: "divided by",
    inEquilibriumWith: "in equilibrium with",
    section: "section",
    sections: "sections",
    degrees: "degrees",
    degreesCelsius: "degrees Celsius",
    degreesFahrenheit: "degrees Fahrenheit",
    specificImpulse: "specific impulse",
    squareMeters: "square meters",
    cubicMeters: "cubic meters",
    squareKilometers: "square kilometers",
    perHour: "per hour",
    perSecond: "per second",
    microG: "micro-g",
    micrometers: "micrometers",
    gramsPerCm3: "grams per cubic centimeter",
    kgPerM3: "kilograms per cubic meter",
    kmPerS: "kilometers per second",
    mPerS2: "meters per second squared",
    mPerS: "meters per second",
    wattsPerM2: "watts per square meter",
    kwPerKg: "kilowatts per kilogram",
    dollarSingular: "dollar",
    dollarPlural: "dollars",
    per: "per",
    magnitudes: { B: "billion", M: "million", T: "trillion", K: "thousand", bn: "billion", mn: "million" },
    unitSlashes: {
      kg: "kilogram",
      g: "gram",
      t: "metric ton",
      ton: "ton",
      tonne: "metric ton",
      oz: "ounce",
      sh: "share",
      share: "share",
      yr: "year",
      year: "year",
      mo: "month",
      month: "month",
      kwh: "kilowatt-hour",
      mwh: "megawatt-hour",
      kw: "kilowatt",
      mw: "megawatt",
    },
  };

  function formatClientTpl(template, vars) {
    const raw = String(template == null ? "" : template);
    if (!vars) return raw;
    return raw.replace(/\{([a-zA-Z0-9_]+)\}/g, function (m, k) {
      return vars[k] !== undefined && vars[k] !== null ? String(vars[k]) : m;
    });
  }

  function getClientLocalePack(surface) {
    if (surface && surface.locale && typeof surface.locale === "object") {
      return surface.locale;
    }
    if (surface && surface.dataModel && surface.dataModel.locale && typeof surface.dataModel.locale === "object") {
      return surface.dataModel.locale;
    }
    if (
      typeof window !== "undefined" &&
      window.A2UI_SURFACE_PAYLOAD &&
      window.A2UI_SURFACE_PAYLOAD.locale &&
      typeof window.A2UI_SURFACE_PAYLOAD.locale === "object"
    ) {
      return window.A2UI_SURFACE_PAYLOAD.locale;
    }
    if (typeof payload !== "undefined" && payload && payload.locale && typeof payload.locale === "object") {
      return payload.locale;
    }
    return null;
  }

  function getClientUiLocale(surface) {
    const pack = getClientLocalePack(surface);
    return (pack && pack.ui && typeof pack.ui === "object" && pack.ui) || DEFAULT_CLIENT_UI;
  }

  function tClient(surface, key, vars) {
    const ui = getClientUiLocale(surface);
    const tpl = ui[key] !== undefined && ui[key] !== "" ? ui[key] : DEFAULT_CLIENT_UI[key] || "";
    return formatClientTpl(tpl, vars);
  }

  var NB_ADJ_UI_FALLBACK = {
    adjudicateApproveSwitch: "Godkjenn kildebytte",
    adjudicateCheckLater: "Sjekk senere",
    adjudicateResolved: "Avklart",
    adjudicateSaveNote: "Lagre valg",
    adjudicateNotePlaceholder: "Valgfritt lokalt notat eller bekreftet verdi...",
    adjudicateCounterLabel: "{resolved} avklart · {deferred} sjekk senere",
    adjudicateOpenSuffix: "{open} åpne",
    adjudicateReplaceUrlPlaceholder: "Erstatt med URL (f.eks. https://...#sf/...xml)",
    useUrlBtn: "Bruk URL",
    verdictCardTitle: "⚖️ Samlet vurdering og samsvarsmatrise",
    verdictStatusPass: "OPPFYLT",
    verdictStatusConditional: "DELVIS / SJEKK",
    verdictStatusFail: "TILTAK KREVES",
    verdictStatusInfo: "INFO / IKKE RELEVANT",
    verdictCountPass: "{count} oppfylt",
    verdictCountConditional: "{count} sjekk",
    verdictCountFail: "{count} tiltak kreves",
    verdictActionPrefix: "Tiltak:",
  };

  var NN_ADJ_UI_FALLBACK = {
    adjudicateApproveSwitch: "Godkjenn kjeldebyte",
    adjudicateCheckLater: "Sjekk seinare",
    adjudicateResolved: "Avklart",
    adjudicateSaveNote: "Lagre val",
    adjudicateNotePlaceholder: "Valfritt lokalt notat eller stadfesta verdi...",
    adjudicateCounterLabel: "{resolved} avklart · {deferred} sjekk seinare",
    adjudicateOpenSuffix: "{open} opne",
    adjudicateReplaceUrlPlaceholder: "Erstatt med URL (t.d. https://...#sf/...xml)",
    useUrlBtn: "Bruk URL",
    verdictCardTitle: "⚖️ Samla vurdering og samsvarsmatrise",
    verdictStatusPass: "OPPFYLT",
    verdictStatusConditional: "DELVIS / SJEKK",
    verdictStatusFail: "TILTAK KREVST",
    verdictStatusInfo: "INFO / IKKJE RELEVANT",
    verdictCountPass: "{count} oppfylt",
    verdictCountConditional: "{count} sjekk",
    verdictCountFail: "{count} tiltak krevst",
    verdictActionPrefix: "Tiltak:",
  };

  function tAdjClient(surface, key, vars) {
    const ui = getClientUiLocale(surface);
    const customVal = ui && ui[key] !== undefined && ui[key] !== "" ? String(ui[key]) : "";
    const defaultEn = DEFAULT_CLIENT_UI[key] || "";
    if (customVal && customVal !== defaultEn) {
      return formatClientTpl(customVal, vars);
    }
    const pack = getClientLocalePack(surface);
    const rawTag = String(
      (pack && pack.bcp47) ||
        (surface && surface.dataModel && resolvePointer(surface.dataModel, "/meta/bcp47")) ||
        (surface && surface.dataModel && resolvePointer(surface.dataModel, "/meta/lang")) ||
        "en"
    )
      .trim()
      .toLowerCase();
    const baseTag = rawTag.split(/[-_]/)[0] || "en";
    if (baseTag === "nn" && NN_ADJ_UI_FALLBACK[key]) {
      return formatClientTpl(NN_ADJ_UI_FALLBACK[key], vars);
    }
    if ((baseTag === "nb" || baseTag === "no") && NB_ADJ_UI_FALLBACK[key]) {
      return formatClientTpl(NB_ADJ_UI_FALLBACK[key], vars);
    }
    return formatClientTpl(customVal || defaultEn, vars);
  }

  function detectSpeechLang(text) {
    const sample = String(text || "").trim();
    if (!sample) return "en-US";
    const totalLetters = (sample.match(/\p{L}/gu) || []).length;
    if (totalLetters === 0) return "en-US";
    const hasDominantScript = function (scriptCount) {
      return (
        scriptCount > 0 &&
        (totalLetters <= 6
          ? scriptCount * 2 >= totalLetters
          : scriptCount >= Math.max(2, Math.ceil(totalLetters * 0.15)))
      );
    };
    const kanaCount = (sample.match(/[\u3040-\u30ff]/g) || []).length;
    const cjkCount = (sample.match(/[\u4e00-\u9fff]/g) || []).length;
    if (
      kanaCount > 0 &&
      (hasDominantScript(kanaCount) ||
        (hasDominantScript(kanaCount + cjkCount) &&
          kanaCount >= Math.max(1, Math.ceil(totalLetters * 0.04))))
    ) {
      return "ja-JP";
    }
    if (hasDominantScript((sample.match(/[\uac00-\ud7af]/g) || []).length)) return "ko-KR";
    if (hasDominantScript(cjkCount)) {
      const hant = (sample.match(/[們這個為與對從後會說學體國關]/g) || []).length;
      const hans = (sample.match(/[们这个为与对从后会说学体国关]/g) || []).length;
      return hant > hans ? "zh-TW" : "zh-CN";
    }
    if (hasDominantScript((sample.match(/[\u0600-\u06ff\u0750-\u077f\u08a0-\u08ff]/g) || []).length)) {
      return "ar-SA";
    }
    if (hasDominantScript((sample.match(/[\u0400-\u04ff]/g) || []).length)) {
      if (/[іїєґІЇЄҐ]/.test(sample)) return "uk-UA";
      if (/[ўЎ]/.test(sample)) return "be-BY";
      if (/(?<![\p{L}\p{N}])(със|към|защото|който|която|които|няма)(?![\p{L}\p{N}])/iu.test(sample)) {
        return "bg-BG";
      }
      return "ru-RU";
    }
    if (hasDominantScript((sample.match(/[\u0900-\u097f]/g) || []).length)) return "hi-IN";
    if (hasDominantScript((sample.match(/[\u0370-\u03ff]/g) || []).length)) return "el-GR";
    if (hasDominantScript((sample.match(/[\u0590-\u05ff]/g) || []).length)) return "he-IL";
    if (hasDominantScript((sample.match(/[\u0e00-\u0e7f]/g) || []).length)) return "th-TH";
    if ((sample.match(/[ðþÐÞ]/g) || []).length >= Math.max(2, Math.ceil(totalLetters * 0.008))) return "is-IS";
    if ((sample.match(/[ąćęłńśźżĄĆĘŁŃŚŹŻ]/g) || []).length >= Math.max(2, Math.ceil(totalLetters * 0.01))) return "pl-PL";

    const count = function (re) {
      return (sample.match(re) || []).length;
    };
    const countWords = function (alt, caseSensitive) {
      return count(
        new RegExp("(?<![\\p{L}\\p{N}])(?:" + alt + ")(?![\\p{L}\\p{N}])", caseSensitive ? "gu" : "giu")
      );
    };
    const seScore =
      count(/[đŋŧĐŊŦ]/g) * 4 +
      count(/[čšžČŠŽ]/g) * 2 +
      countWords("lea|leat|mii|dat|dan|dát|dán|galgá|galget|ferte|sáhttá|sáhttet|bokte|vuostá|birra|máŋgga|eará|vuođul") * 3;
    const fiScore = countWords("ja|on|ei|että|mutta|kanssa|ovat|kuin|myös|sekä|tämä") * 3;
    const svScore =
      countWords("och|att|är|inte|från|också|detta|genom[\\p{L}]*|finns|mycket") * 3 +
      count(/[äöÄÖåÅ]/g);
    const deScore =
      count(/[ß]/g) * 4 +
      countWords("der|die|das|und|nicht|mit|für|von|auf|ist|sind|werden|auch|oder|durch|gemäß") * 2;
    const scandShared =
      countWords("og|det|som|med|til|har|i|skal|må|kan|ved|på|også", true) +
      count(/[æøåÆØÅ]/g) * 2;
    const nnCognates =
      countWords(
        "ikkje|korleis|kvifor|kva|kven|kvar|ein|eit|dei|desse|frå[\\p{L}]*|vert|verte|vart|vore|nokon|noko|fleire|sjølv[\\p{L}]*|berre"
      ) * 3;
    const daCognates =
      countWords("af|bliver|blevet|blev|gennem[\\p{L}]*|mellem|hvad|nogen|noget|hendes|kun|ligesom") * 3 +
      count(/(?<![\p{L}\p{N}])[\p{L}]{4,}hed(?:en|er|ens)?(?![\p{L}\p{N}])/giu) * 2;
    const nbVsNnCognates =
      countWords(
        "ikke|hvordan|hvorfor|hva|hvem|en|et|de|disse|fra|blir|blitt|ble|noen|noe|flere|selv|bare"
      ) * 3;
    const nbVsDaCognates =
      countWords("av|blir|blitt|ble|gjennom[\\p{L}]*|mellom|hva|noen|noe|hennes|bare|liksom") * 3 +
      count(/(?<![\p{L}\p{N}])[\p{L}]{4,}het(?:en|er|ens|ene)?(?![\p{L}\p{N}])/giu) * 2;
    const scandAeOeAaScore = scandShared + Math.max(nnCognates, daCognates, nbVsNnCognates);
    const frScore =
      count(/[œçàèùâêîôû]/gi) +
      countWords("les|des|est|une|dans|pour|pas|plus|avec|sur|sont|cette|aux|mais") * 2;
    const esScore =
      count(/[ñ¿¡]/gi) * 4 +
      countWords("los|las|del|una|para|con|por|como|más|pero|sus|esta|entre|sobre") * 2;
    const ptScore =
      count(/[ãõ]/gi) * 4 +
      countWords("não|uma|para|com|dos|das|mais|como|pelo|pela|são|está|entre") * 2;
    const itScore =
      countWords("che|non|per|una|con|del|della|sono|anche|più|questo|questa|degli|delle") * 2;
    const nlScore =
      countWords("het|een|van|dat|niet|voor|met|zijn|worden|naar|ook|deze|door") * 2;
    const enScore =
      countWords(
        "the|and|with|from|that|this|are|was|were|have|has|had|will|would|should|could|which|their|there|about|into|between|without|within|through|during|before|after|under"
      ) * 2;

    const candidates = [
      ["se-NO", seScore],
      ["fi-FI", fiScore],
      ["sv-SE", svScore],
      ["de-DE", deScore],
      ["scand", scandAeOeAaScore],
      ["fr-FR", frScore],
      ["es-ES", esScore],
      ["pt-BR", ptScore],
      ["it-IT", itScore],
      ["nl-NL", nlScore],
      ["en-US", enScore],
    ];
    candidates.sort(function (a, b) {
      return b[1] - a[1];
    });
    if (candidates[0][1] >= 3) {
      if (candidates[0][0] === "scand") {
        if (enScore >= scandAeOeAaScore) return "en-US";
        if (nnCognates > nbVsNnCognates && nnCognates >= daCognates) return "nn-NO";
        if (daCognates > nbVsDaCognates) return "da-DK";
        return "nb-NO";
      }
      return candidates[0][0];
    }
    return "en-US";
  }

  function isInlineLatexMath(inner) {
    if (!inner || typeof inner !== "string") return false;
    if (/^\s|\s$/.test(inner)) return false;
    if (/[\r\n|]/.test(inner)) return false;
    if (inner.indexOf("[^") !== -1) return false;
    if (/\*\*|__/.test(inner)) return false;
    if (/(?:^|[^\\])~$/.test(inner)) return false;
    if (/^\d+\.\d{3,}$/.test(inner)) return true;
    if (/^\d[\d,.]*(?:\s*(?:[BMKTbmkt](?![\^_])\b|billion|million|trillion|thousand|bn\b|mn\b|\s+(?:per|to|and|or|in|at|for|from|of|vs)\b|\)|\s*$))/i.test(inner)) {
      return false;
    }
    if (/^\d[\d,.]*\s*\/\s*(?:sh|share|yr|year|mo|month|wk|week|day|hr|hour|oz|lb|lbs|kg|g|ton|tonne|t|bbl|gal|mwh|kwh|kw|mw|gw|user|sub|seat|unit|launch|flight|km|m|sqft|ft)\b/i.test(inner)) {
      return false;
    }
    if (/^\d[\d,.]*\s*[-–—]\s*(?:\$|~|$)/.test(inner)) {
      return false;
    }
    if (/^[A-Z]{1,5}\/[A-Z]{1,5}$/.test(inner)) {
      return true;
    }
    if (/^[a-zA-Z]$/.test(inner)) {
      return true;
    }
    if (/^[a-zA-Z](?:_[a-zA-Z0-9]+)?\s*[=<>≤≥≈~±+\-]\s*[+-]?\d[\d.,%a-zA-Z\s/\-]*$/.test(inner)) {
      return true;
    }
    const hasTeXOrSubSup = /(?:\\[a-zA-Z !,;:%$&_#]|[A-Za-z0-9)\]}][\^_](?:\{[^{}\r\n]+\}|[A-Za-z0-9+\-°]))/.test(inner);
    if (/^\d/.test(inner)) {
      if (hasTeXOrSubSup) return true;
      if (/^\d+(?:[.,]\d+)*(?:\s*(?:\\|[\^_+*=<>≤≥±×÷]|\/[a-zA-Z0-9]+)|\s+[a-zA-Z]{1,3}[\^_])/.test(inner)) {
        return true;
      }
      if (/^\d+\.\d+$/.test(inner) && !/^\d+\.\d{2}$/.test(inner)) {
        return true;
      }
      return false;
    }
    if (!hasTeXOrSubSup) {
      return false;
    }
    return true;
  }

  function replaceInlineLatexSpans(str, replacer) {
    const s = String(str || "");
    let out = "";
    let i = 0;
    while (i < s.length) {
      const ch = s[i];
      if (ch === "\\" && i + 1 < s.length && s[i + 1] === "$") {
        out += s.slice(i, i + 2);
        i += 2;
        continue;
      }
      if (ch !== "$") {
        out += ch;
        i++;
        continue;
      }
      if (i + 1 < s.length && s[i + 1] === "$") {
        let k = i + 2;
        const closeIdx = s.indexOf("$$", k);
        if (closeIdx !== -1) {
          while (k < closeIdx) {
            if (s[k] === "|" || (s[k] === "\n" && /^\r?\n\s*\r?\n/.test(s.slice(k)))) {
              break;
            }
            k++;
          }
          if (k === closeIdx) {
            const innerDisplay = s.slice(i + 2, closeIdx).replace(/\s+/g, " ").trim();
            if (innerDisplay && isInlineLatexMath(innerDisplay)) {
              out += replacer(s.slice(i, closeIdx + 2), innerDisplay);
              i = closeIdx + 2;
              continue;
            }
          }
        }
      }
      let j = i + 1;
      while (j < s.length) {
        if (s[j] === "\\" && j + 1 < s.length) {
          j += 2;
          continue;
        }
        if (s[j] === "$" || s[j] === "\n" || s[j] === "\r" || s[j] === "|") {
          break;
        }
        j++;
      }
      if (j < s.length && s[j] === "$") {
        const inner = s.slice(i + 1, j);
        if (isInlineLatexMath(inner)) {
          out += replacer(s.slice(i, j + 1), inner);
          i = j + 1;
          continue;
        }
      }
      out += "$";
      i++;
    }
    return out;
  }

  function canonicalMacrolangBase(base) {
    if (base === "nb" || base === "nn" || base === "no") return "no";
    if (base === "cmn" || base === "yue" || base === "zh") return "zh";
    return base;
  }

  function resolveSpeechVoice(targetLang, availableVoices) {
    const rawTarget = String(targetLang || "en-US").trim();
    const targetNorm = rawTarget.replace(/_/g, "-").toLowerCase();
    const baseLang = targetNorm.split("-")[0] || "en";
    const macroTarget = canonicalMacrolangBase(baseLang);
    const voices = Array.isArray(availableVoices) ? availableVoices : [];
    let bestVoice = null;
    let bestScore = -1;

    for (let i = 0; i < voices.length; i++) {
      const v = voices[i];
      if (!v) continue;
      const vNorm = String(v.lang || "").trim().replace(/_/g, "-").toLowerCase();
      const vBase = vNorm.split("-")[0] || "";
      const vMacro = canonicalMacrolangBase(vBase);
      const nameLower = String(v.name || "").toLowerCase();
      let langScore = 0;

      if (vNorm === targetNorm) {
        langScore = 50;
      } else if (vBase && vBase === baseLang) {
        langScore = 45;
      } else if (vMacro && vMacro === macroTarget) {
        langScore = 35;
      }

      if (langScore <= 0) continue;

      let qualityBonus = 0;
      if (
        nameLower.indexOf("natural") !== -1 ||
        nameLower.indexOf("neural") !== -1 ||
        nameLower.indexOf("online") !== -1 ||
        nameLower.indexOf("google") !== -1 ||
        nameLower.indexOf("premium") !== -1 ||
        nameLower.indexOf("enhanced") !== -1 ||
        nameLower.indexOf("siri") !== -1
      ) {
        qualityBonus += 25;
      }
      if (v.localService === false) qualityBonus += 10;
      if (v.default === true) qualityBonus += 5;
      if (nameLower.indexOf("espeak") !== -1 || nameLower.indexOf("compact") !== -1) {
        qualityBonus -= 20;
      }

      const totalScore = langScore + qualityBonus;
      if (totalScore > bestScore) {
        bestScore = totalScore;
        bestVoice = v;
      }
    }

    const effectiveLang =
      bestVoice && bestVoice.lang
        ? String(bestVoice.lang).trim().replace(/_/g, "-")
        : rawTarget;

    return {
      voice: bestVoice,
      matchedTargetLanguage: Boolean(bestVoice),
      effectiveLang: effectiveLang,
    };
  }

  function stripClientFootnotesPreservingBoundaries(text) {
    return String(text || "")
      .replace(/([A-Za-z0-9\u00C0-\u024F)%°²³¹⁰⁴⁵⁶⁷⁸⁹₀₁₂₃₄₅₆₇₈₉])(?:\[\^[^\r\n\]]+\][ \t]*)+(?=[A-Za-z0-9\u00C0-\u024F($~€£])/g, "$1 ")
      .replace(/\[\^[^\r\n\]]+\]/g, "");
  }

  function mergeClientProsody(rawProsody) {
    if (!rawProsody || typeof rawProsody !== "object") return DEFAULT_CLIENT_PROSODY;
    const out = Object.assign({}, DEFAULT_CLIENT_PROSODY, rawProsody);
    out.magnitudes = Object.assign({}, DEFAULT_CLIENT_PROSODY.magnitudes, rawProsody.magnitudes || {});
    out.unitSlashes = Object.assign({}, DEFAULT_CLIENT_PROSODY.unitSlashes, rawProsody.unitSlashes || {});
    return out;
  }

  function normalizeTextForTts(text, localeOrLang) {
    const raw = String(text || "").replace(/^\x60\x60\x60[\s\S]*?^\x60\x60\x60\s*$/gm, " ");
    let s = cleanClientChecklistLabel(raw).replace(
      /([\p{L}][\p{L}.]*[ \t]+\d(?:[\p{L}\p{N}-]*[\p{L}\p{N}])?)[ \t]*\/[ \t]*(?=[\p{L}][\p{L}.]*[ \t]+\d)/gu,
      "$1, "
    );

    let targetTag = "";
    let explicitProsody = null;
    if (localeOrLang && typeof localeOrLang === "object") {
      targetTag = String(localeOrLang.bcp47 || "");
      if (localeOrLang.prosody && typeof localeOrLang.prosody === "object") {
        explicitProsody = mergeClientProsody(localeOrLang.prosody);
      }
    } else if (typeof localeOrLang === "string" && localeOrLang.trim()) {
      targetTag = localeOrLang.trim();
    }
    if (!targetTag) {
      targetTag = detectSpeechLang(raw);
    }
    const targetMacro = canonicalMacrolangBase(targetTag.toLowerCase().split(/[-_]/)[0] || "en");

    let p = explicitProsody;
    if (!p) {
      const surfacePack = getClientLocalePack(null);
      if (surfacePack && surfacePack.prosody && surfacePack.bcp47) {
        const packMacro = canonicalMacrolangBase(
          String(surfacePack.bcp47).toLowerCase().split(/[-_]/)[0] || ""
        );
        if (packMacro === targetMacro) {
          p = mergeClientProsody(surfacePack.prosody);
        }
      }
    }
    if (!p && targetMacro === "en") {
      p = DEFAULT_CLIENT_PROSODY;
    }

    if (p) {
      // Expand currency ranges ($10M–$25M, $1.5B–$2.0B) before individual currency tokens
      s = s.replace(/(\$[0-9][0-9,.]*(?:\s*(?:B|M|T|K|bn|mn|billion|million|trillion|thousand))?)\s*[–—-]\s*(\$[0-9])/gi, function (_m, left, right) {
        return left + " " + p.to + " " + right;
      });
      // Replace negative currency (-$12.5M), positive currency (+$4.0M), and approximate currency (~$150)
      s = s.replace(/(^|[\s(])-\s*\$(?=\d)/g, "$1" + p.negative + " $");
      s = s.replace(/(^|[\s(])\+\s*\$(?=\d)/g, "$1" + p.plus + " $");
      s = s.replace(/~\s*\$(?=\d)/g, p.approximately + " $");
      s = s.replace(/~(?=\d)/g, p.approximately + " ");
      // Expand currency with magnitude suffixes + optional unit slash ($50/kg, $12.5M, $2.5B)
      s = s.replace(/\$([0-9][0-9,.]*)\s*(B|M|T|K|bn|mn)\b(?:\s*\/\s*([a-zA-Z]+)\b)?/g, function (_m, num, mag, unit) {
        const magWord = p.magnitudes[mag] || mag;
        const base = num + " " + magWord + " " + p.dollarPlural;
        if (!unit) return base;
        const uLower = unit.toLowerCase();
        const uWord = p.unitSlashes[uLower] || unit;
        return base + " " + p.per + " " + uWord;
      });
      s = s.replace(/\$([0-9][0-9,.]*)\s*(billion|million|trillion|thousand)\b/gi, function (_m, num, word) {
        return num + " " + word.toLowerCase() + " " + p.dollarPlural;
      });
      s = s.replace(/\$([0-9][0-9,.]*)\s*\/\s*([a-zA-Z]+)\b/g, function (_m, num, unit) {
        const uLower = unit.toLowerCase();
        const uWord = p.unitSlashes[uLower] || unit;
        const dWord = num === "1" ? p.dollarSingular : p.dollarPlural;
        return num + " " + dWord + " " + p.per + " " + uWord;
      });
      s = s.replace(/\$([0-9][0-9,.]*)\b/g, function (_m, num) {
        const dWord = num === "1" ? p.dollarSingular : p.dollarPlural;
        return num + " " + dWord;
      });
      // Expand scientific units and symbols before generic subscript stripping
      s = s
        .replace(/(^|[^A-Za-z0-9])(?:Iₛₚ|I_sp|Isp)(?![A-Za-z0-9])/g, function (_m, pre) {
          return pre + p.specificImpulse;
        })
        .replace(/Δv\b/g, "delta-v")
        .replace(/Δ/g, "delta ")
        .replace(/±/g, " " + p.plusOrMinus + " ")
        .replace(/≥/g, " " + p.greaterOrEqual + " ")
        .replace(/≤/g, " " + p.lessOrEqual + " ")
        .replace(/≈/g, " " + p.approximately + " ")
        .replace(/≠/g, " " + p.notEqual + " ")
        .replace(/×/g, " " + p.times + " ")
        .replace(/÷/g, " " + p.dividedBy + " ")
        .replace(/⇌|↔|⇔/g, " " + p.inEquilibriumWith + " ")
        .replace(/→|⇒/g, " " + p.to + " ")
        .replace(/\bg\s*\/\s*cm(?:³|\^3|3)(?![a-zA-Z0-9])/g, p.gramsPerCm3)
        .replace(/\bkg\s*\/\s*m(?:³|\^3|3)(?![a-zA-Z0-9])/g, p.kgPerM3)
        .replace(/\bkm\s*\/\s*s(?![a-zA-Z0-9])/g, p.kmPerS)
        .replace(/\bm\s*\/\s*s(?:²|\^2|2)(?![a-zA-Z0-9])/g, p.mPerS2)
        .replace(/\bm\s*\/\s*s(?![a-zA-Z0-9])/g, p.mPerS)
        .replace(/\bW\s*\/\s*m(?:²|\^2|2)(?![a-zA-Z0-9])/g, p.wattsPerM2)
        .replace(/\bkW\s*\/\s*kg(?![a-zA-Z0-9])/g, p.kwPerKg)
        .replace(/\bkm(?:²|\^2)(?![a-zA-Z0-9])/g, p.squareKilometers)
        .replace(/\bm(?:²|\^2)(?![a-zA-Z0-9])/g, p.squareMeters)
        .replace(/\bm(?:³|\^3)(?![a-zA-Z0-9])/g, p.cubicMeters)
        .replace(/\bh⁻¹(?![a-zA-Z0-9])/g, p.perHour)
        .replace(/\bs⁻¹(?![a-zA-Z0-9])/g, p.perSecond)
        .replace(/(?:μ|µ)g\b/g, p.microG)
        .replace(/(?:μ|µ)m\b/g, p.micrometers)
        .replace(/§§\s*(\d+[A-Za-z]?(?:-\d+[A-Za-z]?)?)\s*(?:[–—]|\s+-\s+)\s*(\d+[A-Za-z]?(?:-\d+[A-Za-z]?)?)/g, function (_m, a, b) {
          return p.sections + " " + a + " " + p.to + " " + b;
        })
        .replace(/§§\s*(\d+)-(\d+)\b/g, function (full, a, b, offset, str) {
          const fullStr = String(str);
          const before = fullStr.slice(Math.max(0, Number(offset) - 28), Number(offset));
          const rest = fullStr.slice(Number(offset) + full.length);
          if (
            /\b(?:[\p{Lu}]{2,8}\s*\d+|[\p{L}]{2,6}\.)\s*$/u.test(before) ||
            /^\s*(?:,|[^\d\s,.]{1,8}\s+)\d+-/u.test(rest) ||
            Number(a) >= Number(b)
          ) {
            return p.sections + " " + a + "-" + b;
          }
          return p.sections + " " + a + " " + p.to + " " + b;
        })
        .replace(/§§\s*(?=\d)/g, p.sections + " ")
        .replace(/§\s*(?=\d)/g, p.section + " ")
        .replace(/\b(1\d{3}|20\d{2})\s*[–—]\s*(1\d{3}|20\d{2})\b/g, function (full, a, b) {
          const y1 = Number(a);
          const y2 = Number(b);
          return y2 > y1 && y2 - y1 <= 200 ? a + " " + p.to + " " + b : full;
        })
        .replace(/(?<![\p{L}\p{N}-])\b(1\d{3}|20\d{2})-(1\d{3}|20\d{2})\b(?![\p{L}\p{N}-])/gu, function (full, a, b) {
          const y1 = Number(a);
          const y2 = Number(b);
          return y2 > y1 && y2 - y1 <= 200 ? a + " " + p.to + " " + b : full;
        })
        .replace(/(?<![:/\p{L}\p{N}-])\b(19\d{2}|20\d{2})\/(19\d{2}|20\d{2}|\d{2})\b(?![:/\p{L}\p{N}-])/gu, function (full, a, b) {
          const y1 = Number(a);
          const y2 = b.length === 2 ? Math.floor(y1 / 100) * 100 + Number(b) : Number(b);
          return y2 > y1 && y2 - y1 <= 5 ? a + " " + p.to + " " + y2 : full;
        })
        .replace(/\b(\d{1,3}[A-Za-z])\s*[–—]\s*(\d{1,3}[A-Za-z])\b/g, function (_m, a, b) {
          return a + " " + p.to + " " + b;
        })
        .replace(/\b(\d{1,3})\s*[–—]\s*(\d{1,3})\b/g, function (_m, a, b) {
          return a + " " + p.to + " " + b;
        })
        .replace(/(^|[\s(])[−-]\s*(\d+[0-9,.]*)\s*°([CF])\b/g, function (_m, pre, num, scale) {
          return pre + p.minus + " " + num + " °" + scale;
        })
        .replace(/°C\b/g, " " + p.degreesCelsius)
        .replace(/°F\b/g, " " + p.degreesFahrenheit)
        .replace(/°/g, " " + p.degrees + " ");
      const cardsObj = p.cardinals && typeof p.cardinals === "object" ? p.cardinals : {};
      const hasAllDigits = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"].every(function (d) {
        return Boolean(cardsObj[d]);
      });
      s = s.replace(/(?<![\p{L}\p{N}-])\b(\d{1,4})-(0\d{1,5})\b(?![-\p{L}\p{N}])/gu, function (_m, pre, zSeq) {
        const spokenZ = Array.from(zSeq, function (d) {
          return hasAllDigits ? cardsObj[d] : d;
        }).join(" ");
        return pre + ", " + spokenZ;
      });
      let numWord =
        typeof p.numberSign === "string" &&
        p.numberSign.trim() &&
        (targetMacro === "en" || p.numberSign.trim().toLowerCase() !== "number")
          ? p.numberSign.trim()
          : "";
      if (!numWord && p.abbreviations && typeof p.abbreviations === "object") {
        const aKeys = Object.keys(p.abbreviations);
        for (let ni = 0; ni < aKeys.length; ni++) {
          const nk = String(aKeys[ni] || "").trim();
          const nv = String(p.abbreviations[aKeys[ni]] || "").trim();
          if (nv && (/^(?:nr|no|núm|num)\.?$/i.test(nk) || /^n[°º]$/i.test(nk))) {
            numWord = nv;
            break;
          }
        }
      }
      if (!numWord && Array.isArray(p.divisions) && p.divisions.length === 16) {
        const candDiv = String(p.divisions[15] || "").trim();
        if (targetMacro === "en" || candDiv.toLowerCase() !== "number") {
          numWord = candDiv;
        }
      }
      if (!numWord && targetMacro === "en") numWord = "number";
      if (numWord) {
        s = s.replace(/(?<=^|[\s([{"«“])#(\d{1,6})\b(?![\p{L}\p{N}_-])/gu, function (_m, d) {
          return numWord + " " + d;
        });
      }
    } else {
      s = s.replace(/(?<![\p{L}\p{N}-])\b(\d{1,4})-(0\d{1,5})\b(?![-\p{L}\p{N}])/gu, function (_m, pre, zSeq) {
        return pre + ", " + Array.from(zSeq).join(" ");
      });
    }

    // Separate hyphenated uppercase technical/scenario codes with trailing dot-decimals (`SSP3-7.0` -> `SSP3 7,0` / `SSP3 7.0`)
    {
      let techDecSep = ".";
      if (typeof Intl !== "undefined" && typeof Intl.NumberFormat === "function") {
        try {
          const tParts = new Intl.NumberFormat(targetTag || "en").formatToParts(10.5);
          for (let tpi = 0; tpi < tParts.length; tpi++) {
            if (tParts[tpi].type === "decimal") techDecSep = tParts[tpi].value || ".";
          }
        } catch (_e) {}
      }
      s = s.replace(
        /(?<![\p{L}\p{N}_-])([\p{Lu}]{2,6}\d{0,2})-(\d+)\.(\d+)(?![\p{L}\p{N}_-]|\.\d)/gu,
        function (_m, code, intP, fracP) {
          return code + " " + intP + techDecSep + fracP;
        }
      );
    }

    // Normalize raw JSON/API dot-decimal quantities (`4.9` -> `4,9`, `437.6` -> `437,6`) for CLDR comma-decimal locales (ISO 80000-1 §7.3.2)
    if (typeof Intl !== "undefined" && typeof Intl.NumberFormat === "function") {
      let decSep = ".";
      let grpSep = ",";
      try {
        const nfParts = new Intl.NumberFormat(targetTag || "en").formatToParts(10000.5);
        for (let pi = 0; pi < nfParts.length; pi++) {
          if (nfParts[pi].type === "decimal") decSep = nfParts[pi].value || ".";
          if (nfParts[pi].type === "group") grpSep = nfParts[pi].value || ",";
        }
      } catch (_e) {}
      if (decSep === ",") {
        const latinQtyRelatorAbbrRe = /^(?:ca|c|approx|vs|v|cf|incl|excl|max|min)\.$/i;
        const secSet = { "§": true, "§§": true };
        if (p && p.section) secSet[String(p.section).trim().toLowerCase()] = true;
        if (p && p.sections) secSet[String(p.sections).trim().toLowerCase()] = true;
        if (p && Array.isArray(p.divisions)) {
          for (let di = 0; di < p.divisions.length; di++) {
            const dv = String(p.divisions[di] || "").trim();
            if (dv) secSet[dv.toLowerCase()] = true;
          }
        }
        const uiObj = (localeOrLang && typeof localeOrLang === "object" && localeOrLang.ui) ? localeOrLang.ui : null;
        if (uiObj) {
          const uiPrefArr = [uiObj.modulePrefix, uiObj.pillarPrefix, uiObj.casePrefix, uiObj.scenarioPrefix, uiObj.groupPrefix];
          for (let upi = 0; upi < uiPrefArr.length; upi++) {
            const upRaw = String(uiPrefArr[upi] || "").replace(/\{[a-zA-Z0-9_]+\}/g, " ").trim().split(/[\s:.,;-]+/)[0] || "";
            if (/^[\p{L}-]{2,}$/u.test(upRaw)) secSet[upRaw.toLowerCase()] = true;
          }
        }
        const approxLower = p && p.approximately ? String(p.approximately).trim().toLowerCase() : "";
        const approxAbbrs = {};
        const clockWords = {};
        const unitLeads = {};
        const abbrSecSet = {};
        if (p) {
          const unitFields = [
            p.percent, p.degrees, p.degreesCelsius, p.degreesFahrenheit, p.decibels,
            p.squareMeters, p.cubicMeters, p.squareKilometers, p.kilograms,
            p.centimeters, p.millimeters, p.meter, p.meters, p.micrometers,
            p.gramsPerCm3, p.kgPerM3, p.kmPerS, p.mPerS2, p.mPerS,
            p.wattsPerM2, p.kwPerKg, p.dollarSingular, p.dollarPlural
          ];
          for (let ui = 0; ui < unitFields.length; ui++) {
            const uw = String(unitFields[ui] || "").trim().split(/\s+/)[0];
            if (uw) unitLeads[uw.toLowerCase()] = true;
          }
          const abbrMap = p.abbreviations || {};
          const abbrKeys = Object.keys(abbrMap);
          for (let ai = 0; ai < abbrKeys.length; ai++) {
            const ak = String(abbrKeys[ai] || "").trim();
            const av = String(abbrMap[abbrKeys[ai]] || "").trim();
            if (!ak || !av) continue;
            if (approxLower && av.toLowerCase() === approxLower) approxAbbrs[ak.toLowerCase()] = true;
            if (/^(?:kl|hr|h)\.?$/i.test(ak)) {
              clockWords[ak.toLowerCase()] = true;
              clockWords[av.toLowerCase()] = true;
            }
            const avFirst = av.split(/\s+/)[0];
            if (avFirst && unitLeads[avFirst.toLowerCase()]) {
              unitLeads[ak.toLowerCase()] = true;
            }
          }
          for (let ai2 = 0; ai2 < abbrKeys.length; ai2++) {
            const ak2 = String(abbrKeys[ai2] || "").trim();
            const av2 = String(abbrMap[abbrKeys[ai2]] || "").trim();
            if (!ak2 || !av2) continue;
            const ak2Lower = ak2.toLowerCase();
            const av2Lower = av2.toLowerCase();
            if (
              ak2.slice(-1) === "." &&
              (ak2.match(/\./g) || []).length === 1 &&
              !/\s/u.test(av2) &&
              !approxAbbrs[ak2Lower] &&
              !clockWords[ak2Lower] &&
              !clockWords[av2Lower] &&
              !unitLeads[ak2Lower] &&
              !unitLeads[av2Lower] &&
              !latinQtyRelatorAbbrRe.test(ak2)
            ) {
              abbrSecSet[av2Lower] = true;
            }
          }
        }
        s = s.replace(
          /(?<![\p{L}\p{N}.,:/_§@$])(0|[1-9]\d*)\.(\d+)(?![\p{L}\p{N}_@-]|\.\d)/gu,
          function (match, intPart, fracPart, offset, fullStr) {
            const str = String(fullStr);
            const numOff = Number(offset);
            if (intPart !== "0" && intPart.length <= 3 && fracPart.length === 3 && (grpSep === "." || fracPart === "000")) {
              return match;
            }
            if (numOff > 0 && /[-–—−+]/.test(str[numOff - 1])) {
              if (numOff - 1 > 0 && !/[\s([{"«“'=<>≤≥±≈:]/.test(str[numOff - 2])) return match;
            }
            const beforeTrim = str.slice(0, numOff).replace(/[ \t]+$/, "");
            const afterSlice = str.slice(numOff + match.length);
            const intNum = Number(intPart);
            const fracNum = Number(fracPart);
            if (fracPart.length === 2 && intNum >= 0 && intNum <= 23 && fracNum <= 59) {
              const prevClock = beforeTrim.match(/([\p{L}.]+)$/u);
              if (prevClock && clockWords[prevClock[1].toLowerCase()]) return match;
              const pairedAfter = /^(?:[ \t]*[–—-][ \t]*|[ \t]+\p{Ll}{1,5}[ \t]+)(?:[01]?\d|2[0-3])\.(?:00|15|30|45)\b/iu.test(afterSlice);
              const pairedBefore = /\b(?:[01]?\d|2[0-3])\.(?:00|15|30|45)(?:[ \t]*[–—-]|[ \t]+\p{Ll}{1,5})$/iu.test(beforeTrim);
              if (intNum >= 1 && (pairedAfter || pairedBefore)) return match;
            }
            const hasUnit =
              /^[ \t]*(?:%|°[CF]?|dB(?:\(A\))?(?![A-Za-z0-9])|k?m(?:²|³|\^[23])(?![A-Za-z0-9])|(?:km|kg|mg|cm|mm|µm|μm|m|g|ms|s|Hz|kHz|MHz|GHz|kW|MW|GW|W|kWh|MWh|Wh|ppm|ppb|Bq)(?=\.(?:[\s)\]]|$)|[,;:!?)/\s\]]|$))/u.test(afterSlice) ||
              (function () {
                const nt = afterSlice.match(/^[ \t]+([\p{L}.]+)(?=[.,;:!?)/\s\]]|$)/u);
                return Boolean(nt && unitLeads[nt[1].toLowerCase()]);
              })();
            const prevMatch = beforeTrim.match(/([\p{L}\p{N}.§_-]+)$/u);
            if (prevMatch) {
              const pw = prevMatch[1];
              const pl = pw.toLowerCase();
              if (pw.indexOf("§") !== -1 || secSet[pl] || (!hasUnit && abbrSecSet[pl])) {
                return match;
              }
              if (pw.slice(-1) === ".") {
                const dots = (pw.match(/\./g) || []).length;
                if (!hasUnit && dots < 2 && !approxAbbrs[pl] && !latinQtyRelatorAbbrRe.test(pw)) return match;
              } else if (!hasUnit) {
                if (/^(?=.*\p{Lu})[\p{Lu}\p{N}_-]{2,}$/u.test(pw)) return match;
                if (/^\p{Lu}[\p{Ll}-]+$/u.test(pw)) {
                  const pwStart = beforeTrim.length - pw.length;
                  const beforePw = beforeTrim.slice(0, pwStart);
                  const atStart = /^\s*$/u.test(beforePw) || /(?:[.!?]["'”’)\]]*\s+|\n\s*|:\s+)$/u.test(beforePw);
                  if (!atStart) return match;
                }
              }
            }
            return intPart + "," + fracPart;
          }
        );
      }
    }

    // Normalize subscript/superscript digits in identifiers (e.g. NPV₈ -> NPV 8, CO₂ -> CO2)
    const subDigits = { "₀": "0", "₁": "1", "₂": "2", "₃": "3", "₄": "4", "₅": "5", "₆": "6", "₇": "7", "₈": "8", "₉": "9", "ₓ": "x" };
    const supDigits = { "⁰": "0", "¹": "1", "²": "2", "³": "3", "⁴": "4", "⁵": "5", "⁶": "6", "⁷": "7", "⁸": "8", "⁹": "9", "⁺": "+", "⁻": "-" };
    s = s.replace(/\b(NPV|IRR|TRL|Tier)_?([₀₁₂₃₄₅₆₇₈₉0-9]+)/gi, function (_m, prefix, digits) {
      const cleanD = String(digits).replace(/[₀₁₂₃₄₅₆₇₈₉]/g, function (d) { return subDigits[d] || d; });
      return prefix + " " + cleanD;
    });
    s = s.replace(/[₀₁₂₃₄₅₆₇₈₉ₓ]/g, function (d) { return subDigits[d] || d; });
    s = s.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻]/g, function (d) { return supDigits[d] || d; });
    const definingInitRe =
      /^(?:(?=.*\p{Lu})[\p{Lu}]{2,10}(?:&\p{Lu}{1,6})?|\p{Lu}(?:-\p{Lu}){1,9}|\p{Lu}{1,6}[\d₀-₉]{1,2})$/u;
    s = s.replace(
      /([^\s([{.!?\r\n])([ \t]*)\(\s*([^()\r\n]{1,64}?)\s*\)([.!?])(?=[ \t]*(?:\r?\n|$))/gu,
      function (full, prevChar, wsBefore, innerRaw, punct, offset, fullStr) {
        const isPunctLead = /[,:;–—-]/.test(prevChar);
        if (!wsBefore && !isPunctLead) return full;
        if (/[.!?]["'”’»)\]]*$/.test(String(fullStr).slice(0, Number(offset) + 1))) return full;
        const inner = String(innerRaw || "").trim();
        if (!/[\p{L}\p{N}]/u.test(inner) || /[!?]$/.test(inner) || definingInitRe.test(inner)) {
          return full;
        }
        const finalPunct = punct === "." && inner.slice(-1) === "." ? "" : punct;
        return isPunctLead
          ? prevChar + " " + inner + finalPunct
          : prevChar + ", " + inner + finalPunct;
      }
    );
    return s.replace(/\s+/g, " ").trim();
  }

  function cloneDataValue(val) {
    if (val === null || val === undefined || typeof val !== "object") return val;
    if (typeof structuredClone === "function") {
      try {
        return structuredClone(val);
      } catch (_e) {}
    }
    try {
      return JSON.parse(JSON.stringify(val));
    } catch (_e) {
      return val;
    }
  }

  function resolveClientConceptId(href, currentConceptId) {
    const cleanHref = String(href || "").trim().split("#")[0].split("?")[0];
    if (
      !cleanHref ||
      /^[a-z][a-z0-9+.-]*:/i.test(cleanHref) ||
      cleanHref.startsWith("//")
    ) {
      return null;
    }
    if (cleanHref.startsWith("/")) {
      return cleanHref.replace(/^\/+/, "").replace(/\.md$/i, "") || null;
    }
    if (!cleanHref.toLowerCase().endsWith(".md")) {
      return null;
    }
    const baseId = String(currentConceptId || "research/current")
      .replace(/^\/+/, "")
      .replace(/\.md$/i, "");
    const baseParts = baseId.split("/").filter(Boolean);
    baseParts.pop();
    const relParts = cleanHref.replace(/\.md$/i, "").split("/");
    for (const part of relParts) {
      if (!part || part === ".") continue;
      if (part === "..") {
        if (baseParts.length > 0) baseParts.pop();
      } else {
        baseParts.push(part);
      }
    }
    return baseParts.join("/") || null;
  }

  function syncSurfaceBadgeTones(surface) {
    if (!surface || !surface.components) return;
    const status = String(resolvePointer(surface.dataModel, "/okf/status") || "draft");
    const trustTier = String(resolvePointer(surface.dataModel, "/okf/trustTier") || "unverified");
    const isStale = Boolean(resolvePointer(surface.dataModel, "/okf/isStale"));
    if (surface.components["badge_status"]) {
      surface.components["badge_status"].tone = status === "stable" ? "success" : "warn";
    }
    if (surface.components["badge_trust"]) {
      surface.components["badge_trust"].tone = trustTier === "human-reviewed" ? "accent" : "primary";
    }
    if (surface.components["badge_freshness"]) {
      surface.components["badge_freshness"].tone = isStale ? "danger" : "success";
    }
  }

  function switchActiveRun(surface, targetRunId, bundleRunsOverride) {
    if (!surface || !targetRunId) return false;
    const runs =
      bundleRunsOverride ||
      (typeof payload !== "undefined" && payload && Array.isArray(payload.bundleRuns)
        ? payload.bundleRuns
        : []);
    surface.runStates = surface.runStates || {};
    const curRunId = surface.activeRunId || resolvePointer(surface.dataModel, "/meta/runId");
    if (curRunId) {
      if (
        surface.viewingStubConcept ||
        Boolean(resolvePointer(surface.dataModel, "/okf/viewingStubConcept"))
      ) {
        if (typeof syncChecklistToOkfBody === "function") {
          syncChecklistToOkfBody(surface);
        }
        const primaryCid = resolvePointer(surface.dataModel, "/okf/primaryConceptId") || "";
        navigateOkfMarkdownConcept(surface, primaryCid);
        surface.viewingStubConcept = false;
      }
      surface.runStates[curRunId] = cloneDataValue(surface.dataModel);
    }
    const targetEntry = runs.find((r) => r && r.runId === targetRunId);
    if (!surface.runStates[targetRunId] && targetEntry && targetEntry.dataModel) {
      surface.runStates[targetRunId] = cloneDataValue(targetEntry.dataModel);
    }
    const nextState = surface.runStates[targetRunId];
    if (!nextState) return false;

    let prevActiveChild = "";
    if (
      surface.components &&
      surface.components["main_tabs"] &&
      Array.isArray(surface.components["main_tabs"].tabs)
    ) {
      const curTabs = surface.components["main_tabs"].tabs;
      const prevIdx =
        surface.uiState &&
        surface.uiState.activeTabs &&
        typeof surface.uiState.activeTabs["main_tabs"] === "number"
          ? surface.uiState.activeTabs["main_tabs"]
          : 0;
      if (curTabs[prevIdx] && typeof curTabs[prevIdx].child === "string") {
        prevActiveChild = curTabs[prevIdx].child;
      }
    }
    if (typeof stopActiveSpeech === "function") {
      stopActiveSpeech();
    }
    setPointer(surface.dataModel, "/", nextState);
    surface.activeRunId = targetRunId;
    surface.viewingStubConcept = Boolean(
      resolvePointer(surface.dataModel, "/okf/viewingStubConcept")
    );
    syncSurfaceBadgeTones(surface);

    const nextIsStage1Only = Boolean(
      resolvePointer(surface.dataModel, "/meta/isStage1Only") ||
        (targetEntry && targetEntry.isStage1Only)
    );
    const nextIsAnalysis = isAnalysisSurface(surface);
    if (surface.components) {
      if (surface.components["overview_narration_col"]) {
        const hasHeroComp = Boolean(surface.components["overview_hero_image"]);
        const hasTtsComp = Boolean(surface.components["overview_tts_player"]);
        const hasDiagComp = Boolean(surface.components["overview_flow_diagram"]);
        const tailIds = hasDiagComp
          ? ["overview_narration_body", "overview_flow_diagram"]
          : ["overview_narration_body"];
        surface.components["overview_narration_col"].children = nextIsStage1Only
          ? ["overview_narration_heading", "overview_narration_body"]
          : (hasHeroComp ? ["overview_hero_image"] : []).concat(
              hasTtsComp
                ? ["overview_narration_heading", "overview_tts_player"].concat(tailIds)
                : ["overview_narration_heading"].concat(tailIds)
            );
      }
      if (surface.components["tab_overview"]) {
        const nextVerdict = resolvePointer(surface.dataModel, "/stage2/verdict");
        const hasVerdict =
          !nextIsStage1Only &&
          Boolean(nextVerdict && typeof nextVerdict === "object") &&
          Boolean(surface.components["overview_verdict_card"]);
        const nextHighlights = resolvePointer(surface.dataModel, "/stage2/highlights");
        const hasHighlights = Array.isArray(nextHighlights) && nextHighlights.length > 0;
        const nextOverviewChildren = [];
        if (hasVerdict) nextOverviewChildren.push("overview_verdict_card");
        nextOverviewChildren.push("overview_narration_card");
        if (!nextIsStage1Only && hasHighlights && surface.components["overview_highlights_card"]) {
          nextOverviewChildren.push("overview_highlights_card");
        }
        surface.components["tab_overview"].children = nextOverviewChildren;
      }
      if (surface.components["overview_highlights_title"]) {
        surface.components["overview_highlights_title"].text = tClient(
          surface,
          nextIsAnalysis ? "highlightsHeadingAnalysis" : "highlightsHeadingCourse"
        );
      }
      if (surface.components["tab_modules"]) {
        surface.components["tab_modules"].title = tClient(
          surface,
          nextIsAnalysis ? "modulesCardTitleAnalysis" : "modulesCardTitleCourse"
        );
      }
      if (surface.components["tab_cases"]) {
        surface.components["tab_cases"].title = tClient(
          surface,
          nextIsAnalysis ? "casesCardTitleAnalysis" : "casesCardTitleCourse"
        );
      }
    }
    surface.uiState = surface.uiState || { activeTabs: {} };
    surface.uiState.activeTabs = surface.uiState.activeTabs || {};
    if (
      surface.components &&
      surface.components["main_tabs"] &&
      Array.isArray(surface.components["main_tabs"].tabs)
    ) {
      if (targetEntry && Array.isArray(targetEntry.tabs) && targetEntry.tabs.length > 0) {
        surface.components["main_tabs"].tabs = cloneDataValue(targetEntry.tabs);
        const preservedIdx = prevActiveChild
          ? surface.components["main_tabs"].tabs.findIndex(function (t) {
              return t && t.child === prevActiveChild;
            })
          : -1;
        surface.uiState.activeTabs["main_tabs"] = preservedIdx >= 0 ? preservedIdx : 0;
      }
      const clCount = Number(resolvePointer(surface.dataModel, "/checklist/totalCount") || 0);
      for (const tab of surface.components["main_tabs"].tabs) {
        if (!tab || !tab.child) continue;
        if (targetEntry && targetEntry.tabTitles && targetEntry.tabTitles[tab.child]) {
          tab.title = targetEntry.tabTitles[tab.child];
        }
        if (tab.child === "tab_checklist" && typeof tab.title === "string") {
          tab.title = tab.title.replace(/\(\d+\)\s*$/, "(" + clCount + ")");
        }
      }
      updateSourcesBadgeInStudio(surface);
    }

    const nextTitle =
      resolvePointer(surface.dataModel, "/meta/title") ||
      (targetEntry && targetEntry.title) ||
      targetRunId;
    if (typeof document !== "undefined") {
      const topbarTitleEl = document.querySelector(".a2ui-topbar-title");
      if (topbarTitleEl) {
        topbarTitleEl.textContent = String(nextTitle);
      }
      if (document.title) {
        document.title = String(nextTitle) + " — A2UI v1.0 Studio";
      }
      const switcherEl = document.getElementById("a2ui-run-switcher-select");
      if (switcherEl && switcherEl.value !== targetRunId) {
        switcherEl.value = targetRunId;
      }
    }

    if (
      typeof renderSurface === "function" &&
      typeof document !== "undefined" &&
      document.getElementById &&
      document.getElementById("a2ui-surface-root")
    ) {
      renderSurface();
    }
    return true;
  }

  function navigateOkfMarkdownConcept(surface, targetConceptId, fallbackLabel, bundleGraphOverride) {
    if (!surface) return false;
    const bg =
      bundleGraphOverride ||
      (typeof bundleGraph !== "undefined" && bundleGraph ? bundleGraph : { bodies: {}, conceptMeta: {} });
    const primaryConceptId = String(resolvePointer(surface.dataModel, "/okf/primaryConceptId") || "");

    if (
      !surface.viewingStubConcept &&
      !resolvePointer(surface.dataModel, "/okf/viewingStubConcept")
    ) {
      setPointer(surface.dataModel, "/okf/primaryBody", resolvePointer(surface.dataModel, "/okf/body") || "");
      setPointer(surface.dataModel, "/okf/primaryTitle", resolvePointer(surface.dataModel, "/okf/title") || "");
      setPointer(surface.dataModel, "/okf/primarySources", resolvePointer(surface.dataModel, "/okf/sources") || []);
      setPointer(
        surface.dataModel,
        "/okf/primaryAdjudications",
        resolvePointer(surface.dataModel, "/okf/adjudications") || []
      );
      setPointer(
        surface.dataModel,
        "/okf/primaryAdjudicationDecisions",
        resolvePointer(surface.dataModel, "/okf/adjudicationDecisions") || {}
      );
      setPointer(
        surface.dataModel,
        "/okf/primaryStatus",
        resolvePointer(surface.dataModel, "/okf/status") || "draft"
      );
      setPointer(
        surface.dataModel,
        "/okf/primaryTrustTier",
        resolvePointer(surface.dataModel, "/okf/trustTier") || "unverified"
      );
      setPointer(
        surface.dataModel,
        "/okf/primaryIsStale",
        Boolean(resolvePointer(surface.dataModel, "/okf/isStale"))
      );
      setPointer(
        surface.dataModel,
        "/okf/primaryStatusBadge",
        resolvePointer(surface.dataModel, "/okf/statusBadge") || ""
      );
      setPointer(
        surface.dataModel,
        "/okf/primaryTrustBadge",
        resolvePointer(surface.dataModel, "/okf/trustBadge") || ""
      );
      setPointer(
        surface.dataModel,
        "/okf/primaryFreshnessBadge",
        resolvePointer(surface.dataModel, "/okf/freshnessBadge") || ""
      );
      setPointer(
        surface.dataModel,
        "/okf/primarySourcesBadge",
        resolvePointer(surface.dataModel, "/okf/sourcesBadge") || ""
      );
    }

    if (!targetConceptId || (primaryConceptId && targetConceptId === primaryConceptId)) {
      const origBody = resolvePointer(surface.dataModel, "/okf/primaryBody");
      const origTitle = resolvePointer(surface.dataModel, "/okf/primaryTitle");
      const origSources = resolvePointer(surface.dataModel, "/okf/primarySources");
      const origAdjudications = resolvePointer(surface.dataModel, "/okf/primaryAdjudications");
      const origAdjudicationDecisions = resolvePointer(surface.dataModel, "/okf/primaryAdjudicationDecisions");
      const origStatus = resolvePointer(surface.dataModel, "/okf/primaryStatus");
      const origTrustTier = resolvePointer(surface.dataModel, "/okf/primaryTrustTier");
      const origIsStale = resolvePointer(surface.dataModel, "/okf/primaryIsStale");
      const origStatusBadge = resolvePointer(surface.dataModel, "/okf/primaryStatusBadge");
      const origTrustBadge = resolvePointer(surface.dataModel, "/okf/primaryTrustBadge");
      const origFreshnessBadge = resolvePointer(surface.dataModel, "/okf/primaryFreshnessBadge");
      const origSourcesBadge = resolvePointer(surface.dataModel, "/okf/primarySourcesBadge");
      if (origBody !== undefined) setPointer(surface.dataModel, "/okf/body", origBody);
      if (origTitle !== undefined) setPointer(surface.dataModel, "/okf/title", origTitle);
      if (origSources !== undefined) setPointer(surface.dataModel, "/okf/sources", origSources);
      if (origAdjudications !== undefined) setPointer(surface.dataModel, "/okf/adjudications", origAdjudications);
      if (origAdjudicationDecisions !== undefined) {
        setPointer(surface.dataModel, "/okf/adjudicationDecisions", origAdjudicationDecisions);
      }
      if (origStatus !== undefined) setPointer(surface.dataModel, "/okf/status", origStatus);
      if (origTrustTier !== undefined) setPointer(surface.dataModel, "/okf/trustTier", origTrustTier);
      if (origIsStale !== undefined) setPointer(surface.dataModel, "/okf/isStale", Boolean(origIsStale));
      if (origStatusBadge) setPointer(surface.dataModel, "/okf/statusBadge", origStatusBadge);
      if (origTrustBadge) setPointer(surface.dataModel, "/okf/trustBadge", origTrustBadge);
      if (origFreshnessBadge) setPointer(surface.dataModel, "/okf/freshnessBadge", origFreshnessBadge);
      if (origSourcesBadge) setPointer(surface.dataModel, "/okf/sourcesBadge", origSourcesBadge);
      setPointer(surface.dataModel, "/okf/activeConceptId", primaryConceptId || targetConceptId || "");
      setPointer(surface.dataModel, "/okf/viewingStubConcept", false);
      surface.viewingStubConcept = false;
      setPointer(surface.dataModel, "/okf/editMode", false);
      syncSurfaceBadgeTones(surface);
      syncOkfBodyToChecklist(surface);
      return true;
    }

    const cMeta = (bg.conceptMeta && bg.conceptMeta[targetConceptId]) || null;
    const stubNote = "\n\n" + tClient(surface, "stubConceptInlineNote", { id: targetConceptId });
    const targetBody =
      (bg.bodies && bg.bodies[targetConceptId]) ||
      "# " + (fallbackLabel || (cMeta && cMeta.title) || targetConceptId).trim() + stubNote;

    setPointer(surface.dataModel, "/okf/activeConceptId", targetConceptId);
    setPointer(surface.dataModel, "/okf/body", targetBody);
    setPointer(
      surface.dataModel,
      "/okf/title",
      (cMeta && cMeta.title) || fallbackLabel || targetConceptId
    );
    setPointer(surface.dataModel, "/okf/sources", (cMeta && cMeta.sources) || []);
    setPointer(surface.dataModel, "/okf/adjudications", []);
    setPointer(
      surface.dataModel,
      "/okf/status",
      (cMeta && cMeta.status) || "draft"
    );
    setPointer(
      surface.dataModel,
      "/okf/trustTier",
      (cMeta && cMeta.trustTier) || "unverified"
    );
    setPointer(surface.dataModel, "/okf/isStale", Boolean(cMeta && cMeta.isStale));
    if (cMeta) {
      if (cMeta.statusBadge) setPointer(surface.dataModel, "/okf/statusBadge", cMeta.statusBadge);
      if (cMeta.trustBadge) setPointer(surface.dataModel, "/okf/trustBadge", cMeta.trustBadge);
      if (cMeta.freshnessBadge) setPointer(surface.dataModel, "/okf/freshnessBadge", cMeta.freshnessBadge);
      if (cMeta.sourcesBadge) setPointer(surface.dataModel, "/okf/sourcesBadge", cMeta.sourcesBadge);
    }
    setPointer(surface.dataModel, "/okf/viewingStubConcept", true);
    surface.viewingStubConcept = true;
    setPointer(surface.dataModel, "/okf/editMode", false);
    syncSurfaceBadgeTones(surface);
    syncOkfBodyToChecklist(surface);
    return true;
  }

  function inspectSourceCitationsInBody(bodyMd, srcId, rejectedSourceIds) {
    if (Array.isArray(srcId)) {
      const mapRes = {};
      for (let idx = 0; idx < srcId.length; idx++) {
        const sItem = srcId[idx];
        const sid = sItem && typeof sItem === "object" ? sItem.id : sItem;
        if (sid) {
          mapRes[String(sid)] = inspectSourceCitationsInBody(bodyMd, String(sid), rejectedSourceIds);
        }
      }
      return mapRes;
    }
    const targetId = String(srcId || "").trim().replace(/^\[\^?/, "").replace(/\]$/, "");
    if (!targetId) {
      return { mentionCount: 0, soleClaimLines: [] };
    }
    const rejectedSet = new Set(
      Array.isArray(rejectedSourceIds)
        ? rejectedSourceIds.map(function (r) {
            return String(r || "").trim().replace(/^\[\^?/, "").replace(/\]$/, "");
          })
        : []
    );
    const lines = String(bodyMd || "").split(/\r?\n/);
    let mentionCount = 0;
    const soleClaimLines = [];
    function extractCitedIds(text) {
      const fnRegex = /\[\^([^\r\n\]]+)\]/g;
      const ids = [];
      let m;
      while ((m = fnRegex.exec(text)) !== null) {
        const cid = String(m[1] || "").trim();
        if (cid) ids.push(cid);
      }
      return ids;
    }
    function pushCleanClaim(rawSegment) {
      const cleanClaim = stripClientFootnotesPreservingBoundaries(rawSegment)
        .replace(/^\s*(?:[-*+]|\d+[.)])\s+(?:\[[ xX]\]\s+)?/, "")
        .replace(/\s+/g, " ")
        .trim();
      if (cleanClaim && soleClaimLines.indexOf(cleanClaim) === -1) {
        soleClaimLines.push(cleanClaim);
      }
    }
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const trimmed = line.trim();
      if (!trimmed) continue;
      if (/^\s*\[\^[^\]]+\]:/.test(trimmed)) continue;
      const citedIds = extractCitedIds(trimmed);
      if (citedIds.length === 0) continue;
      let citesTargetCount = 0;
      for (let j = 0; j < citedIds.length; j++) {
        if (citedIds[j] === targetId) citesTargetCount++;
      }
      if (citesTargetCount === 0) continue;
      mentionCount += citesTargetCount;
      const remainingActive = citedIds.filter(function (id) {
        return id !== targetId && !rejectedSet.has(id);
      });
      if (remainingActive.length === 0) {
        pushCleanClaim(trimmed);
      } else {
        const subSegments =
          trimmed.startsWith("|") && trimmed.endsWith("|")
            ? trimmed
                .split("|")
                .map(function (s) {
                  return s.trim();
                })
                .filter(Boolean)
            : trimmed
                .split(/(?<=[.?!](?:\s*\[\^[^\]]+\])*)\s+/)
                .map(function (s) {
                  return s.trim();
                })
                .filter(Boolean);
        if (subSegments.length > 1) {
          for (let sIdx = 0; sIdx < subSegments.length; sIdx++) {
            const seg = subSegments[sIdx];
            const segIds = extractCitedIds(seg);
            if (segIds.indexOf(targetId) === -1) continue;
            const segRemaining = segIds.filter(function (id) {
              return id !== targetId && !rejectedSet.has(id);
            });
            if (segRemaining.length === 0) {
              pushCleanClaim(seg);
            }
          }
        }
      }
    }
    return { mentionCount: mentionCount, soleClaimLines: soleClaimLines };
  }

  function updateSourcesBadgeInStudio(surface) {
    if (!surface || !surface.dataModel) return;
    const sources = resolvePointer(surface.dataModel, "/okf/sources") || [];
    const rejected = resolvePointer(surface.dataModel, "/okf/rejectedSources") || [];
    const rejSet = new Set(rejected.map(String));
    const activeCount = sources.filter(function (s) {
      return s && !rejSet.has(String(s.id));
    }).length;
    const badgeText = tClient(surface, "verifiedSourcesCount", { count: activeCount });
    setPointer(surface.dataModel, "/okf/sourcesBadge", badgeText);
    if (
      !surface.viewingStubConcept &&
      !resolvePointer(surface.dataModel, "/okf/viewingStubConcept")
    ) {
      setPointer(surface.dataModel, "/okf/primarySourcesBadge", badgeText);
    }
    if (
      surface.components &&
      surface.components["main_tabs"] &&
      Array.isArray(surface.components["main_tabs"].tabs)
    ) {
      for (let i = 0; i < surface.components["main_tabs"].tabs.length; i++) {
        const tab = surface.components["main_tabs"].tabs[i];
        if (tab && tab.child === "tab_okf_markdown" && typeof tab.title === "string") {
          tab.title = tab.title.replace(/\(\d+\)\s*$/, "(" + activeCount + ")");
        }
      }
    }
  }

  function inspectClientSourceDomainProvenance(src) {
    const rawUrl = String((src && (src.url || src.resource)) || "").trim();
    if (!rawUrl || rawUrl.indexOf("vertexaisearch.cloud.google.com/grounding-api-redirect/") !== -1) {
      return { hostname: "", isDirectFileAsset: false, claimedPublisher: "", domainMismatch: false };
    }
    let parsed = null;
    try {
      parsed = new URL(rawUrl);
    } catch (_e) {
      return { hostname: "", isDirectFileAsset: false, claimedPublisher: "", domainMismatch: false };
    }
    const hostname = String(parsed.hostname || "").toLowerCase().replace(/^www\./, "");
    if (!hostname) {
      return { hostname: "", isDirectFileAsset: false, claimedPublisher: "", domainMismatch: false };
    }
    const isDirectFileAsset =
      /\.(?:pdf|docx?|xlsx?|pptx?)(?:$|[?#])/i.test(parsed.pathname || "") ||
      /\/(?:s3assets[^/]*|getfile(?:\.aspx)?|wp-content\/uploads|uploads|attachments)\b/i.test(
        parsed.pathname || ""
      ) ||
      /(?:amazonaws\.com|cloudfront\.net|blob\.core\.windows\.net|storage\.googleapis\.com)$/i.test(
        hostname
      );
    const rawTitle = String((src && src.title) || "").trim();
    if (!rawTitle) {
      return { hostname: hostname, isDirectFileAsset: isDirectFileAsset, claimedPublisher: "", domainMismatch: false };
    }
    const viaAnnotMatch = rawTitle.match(/\s*\(via\s+([a-z0-9.-]+\.[a-z]{2,})\)\s*$/i);
    const titleWithoutVia = viaAnnotMatch
      ? rawTitle.slice(0, rawTitle.length - viaAnnotMatch[0].length).trim()
      : rawTitle;
    const sepMatch = titleWithoutVia.match(/\s+(?:([|])|[–—]|-\s)\s*([^\s–—|](?:(?!\s+-\s)[^–—|]){1,59})\s*$/);
    if (!sepMatch) {
      return { hostname: hostname, isDirectFileAsset: isDirectFileAsset, claimedPublisher: "", domainMismatch: false };
    }
    const prefixHostCandidate = titleWithoutVia
      .slice(0, sepMatch.index || 0)
      .trim()
      .toLowerCase()
      .replace(/^www\./, "");
    if (
      prefixHostCandidate &&
      (prefixHostCandidate === hostname ||
        hostname.slice(-prefixHostCandidate.length - 1) === "." + prefixHostCandidate)
    ) {
      return { hostname: hostname, isDirectFileAsset: isDirectFileAsset, claimedPublisher: "", domainMismatch: false };
    }
    const isPipeSep = sepMatch[1] === "|";
    const candidatePub = sepMatch[2].trim();
    const pubWords = candidatePub.split(/\s+/).filter(Boolean);
    if (pubWords.length === 0 || pubWords.length > 6) {
      return { hostname: hostname, isDirectFileAsset: isDirectFileAsset, claimedPublisher: "", domainMismatch: false };
    }
    if (
      (/^\p{Ll}/u.test(candidatePub) && !/\.[a-z]{2,}$/i.test(candidatePub)) ||
      /^(?:§+|(?:ch(?:apter|\.)?|sec(?:tion|\.)?|art(?:icle|\.)?|part|mod(?:ule|\.)?|step|phase|rev(?:ision|\.)?)\s*\d|table\b|figure\b|appendix\b|v\d|\d{4}\b|q[1-4]\b)/i.test(
        candidatePub
      ) ||
      (!candidatePub.includes("(") &&
        (/^(?:[\p{Lu}]{2,8}[-/]\d[\w./:-]*|(?:ISO|IEC|IEEE|ANSI|ASTM|NIST|NS|EN|BS|DIN|RFC|CVE)\s*[-:]?\s*\d[\w./:+:-]*)$/u.test(
          candidatePub
        ) ||
          /^[\p{L}\s.#/-]{1,40}\b\d{6,}\s*$/u.test(candidatePub))) ||
      /\([^()]*\b(?:\d[\s-]?){5,}\d\b[^()]*\)\s*$/.test(candidatePub) ||
      /\b-?\d{1,2}\.\d{3,}\s*,\s*-?\d{1,3}\.\d{3,}\b/.test(candidatePub) ||
      /^(?:[\p{L}][\p{L}\s.'-]*\s+\d+[A-Za-z]?\s*,\s*[A-Z0-9]{2,6}(?:[\s-][A-Z0-9]{2,5})?\s+[\p{L}]|\d+[A-Za-z]?\s+[\p{L}][\p{L}\s.'-]*,\s*[\p{L}])/u.test(
        candidatePub
      ) ||
      /^\d+[\d\s.,:\-–/]*$/.test(candidatePub)
    ) {
      return { hostname: hostname, isDirectFileAsset: isDirectFileAsset, claimedPublisher: "", domainMismatch: false };
    }
    function normClientAscii(s) {
      return String(s || "")
        .toLowerCase()
        .replace(/æ/g, "ae")
        .replace(/ø/g, "o")
        .replace(/å/g, "a")
        .replace(/ß/g, "ss")
        .replace(/œ/g, "oe")
        .replace(/ł/g, "l")
        .replace(/[đð]/g, "d")
        .replace(/þ/g, "th")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "");
    }
    const pubSlug = normClientAscii(candidatePub)
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
    const srcIdLower = String((src && src.id) || "").toLowerCase();
    const idEncodesPub = Boolean(
      pubSlug &&
        pubSlug.length >= 3 &&
        (srcIdLower.slice(-pubSlug.length - 1) === "-" + pubSlug ||
          srcIdLower.indexOf(pubSlug + "-") === 0)
    );
    const hasParenAcronym = /\([\p{Lu}0-9]{2,10}\)\s*$/u.test(candidatePub);
    const hasInstitutionalRoot =
      /(?:\b(?:ministr\w*|minister\w*|minist[eè]r\w*|depart\w*|directorat\w*|agenc\w*|authorit\w*|commiss\w*|institut\w*|council|board|office|bureau|court|bank\w*|universit\w*|administrat\w*|federat\w*|associat\w*|organi[sz]at\w*|societ\w*|foundat\w*)|(?:direktorat|departement|forening|förening|forbund|förbund|verein|verband|tilsyn|styrels|myndighet|anstalt|behörde)\w*)\b/i.test(
        candidatePub
      );
    const isSentenceCaseSubtitle =
      pubWords.length >= 2 &&
      !hasInstitutionalRoot &&
      /^\p{Ll}/u.test(pubWords[1]) &&
      !/^(?:for|of|in|on|to|by|at|de|du|des|la|le|les|van|von|zu|fur|für|af|av|og|and|und|och|et|del|della|para|con|por)$/i.test(
        pubWords[1]
      );
    if (
      !isPipeSep &&
      !hasParenAcronym &&
      !idEncodesPub &&
      (pubWords.length > 4 ||
        isSentenceCaseSubtitle ||
        (!hasInstitutionalRoot &&
          /\b(?:overview|introduction|summary|guide|guidance|guidelines|manual|handbook|whitepaper|circular|playbook|brief|standard|directive|checklist|analysis|assessment|requirements|actions|report|edition|key\s+points|veileder|veiledning|temaveiledning|rundskriv|rapport|forskrift|retningslinjer|handbok|håndbok|sjekkliste|oversikt|innledning|sammenstilling|richtlinie|leitfaden|handbuch|merkblatt|bericht|guide\s+pratique|manuel|guía|informe|manuale|relazione)\b/iu.test(
            candidatePub
          )))
    ) {
      return { hostname: hostname, isDirectFileAsset: isDirectFileAsset, claimedPublisher: "", domainMismatch: false };
    }
    if (
      /(?:^|\.)(?:gov|gov\.[a-z]{2}|gob\.[a-z]{2}|gouv\.[a-z]{2}|gv\.[a-z]{2}|go\.[a-z]{2}|mil|mil\.[a-z]{2}|int)$/i.test(
        hostname
      ) ||
      /(?:^|\.)(?:europa\.eu|canada\.ca|usa\.gov|bund\.de|bundesregierung\.de|govdata\.de|admin\.ch|opendata\.swiss|rijksoverheid\.nl|overheid\.nl|gouvernement\.fr|service-public\.fr|regeringen\.se|riksdagen\.se|verksamt\.se|regeringen\.dk|borger\.dk|virk\.dk|regjeringen\.no|stortinget\.no|altinn\.no|norge\.no|geonorge\.no|data\.norge\.no|who\.int|un\.org|oecd\.org|worldbank\.org)$/i.test(
        hostname
      )
    ) {
      return {
        hostname: hostname,
        isDirectFileAsset: isDirectFileAsset,
        claimedPublisher: candidatePub,
        domainMismatch: false,
      };
    }
    const sldRegistries = new Set([
      "co", "com", "org", "or", "net", "ne", "edu", "ed", "ac", "gov", "gob", "gouv", "gv", "go", "mil", "nic", "asn", "re", "lg", "nhs"
    ]);
    const infraPrefixes = new Set([
      "www", "www2", "wwwex", "web", "info", "ws", "wfs", "wms", "wmts", "ogc", "geo", "gis", "services", "service", "rest", "public", "secure", "portal", "app", "api", "data", "opendata", "open", "developer", "developers", "docs", "cdn", "static", "files", "media"
    ]);
    const rawHostParts = hostname
      .split(".")
      .map(function (p) { return p.replace(/[^a-z0-9]/g, ""); })
      .filter(Boolean);
    const withoutTld = rawHostParts.length >= 2 ? rawHostParts.slice(0, -1) : rawHostParts;
    const withoutSld =
      withoutTld.length >= 2 && sldRegistries.has(withoutTld[withoutTld.length - 1])
        ? withoutTld.slice(0, -1)
        : withoutTld;
    const hostTokens = withoutSld.filter(function (p, idx) {
      return p.length >= 2 && (idx === withoutSld.length - 1 || !infraPrefixes.has(p));
    });
    if (hostTokens.length === 0) {
      return {
        hostname: hostname,
        isDirectFileAsset: isDirectFileAsset,
        claimedPublisher: candidatePub,
        domainMismatch: false,
      };
    }
    const articleTokens = new Set(["the", "la", "le", "les", "de", "het", "een", "der", "die", "das"]);
    const prepTokens = new Set([
      "for", "of", "in", "on", "to", "by", "at", "from", "with", "about", "into", "over", "under",
      "om", "i", "pa", "til", "av", "ved", "fra", "hos", "mot",
      "fur", "von", "zu", "sur", "dans", "pour", "par", "con", "sobre", "van", "bij"
    ]);
    const pubStop = new Set([
      "the", "la", "le", "les", "de", "het", "een", "der", "die", "das",
      "for", "of", "in", "on", "to", "by", "at", "from", "with", "about", "into", "over", "under",
      "om", "i", "pa", "til", "av", "ved", "fra", "hos", "mot",
      "fur", "von", "zu", "sur", "dans", "pour", "par", "con", "sobre", "van", "bij",
      "og", "and", "och", "und", "et", "du", "des", "us", "uk"
    ]);
    function doesClientPubMatchHostToken(pubStr, hp, strictLeading, allowParenRecursion) {
      if (!strictLeading && allowParenRecursion !== false) {
        const parenFullRe = /\(([^()]{2,80})\)/g;
        let pfm;
        while ((pfm = parenFullRe.exec(String(pubStr || ""))) !== null) {
          const parenInner = pfm[1].trim();
          if (parenInner && doesClientPubMatchHostToken(parenInner, hp, false, false)) {
            return true;
          }
        }
      }
      const stripped = String(pubStr || "").replace(/\([^)]*\)/g, " ");
      const allTokens = normClientAscii(stripped)
        .split(/[^a-z0-9]+/)
        .filter(function (t) { return t.length >= 2; });
      const trimmedLead = allTokens.slice();
      while (trimmedLead.length > 1 && articleTokens.has(trimmedLead[0])) {
        trimmedLead.shift();
      }
      if (strictLeading && (trimmedLead.length === 0 || prepTokens.has(trimmedLead[0]))) {
        return false;
      }
      const rawPubTokens = allTokens.filter(function (t) { return !pubStop.has(t); });
      const pubJoined = rawPubTokens.join("");
      const acronyms = new Set();
      const parenRe = /\(([\p{L}\p{N}]{2,12})\)/gu;
      let pm;
      while ((pm = parenRe.exec(pubStr)) !== null) {
        acronyms.add(normClientAscii(pm[1]).replace(/[^a-z0-9]/g, ""));
      }
      const upperRe = /(?:^|[^\p{L}\p{N}])([\p{Lu}]{2,10})(?=$|[^\p{L}\p{N}])/gu;
      let um;
      while ((um = upperRe.exec(pubStr)) !== null) {
        acronyms.add(normClientAscii(um[1]).replace(/[^a-z0-9]/g, ""));
      }
      if (rawPubTokens.length >= 2) {
        acronyms.add(rawPubTokens.map(function (t) { return t[0]; }).join(""));
      }
      if (allTokens.length >= 2 && allTokens.length <= 6) {
        acronyms.add(allTokens.map(function (t) { return t[0]; }).join(""));
      }
      if (acronyms.has(hp)) return true;
      let acMatch = false;
      acronyms.forEach(function (ac) {
        if (ac.length >= 3 && (hp.indexOf(ac) !== -1 || ac.indexOf(hp) !== -1)) acMatch = true;
      });
      if (acMatch) return true;
      if (strictLeading) {
        let firstPrepIdx = -1;
        for (let fi = 0; fi < trimmedLead.length; fi++) {
          if (prepTokens.has(trimmedLead[fi])) {
            firstPrepIdx = fi;
            break;
          }
        }
        const prePrep = firstPrepIdx === -1 ? trimmedLead : trimmedLead.slice(0, firstPrepIdx);
        for (let k = 0; k < Math.min(2, prePrep.length); k++) {
          if (k === 1 && (prePrep.length !== 2 || firstPrepIdx !== -1)) continue;
          const pt = prePrep[k];
          if (pubStop.has(pt)) continue;
          if (pt === hp) return true;
          if (pt.length >= 4 && hp.indexOf(pt) !== -1) return true;
          if (hp.length >= 4 && pt.indexOf(hp) !== -1) return true;
        }
      } else {
        for (let k = 0; k < rawPubTokens.length; k++) {
          const pt = rawPubTokens[k];
          if (pt === hp) return true;
          if (pt.length >= 4 && hp.indexOf(pt) !== -1) return true;
          if (hp.length >= 4 && pt.indexOf(hp) !== -1) return true;
        }
      }
      if (hp.length >= 4 && pubJoined.indexOf(hp[0]) === 0 && pubJoined.indexOf(hp.slice(1)) !== -1) {
        return true;
      }
      for (let splitAt = 2; splitAt <= Math.min(4, hp.length - 3); splitAt++) {
        if (
          pubJoined.indexOf(hp.slice(0, splitAt)) === 0 &&
          pubJoined.indexOf(hp.slice(splitAt), splitAt) !== -1
        ) {
          return true;
        }
      }
      if (rawPubTokens.length >= 2 && hp.length >= 3 && hp.length <= 8) {
        function matchClientSyllabicTokens(tokIdx, hpIdx) {
          if (tokIdx === rawPubTokens.length) return hpIdx === hp.length;
          if (hpIdx >= hp.length) return false;
          const tok = rawPubTokens[tokIdx];
          if (tok[0] !== hp[hpIdx]) return false;
          const maxPrefix = Math.min(4, tok.length, hp.length - hpIdx);
          for (let len = 1; len <= maxPrefix; len++) {
            if (tok.slice(0, len) === hp.slice(hpIdx, hpIdx + len)) {
              if (matchClientSyllabicTokens(tokIdx + 1, hpIdx + len)) return true;
            }
          }
          if (tok.length >= 8) {
            const maxStem = Math.min(4, hp.length - hpIdx - 1);
            for (let remLen = 1; remLen <= maxStem; remLen++) {
              const sub = hp.slice(hpIdx + 1, hpIdx + 1 + remLen);
              const minOffset = remLen === 1 ? 3 : 2;
              if (tok.indexOf(sub, minOffset) !== -1) {
                if (matchClientSyllabicTokens(tokIdx + 1, hpIdx + 1 + remLen)) return true;
              }
            }
          }
          return false;
        }
        if (matchClientSyllabicTokens(0, 0)) return true;
      }
      if (hp.length >= 8 && hp.length <= 28) {
        const fullCompoundTokens = [];
        const seenCompoundToks = new Set();
        const rawCompoundSplit = normClientAscii(pubStr).split(/[^a-z0-9]+/);
        for (let ci = 0; ci < rawCompoundSplit.length; ci++) {
          const cTok = rawCompoundSplit[ci];
          if (cTok.length >= 4 && !pubStop.has(cTok) && !seenCompoundToks.has(cTok)) {
            seenCompoundToks.add(cTok);
            fullCompoundTokens.push(cTok);
            if (fullCompoundTokens.length >= 12) break;
          }
        }
        if (fullCompoundTokens.length >= 2) {
          const leadPrimaryTok = trimmedLead[0] || "";
          function matchClientCompoundStemPartition(hpIdx, segCount, usedMask, usedLead) {
            if (hpIdx === hp.length) {
              return segCount >= 2 && (!strictLeading || usedLead);
            }
            if (segCount >= 4 || hp.length - hpIdx < 4) return false;
            for (let tIdx = 0; tIdx < fullCompoundTokens.length; tIdx++) {
              if ((usedMask & (1 << tIdx)) !== 0) continue;
              const tok = fullCompoundTokens[tIdx];
              const maxLen = Math.min(tok.length, hp.length - hpIdx);
              if (maxLen < 4 || tok.slice(0, 4) !== hp.slice(hpIdx, hpIdx + 4)) continue;
              const isLeadTok = Boolean(leadPrimaryTok && tok === leadPrimaryTok);
              for (let len = maxLen; len >= 4; len--) {
                if (tok.slice(0, len) !== hp.slice(hpIdx, hpIdx + len)) continue;
                if (
                  matchClientCompoundStemPartition(
                    hpIdx + len,
                    segCount + 1,
                    usedMask | (1 << tIdx),
                    usedLead || isLeadTok
                  )
                ) {
                  return true;
                }
              }
            }
            return false;
          }
          if (matchClientCompoundStemPartition(0, 0, 0, false)) return true;
        }
      }
      return false;
    }
    const matchesHost = hostTokens.some(function (hp) {
      return doesClientPubMatchHostToken(candidatePub, hp, false);
    });
    const viaHost = viaAnnotMatch ? viaAnnotMatch[1].toLowerCase().replace(/^www\./, "") : "";
    const viaMatchesCurrentHost =
      !viaHost ||
      viaHost === hostname ||
      hostname.slice(-viaHost.length - 1) === "." + viaHost;
    if (!matchesHost && viaMatchesCurrentHost) {
      const rawPrefix = titleWithoutVia.slice(0, sepMatch.index || 0).trim();
      if (rawPrefix && !/\s+(?:[|–—]\s*|-\s+)/.test(rawPrefix)) {
        const leadOrg = rawPrefix.split(/\s*[/:∕]\s*/)[0].trim();
        const leadWords = leadOrg
          .replace(/\([^)]*\)/g, " ")
          .trim()
          .split(/\s+/)
          .filter(Boolean);
        const leadNorm = normClientAscii(leadOrg);
        const primaryHostToken = hostTokens[hostTokens.length - 1];
        const srcIdStartsWithPrimaryHost = srcIdLower.indexOf(primaryHostToken + "-") === 0;
        const srcIdStartsWithAnyHost = hostTokens.some(function (hp) {
          return srcIdLower.indexOf(hp + "-") === 0;
        });
        const pathSegments = !isDirectFileAsset
          ? String(parsed.pathname || "")
              .split("/")
              .map(function (seg) {
                let dec = seg;
                try {
                  dec = decodeURIComponent(seg);
                } catch (_e) {
                  dec = seg;
                }
                return normClientAscii(dec)
                  .replace(/\.[a-z0-9]{2,5}$/i, "")
                  .replace(/[^a-z0-9]+/g, "-")
                  .replace(/^-+|-+$/g, "");
              })
              .filter(function (seg) { return seg.length >= 4; })
          : [];
        const pubTopicTokens = normClientAscii(candidatePub.replace(/\([^)]*\)/g, " "))
          .split(/[^a-z0-9]+/)
          .filter(function (t) { return t.length >= 4 && !pubStop.has(t); });
        const candidateMatchesUrlPathSlug =
          !isDirectFileAsset &&
          !hasInstitutionalRoot &&
          pubWords.length >= 2 &&
          pathSegments.length > 0 &&
          ((pubSlug.length >= 4 &&
            pathSegments.some(function (seg) {
              return seg === pubSlug || seg.indexOf(pubSlug) !== -1;
            })) ||
            (pubTopicTokens.length > 0 &&
              pathSegments.some(function (seg) {
                return pubTopicTokens.some(function (tok) {
                  return tok.length >= 6 && (seg === tok || seg.indexOf(tok) !== -1);
                });
              })));
        const leadAcronyms = new Set();
        const leadParenRe = /\(([\p{L}\p{N}]{2,12})\)/gu;
        let lpm;
        while ((lpm = leadParenRe.exec(leadOrg)) !== null) {
          leadAcronyms.add(normClientAscii(lpm[1]).replace(/[^a-z0-9]/g, ""));
        }
        const leadUpperRe = /(?:^|[^\p{L}\p{N}])([\p{Lu}]{2,10})(?=$|[^\p{L}\p{N}])/gu;
        let lum;
        while ((lum = leadUpperRe.exec(leadOrg)) !== null) {
          leadAcronyms.add(normClientAscii(lum[1]).replace(/[^a-z0-9]/g, ""));
        }
        const leadHasHostAcronym = hostTokens.some(function (hp) {
          return leadAcronyms.has(hp);
        });
        const leadHasInstitutionalRoot =
          /(?:\b(?:ministr\w*|minister\w*|minist[eè]r\w*|depart\w*|directorat\w*|agenc\w*|authorit\w*|commiss\w*|institut\w*|council|board|office|bureau|court|bank\w*|universit\w*|administrat\w*|federat\w*|associat\w*|organi[sz]at\w*|societ\w*|foundat\w*|municipal\w*|kommune|fylkeskommune)|(?:direktorat|departement|kommune|fylkeskommune|forening|förening|forbund|förbund|verein|verband|tilsyn|styrels|myndighet|byrå|byraa|etat|anstalt|behörde|amt)\w*)\b/iu.test(
            leadOrg
          );
        const isVerifiedInstitutionalHostLead = leadHasHostAcronym || leadHasInstitutionalRoot;
        if (
          isVerifiedInstitutionalHostLead ||
          (!idEncodesPub && candidateMatchesUrlPathSlug) ||
          (!viaAnnotMatch && !idEncodesPub && !hasParenAcronym)
        ) {
          const isStatuteOrDocTitle =
            !srcIdStartsWithAnyHost &&
            !leadHasHostAcronym &&
            !leadHasInstitutionalRoot &&
            (/^(?:lov|forskrift|veileder|veiledning|retningslinjer|rundskriv|rapport|kapittel|del|act|law|regulation|statute|directive|ordinance|guidance|guide|report|form|gesetz|verordnung|loi|decret|ley|decreto)\b/.test(
              leadNorm
            ) ||
              /(?:loven|forskriften|\s+(?:act|law|statute|regulation|directive|ordinance|gesetz|verordnung))$/.test(
                leadNorm
              ));
          if (leadWords.length >= 1 && leadWords.length <= 7 && !isStatuteOrDocTitle) {
            const allHostTokensAccounted =
              hostTokens.length === 1 ||
              (srcIdStartsWithPrimaryHost && !idEncodesPub) ||
              leadHasHostAcronym ||
              hostTokens.every(function (hp) { return doesClientPubMatchHostToken(rawPrefix, hp, false); });
            const leadMatchesHost =
              doesClientPubMatchHostToken(leadOrg, primaryHostToken, true) ||
              (isVerifiedInstitutionalHostLead &&
                hostTokens.some(function (hp) { return doesClientPubMatchHostToken(leadOrg, hp, true); }));
            if (
              allHostTokensAccounted &&
              (pubWords.length >= 2 || srcIdStartsWithAnyHost || isVerifiedInstitutionalHostLead) &&
              leadMatchesHost
            ) {
              return {
                hostname: hostname,
                isDirectFileAsset: isDirectFileAsset,
                claimedPublisher: "",
                domainMismatch: false,
              };
            }
          }
        }
      }
    }
    return {
      hostname: hostname,
      isDirectFileAsset: isDirectFileAsset,
      claimedPublisher: candidatePub,
      domainMismatch: !matchesHost || Boolean(viaAnnotMatch),
    };
  }

  function inferClientSourceMimeInfo(src) {
    if (!src || typeof src !== "object") {
      return {
        mimeType: "",
        group: "other",
        shortLabel: "",
        badgeLabel: "",
        cssClass: "mime-doc",
      };
    }
    let rawMime = String(src.mime_type || src.mimeType || "")
      .split(";")[0]
      .trim()
      .toLowerCase();
    const rawUrl = String(src.url || src.resource || "").trim();
    const cleanUrlPath = rawUrl ? rawUrl.split("#")[0].split("?")[0].toLowerCase() : "";
    const hashFragment =
      rawUrl && rawUrl.indexOf("#") !== -1 ? rawUrl.slice(rawUrl.indexOf("#") + 1).toLowerCase() : "";
    const isStructuredXmlResource =
      /\.(?:xml|xsd|bz2|gz|tgz|zip|tar|xz|txz|zst|7z)$/.test(cleanUrlPath) ||
      /\.(?:xml|xsd)(?:$|[?&])/.test(hashFragment) ||
      /[?&](?:format|type|output)=xml\b/i.test(rawUrl);
    if (!rawMime && rawUrl) {
      if (/\.pdf$/.test(cleanUrlPath) || /[?&](?:format|type|output)=pdf\b/i.test(rawUrl)) {
        rawMime = "application/pdf";
      } else if (
        /\.json$|\.jsonl$|\.geojson$/.test(cleanUrlPath) ||
        /[?&](?:format|type|output|outputformat|f|wt)=(?:application(?:%2f|\/)(?:geo(?:\+|%2b))?json|json|geojson)\b/i.test(
          rawUrl
        )
      ) {
        rawMime =
          /\.geojson$/.test(cleanUrlPath) || /geo(?:\+|%2b)?json/i.test(rawUrl)
            ? "application/geo+json"
            : "application/json";
      } else if (/[?&]service=wfs\b/i.test(rawUrl)) {
        rawMime = "application/gml+xml";
      } else if (
        /\.xml$|\.xsd$|\.gml$/.test(cleanUrlPath) ||
        /\.(?:xml|xsd|gml)(?:$|[?&])/.test(hashFragment) ||
        /[?&](?:format|type|output|outputformat|f|wt)=(?:(?:text|application)(?:%2f|\/)(?:gml(?:\+|%2b))?xml|xml|gml)\b/i.test(
          rawUrl
        )
      ) {
        rawMime = "application/xml";
      } else if (/\.csv$|\.tsv$/.test(cleanUrlPath) || /[?&](?:format|type|output|outputformat|f|wt)=csv\b/i.test(rawUrl)) {
        rawMime = "text/csv";
      } else if (/\.bz2$/.test(cleanUrlPath)) {
        rawMime = "application/x-bzip2";
      } else if (/\.gz$|\.tgz$/.test(cleanUrlPath)) {
        rawMime = "application/gzip";
      } else if (/\.zip$/.test(cleanUrlPath)) {
        rawMime = "application/zip";
      } else if (/\.tar$/.test(cleanUrlPath)) {
        rawMime = "application/x-tar";
      } else if (/\.xz$|\.txz$/.test(cleanUrlPath)) {
        rawMime = "application/x-xz";
      } else if (/\.zst$/.test(cleanUrlPath)) {
        rawMime = "application/zstd";
      } else if (/\.7z$/.test(cleanUrlPath)) {
        rawMime = "application/x-7z-compressed";
      } else if (/\.parquet$/.test(cleanUrlPath)) {
        rawMime = "application/vnd.apache.parquet";
      } else if (/\.md$|\.markdown$/.test(cleanUrlPath)) {
        rawMime = "text/markdown";
      } else if (/\.docx$/.test(cleanUrlPath)) {
        rawMime = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
      } else if (/\.xlsx$/.test(cleanUrlPath)) {
        rawMime = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
      } else if (/\.pptx$/.test(cleanUrlPath)) {
        rawMime = "application/vnd.openxmlformats-officedocument.presentationml.presentation";
      } else if (/\.txt$/.test(cleanUrlPath)) {
        rawMime = "text/plain";
      } else if (/^https?:\/\//i.test(rawUrl)) {
        rawMime = "text/html";
      }
    }
    if (!rawMime) {
      return {
        mimeType: "",
        group: "other",
        shortLabel: "",
        badgeLabel: "",
        cssClass: "mime-doc",
      };
    }
    if (rawMime === "application/pdf") {
      return {
        mimeType: rawMime,
        group: "pdf",
        shortLabel: "PDF",
        badgeLabel: "📄 PDF · application/pdf",
        cssClass: "mime-pdf",
      };
    }
    if (
      rawMime === "text/html" ||
      (rawMime === "application/xhtml+xml" && !isStructuredXmlResource)
    ) {
      return {
        mimeType: rawMime,
        group: "html",
        shortLabel: "HTML",
        badgeLabel: "🌐 HTML · " + rawMime,
        cssClass: "mime-html",
      };
    }
    const isRfc6839StructuredXml =
      /^(?:application|text)\/[a-z0-9!#$&^_.+-]*\+xml$/.test(rawMime);
    const isRfc6839StructuredJson =
      /^(?:application|text)\/[a-z0-9!#$&^_.+-]*\+json$/.test(rawMime);
    if (
      rawMime === "application/xml" ||
      rawMime === "text/xml" ||
      isRfc6839StructuredXml ||
      (rawMime === "application/xhtml+xml" && isStructuredXmlResource) ||
      rawMime === "application/json" ||
      rawMime === "text/json" ||
      isRfc6839StructuredJson ||
      rawMime === "application/x-ndjson" ||
      rawMime === "application/jsonl" ||
      rawMime === "application/geo+json" ||
      rawMime === "text/csv" ||
      rawMime === "text/tab-separated-values" ||
      rawMime === "application/x-bzip2" ||
      rawMime === "application/gzip" ||
      rawMime === "application/zip" ||
      rawMime === "application/x-tar" ||
      rawMime === "application/x-xz" ||
      rawMime === "application/zstd" ||
      rawMime === "application/x-7z-compressed" ||
      rawMime === "application/vnd.apache.parquet"
    ) {
      let shortTag = "DATA";
      if (rawMime.indexOf("xml") !== -1) shortTag = "XML";
      else if (rawMime.indexOf("json") !== -1) shortTag = "JSON";
      else if (rawMime.indexOf("csv") !== -1 || rawMime.indexOf("tab-separated") !== -1) shortTag = "CSV";
      else if (rawMime === "application/x-bzip2") shortTag = /\.tar\.bz2$/.test(cleanUrlPath) ? "TAR.BZ2" : "BZ2";
      else if (rawMime === "application/gzip") shortTag = /\.(?:tar\.gz|tgz)$/.test(cleanUrlPath) ? "TAR.GZ" : "GZIP";
      else if (rawMime === "application/zip") shortTag = "ZIP";
      else if (rawMime === "application/x-tar") shortTag = "TAR";
      else if (rawMime === "application/x-xz") shortTag = /\.(?:tar\.xz|txz)$/.test(cleanUrlPath) ? "TAR.XZ" : "XZ";
      else if (rawMime === "application/zstd") shortTag = "ZSTD";
      else if (rawMime === "application/x-7z-compressed") shortTag = "7Z";
      else if (rawMime === "application/vnd.apache.parquet") shortTag = "PARQUET";
      return {
        mimeType: rawMime,
        group: "data",
        shortLabel: shortTag,
        badgeLabel: "🗂️ " + shortTag + " · " + rawMime,
        cssClass: "mime-data",
      };
    }
    let docTag = "DOC";
    if (rawMime.indexOf("wordprocessingml") !== -1 || rawMime === "application/msword") docTag = "DOCX";
    else if (rawMime.indexOf("spreadsheetml") !== -1 || rawMime === "application/vnd.ms-excel") docTag = "XLSX";
    else if (rawMime.indexOf("presentationml") !== -1) docTag = "PPTX";
    else if (rawMime === "text/markdown") docTag = "MD";
    else if (rawMime === "text/plain") docTag = "TXT";
    return {
      mimeType: rawMime,
      group: "doc",
      shortLabel: docTag,
      badgeLabel: "📝 " + docTag + " · " + rawMime,
      cssClass: "mime-doc",
    };
  }

  function formatClientUrlMiddleEllipsis(rawUrl, maxChars) {
    const limit = typeof maxChars === "number" && maxChars > 24 ? maxChars : 78;
    const s = String(rawUrl || "").trim();
    if (!s) return "";
    const stripped = s.replace(/^https?:\/\/(?:www\.)?/i, "");
    if (stripped.length <= limit) return stripped;
    const qIdx = stripped.indexOf("?");
    const pathPart = qIdx !== -1 ? stripped.slice(0, qIdx) : stripped;
    const querySuffix = qIdx !== -1 ? stripped.slice(qIdx) : "";
    const segments = pathPart.split("/").filter(Boolean);
    if (segments.length >= 3) {
      const host = segments[0];
      const firstDir = segments[1];
      const parentDir = segments[segments.length - 2];
      const lastSeg = segments[segments.length - 1] + (querySuffix.length <= 16 ? querySuffix : "");
      const tailMax = Math.max(24, Math.min(44, limit - host.length - 6));
      const tail = lastSeg.length > tailMax ? "…" + lastSeg.slice(-(tailMax - 1)) : lastSeg;
      const isGenericAssetBucket =
        /^(?:globalassets|contentassets|siteassets|assets|files|media|uploads|documents|static|blob|public)$/i.test(
          firstDir
        );
      if (isGenericAssetBucket && segments.length >= 5) {
        const withSemanticAndParent =
          segments.length === 5
            ? host + "/…/" + segments[2] + "/" + parentDir + "/" + tail
            : host + "/…/" + segments[2] + "/…/" + parentDir + "/" + tail;
        if (withSemanticAndParent.length <= limit + 4) return withSemanticAndParent;
      }
      if (!isGenericAssetBucket && segments.length >= 4) {
        const withFirstAndParent = host + "/" + firstDir + "/…/" + parentDir + "/" + tail;
        if (withFirstAndParent.length <= limit + 4) return withFirstAndParent;
        const withParentOnly = host + "/…/" + parentDir + "/" + tail;
        if (withParentOnly.length <= limit + 4) return withParentOnly;
      }
      if (isGenericAssetBucket && segments.length >= 4) {
        const withTwoDirs = host + "/" + firstDir + "/" + segments[2] + "/…/" + tail;
        if (withTwoDirs.length <= limit + 4) return withTwoDirs;
        const withParentDir = host + "/…/" + parentDir + "/" + tail;
        if (withParentDir.length <= limit + 4) return withParentDir;
        const withSemanticDir = host + "/…/" + segments[2] + "/…/" + tail;
        if (withSemanticDir.length <= limit + 4) return withSemanticDir;
      }
      const withFirstDir = host + "/" + firstDir + "/…/" + tail;
      if (withFirstDir.length <= limit + 4) return withFirstDir;
      const hostOnly = host + "/…/" + tail;
      if (hostOnly.length <= limit + 4) return hostOnly;
    }
    const tailKeep = Math.max(22, Math.floor((limit - 1) * 0.45));
    const headKeep = Math.max(16, limit - 1 - tailKeep);
    return stripped.slice(0, headKeep) + "…" + stripped.slice(-tailKeep);
  }

  function inspectClientSourceAttentionSignals(src, prov) {
    const rawUrl = String((src && (src.url || src.resource)) || "").trim();
    let decodedUrl = rawUrl;
    try {
      decodedUrl = decodeURIComponent(rawUrl);
    } catch (_e) {
      decodedUrl = rawUrl;
    }
    const archiveSegmentRe =
      /\/(?:[a-z_-]*(?:histor(?:y|ic|ical|ikk|ie)|archiv(?:e|es)?|arkiv|changelog|changetrack)|superseded|repealed|obsolete|deprecated|old-versions|prior-versions)(?:\/|$|[-_.])/i;
    let isHistoricalRangeFile = false;
    const nowYear = new Date().getUTCFullYear();
    const rangeMatch = decodedUrl.match(
      /(?:19\d{2}|20\d{2})(?:[._-]\d{2}[._-]\d{2})?\s*[-–_]\s*(?:\d{2}[._-]\d{2}[._-])?(19\d{2}|20\d{2})\b/
    );
    if (rangeMatch && rangeMatch[1]) {
      const endYear = parseInt(rangeMatch[1], 10);
      if (endYear >= 1970 && endYear <= nowYear - 2) {
        isHistoricalRangeFile = true;
      }
    } else {
      const dmyRangeMatch = decodedUrl.match(
        /\b\d{2}\.\d{2}\.(19\d{2}|20\d{2})\s*[-–_]\s*\d{2}\.\d{2}\.(19\d{2}|20\d{2})\b/
      );
      if (dmyRangeMatch && dmyRangeMatch[2]) {
        const endYear2 = parseInt(dmyRangeMatch[2], 10);
        if (endYear2 >= 1970 && endYear2 <= nowYear - 2) {
          isHistoricalRangeFile = true;
        }
      }
    }

    let isDatedStaticSnapshot = false;
    const rawMime = String((src && (src.mime_type || src.mimeType)) || "").trim().toLowerCase();
    const isStaticSnapshotFile =
      Boolean(prov && prov.isDirectFileAsset) ||
      rawMime.indexOf("application/pdf") === 0 ||
      /\.pdf(?:$|[?#])/i.test(decodedUrl);
    if (isStaticSnapshotFile) {
      const rawMod = String((src && (src.last_modified || src.lastModified)) || "").trim();
      const modYearMatch = rawMod.match(/^(19\d{2}|20\d{2})\b/);
      if (modYearMatch && modYearMatch[1]) {
        const modYear = parseInt(modYearMatch[1], 10);
        if (modYear >= 1970 && modYear <= nowYear - 5) {
          isDatedStaticSnapshot = true;
        }
      } else if (!rawMod) {
        const pathWithoutHost = decodedUrl
          .replace(/^https?:\/\/[^/?#]+/i, "")
          .split(/[?#]/)[0];
        const yearRe = /(?:^|[^0-9])(19[7-9]\d|20\d{2})(?=[^0-9]|$)/g;
        let ym;
        while ((ym = yearRe.exec(pathWithoutHost)) !== null) {
          const yr = parseInt(ym[1], 10);
          if (yr >= 1970 && yr <= nowYear - 5) {
            isDatedStaticSnapshot = true;
            break;
          }
        }
      }
    }

    const isHistoricalOrArchiveUrl =
      archiveSegmentRe.test(decodedUrl) || isHistoricalRangeFile || isDatedStaticSnapshot;
    const domainMismatch = Boolean(prov && prov.domainMismatch);
    const rawHttpStatus = Number((src && (src["x-okstudio-http-status"] || src.httpStatus)) || 0);
    const isDeadHttpLink = rawHttpStatus === 404 || rawHttpStatus === 410;
    return {
      domainMismatch: domainMismatch,
      isHistoricalOrArchiveUrl: isHistoricalOrArchiveUrl,
      isDatedStaticSnapshot: isDatedStaticSnapshot,
      isDeadHttpLink: isDeadHttpLink,
      httpStatus: isDeadHttpLink ? rawHttpStatus : 0,
      needsAttention: domainMismatch || isHistoricalOrArchiveUrl || isDeadHttpLink,
    };
  }

  function collectStudioAdjudicationMaps(surface) {
    const resolvedAdjudications = {};
    const deferredAdjudications = [];
    const adjudicationNotes = {};
    let resolvedCount = 0;
    let deferredCount = 0;
    let openCount = 0;
    if (!surface || !surface.dataModel) {
      return {
        resolvedAdjudications: resolvedAdjudications,
        deferredAdjudications: deferredAdjudications,
        adjudicationNotes: adjudicationNotes,
        resolvedCount: 0,
        deferredCount: 0,
        openCount: 0,
        totalCount: 0,
      };
    }
    const adjList = Array.isArray(resolvePointer(surface.dataModel, "/okf/adjudications"))
      ? resolvePointer(surface.dataModel, "/okf/adjudications")
      : [];
    const decMap = resolvePointer(surface.dataModel, "/okf/adjudicationDecisions") || {};
    const seenIds = new Set();

    function processEntry(id, status, selected, note) {
      const cleanId = String(id || "").trim();
      if (!cleanId || seenIds.has(cleanId)) return;
      seenIds.add(cleanId);
      const cleanStatus = String(status || "open").trim();
      const cleanSelected = String(selected == null ? "" : selected)
        .replace(/[\r\n]+/g, " ")
        .trim();
      const cleanNote = String(note == null ? "" : note)
        .replace(/[\r\n]+/g, " ")
        .trim();
      if (cleanStatus === "resolved") {
        resolvedCount++;
        resolvedAdjudications[cleanId] = cleanSelected || cleanNote || "resolved";
      } else if (cleanStatus === "check-later") {
        deferredCount++;
        deferredAdjudications.push(cleanId);
      } else {
        openCount++;
      }
      if (cleanNote) {
        adjudicationNotes[cleanId] = cleanNote;
      }
    }

    for (let i = 0; i < adjList.length; i++) {
      const it = adjList[i];
      if (!it || !it.id) continue;
      const d = decMap[it.id];
      if (d && typeof d === "object") {
        processEntry(it.id, d.status || "open", d.selected, d.note);
      } else {
        processEntry(it.id, it.status || "open", it.selected, it.note);
      }
    }
    Object.keys(decMap).forEach(function (k) {
      if (seenIds.has(k)) return;
      const d = decMap[k];
      if (d && typeof d === "object") {
        processEntry(k, d.status || "open", d.selected, d.note);
      }
    });

    return {
      resolvedAdjudications: resolvedAdjudications,
      deferredAdjudications: deferredAdjudications,
      adjudicationNotes: adjudicationNotes,
      resolvedCount: resolvedCount,
      deferredCount: deferredCount,
      openCount: openCount,
      totalCount: adjList.length,
    };
  }

  function formatAdjudicationCounterText(surface, adjSummary) {
    const sum = adjSummary || collectStudioAdjudicationMaps(surface);
    const core = tAdjClient(surface, "adjudicateCounterLabel", {
      resolved: sum.resolvedCount,
      deferred: sum.deferredCount,
      open: sum.openCount,
    });
    const hasOpenToken = /\{open\}/.test(
      String(
        (getClientUiLocale(surface) && getClientUiLocale(surface).adjudicateCounterLabel) ||
          DEFAULT_CLIENT_UI.adjudicateCounterLabel ||
          ""
      )
    );
    const openTail = !hasOpenToken
      ? " · " + tAdjClient(surface, "adjudicateOpenSuffix", { open: sum.openCount })
      : "";
    return "⚖️ " + core + openTail;
  }

  function adjudicateItemInStudio(surface, itemId, patch) {
    if (!surface || !surface.dataModel || !itemId) return null;
    const rawKey = String(itemId).trim();
    const adjList = Array.isArray(resolvePointer(surface.dataModel, "/okf/adjudications"))
      ? resolvePointer(surface.dataModel, "/okf/adjudications")
      : [];
    let matchedItem = null;
    for (let i = 0; i < adjList.length; i++) {
      const it = adjList[i];
      if (!it) continue;
      if (
        String(it.id || "") === rawKey ||
        (it.number !== undefined && String(it.number) === rawKey) ||
        (it.number !== undefined &&
          String(it.id || "").indexOf("item-" + it.number + "-") === 0 &&
          rawKey === "item-" + it.number)
      ) {
        matchedItem = it;
        break;
      }
    }
    const canonicalId = matchedItem && matchedItem.id ? String(matchedItem.id) : rawKey;
    const decisions = Object.assign(
      {},
      resolvePointer(surface.dataModel, "/okf/adjudicationDecisions") || {}
    );
    const fallbackStatus = matchedItem && matchedItem.status ? String(matchedItem.status) : "open";
    const fallbackSelected =
      matchedItem && matchedItem.selected ? String(matchedItem.selected) : "";
    const fallbackNote = matchedItem && matchedItem.note ? String(matchedItem.note) : "";
    const prev = decisions[canonicalId]
      ? Object.assign({}, decisions[canonicalId])
      : { status: fallbackStatus, selected: fallbackSelected, note: fallbackNote };

    const p =
      typeof patch === "string"
        ? patch === "check-later" || patch === "defer"
          ? { status: "check-later" }
          : patch === "open" || patch === "clear"
            ? { status: "open" }
            : { status: "resolved", selected: patch }
        : patch && typeof patch === "object"
          ? patch
          : {};

    let nextStatus = prev.status || "open";
    let nextSelected = prev.selected || "";
    let nextNote = prev.note || "";
    let nextAutoRej = prev.autoRejectedOldId || "";

    if (p.note !== undefined) {
      nextNote = String(p.note == null ? "" : p.note);
    }
    if (p.clear || p.status === "open") {
      nextStatus = "open";
      nextSelected = "";
    } else if (p.defer || p.status === "check-later") {
      nextStatus = "check-later";
      nextSelected = "";
    } else if (p.status === "resolved" || p.selected !== undefined || p.value !== undefined) {
      nextStatus = "resolved";
      const selRaw = p.selected !== undefined ? p.selected : p.value;
      if (selRaw !== undefined) {
        nextSelected = String(selRaw == null ? "" : selRaw).trim();
      }
    }

    function clearPriorSwitchWiring(oldSrcId) {
      if (!oldSrcId) return;
      const curRepl = Object.assign(
        {},
        resolvePointer(surface.dataModel, "/okf/replacedSources") || {}
      );
      const curOpen = Object.assign(
        {},
        resolvePointer(surface.dataModel, "/okf/replaceOpenSources") || {}
      );
      const curRej = (resolvePointer(surface.dataModel, "/okf/rejectedSources") || []).slice();
      delete curRepl[oldSrcId];
      delete curOpen[oldSrcId];
      if (prev.autoRejectedOldId === oldSrcId) {
        const rIdx = curRej.indexOf(oldSrcId);
        if (rIdx !== -1) curRej.splice(rIdx, 1);
      }
      setPointer(surface.dataModel, "/okf/replacedSources", curRepl);
      setPointer(surface.dataModel, "/okf/replaceOpenSources", curOpen);
      setPointer(surface.dataModel, "/okf/rejectedSources", curRej);
    }

    let replaceSpec = null;
    if (nextStatus === "resolved") {
      if (p.replaceSource && p.replaceSource.oldId && p.replaceSource.newTarget) {
        replaceSpec = {
          oldId: String(p.replaceSource.oldId).trim(),
          newTarget: String(p.replaceSource.newTarget).trim(),
        };
      } else if (/^replace:([^=]+)=(.+)$/i.test(nextSelected)) {
        const rm = nextSelected.match(/^replace:([^=]+)=(.+)$/i);
        replaceSpec = { oldId: rm[1].trim(), newTarget: rm[2].trim() };
      } else if (matchedItem && Array.isArray(matchedItem.options)) {
        for (let oi = 0; oi < matchedItem.options.length; oi++) {
          const opt = matchedItem.options[oi];
          if (
            opt &&
            opt.replaceSource &&
            opt.replaceSource.oldId &&
            opt.replaceSource.newTarget &&
            (opt.value === nextSelected ||
              opt.label === nextSelected ||
              (!nextSelected && oi === 0 && matchedItem.kind === "source-switch"))
          ) {
            replaceSpec = {
              oldId: String(opt.replaceSource.oldId).trim(),
              newTarget: String(opt.replaceSource.newTarget).trim(),
            };
            if (!nextSelected) {
              nextSelected = String(
                opt.value || "replace:" + replaceSpec.oldId + "=" + replaceSpec.newTarget
              );
            }
            break;
          }
        }
      }
      if (!nextSelected) {
        nextSelected = nextNote.trim() || "resolved";
      }
    }

    if (prev.replacedOldId && (!replaceSpec || replaceSpec.oldId !== prev.replacedOldId)) {
      clearPriorSwitchWiring(prev.replacedOldId);
      nextAutoRej = "";
    }

    let nextReplacedOldId = "";
    if (replaceSpec && replaceSpec.oldId && replaceSpec.newTarget) {
      let cleanTarget = replaceSpec.newTarget;
      if (
        cleanTarget &&
        !/^[A-Za-z0-9_\-]+$/.test(cleanTarget) &&
        !/^https?:\/\//i.test(cleanTarget) &&
        /^[a-z0-9.-]+\.[a-z]{2,}\/\S*$/i.test(cleanTarget)
      ) {
        cleanTarget = "https://" + cleanTarget;
      }
      if (/^replace:/i.test(nextSelected) || !nextSelected) {
        nextSelected = "replace:" + replaceSpec.oldId + "=" + cleanTarget;
      }
      const curRepl = Object.assign(
        {},
        resolvePointer(surface.dataModel, "/okf/replacedSources") || {}
      );
      const curOpen = Object.assign(
        {},
        resolvePointer(surface.dataModel, "/okf/replaceOpenSources") || {}
      );
      const curRej = (resolvePointer(surface.dataModel, "/okf/rejectedSources") || []).slice();
      curRepl[replaceSpec.oldId] = cleanTarget;
      curOpen[replaceSpec.oldId] = true;
      nextReplacedOldId = replaceSpec.oldId;
      if (p.rejectOldSource !== false) {
        if (curRej.indexOf(replaceSpec.oldId) === -1) {
          curRej.push(replaceSpec.oldId);
          nextAutoRej = replaceSpec.oldId;
        } else if (prev.autoRejectedOldId === replaceSpec.oldId) {
          nextAutoRej = replaceSpec.oldId;
        }
      }
      setPointer(surface.dataModel, "/okf/replacedSources", curRepl);
      setPointer(surface.dataModel, "/okf/replaceOpenSources", curOpen);
      setPointer(surface.dataModel, "/okf/rejectedSources", curRej);
    }

    const hadPersistedDecision = Boolean(
      matchedItem && (matchedItem.status !== "open" || matchedItem.note)
    );
    if (nextStatus === "open" && !nextNote.trim() && !hadPersistedDecision) {
      delete decisions[canonicalId];
    } else {
      decisions[canonicalId] = {
        status: nextStatus,
        selected: nextSelected,
        note: nextNote,
        ...(matchedItem && matchedItem.decided_by && nextStatus === matchedItem.status
          ? { decided_by: matchedItem.decided_by }
          : {}),
        ...(nextReplacedOldId ? { replacedOldId: nextReplacedOldId } : {}),
        ...(nextAutoRej ? { autoRejectedOldId: nextAutoRej } : {}),
      };
    }

    setPointer(surface.dataModel, "/okf/adjudicationDecisions", decisions);
    if (
      !surface.viewingStubConcept &&
      !resolvePointer(surface.dataModel, "/okf/viewingStubConcept")
    ) {
      setPointer(surface.dataModel, "/okf/primaryAdjudicationDecisions", decisions);
    }
    updateSourcesBadgeInStudio(surface);
    buildCurationPrompts(surface);

    if (
      p.skipRender !== true &&
      typeof renderSurface === "function" &&
      typeof document !== "undefined" &&
      document.getElementById &&
      document.getElementById("a2ui-surface-root")
    ) {
      renderSurface();
    }
    return decisions[canonicalId] || { status: "open", selected: "", note: "" };
  }

  function buildCurationPrompts(surface) {
    if (!surface || !surface.dataModel) {
      return { agyText: "", cliText: "" };
    }
    const defaultActor = tClient(surface, "defaultVerifierActor") || "human:reviewer";
    const isStage1Only = Boolean(resolvePointer(surface.dataModel, "/meta/isStage1Only"));
    const runId = String(resolvePointer(surface.dataModel, "/meta/runId") || "<runId>");
    const rejectedRaw = (resolvePointer(surface.dataModel, "/okf/rejectedSources") || [])
      .filter(Boolean)
      .map(String);
    const rejectedSet = new Set(rejectedRaw);
    const addedRaw = (resolvePointer(surface.dataModel, "/okf/addedSources") || []).filter(function (a) {
      return a && a.url;
    });
    const addedIdSet = new Set(
      addedRaw
        .map(function (a) {
          return String(a.id || "");
        })
        .filter(Boolean)
    );
    const rejected = rejectedRaw.filter(function (id) {
      return !addedIdSet.has(id);
    });
    const added = addedRaw.filter(function (a) {
      return !a.id || !rejectedSet.has(String(a.id));
    });
    const replacedRaw = resolvePointer(surface.dataModel, "/okf/replacedSources") || {};
    const replaceKeySet = new Set();
    for (let rIdx = 0; rIdx < rejected.length; rIdx++) {
      replaceKeySet.add(rejected[rIdx]);
    }
    Object.keys(replacedRaw).forEach(function (k) {
      if (k) replaceKeySet.add(String(k));
    });
    const replacePairs = [];
    replaceKeySet.forEach(function (oldKey) {
      const replTarget = String(replacedRaw[oldKey] || "").trim();
      if (replTarget && replTarget !== oldKey && !rejectedSet.has(replTarget)) {
        replacePairs.push(oldKey + "=" + replTarget);
      }
    });
    const adjSummary = collectStudioAdjudicationMaps(surface);
    const resolvedKeys = Object.keys(adjSummary.resolvedAdjudications);
    const deferIds = adjSummary.deferredAdjudications;
    const noteKeys = Object.keys(adjSummary.adjudicationNotes);
    const hasAdjudicationChanges =
      resolvedKeys.length > 0 || deferIds.length > 0 || noteKeys.length > 0;

    let byActor = String(resolvePointer(surface.dataModel, "/okf/verifierActor") || "").trim();
    const isMachineVerifierActor = function (actorStr) {
      if (!actorStr) return false;
      return (
        /^(?:process|team):/i.test(actorStr) ||
        /^icm-co-architect\b/i.test(actorStr) ||
        (!/^human:/i.test(actorStr) && actorStr.indexOf("/") !== -1)
      );
    };
    const normalizeHumanActorId = function (rawStr, fallbackStr) {
      const cleaned = String(rawStr || "").trim();
      if (!cleaned) return String(fallbackStr || "human:reviewer").replace(/\s+/g, "-");
      const schemeMatch = cleaned.match(/^([A-Za-z][A-Za-z0-9+.-]*):(.*)$/);
      if (schemeMatch) {
        return schemeMatch[1].toLowerCase() + ":" + (schemeMatch[2].trim().replace(/\s+/g, "-") || "reviewer");
      }
      return "human:" + cleaned.replace(/\s+/g, "-");
    };
    if (
      !byActor ||
      isMachineVerifierActor(byActor) ||
      byActor === defaultActor ||
      byActor === "human:reviewer"
    ) {
      if (isMachineVerifierActor(byActor)) {
        byActor = "";
      }
      try {
        const savedActor =
          typeof localStorage !== "undefined"
            ? String(localStorage.getItem("icm_a2ui_verifier_actor") || "").trim()
            : "";
        if (savedActor && !isMachineVerifierActor(savedActor)) {
          byActor = savedActor;
        }
      } catch (_e) {}
    }
    byActor = normalizeHumanActorId(byActor, defaultActor);
    const byFlagPart = "--by " + byActor;

    const cliParts = ["npm run cli:verify -- " + runId];
    if (rejected.length > 0) {
      cliParts.push("--reject-source " + rejected.join(","));
    }
    for (let rpIdx = 0; rpIdx < replacePairs.length; rpIdx++) {
      const rp = replacePairs[rpIdx];
      cliParts.push(
        /[\s|&;()"]/.test(rp)
          ? '--replace-source "' + rp.replace(/"/g, '\\"') + '"'
          : "--replace-source " + rp
      );
    }
    for (let i = 0; i < added.length; i++) {
      const item = added[i];
      const spec =
        item.title && item.title !== item.url ? item.url + "|" + item.title : item.url;
      cliParts.push('--add-source "' + String(spec).replace(/"/g, '\\"') + '"');
    }
    for (let rkIdx = 0; rkIdx < resolvedKeys.length; rkIdx++) {
      const rk = resolvedKeys[rkIdx];
      const rv = adjSummary.resolvedAdjudications[rk];
      cliParts.push('--resolve "' + String(rk + "=" + rv).replace(/"/g, '\\"') + '"');
    }
    for (let dIdx = 0; dIdx < deferIds.length; dIdx++) {
      const did = deferIds[dIdx];
      cliParts.push(
        /[\s|&;()"]/.test(did)
          ? '--defer "' + String(did).replace(/"/g, '\\"') + '"'
          : "--defer " + did
      );
    }
    for (let nkIdx = 0; nkIdx < noteKeys.length; nkIdx++) {
      const nk = noteKeys[nkIdx];
      const nv = adjSummary.adjudicationNotes[nk];
      cliParts.push('--note "' + String(nk + "=" + nv).replace(/"/g, '\\"') + '"');
    }
    cliParts.push(byFlagPart);
    const cliText = cliParts.join(" ");

    let agyText = "";
    if (
      rejected.length === 0 &&
      added.length === 0 &&
      replacePairs.length === 0 &&
      !hasAdjudicationChanges
    ) {
      agyText = tClient(surface, isStage1Only ? "agyApproveStage1" : "agyApproveFull", {
        cli: cliText,
      });
    } else {
      const rejList = rejected.join(", ");
      const addList = added
        .map(function (a) {
          return a.title && a.title !== a.url ? a.url + "|" + a.title : a.url;
        })
        .join(", ");
      const segs = [];
      if (rejected.length > 0) segs.push(tClient(surface, "agyRejectPrefix", { list: rejList }));
      if (replacePairs.length > 0) {
        segs.push(tClient(surface, "agyReplacePrefix", { list: replacePairs.join(", ") }));
      }
      if (added.length > 0) segs.push(tClient(surface, "agyAddPrefix", { list: addList }));
      segs.push(
        tClient(surface, isStage1Only ? "agyCurateRunStage1" : "agyCurateRunFull", {
          cli: cliText,
        })
      );
      agyText = segs.join(" ");
    }

    setPointer(surface.dataModel, "/okf/curationAgyText", agyText);
    setPointer(surface.dataModel, "/okf/curationCliText", cliText);
    return { agyText: agyText, cliText: cliText };
  }

  function slugifySourceIdInStudio(rawText, existingIds) {
    const existingSet =
      existingIds instanceof Set
        ? existingIds
        : new Set(Array.isArray(existingIds) ? existingIds.map(String) : []);
    const base =
      String(rawText || "")
        .toLowerCase()
        .replace(/æ/g, "ae")
        .replace(/ø/g, "oe")
        .replace(/å/g, "aa")
        .replace(/^https?:\/\/(?:www\.)?/i, "")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .slice(0, 28)
        .replace(/-+$/g, "") || "source";
    let candidate = base;
    let counter = 2;
    while (existingSet.has(candidate)) {
      candidate = base + "-" + counter;
      counter++;
    }
    return candidate;
  }

  function setReplaceSourceInStudio(surface, oldId, newTarget) {
    const cleanOld = String(oldId || "").trim();
    if (!surface || !surface.dataModel || !cleanOld) return {};
    const currentMap = Object.assign(
      {},
      resolvePointer(surface.dataModel, "/okf/replacedSources") || {}
    );
    const openMap = Object.assign(
      {},
      resolvePointer(surface.dataModel, "/okf/replaceOpenSources") || {}
    );
    let cleanTarget = String(newTarget || "").trim();
    if (
      cleanTarget &&
      !/^[A-Za-z0-9_\-]+$/.test(cleanTarget) &&
      !/^https?:\/\//i.test(cleanTarget) &&
      /^[a-z0-9.-]+\.[a-z]{2,}\/\S*$/i.test(cleanTarget)
    ) {
      cleanTarget = "https://" + cleanTarget;
    }
    if (!cleanTarget || cleanTarget === cleanOld) {
      delete currentMap[cleanOld];
    } else {
      currentMap[cleanOld] = cleanTarget;
      openMap[cleanOld] = true;
    }
    setPointer(surface.dataModel, "/okf/replacedSources", currentMap);
    setPointer(surface.dataModel, "/okf/replaceOpenSources", openMap);
    buildCurationPrompts(surface);
    if (
      typeof renderSurface === "function" &&
      typeof document !== "undefined" &&
      document.getElementById &&
      document.getElementById("a2ui-surface-root")
    ) {
      renderSurface();
    }
    return currentMap;
  }

  function toggleReplacePanelInStudio(surface, srcId) {
    const cleanId = String(srcId || "").trim();
    if (!surface || !surface.dataModel || !cleanId) return {};
    const openMap = Object.assign(
      {},
      resolvePointer(surface.dataModel, "/okf/replaceOpenSources") || {}
    );
    const replacedMap = Object.assign(
      {},
      resolvePointer(surface.dataModel, "/okf/replacedSources") || {}
    );
    const rejectedList = resolvePointer(surface.dataModel, "/okf/rejectedSources") || [];
    const isRej = rejectedList.indexOf(cleanId) !== -1;
    if (!isRej && replacedMap[cleanId]) {
      delete replacedMap[cleanId];
      delete openMap[cleanId];
    } else if (openMap[cleanId]) {
      delete openMap[cleanId];
    } else {
      openMap[cleanId] = true;
    }
    setPointer(surface.dataModel, "/okf/replacedSources", replacedMap);
    setPointer(surface.dataModel, "/okf/replaceOpenSources", openMap);
    buildCurationPrompts(surface);
    if (
      typeof renderSurface === "function" &&
      typeof document !== "undefined" &&
      document.getElementById &&
      document.getElementById("a2ui-surface-root")
    ) {
      renderSurface();
    }
    return openMap;
  }

  function toggleRejectSourceInStudio(surface, srcId) {
    const cleanId = String(srcId || "").trim();
    if (!surface || !surface.dataModel || !cleanId) return [];
    const current = (resolvePointer(surface.dataModel, "/okf/rejectedSources") || []).slice();
    const replacedMap = Object.assign(
      {},
      resolvePointer(surface.dataModel, "/okf/replacedSources") || {}
    );
    const openMap = Object.assign(
      {},
      resolvePointer(surface.dataModel, "/okf/replaceOpenSources") || {}
    );
    delete openMap[cleanId];
    const idx = current.indexOf(cleanId);
    if (idx === -1) {
      current.push(cleanId);
      const sourcesList = resolvePointer(surface.dataModel, "/okf/sources") || [];
      let rejUrl = "";
      for (let i = 0; i < sourcesList.length; i++) {
        if (sourcesList[i] && String(sourcesList[i].id) === cleanId) {
          rejUrl = String(sourcesList[i].url || sourcesList[i].resource || "");
          break;
        }
      }
      Object.keys(replacedMap).forEach(function (k) {
        if (replacedMap[k] === cleanId || (rejUrl && replacedMap[k] === rejUrl)) {
          delete replacedMap[k];
        }
      });
    } else {
      current.splice(idx, 1);
      delete replacedMap[cleanId];
    }
    setPointer(surface.dataModel, "/okf/rejectedSources", current);
    setPointer(surface.dataModel, "/okf/replacedSources", replacedMap);
    setPointer(surface.dataModel, "/okf/replaceOpenSources", openMap);

    const bodyMd = String(resolvePointer(surface.dataModel, "/okf/body") || "");
    const sources = resolvePointer(surface.dataModel, "/okf/sources") || [];
    const statsMap = {};
    for (let i = 0; i < sources.length; i++) {
      const s = sources[i];
      if (s && s.id) {
        statsMap[s.id] = inspectSourceCitationsInBody(bodyMd, s.id, current);
      }
    }
    setPointer(surface.dataModel, "/okf/sourceCitationStats", statsMap);
    updateSourcesBadgeInStudio(surface);
    buildCurationPrompts(surface);

    if (
      typeof renderSurface === "function" &&
      typeof document !== "undefined" &&
      document.getElementById &&
      document.getElementById("a2ui-surface-root")
    ) {
      renderSurface();
    }
    return current;
  }

  function addSourceInStudio(surface, url, title) {
    const cleanUrl = String(url || "").trim();
    if (!surface || !surface.dataModel || !cleanUrl) return null;
    const rawTitle = String(title || "").trim();
    const cleanTitle = rawTitle || cleanUrl;
    const sources = (resolvePointer(surface.dataModel, "/okf/sources") || []).slice();
    const existingIds = new Set(
      sources.map(function (s) {
        return String((s && s.id) || "");
      })
    );
    const id = slugifySourceIdInStudio(rawTitle || cleanUrl, existingIds);
    const retrievedAt = new Date().toISOString().replace(/\.\d{3}Z$/, "Z");
    const inferredMime = inferClientSourceMimeInfo({ url: cleanUrl, resource: cleanUrl });
    const newSrc = {
      id: id,
      resource: cleanUrl,
      url: cleanUrl,
      title: cleanTitle,
      ...(inferredMime.mimeType ? { mime_type: inferredMime.mimeType } : {}),
      retrieved_at: retrievedAt,
      addedByHuman: true,
    };
    sources.push(newSrc);
    setPointer(surface.dataModel, "/okf/sources", sources);

    const added = (resolvePointer(surface.dataModel, "/okf/addedSources") || []).slice();
    added.push({ id: id, url: cleanUrl, title: rawTitle });
    setPointer(surface.dataModel, "/okf/addedSources", added);

    const curBody = String(resolvePointer(surface.dataModel, "/okf/body") || "");
    const updatedBody = curBody.replace(/\s*$/, "") + "\n[^" + id + "]: " + cleanTitle + "\n";
    setPointer(surface.dataModel, "/okf/body", updatedBody);
    if (
      !surface.viewingStubConcept &&
      !resolvePointer(surface.dataModel, "/okf/viewingStubConcept")
    ) {
      setPointer(surface.dataModel, "/okf/primaryBody", updatedBody);
      setPointer(surface.dataModel, "/okf/primarySources", sources);
    }

    updateSourcesBadgeInStudio(surface);
    buildCurationPrompts(surface);

    if (
      typeof renderSurface === "function" &&
      typeof document !== "undefined" &&
      document.getElementById &&
      document.getElementById("a2ui-surface-root")
    ) {
      renderSurface();
    }
    return newSrc;
  }

  var payload = (typeof window !== "undefined" && window.A2UI_SURFACE_PAYLOAD) || {};
  var messages = payload.messages || [];
  var bundleGraph = payload.bundleGraph || { nodes: [], edges: [], bodies: {}, conceptMeta: {}, sourceNodeByFnId: {}, sourceNodeByAnyFnId: {} };
  var bundleRuns = Array.isArray(payload.bundleRuns) ? payload.bundleRuns : [];
  var mediaUrisByRun = payload.mediaUrisByRun || {};
  var mediaBaseMode = String(payload.mediaBaseMode || "").trim();
  var hostRunId = String(payload.hostRunId || "").trim();

  // A2UI Client Surface State (Adjacency List + RFC 6901 JSON Pointer Data Model)
  const surfaces = {};
  const actionLog = [];
  let activeSurfaceId = payload.surfaceId || "icm_run_studio";

  function mountSurface(surface) {
    if (surface && surface.surfaceId) {
      surfaces[surface.surfaceId] = surface;
      activeSurfaceId = surface.surfaceId;
    }
    return surface;
  }

  function resolveClientMediaUri(rawUrl, surface, overrideMediaMap) {
    const trimmed = String(rawUrl || "").trim();
    if (!trimmed || /^(?:https?:|data:)/i.test(trimmed)) return trimmed;
    const livePayload =
      (typeof window !== "undefined" && window.A2UI_SURFACE_PAYLOAD) || payload || {};
    const liveMap =
      overrideMediaMap ||
      livePayload.mediaUrisByRun ||
      mediaUrisByRun;
    const effectiveMode = String(livePayload.mediaBaseMode || mediaBaseMode || "")
      .trim()
      .toLowerCase();
    const effectiveHostRunId = String(livePayload.hostRunId || hostRunId || "").trim();
    const runId = String(
      (surface &&
        surface.dataModel &&
        surface.dataModel.meta &&
        surface.dataModel.meta.runId) ||
        (surface && surface.activeRunId) ||
        ""
    ).trim();
    const isRelStageOrLocal = /^(?:\.\/|stages\/)/i.test(trimmed);
    if (runId && liveMap && liveMap[runId]) {
      const runMedia = liveMap[runId];
      if (runMedia[trimmed]) return runMedia[trimmed];
      if (isRelStageOrLocal) {
        const relPath = trimmed.replace(/^\.\//, "");
        if (runMedia["./" + relPath]) return runMedia["./" + relPath];
        if (runMedia[relPath]) return runMedia[relPath];
      }
    }
    if (!runId && !effectiveMode && liveMap && typeof liveMap === "object") {
      const keys = Object.keys(liveMap);
      for (let i = 0; i < keys.length; i++) {
        const m = liveMap[keys[i]];
        if (m && m[trimmed]) return m[trimmed];
      }
    }
    if (effectiveMode === "artifact") {
      if (
        isRelStageOrLocal ||
        (!/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed) && !trimmed.startsWith("//"))
      ) {
        return "";
      }
      return trimmed;
    }
    if (effectiveMode === "run" && isRelStageOrLocal) {
      const relPath = trimmed.replace(/^\.\//, "");
      if (runId && effectiveHostRunId && runId !== effectiveHostRunId) {
        return "../" + encodeURIComponent(runId) + "/" + relPath;
      }
      return "./" + relPath;
    }
    if (effectiveMode === "bundle" && isRelStageOrLocal && runId) {
      const relPath = trimmed.replace(/^\.\//, "");
      return "../runs/" + encodeURIComponent(runId) + "/" + relPath;
    }
    return trimmed;
  }

  var STUDIO_THEME_STORAGE_KEY = "icm_a2ui_theme";
  var studioThemeListeners = [];

  function getClientDoc() {
    if (typeof window !== "undefined" && window && window.document) return window.document;
    if (typeof document !== "undefined" && document) return document;
    return null;
  }

  function getClientStorage() {
    try {
      if (typeof window !== "undefined" && window && window.localStorage) return window.localStorage;
    } catch (_e) {}
    try {
      if (typeof localStorage !== "undefined" && localStorage) return localStorage;
    } catch (_e) {}
    return null;
  }

  function getStoredStudioTheme() {
    const st = getClientStorage();
    if (!st || typeof st.getItem !== "function") return null;
    try {
      const raw = String(st.getItem(STUDIO_THEME_STORAGE_KEY) || "").trim().toLowerCase();
      return raw === "dark" || raw === "light" ? raw : null;
    } catch (_e) {
      return null;
    }
  }

  function getEffectiveStudioTheme() {
    const doc = getClientDoc();
    const docEl = doc && doc.documentElement ? doc.documentElement : null;
    if (docEl && typeof docEl.getAttribute === "function") {
      const explicit = String(docEl.getAttribute("data-theme") || "").trim().toLowerCase();
      if (explicit === "dark" || explicit === "light") return explicit;
    }
    const stored = getStoredStudioTheme();
    if (stored === "dark" || stored === "light") return stored;
    if (docEl && docEl.classList && typeof docEl.classList.contains === "function" && docEl.classList.contains("dark")) {
      return "dark";
    }
    if (doc && doc.body && doc.body.classList && typeof doc.body.classList.contains === "function" && doc.body.classList.contains("dark")) {
      return "dark";
    }
    try {
      const mm =
        typeof window !== "undefined" && window && typeof window.matchMedia === "function"
          ? window.matchMedia("(prefers-color-scheme: dark)")
          : null;
      if (mm && mm.matches) return "dark";
    } catch (_e) {}
    return "light";
  }

  function syncStudioThemeToggleUi(effectiveTheme) {
    const doc = getClientDoc();
    if (!doc || typeof doc.getElementById !== "function") return;
    const btn = doc.getElementById("a2ui-theme-toggle");
    if (!btn) return;
    const isDark = effectiveTheme === "dark";
    const activeSurf = surfaces[activeSurfaceId] || null;
    const ui = getClientUiLocale(activeSurf);
    const attrLight =
      typeof btn.getAttribute === "function"
        ? String(btn.getAttribute("data-label-light") || "").trim()
        : "";
    const attrDark =
      typeof btn.getAttribute === "function"
        ? String(btn.getAttribute("data-label-dark") || "").trim()
        : "";
    const attrTitle =
      typeof btn.getAttribute === "function"
        ? String(btn.getAttribute("aria-label") || "").trim()
        : "";
    const lightLabel =
      (ui.themeLightLabel && ui.themeLightLabel !== DEFAULT_CLIENT_UI.themeLightLabel
        ? ui.themeLightLabel
        : "") ||
      attrLight ||
      ui.themeLightLabel ||
      ui.themeSwitchToLight ||
      DEFAULT_CLIENT_UI.themeLightLabel;
    const darkLabel =
      (ui.themeDarkLabel && ui.themeDarkLabel !== DEFAULT_CLIENT_UI.themeDarkLabel
        ? ui.themeDarkLabel
        : "") ||
      attrDark ||
      ui.themeDarkLabel ||
      ui.themeSwitchToDark ||
      DEFAULT_CLIENT_UI.themeDarkLabel;
    const toggleTitle =
      (ui.themeToggleTitle && ui.themeToggleTitle !== DEFAULT_CLIENT_UI.themeToggleTitle
        ? ui.themeToggleTitle
        : "") ||
      (attrTitle && attrTitle !== "Switch color theme" ? attrTitle : "") ||
      ui.themeToggleTitle ||
      ui.themeToggleAriaLabel ||
      DEFAULT_CLIENT_UI.themeToggleTitle;
    if (typeof btn.setAttribute === "function") {
      btn.setAttribute("data-active-theme", effectiveTheme);
      btn.setAttribute("aria-pressed", isDark ? "true" : "false");
      btn.setAttribute("aria-label", toggleTitle);
    }
    btn.textContent = isDark ? lightLabel : darkLabel;
    btn.title = toggleTitle;
  }

  function setStudioTheme(mode, persist) {
    const doc = getClientDoc();
    const docEl = doc && doc.documentElement ? doc.documentElement : null;
    const st = getClientStorage();
    const cleanMode = String(mode == null ? "" : mode).trim().toLowerCase();
    if (!cleanMode || cleanMode === "auto") {
      if (docEl) {
        if (typeof docEl.removeAttribute === "function") {
          docEl.removeAttribute("data-theme");
        } else if (docEl.attributes) {
          delete docEl.attributes["data-theme"];
        }
      }
      if (persist !== false && st && typeof st.removeItem === "function") {
        try {
          st.removeItem(STUDIO_THEME_STORAGE_KEY);
        } catch (_e) {}
      }
    } else {
      const next = cleanMode === "dark" ? "dark" : "light";
      if (docEl && typeof docEl.setAttribute === "function") {
        docEl.setAttribute("data-theme", next);
      }
      if (persist !== false && st && typeof st.setItem === "function") {
        try {
          st.setItem(STUDIO_THEME_STORAGE_KEY, next);
        } catch (_e) {}
      }
    }
    const effective = getEffectiveStudioTheme();
    syncStudioThemeToggleUi(effective);
    for (let i = 0; i < studioThemeListeners.length; i++) {
      try {
        studioThemeListeners[i](effective);
      } catch (_e) {}
    }
    return effective;
  }

  function toggleStudioTheme() {
    const cur = getEffectiveStudioTheme();
    return setStudioTheme(cur === "dark" ? "light" : "dark", true);
  }

  function initStudioTheme() {
    const doc = getClientDoc();
    const docEl = doc && doc.documentElement ? doc.documentElement : null;
    const saved = getStoredStudioTheme();
    if (saved && docEl && typeof docEl.setAttribute === "function") {
      docEl.setAttribute("data-theme", saved);
    }
    if (doc && typeof doc.getElementById === "function") {
      let btn = doc.getElementById("a2ui-theme-toggle");
      if (!btn && typeof doc.querySelector === "function" && typeof doc.createElement === "function") {
        const actionsEl = doc.querySelector(".a2ui-topbar-actions");
        if (actionsEl) {
          btn = doc.createElement("button");
          btn.type = "button";
          btn.id = "a2ui-theme-toggle";
          btn.className = "a2ui-top-btn a2ui-theme-toggle";
          if (actionsEl.firstChild && typeof actionsEl.insertBefore === "function") {
            actionsEl.insertBefore(btn, actionsEl.firstChild);
          } else if (typeof actionsEl.appendChild === "function") {
            actionsEl.appendChild(btn);
          }
        }
      }
      if (btn && typeof btn.addEventListener === "function") {
        const alreadyWired =
          typeof btn.getAttribute === "function" && btn.getAttribute("data-theme-wired") === "1";
        if (!alreadyWired) {
          if (typeof btn.setAttribute === "function") {
            btn.setAttribute("data-theme-wired", "1");
          }
          btn.addEventListener("click", function () {
            toggleStudioTheme();
          });
        }
      }
    }
    const effective = getEffectiveStudioTheme();
    syncStudioThemeToggleUi(effective);
    try {
      const mql =
        typeof window !== "undefined" && window && typeof window.matchMedia === "function"
          ? window.matchMedia("(prefers-color-scheme: dark)")
          : null;
      if (mql && typeof mql.addEventListener === "function") {
        mql.addEventListener("change", function () {
          if (!getStoredStudioTheme()) {
            const nextEff = getEffectiveStudioTheme();
            syncStudioThemeToggleUi(nextEff);
            for (let i = 0; i < studioThemeListeners.length; i++) {
              try {
                studioThemeListeners[i](nextEff);
              } catch (_e) {}
            }
          }
        });
      }
      if (typeof window !== "undefined" && window && typeof window.addEventListener === "function") {
        window.addEventListener("storage", function (ev) {
          if (!ev || (ev.key && ev.key !== STUDIO_THEME_STORAGE_KEY)) return;
          const nextStored = getStoredStudioTheme();
          setStudioTheme(nextStored || "auto", false);
        });
      }
    } catch (_e) {}
    return effective;
  }

  function buildPingPongTransportTargets(rawEndpoint, payloadObj) {
    const postUrl = String(rawEndpoint || "http://127.0.0.1:44820/ping-pong")
      .trim()
      .replace(/\?.*$/, "");
    const src = payloadObj && typeof payloadObj === "object" ? payloadObj : {};
    const beaconPayloadObj = {};
    const keys = Object.keys(src);
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i];
      if (k === "agyText" || k === "cliText") continue;
      beaconPayloadObj[k] = src[k];
    }
    const gifBeaconUrl =
      postUrl +
      "?payload=" +
      encodeURIComponent(JSON.stringify(beaconPayloadObj)) +
      "&format=gif";
    return {
      postUrl: postUrl,
      gifBeaconUrl: gifBeaconUrl,
      beaconPayloadObj: beaconPayloadObj,
    };
  }

  const CLIENT_SUB_SUPER_DIGITS = {
    "\u2080": "0", "\u2081": "1", "\u2082": "2", "\u2083": "3", "\u2084": "4",
    "\u2085": "5", "\u2086": "6", "\u2087": "7", "\u2088": "8", "\u2089": "9",
    "\u2070": "0", "\u00B9": "1", "\u00B2": "2", "\u00B3": "3", "\u2074": "4",
    "\u2075": "5", "\u2076": "6", "\u2077": "7", "\u2078": "8", "\u2079": "9",
  };
  const CLIENT_CLAIM_STOPWORDS = new Set([
    "the", "and", "for", "that", "with", "from", "this", "are", "was", "were",
    "have", "has", "had", "not", "but", "can", "may", "will", "all", "its",
    "into", "than", "also", "such", "under", "over", "between", "through",
    "which", "when", "where", "their", "there", "these", "those", "each",
  ]);

  if (typeof window !== "undefined" && window.__ICM_TEST_HOOKS__) {
    window.__ICM_TEST_HOOKS__.buildPingPongTransportTargets = buildPingPongTransportTargets;
    window.__ICM_TEST_HOOKS__.formatInlineLatexAndFootnotes = formatInlineLatexAndFootnotes;
    window.__ICM_TEST_HOOKS__.cleanClientChecklistLabel = cleanClientChecklistLabel;
    window.__ICM_TEST_HOOKS__.extractChecklistGroupsClient = extractChecklistGroupsClient;
    window.__ICM_TEST_HOOKS__.isInlineLatexMath = isInlineLatexMath;
    window.__ICM_TEST_HOOKS__.replaceInlineLatexSpans = replaceInlineLatexSpans;
    window.__ICM_TEST_HOOKS__.detectSpeechLang = detectSpeechLang;
    window.__ICM_TEST_HOOKS__.resolveSpeechVoice = resolveSpeechVoice;
    window.__ICM_TEST_HOOKS__.normalizeTextForTts = normalizeTextForTts;
    window.__ICM_TEST_HOOKS__.resolvePointer = resolvePointer;
    window.__ICM_TEST_HOOKS__.setPointer = setPointer;
    window.__ICM_TEST_HOOKS__.cloneDataValue = cloneDataValue;
    window.__ICM_TEST_HOOKS__.resolveClientConceptId = resolveClientConceptId;
    window.__ICM_TEST_HOOKS__.switchActiveRun = switchActiveRun;
    window.__ICM_TEST_HOOKS__.navigateOkfMarkdownConcept = navigateOkfMarkdownConcept;
    window.__ICM_TEST_HOOKS__.syncChecklistToOkfBody = syncChecklistToOkfBody;
    window.__ICM_TEST_HOOKS__.syncOkfBodyToChecklist = syncOkfBodyToChecklist;
    window.__ICM_TEST_HOOKS__.inspectSourceCitationsInBody = inspectSourceCitationsInBody;
    window.__ICM_TEST_HOOKS__.inspectClientSourceDomainProvenance = inspectClientSourceDomainProvenance;
    window.__ICM_TEST_HOOKS__.inferClientSourceMimeInfo = inferClientSourceMimeInfo;
    window.__ICM_TEST_HOOKS__.formatClientUrlMiddleEllipsis = formatClientUrlMiddleEllipsis;
    window.__ICM_TEST_HOOKS__.inspectClientSourceAttentionSignals = inspectClientSourceAttentionSignals;
    window.__ICM_TEST_HOOKS__.buildCurationPrompts = buildCurationPrompts;
    window.__ICM_TEST_HOOKS__.adjudicateItemInStudio = adjudicateItemInStudio;
    window.__ICM_TEST_HOOKS__.collectStudioAdjudicationMaps = collectStudioAdjudicationMaps;
    window.__ICM_TEST_HOOKS__.setReplaceSourceInStudio = setReplaceSourceInStudio;
    window.__ICM_TEST_HOOKS__.toggleReplacePanelInStudio = toggleReplacePanelInStudio;
    window.__ICM_TEST_HOOKS__.toggleRejectSourceInStudio = toggleRejectSourceInStudio;
    window.__ICM_TEST_HOOKS__.addSourceInStudio = addSourceInStudio;
    window.__ICM_TEST_HOOKS__.parseBuiltInMarkdown = parseBuiltInMarkdown;
    window.__ICM_TEST_HOOKS__.renderMarkdownBlock = renderMarkdownBlock;
    window.__ICM_TEST_HOOKS__.renderInlineMarkdown = renderInlineMarkdown;
    window.__ICM_TEST_HOOKS__.parseMermaidFlowchart = parseMermaidFlowchart;
    window.__ICM_TEST_HOOKS__.parseAsciiBoxDiagram = parseAsciiBoxDiagram;
    window.__ICM_TEST_HOOKS__.renderFlowDiagramHtml = renderFlowDiagramHtml;
    window.__ICM_TEST_HOOKS__.renderVerdictScorecardHtml = renderVerdictScorecardHtml;
    window.__ICM_TEST_HOOKS__.attachDeepResearchCitations = attachDeepResearchCitations;
    window.__ICM_TEST_HOOKS__.buildDeepResearchFaviconSpec = buildDeepResearchFaviconSpec;
    window.__ICM_TEST_HOOKS__.computeCitationChipAvatar = buildDeepResearchFaviconSpec;
    window.__ICM_TEST_HOOKS__.getEffectiveStudioTheme = getEffectiveStudioTheme;
    window.__ICM_TEST_HOOKS__.setStudioTheme = setStudioTheme;
    window.__ICM_TEST_HOOKS__.toggleStudioTheme = toggleStudioTheme;
    window.__ICM_TEST_HOOKS__.initStudioTheme = initStudioTheme;
    window.__ICM_TEST_HOOKS__.renderComponent = renderComponent;
    window.__ICM_TEST_HOOKS__.renderComponentById = renderComponentById;
    window.__ICM_TEST_HOOKS__.renderSurface = renderSurface;
    window.__ICM_TEST_HOOKS__.mountSurface = mountSurface;
    window.__ICM_TEST_HOOKS__.resolveDynamic = resolveDynamic;
    window.__ICM_TEST_HOOKS__.resolveDynamicString = resolveDynamicString;
    window.__ICM_TEST_HOOKS__.coerceDynamicString = coerceDynamicString;
    window.__ICM_TEST_HOOKS__.evaluateFunctionCall = evaluateFunctionCall;
    window.__ICM_TEST_HOOKS__.isAllowedMediaUrl = isAllowedMediaUrl;
    window.__ICM_TEST_HOOKS__.resolveClientMediaUri = resolveClientMediaUri;
    window.__ICM_TEST_HOOKS__.processMessage = processMessage;
    window.__ICM_TEST_HOOKS__.collectCitedClaimLinesForSource = collectCitedClaimLinesForSource;
    window.__ICM_TEST_HOOKS__.alignClientClaimSpan = alignClientClaimSpan;
    window.__ICM_TEST_HOOKS__.appendVisualAttributionBadge = appendVisualAttributionBadge;
    window.__ICM_TEST_HOOKS__.surfaces = surfaces;
    return;
  }

  function escapeHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function isAllowedMediaUrl(rawUrl) {
    const trimmed = String(rawUrl || "").trim();
    if (!trimmed) return false;
    if (/^(?:https?:|data:)/i.test(trimmed)) return true;
    if (trimmed.indexOf("//") === 0) return false;
    if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed)) return false;
    return true;
  }

  function isForbiddenPointerSegment(seg) {
    return seg === "__proto__" || seg === "constructor" || seg === "prototype";
  }

  function isRfc6901ArrayIndex(seg) {
    return /^(?:0|[1-9]\d*)$/.test(seg);
  }

  function canApplyPointerSegments(root, parts, isDelete) {
    if (!root || typeof root !== "object" || Array.isArray(root)) return false;
    for (let i = 0; i < parts.length; i++) {
      if (isForbiddenPointerSegment(parts[i])) return false;
    }
    let probe = root;
    for (let i = 0; i < parts.length; i++) {
      const seg = parts[i];
      const isLast = i === parts.length - 1;
      if (Array.isArray(probe)) {
        if (isLast && seg === "-" && !isDelete) return true;
        if (!isRfc6901ArrayIndex(seg)) return false;
        const idx = Number(seg);
        if (!Number.isSafeInteger(idx)) return false;
        probe = probe[idx];
      } else if (probe && typeof probe === "object") {
        probe = Object.prototype.hasOwnProperty.call(probe, seg) ? probe[seg] : undefined;
      } else {
        return false;
      }
      if (!isLast) {
        if (probe === undefined || probe === null) return true;
        if (typeof probe !== "object") return false;
      }
    }
    return true;
  }

  function resolvePointer(root, pointer, scopeData) {
    if (pointer === undefined || pointer === null) return undefined;
    if (typeof pointer !== "string") return pointer;
    if (!pointer.startsWith("/")) {
      const base = scopeData !== undefined ? scopeData : root;
      if (pointer === "" || pointer === ".") return base;
      const parts = pointer.split("/").filter(Boolean);
      let cur = base;
      for (const p of parts) {
        if (cur == null || p === ".") continue;
        const key = p.replace(/~1/g, "/").replace(/~0/g, "~");
        if (isForbiddenPointerSegment(key)) return undefined;
        cur = cur[key];
      }
      return cur;
    }
    if (pointer === "/") return root;
    const parts = pointer.slice(1).split("/").filter(Boolean);
    if (parts.length === 0) return root;
    let cur = root;
    for (const p of parts) {
      if (cur == null) return undefined;
      const key = p.replace(/~1/g, "/").replace(/~0/g, "~");
      if (isForbiddenPointerSegment(key)) return undefined;
      cur = cur[key];
    }
    return cur;
  }

  function setPointer(root, pointer, value, scopePath) {
    if (!root || typeof root !== "object" || Array.isArray(root)) return false;
    let fullPointer = pointer;
    if (typeof pointer === "string" && !pointer.startsWith("/") && scopePath) {
      fullPointer = scopePath.replace(/\/$/, "") + "/" + pointer;
    }
    if (!fullPointer || fullPointer === "/") {
      const clonedRoot = cloneDataValue(value);
      for (const k of Object.keys(root)) {
        delete root[k];
      }
      if (clonedRoot && typeof clonedRoot === "object" && !Array.isArray(clonedRoot)) {
        for (const k of Object.keys(clonedRoot)) {
          if (!isForbiddenPointerSegment(k)) {
            root[k] = clonedRoot[k];
          }
        }
      }
      return true;
    }
    const clean = fullPointer.startsWith("/") ? fullPointer.slice(1) : fullPointer;
    const parts = clean.split("/").map((s) => s.replace(/~1/g, "/").replace(/~0/g, "~"));
    const isDelete = value === undefined || value === null;
    if (!canApplyPointerSegments(root, parts, isDelete)) {
      return false;
    }
    const clonedValue = isDelete ? undefined : cloneDataValue(value);
    let cur = root;
    for (let i = 0; i < parts.length - 1; i++) {
      const k = parts[i];
      const nextK = parts[i + 1];
      if (cur[k] == null) {
        cur[k] = isRfc6901ArrayIndex(nextK) || nextK === "-" ? [] : {};
      }
      cur = cur[k];
    }
    const lastPart = parts[parts.length - 1];
    if (isDelete) {
      if (Array.isArray(cur) && isRfc6901ArrayIndex(lastPart)) {
        cur[Number(lastPart)] = undefined;
      } else if (cur && typeof cur === "object") {
        delete cur[lastPart];
      }
    } else if (Array.isArray(cur) && lastPart === "-") {
      cur.push(clonedValue);
    } else if (Array.isArray(cur)) {
      cur[Number(lastPart)] = clonedValue;
    } else {
      cur[lastPart] = clonedValue;
    }
    return true;
  }

  function isAnalysisSurface(surface) {
    const dm = surface && resolvePointer(surface.dataModel, "/meta/domainMode");
    return dm === "analysis";
  }

  function stringifyInterpolated(val) {
    if (val === null || val === undefined) return "";
    if (typeof val === "object") return JSON.stringify(val);
    return String(val);
  }

  function evaluateFunctionCall(fnObj, surface, scopeData, itemIndex) {
    const callName = fnObj["@call"] || fnObj.call;
    const args = fnObj.args || {};
    if (callName === "@index") {
      const offsetRaw =
        args.offset !== undefined
          ? resolveDynamic(args.offset, surface, scopeData, itemIndex)
          : 0;
      const offsetNum = Number(offsetRaw || 0);
      return (typeof itemIndex === "number" ? itemIndex : 0) + (Number.isNaN(offsetNum) ? 0 : offsetNum);
    }
    if (callName === "formatString") {
      const rawTemplate = String(args.value ?? "");
      return rawTemplate.replace(/(\\?)\$\{([^}]+)\}/g, function (match, esc, expr) {
        if (esc === "\\") return match.slice(1);
        const trimmed = String(expr || "").trim();
        if (trimmed === "null") {
          return "";
        }
        if (trimmed === "true" || trimmed === "false") {
          return trimmed;
        }
        const indexCallMatch = trimmed.match(/^@index(?:\(\s*(?:offset\s*:\s*(-?\d+))?\s*\))?$/);
        if (indexCallMatch) {
          const off = indexCallMatch[1] ? Number(indexCallMatch[1]) : 0;
          return String((typeof itemIndex === "number" ? itemIndex : 0) + (Number.isNaN(off) ? 0 : off));
        }
        const resolved = resolvePointer(surface.dataModel, trimmed, scopeData);
        return stringifyInterpolated(resolved);
      });
    }
    if (callName === "required") {
      const v = resolveDynamic(args.value, surface, scopeData, itemIndex);
      if (v === null || v === undefined) return false;
      if (typeof v === "string") return v.trim().length > 0;
      if (Array.isArray(v)) return v.length > 0;
      return Boolean(v);
    }
    if (callName === "regex") {
      const v = String(resolveDynamic(args.value, surface, scopeData, itemIndex) ?? "");
      try {
        return new RegExp(String(args.pattern || "")).test(v);
      } catch {
        return false;
      }
    }
    if (callName === "length") {
      const rawV = resolveDynamic(args.value, surface, scopeData, itemIndex);
      const vLen = Array.isArray(rawV) ? rawV.length : String(rawV ?? "").length;
      if (typeof args.min === "number" && vLen < args.min) return false;
      if (typeof args.max === "number" && vLen > args.max) return false;
      return true;
    }
    if (callName === "numeric") {
      const n = Number(resolveDynamic(args.value, surface, scopeData, itemIndex));
      if (Number.isNaN(n)) return false;
      if (typeof args.min === "number" && n < args.min) return false;
      if (typeof args.max === "number" && n > args.max) return false;
      return true;
    }
    if (callName === "email") {
      const v = String(resolveDynamic(args.value, surface, scopeData, itemIndex) ?? "");
      return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
    }
    if (callName === "and") {
      const list = Array.isArray(args.values) ? args.values : [];
      return list.every((item) => Boolean(resolveDynamic(item, surface, scopeData, itemIndex)));
    }
    if (callName === "or") {
      const list = Array.isArray(args.values) ? args.values : [];
      return list.some((item) => Boolean(resolveDynamic(item, surface, scopeData, itemIndex)));
    }
    if (callName === "not") {
      return !Boolean(resolveDynamic(args.value, surface, scopeData, itemIndex));
    }
    if (callName === "openUrl") {
      const url = String(resolveDynamic(args.url, surface, scopeData, itemIndex) || "");
      if (url && typeof window !== "undefined" && window.open) {
        window.open(url, "_blank", "noopener");
      }
      return true;
    }
    return "";
  }

  function coerceDynamicString(resolved) {
    if (resolved === null || resolved === undefined) return resolved;
    if (typeof resolved === "string") return resolved;
    if (typeof resolved === "object") return JSON.stringify(resolved);
    return String(resolved);
  }

  function resolveDynamicString(val, surface, scopeData, itemIndex) {
    return coerceDynamicString(resolveDynamic(val, surface, scopeData, itemIndex));
  }

  function resolveDynamic(val, surface, scopeData, itemIndex) {
    if (val && typeof val === "object" && !Array.isArray(val)) {
      const dynPath =
        typeof val["@path"] === "string"
          ? val["@path"]
          : typeof val.path === "string"
            ? val.path
            : undefined;
      if (dynPath !== undefined) {
        return resolvePointer(surface.dataModel, dynPath, scopeData);
      }
      const dynCall =
        typeof val["@call"] === "string"
          ? val["@call"]
          : typeof val.call === "string"
            ? val.call
            : undefined;
      if (dynCall !== undefined) {
        return evaluateFunctionCall(val, surface, scopeData, itemIndex);
      }
    }
    return val;
  }

  // Process A2UI v1.0 (with v0.9.1 backward-compat) Agent-to-Renderer Message Stream
  function processMessage(msg) {
    if (!msg || (msg.version !== "1.0" && msg.version !== "v0.9.1" && msg.version !== "v0.9")) return;
    if (msg.createSurface) {
      const s = msg.createSurface;
      const initialComponents = {};
      if (Array.isArray(s.components)) {
        for (const c of s.components) {
          if (c && c.id) initialComponents[c.id] = cloneDataValue(c);
        }
      }
      surfaces[s.surfaceId] = {
        surfaceId: s.surfaceId,
        catalogId: s.catalogId || "https://a2ui.org/specification/v1_0/catalogs/basic/catalog.json",
        sendDataModel: !!s.sendDataModel,
        metadata: cloneDataValue(s.metadata || {}),
        components: initialComponents,
        dataModel: s.dataModel && typeof s.dataModel === "object" ? cloneDataValue(s.dataModel) : {},
        runStates: {},
        uiState: { activeTabs: {} },
      };
      activeSurfaceId = s.surfaceId;
    } else if (msg.updateComponents) {
      const s = surfaces[msg.updateComponents.surfaceId];
      if (!s) return;
      for (const c of msg.updateComponents.components || []) {
        s.components[c.id] = cloneDataValue(c);
      }
    } else if (msg.updateDataModel) {
      const s = surfaces[msg.updateDataModel.surfaceId];
      if (!s) return;
      const p = msg.updateDataModel.path || "/";
      const rawVal = msg.updateDataModel.value;
      setPointer(s.dataModel, p, rawVal === null ? undefined : cloneDataValue(rawVal));
    } else if (msg.deleteSurface) {
      delete surfaces[msg.deleteSurface.surfaceId];
    } else if (msg.callRendererFunction) {
      const s = surfaces[msg.callRendererFunction.surfaceId];
      if (s && msg.callRendererFunction.callFunction) {
        evaluateFunctionCall(msg.callRendererFunction.callFunction, s, undefined, undefined);
      }
    }
  }

  for (const m of messages) {
    processMessage(m);
  }

  // Pre-seed per-run dataModels on the active surface and mount the topbar run/course switcher when >1 run exists
  const initialSurface = surfaces[activeSurfaceId];
  if (initialSurface && bundleRuns.length > 0) {
    initialSurface.runStates = initialSurface.runStates || {};
    for (const r of bundleRuns) {
      if (r && r.runId && r.dataModel) {
        initialSurface.runStates[r.runId] = cloneDataValue(r.dataModel);
      }
    }
    const activeRunId = resolvePointer(initialSurface.dataModel, "/meta/runId");
    if (activeRunId) {
      initialSurface.activeRunId = activeRunId;
      initialSurface.runStates[activeRunId] = cloneDataValue(initialSurface.dataModel);
    }
    if (bundleRuns.length > 1 && typeof document !== "undefined") {
      const brandEl = document.querySelector(".a2ui-topbar-brand");
      if (brandEl && !document.getElementById("a2ui-run-switcher-select")) {
        const selectEl = document.createElement("select");
        selectEl.id = "a2ui-run-switcher-select";
        selectEl.className = "a2ui-run-switcher";
        selectEl.setAttribute("aria-label", tClient(initialSurface, "switchRunAriaLabel"));
        bundleRuns.forEach((r, idx) => {
          const opt = document.createElement("option");
          opt.value = r.runId;
          opt.textContent =
            r.shortLabel ||
            tClient(initialSurface, "runLabelPrefix", {
              n: idx + 1,
              title: r.title || r.runId,
            });
          if (r.runId === activeRunId) {
            opt.selected = true;
          }
          selectEl.appendChild(opt);
        });
        selectEl.addEventListener("change", (ev) => {
          const nextRunId = ev.target && ev.target.value;
          if (nextRunId) {
            switchActiveRun(initialSurface, nextRunId);
          }
        });
        brandEl.appendChild(selectEl);
      }
    }
  }

  function stopActiveSpeech() {
    if (typeof window !== "undefined" && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
    if (typeof document !== "undefined" && typeof document.querySelectorAll === "function") {
      try {
        document.querySelectorAll("audio").forEach(function (el) {
          try {
            if (el && typeof el.pause === "function") el.pause();
          } catch (_e) {}
        });
      } catch (_e) {}
    }
  }

  function cleanClientChecklistLabel(rawText) {
    const supMap = { "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹", "+": "⁺", "-": "⁻", "=": "⁼", "(": "⁽", ")": "⁾", a: "ᵃ", b: "ᵇ", c: "ᶜ", d: "ᵈ", e: "ᵉ", f: "ᶠ", g: "ᵍ", h: "ʰ", i: "ⁱ", j: "ʲ", k: "ᵏ", l: "ˡ", m: "ᵐ", n: "ⁿ", o: "ᵒ", p: "ᵖ", r: "ʳ", s: "ˢ", t: "ᵗ", u: "ᵘ", v: "ᵛ", w: "ʷ", x: "ˣ", y: "ʸ", z: "ᶻ" };
    const subMap = { "0": "₀", "1": "₁", "2": "₂", "3": "₃", "4": "₄", "5": "₅", "6": "₆", "7": "₇", "8": "₈", "9": "₉", "+": "₊", "-": "₋", a: "ₐ", e: "ₑ", h: "ₕ", i: "ᵢ", j: "ⱼ", k: "ₖ", l: "ₗ", m: "ₘ", n: "ₙ", o: "ₒ", p: "ₚ", r: "ᵣ", s: "ₛ", t: "ₜ", u: "ᵤ", v: "ᵥ", x: "ₓ" };
    function cleanLatexFrag(frag, isInsideMathSpan) {
      let out = String(frag || "")
        .replace(/\\(?:left|right)\s*([()[\]|.])?/g, "$1")
        .replace(/\\mathcal\{R\}/g, "ℛ")
        .replace(/\\mathcal\{([A-Za-z])\}/g, "$1")
        .replace(/\\sqrt\{\s*([^{}]+?)\s*\}/g, "√($1)")
        .replace(/\\overline\{\s*([^{}]+?)\s*\}/g, "$1")
        .replace(/\\(?:hat|bar|tilde|vec)\{\s*([^{}]+?)\s*\}/g, "$1")
        .replace(/\\(?:[,;:]|\s+|quad\b|qquad\b)/g, " ")
        .replace(/\\!/g, "")
        .replace(/\\sim(?![a-zA-Z])/g, "~")
        .replace(/\\simeq(?![a-zA-Z])/g, "≃")
        .replace(/\\cong(?![a-zA-Z])/g, "≅")
        .replace(/\\propto(?![a-zA-Z])/g, "∝")
        .replace(/\\perp(?![a-zA-Z])/g, "⊥")
        .replace(/\\parallel(?![a-zA-Z])/g, "∥")
        .replace(/\\leftrightarrow/g, "↔")
        .replace(/\\Leftrightarrow|\\iff(?![a-zA-Z])/g, "⇔")
        .replace(/\\rightarrow|\\to(?![a-zA-Z])/g, "→")
        .replace(/\\Rightarrow|\\implies(?![a-zA-Z])/g, "⇒")
        .replace(/\\leftarrow/g, "←")
        .replace(/\\Leftarrow/g, "⇐")
        .replace(/\\(?:ge|geq)(?![a-zA-Z])/g, "≥")
        .replace(/\\(?:le|leq)(?![a-zA-Z])/g, "≤")
        .replace(/\\(?:neq|ne)(?![a-zA-Z])/g, "≠")
        .replace(/\\approx(?![a-zA-Z])/g, "≈")
        .replace(/\\equiv(?![a-zA-Z])/g, "≡")
        .replace(/\\ll(?![a-zA-Z])/g, "≪")
        .replace(/\\gg(?![a-zA-Z])/g, "≫")
        .replace(/\\times(?![a-zA-Z])/g, "×")
        .replace(/\\div(?![a-zA-Z])/g, "÷")
        .replace(/\\pm(?![a-zA-Z])/g, "±")
        .replace(/\\mp(?![a-zA-Z])/g, "∓")
        .replace(/\\cdot(?![a-zA-Z])/g, "·")
        .replace(/\\(?:dots|ldots|cdots)(?![a-zA-Z])/g, "…")
        .replace(/\\infty(?![a-zA-Z])/g, "∞")
        .replace(/\\partial(?![a-zA-Z])/g, "∂")
        .replace(/\\nabla(?![a-zA-Z])/g, "∇")
        .replace(/\\sum(?![a-zA-Z])/g, "∑")
        .replace(/\\prod(?![a-zA-Z])/g, "∏")
        .replace(/\\int(?![a-zA-Z])/g, "∫")
        .replace(/\\Delta\s+([a-zA-Z])(?![a-zA-Z])/g, "Δ$1")
        .replace(/\\Delta(?![a-zA-Z])/g, "Δ")
        .replace(/\\delta(?![a-zA-Z])/g, "δ")
        .replace(/\\mu(?![a-zA-Z])/g, "μ")
        .replace(/\\Omega(?![a-zA-Z])/g, "Ω")
        .replace(/\\omega(?![a-zA-Z])/g, "ω")
        .replace(/\\alpha(?![a-zA-Z])/g, "α")
        .replace(/\\beta(?![a-zA-Z])/g, "β")
        .replace(/\\gamma(?![a-zA-Z])/g, "γ")
        .replace(/\\Gamma(?![a-zA-Z])/g, "Γ")
        .replace(/\\lambda(?![a-zA-Z])/g, "λ")
        .replace(/\\Lambda(?![a-zA-Z])/g, "Λ")
        .replace(/\\pi(?![a-zA-Z])/g, "π")
        .replace(/\\Pi(?![a-zA-Z])/g, "Π")
        .replace(/\\sigma(?![a-zA-Z])/g, "σ")
        .replace(/\\Sigma(?![a-zA-Z])/g, "Σ")
        .replace(/\\rho(?![a-zA-Z])/g, "ρ")
        .replace(/\\theta(?![a-zA-Z])/g, "θ")
        .replace(/\\Theta(?![a-zA-Z])/g, "Θ")
        .replace(/\\tau(?![a-zA-Z])/g, "τ")
        .replace(/\\phi(?![a-zA-Z])|\\varphi(?![a-zA-Z])/g, "φ")
        .replace(/\\Phi(?![a-zA-Z])/g, "Φ")
        .replace(/\\eta(?![a-zA-Z])/g, "η")
        .replace(/\\kappa(?![a-zA-Z])/g, "κ")
        .replace(/\\epsilon(?![a-zA-Z])|\\varepsilon(?![a-zA-Z])/g, "ε")
        .replace(/\\zeta(?![a-zA-Z])/g, "ζ")
        .replace(/\\nu(?![a-zA-Z])/g, "ν")
        .replace(/\\xi(?![a-zA-Z])/g, "ξ")
        .replace(/\\chi(?![a-zA-Z])/g, "χ")
        .replace(/\\psi(?![a-zA-Z])/g, "ψ")
        .replace(/\\Psi(?![a-zA-Z])/g, "Ψ")
        .replace(/\\(?:ln|exp|log|sin|cos|tan|min|max|lim|sup|inf)(?![a-zA-Z])/g, function (m) {
          return m.slice(1);
        })
        .replace(/\\(?:circ|degree)(?![a-z])/g, "°");
      for (let pass = 0; pass < 3; pass++) {
        out = out
          .replace(/\\(?:text|mathrm|textbf|textit|mathit|mathsf|emph|operatorname)\{([^{}]*)\}/g, "$1")
          .replace(/\\(?:xrightleftharpoons|rightleftharpoons)(?:\[[^\]]*\])?(?:\{[^{}]*\})?/g, "⇌")
          .replace(/\\(?:xrightarrow|xleftarrow)(?:\[[^\]]*\])?(?:\{[^{}]*\})?/g, "→")
          .replace(/\\frac\{\s*([^{}]+?)\s*\}\{\s*([^{}]+?)\s*\}/g, "$1/$2")
          .replace(/\^\{\s*(?:°|o)\s*([CFK])?\s*\}|\^°/g, "°$1")
          .replace(/\^\{\s*([0-9+\-=()a-pr-z]+)\s*\}|\^([0-9+\-a-pr-z])(?![a-zA-Z0-9])/g, function (_m, b, s) {
            return String(b || s).replace(/[0-9+\-=()a-pr-z]/g, function (d) {
              return supMap[d] || d;
            });
          })
          .replace(/_\{\s*([+-]?[0-9]+|[+-])\s*\}/g, function (_m, b) {
            return String(b).replace(/[0-9+-]/g, function (d) {
              return subMap[d] || d;
            });
          });
        if (isInsideMathSpan) {
          out = out
            .replace(/~/g, " ")
            .replace(/_([+-]?[0-9])(?![0-9])/g, function (_sub, s) {
              return String(s).replace(/[0-9+-]/g, function (d) {
                return subMap[d] || d;
              });
            })
            .replace(/_\{\s*([aehijklmnoprstuvx]+)\s*\}|_([aehijklmnoprstuvx])(?![a-zA-Z0-9])/g, function (_m, b, s) {
              return String(b || s).replace(/[aehijklmnoprstuvx]/g, function (d) {
                return subMap[d] || d;
              });
            })
            .replace(/_\{\s*([^{}]+?)\s*\}/g, "_$1")
            .replace(/\^\{\s*([^{}]+?)\s*\}/g, "^$1");
        }
      }
      return out
        .replace(/\\([$&%_#{}])/g, "$1")
        .replace(/\\(?:text|mathrm|textbf|textit|mathit|mathsf|emph|operatorname)\{([^{}]*)\}/g, "$1");
    }

    let text = String(rawText || "").trim();
    text = stripClientFootnotesPreservingBoundaries(text);
    text = replaceInlineLatexSpans(text, function (_m, inner) {
      return cleanLatexFrag(inner, true).trim();
    });
    text = cleanLatexFrag(text, false);
    text = text.replace(/\b([A-Z]{1,3}|Fe|Ni|Si|Mg|Al|Ca|Ti)_([0-9]+|x)(?![a-zA-Z0-9])/g, function (_m, prefix, s) {
      return prefix + String(s).replace(/[0-9x]/g, function (d) { return subMap[d] || d; });
    });
    text = text.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1");
    text = text
      .replace(/\x60([^\x60]+)\x60/g, "$1")
      .replace(/\*\*\*(?!\s)([^*]*?\S)\*\*\*/g, "$1")
      .replace(/\*\*(?!\s)([^*]*?\S)\*\*/g, "$1")
      .replace(/\*(?!\s)([^*]*?\S)\*/g, "$1");
    text = text.replace(/\s+/g, " ").replace(/\s+([.,;:?!])/g, "$1").trim();
    return text;
  }

  function extractChecklistGroupsClient(rawMarkdown, surface) {
    const sample = String(rawMarkdown || "");
    const defaultHeading = tClient(surface, "checklistDefaultHeading");
    const defaultFallback = tClient(surface, "checklistDefaultGroup");
    const lines = sample.split(/\r?\n/);
    const groups = [];
    let currentHeading = defaultHeading;
    const categoryStack = [];
    let sectionGroupStartIdx = 0;
    let itemCounter = 0;

    function getOrCreateGroup(title) {
      const cleanTitle =
        cleanClientChecklistLabel(title.replace(/\*\*([^*]+)\*\*/g, "$1").replace(/:+\s*$/, "")) || defaultFallback;
      for (let gIdx = groups.length - 1; gIdx >= sectionGroupStartIdx; gIdx--) {
        if (groups[gIdx].title === cleanTitle) {
          return groups[gIdx];
        }
      }
      const created = {
        id: "chk_grp_" + (groups.length + 1),
        title: cleanTitle,
        items: [],
      };
      groups.push(created);
      return created;
    }

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const headingMatch = line.match(/^(#{2,4})\s+(.+?)\s*$/);
      if (headingMatch) {
        currentHeading = headingMatch[2].replace(/^\d+(\.\d+)*\.?\s*/, "").trim();
        categoryStack.length = 0;
        sectionGroupStartIdx = groups.length;
        continue;
      }
      const checkboxMatch = line.match(/^(\s*)(?:[-*+]|\d+[.)])\s+\[([ xX])\]\s+(.+?)\s*$/);
      if (!checkboxMatch) continue;

      const indent = checkboxMatch[1].length;
      const isChecked = checkboxMatch[2].toLowerCase() === "x";
      const rawContent = checkboxMatch[3].trim();

      while (categoryStack.length > 0 && categoryStack[categoryStack.length - 1].indent >= indent) {
        categoryStack.pop();
      }

      let hasIndentedSubItems = false;
      for (let j = i + 1; j < lines.length; j++) {
        const nextLine = lines[j];
        if (!nextLine.trim()) continue;
        const nextCheckbox = nextLine.match(/^(\s*)(?:[-*+]|\d+[.)])\s+\[([ xX])\]\s+(.+?)\s*$/);
        if (nextCheckbox && nextCheckbox[1].length > indent) {
          hasIndentedSubItems = true;
        }
        break;
      }

      const contentWithoutFootnotes = stripClientFootnotesPreservingBoundaries(rawContent).trim();
      const isBoldColonHeader = /^\*\*[^*]+\*\*:?\s*$/.test(contentWithoutFootnotes);

      if (isBoldColonHeader || hasIndentedSubItems) {
        const headerTitle = cleanClientChecklistLabel(
          contentWithoutFootnotes.replace(/\*\*([^*]+)\*\*/g, "$1").replace(/:+\s*$/, "").trim()
        );
        if (headerTitle) {
          categoryStack.push({ indent: indent, title: headerTitle });
        }
        continue;
      }

      let groupTitle = currentHeading;
      const rawItemText = rawContent;

      if (categoryStack.length > 0) {
        const stackTitle = categoryStack.map((c) => c.title).join(" — ");
        groupTitle =
          currentHeading &&
          currentHeading !== defaultHeading &&
          !stackTitle.startsWith(currentHeading)
            ? currentHeading + " — " + stackTitle
            : stackTitle;
      }

      const cleanedLabel = cleanClientChecklistLabel(rawItemText);
      if (!cleanedLabel) continue;
      itemCounter++;
      const group = getOrCreateGroup(groupTitle);

      group.items.push({
        id: "chk_item_" + itemCounter,
        label: cleanedLabel,
        checked: isChecked,
        category: group.title,
      });
    }

    return groups.filter((g) => g.items.length > 0);
  }

  function syncChecklistToOkfBody(surface) {
    if (resolvePointer(surface.dataModel, "/checklist/fromStage2")) {
      return;
    }
    const isViewingStub = Boolean(
      surface.viewingStubConcept || resolvePointer(surface.dataModel, "/okf/viewingStubConcept")
    );
    const targetBodyPath = isViewingStub ? "/okf/primaryBody" : "/okf/body";
    const body = resolvePointer(surface.dataModel, targetBodyPath);
    if (typeof body !== "string" || !body) return;
    const groups = resolvePointer(surface.dataModel, "/checklist/groups") || [];
    const flatChecked = [];
    const checkedByLeafNum = {};
    let hasLeafIds = false;
    for (const g of groups) {
      for (const it of g.items || []) {
        const val = Boolean(it.checked);
        flatChecked.push(val);
        const idMatch = String(it.id || "").match(/^chk_item_(\d+)$/);
        if (idMatch) {
          checkedByLeafNum[Number(idMatch[1])] = val;
          hasLeafIds = true;
        }
      }
    }
    if (flatChecked.length === 0) return;

    const lines = body.split(/\r?\n/);
    let leafIdx = 0;
    for (let i = 0; i < lines.length; i++) {
      const m = lines[i].match(/^(\s*(?:[-*+]|\d+[.)])\s+\[)([ xX])(\]\s+)(.+?)\s*$/);
      if (!m) continue;
      const indent = (lines[i].match(/^(\s*)/) || ["", ""])[1].length;
      const rawContent = m[4].trim();
      let hasIndentedSubItems = false;
      for (let j = i + 1; j < lines.length; j++) {
        const nextLine = lines[j];
        if (!nextLine.trim()) continue;
        const nextCheckbox = nextLine.match(/^(\s*)(?:[-*+]|\d+[.)])\s+\[([ xX])\]\s+(.+?)\s*$/);
        if (nextCheckbox && nextCheckbox[1].length > indent) {
          hasIndentedSubItems = true;
        }
        break;
      }
      const contentWithoutFootnotes = stripClientFootnotesPreservingBoundaries(rawContent).trim();
      const isBoldColonHeader = /^\*\*[^*]+\*\*:?\s*$/.test(contentWithoutFootnotes);
      if (isBoldColonHeader || hasIndentedSubItems) {
        continue;
      }
      const leafNum = leafIdx + 1;
      if (hasLeafIds && Object.prototype.hasOwnProperty.call(checkedByLeafNum, leafNum)) {
        lines[i] = m[1] + (checkedByLeafNum[leafNum] ? "x" : " ") + m[3] + m[4];
        leafIdx++;
      } else if (leafIdx < flatChecked.length) {
        lines[i] = m[1] + (flatChecked[leafIdx] ? "x" : " ") + m[3] + m[4];
        leafIdx++;
      }
    }
    const updatedBody = lines.join("\n");
    setPointer(surface.dataModel, targetBodyPath, updatedBody);
    if (!isViewingStub) {
      setPointer(surface.dataModel, "/okf/primaryBody", updatedBody);
    }
  }

  function syncOkfBodyToChecklist(surface) {
    if (
      resolvePointer(surface.dataModel, "/checklist/fromStage2") ||
      surface.viewingStubConcept ||
      resolvePointer(surface.dataModel, "/okf/viewingStubConcept")
    ) {
      return;
    }
    const body = resolvePointer(surface.dataModel, "/okf/body");
    if (typeof body !== "string") return;
    const newGroups = extractChecklistGroupsClient(body, surface);
    if (newGroups.length > 0) {
      setPointer(surface.dataModel, "/checklist/groups", newGroups);
      recomputeChecklistSummary(surface);
      const total = resolvePointer(surface.dataModel, "/checklist/totalCount") || 0;
      if (
        surface.components &&
        surface.components["main_tabs"] &&
        Array.isArray(surface.components["main_tabs"].tabs)
      ) {
        for (const tab of surface.components["main_tabs"].tabs) {
          if (tab && tab.child === "tab_checklist") {
            tab.title = tClient(surface, "tabChecklistCount", { count: total });
          }
        }
      }
    }
  }

  function dispatchClientAction(surface, sourceComponentId, name, contextObj) {
    const srcComp = surface && surface.components && surface.components[sourceComponentId];
    const compCatalogId =
      srcComp && typeof srcComp["@catalogId"] === "string" ? srcComp["@catalogId"].trim() : "";
    const actionPayload = {
      name: name,
      surfaceId: surface.surfaceId,
      sourceComponentId: sourceComponentId,
      timestamp: new Date().toISOString(),
      context: contextObj || {},
    };
    if (compCatalogId && compCatalogId !== surface.catalogId) {
      actionPayload.catalogId = compCatalogId;
    }
    const evt = {
      version: "1.0",
      action: actionPayload,
    };
    actionLog.unshift(evt);
    if (name === "resetChecklist") {
      const groups = resolvePointer(surface.dataModel, "/checklist/groups") || [];
      groups.forEach((g) => (g.items || []).forEach((it) => { it.checked = false; }));
      recomputeChecklistSummary(surface);
      syncChecklistToOkfBody(surface);
      renderSurface();
    } else if (name === "checkAllChecklist") {
      const groups = resolvePointer(surface.dataModel, "/checklist/groups") || [];
      groups.forEach((g) => (g.items || []).forEach((it) => { it.checked = true; }));
      recomputeChecklistSummary(surface);
      syncChecklistToOkfBody(surface);
      renderSurface();
    } else if (name === "speakText") {
      const txt = (contextObj && contextObj.text) || "";
      speakNarration(txt, null, surface);
    } else if (name === "stopSpeech") {
      stopActiveSpeech();
    } else if (name === "exportSurfaceJson") {
      downloadJson(
        surface.surfaceId + "_state.json",
        JSON.stringify({ messages, currentDataModel: surface.dataModel, actionLog }, null, 2)
      );
    }
  }

  function recomputeChecklistSummary(surface) {
    const groups = resolvePointer(surface.dataModel, "/checklist/groups") || [];
    let total = 0;
    let completed = 0;
    for (const g of groups) {
      for (const it of g.items || []) {
        total++;
        if (it.checked) completed++;
      }
    }
    const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
    setPointer(surface.dataModel, "/checklist/completedCount", completed);
    setPointer(surface.dataModel, "/checklist/totalCount", total);
    setPointer(surface.dataModel, "/checklist/percent", pct);
    setPointer(
      surface.dataModel,
      "/checklist/summaryText",
      tClient(surface, "completedSummary", { completed: completed, total: total, pct: pct })
    );
  }

  if (typeof window !== "undefined" && window.speechSynthesis && typeof window.speechSynthesis.getVoices === "function") {
    try {
      window.speechSynthesis.getVoices();
      if (typeof window.speechSynthesis.addEventListener === "function") {
        window.speechSynthesis.addEventListener("voiceschanged", function () {
          try {
            window.speechSynthesis.getVoices();
          } catch (_e) {}
        });
      }
    } catch (_e) {}
  }

  function speakNarration(text, onVoiceResolved, surface) {
    if (!window.speechSynthesis || !text) return;
    window.speechSynthesis.cancel();
    const activePack = getClientLocalePack(surface);
    const lang =
      activePack && activePack.bcp47 && detectSpeechLang(text) !== "en-US"
        ? activePack.bcp47
        : detectSpeechLang(text);
    const spokenText = normalizeTextForTts(text, activePack || lang);

    function startUtterance(voicesList) {
      const resolved = resolveSpeechVoice(lang, voicesList);
      const utter = new SpeechSynthesisUtterance(spokenText);
      utter.lang = resolved.effectiveLang;
      if (resolved.voice) {
        utter.voice = resolved.voice;
      }
      if (typeof onVoiceResolved === "function") {
        onVoiceResolved({
          targetLang: lang,
          effectiveLang: resolved.effectiveLang,
          voice: resolved.voice,
          matchedTargetLanguage: resolved.matchedTargetLanguage,
          totalVoicesAvailable: Array.isArray(voicesList) ? voicesList.length : 0,
        });
      }
      window.speechSynthesis.speak(utter);
    }

    let initialVoices = [];
    try {
      initialVoices = window.speechSynthesis.getVoices() || [];
    } catch (_e) {}

    if (initialVoices.length > 0 || typeof window.speechSynthesis.addEventListener !== "function") {
      startUtterance(initialVoices);
      return;
    }

    let didStart = false;
    function onVoicesReady() {
      if (didStart) return;
      didStart = true;
      try {
        window.speechSynthesis.removeEventListener("voiceschanged", onVoicesReady);
      } catch (_e) {}
      let loadedVoices = [];
      try {
        loadedVoices = window.speechSynthesis.getVoices() || [];
      } catch (_e) {}
      startUtterance(loadedVoices);
    }
    try {
      window.speechSynthesis.addEventListener("voiceschanged", onVoicesReady);
    } catch (_e) {}
    setTimeout(onVoicesReady, 250);
  }

  function downloadJson(filename, content) {
    const blob = new Blob([content], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    a.click();
  }

  function getSurfaceOkfSources(surface) {
    if (!surface || !surface.dataModel) return [];
    const list = resolvePointer(surface.dataModel, "/okf/sources");
    return Array.isArray(list) ? list : [];
  }

  function getSurfaceRejectedSources(surface) {
    if (!surface || !surface.dataModel) return [];
    const list = resolvePointer(surface.dataModel, "/okf/rejectedSources");
    return Array.isArray(list) ? list : [];
  }

  function isBulkArchiveSourceUrl(rawUrl) {
    const clean = String(rawUrl || "")
      .trim()
      .split("#")[0]
      .split("?")[0]
      .toLowerCase();
    return /\.(?:tar\.bz2|bz2|tar\.gz|tgz|gz|zip|tar|xz|txz|zst|7z|parquet)$/.test(clean);
  }

  function extractHostShortLabel(rawUrl) {
    const s = String(rawUrl || "").trim();
    const m = s.match(/^https?:\/\/([^\/?#]+)/i);
    if (!m || !m[1]) return "";
    return m[1].toLowerCase().replace(/^(?:www|api)\./, "");
  }

  function buildStage2SourceLookup(sources) {
    const map = new Map();
    if (!Array.isArray(sources)) return map;
    sources.forEach(function (src, idx) {
      if (!src || typeof src !== "object") return;
      const sid = String(src.id || "").trim();
      if (!sid || map.has(sid)) return;
      map.set(sid, { num: idx + 1, src: src });
    });
    return map;
  }

  function formatStage2FootnoteTagHtml(cleanId, srcLookup, rejectedFnSet) {
    if (!cleanId || rejectedFnSet.has(cleanId)) return "";
    const entry = srcLookup.get(cleanId);
    if (!entry) return "";
    const safeId = escapeHtml(cleanId);
    const num = entry.num;
    const rawUrl = String(entry.src.resource || entry.src.url || "").trim();
    const host = extractHostShortLabel(rawUrl);
    const rawTitle = String(entry.src.title || cleanId).replace(/\|/g, "·").trim();
    const tooltip = escapeHtml(
      "[" + num + "] " + rawTitle + (host ? " (" + host + ")" : "")
    );
    const isDirectWeb = /^https?:\/\//i.test(rawUrl) && !isBulkArchiveSourceUrl(rawUrl);
    if (isDirectWeb) {
      const safeUrl = escapeHtml(rawUrl);
      return (
        '<sup class="fn-ref stage2-cite"><a href="' +
        safeUrl +
        '" target="_blank" rel="noopener noreferrer" data-fn="' +
        safeId +
        '" title="' +
        tooltip +
        '">' +
        num +
        "</a></sup>"
      );
    }
    return (
      '<sup class="fn-ref stage2-cite"><a href="#okf-src-' +
      safeId +
      '" data-fn="' +
      safeId +
      '" data-fn-jump="' +
      safeId +
      '" title="' +
      tooltip +
      '">' +
      num +
      "</a></sup>"
    );
  }

  function formatDeepResearchCardPath(rawUrl, fallbackId) {
    const s = String(rawUrl || "").trim();
    if (!s) return String(fallbackId || "OKF");
    const hashIdx = s.indexOf("#");
    const frag = hashIdx !== -1 ? s.slice(hashIdx + 1) : "";
    const host = extractHostShortLabel(s);
    if (isBulkArchiveSourceUrl(s)) {
      const leaf = frag ? frag.split("/").pop() : "";
      const combined = (host || "open-data") + (leaf ? "/" + leaf : "");
      return combined.length > 30 ? combined.slice(0, 29) + "…" : combined;
    }
    const stripped = s
      .split("#")[0]
      .split("?")[0]
      .replace(/^https?:\/\/(?:www\.)?/i, "")
      .replace(/\/+$/, "");
    if (stripped.length <= 30) return stripped;
    const parts = stripped.split("/").filter(Boolean);
    if (parts.length >= 2) {
      const candidate = parts[0] + "/" + parts[1] + "/…";
      if (candidate.length <= 32) return candidate;
      return parts[0] + "/…";
    }
    return stripped.slice(0, 29) + "…";
  }

  function buildDeepResearchFaviconSpec(rawUrl, srcObj, fallbackId) {
    const palette = [
      ["var(--avatar-0-bg)", "var(--avatar-0-fg)"],
      ["var(--avatar-1-bg)", "var(--avatar-1-fg)"],
      ["var(--avatar-2-bg)", "var(--avatar-2-fg)"],
      ["var(--avatar-3-bg)", "var(--avatar-3-fg)"],
      ["var(--avatar-4-bg)", "var(--avatar-4-fg)"],
      ["var(--avatar-5-bg)", "var(--avatar-5-fg)"],
      ["var(--avatar-6-bg)", "var(--avatar-6-fg)"],
      ["var(--avatar-7-bg)", "var(--avatar-7-fg)"],
    ];
    const host = extractHostShortLabel(rawUrl) || String(fallbackId || "S");
    const mime = String((srcObj && srcObj.mime_type) || "").toLowerCase();
    const cleanPath = String(rawUrl || "").split("#")[0].split("?")[0].toLowerCase();
    if (mime.indexOf("pdf") !== -1 || /\.pdf$/.test(cleanPath)) {
      return { glyph: "P", bg: "var(--avatar-pdf-bg)", fg: "var(--avatar-pdf-fg)" };
    }
    if (isBulkArchiveSourceUrl(rawUrl) || mime.indexOf("xml") !== -1 || mime.indexOf("json") !== -1) {
      const lead = host.replace(/[^a-z0-9]/gi, "").charAt(0).toUpperCase() || "§";
      return { glyph: lead, bg: "var(--avatar-data-bg)", fg: "var(--avatar-data-fg)" };
    }
    let hash = 0;
    for (let i = 0; i < host.length; i++) {
      hash = (hash * 31 + host.charCodeAt(i)) >>> 0;
    }
    const pair = palette[hash % palette.length];
    const domainCore = host.split(".")[0] || host;
    const glyph = domainCore.replace(/[^a-z0-9]/gi, "").charAt(0).toUpperCase() || "•";
    return { glyph: glyph, bg: pair[0], fg: pair[1] };
  }

  function attachDeepResearchCitations(containerEl, surface, scopePrefix, sourcesOverride, rejectedOverride) {
    if (
      !containerEl ||
      typeof document === "undefined" ||
      typeof containerEl.querySelectorAll !== "function"
    ) {
      return;
    }
    const sources = Array.isArray(sourcesOverride) ? sourcesOverride : getSurfaceOkfSources(surface);
    if (!sources || sources.length === 0) return;
    const rawRej = Array.isArray(rejectedOverride) ? rejectedOverride : getSurfaceRejectedSources(surface);
    const rejectedSet = new Set(
      rawRej.map(function (r) {
        return String(r || "").trim();
      })
    );
    const srcLookup = buildStage2SourceLookup(sources);
    if (srcLookup.size === 0) return;

    if (surface && surface.uiState && !surface.uiState.openCiteDrawers) {
      surface.uiState.openCiteDrawers = {};
    }
    const openMap = (surface && surface.uiState && surface.uiState.openCiteDrawers) || null;

    const drCiteBlockSelector =
      "p, li, .a2ui-flow-node-card, .a2ui-flow-diagram-heading, .a2ui-verdict-scope-note, .a2ui-verdict-finding, .a2ui-verdict-action";
    const candidateBlocks = [];
    const blockNodes = Array.prototype.slice.call(
      containerEl.querySelectorAll(drCiteBlockSelector)
    );
    blockNodes.forEach(function (blk) {
      const anchors = Array.prototype.slice
        .call(blk.querySelectorAll("sup.fn-ref a[data-fn]"))
        .filter(function (a) {
          return a.closest(drCiteBlockSelector) === blk;
        });
      if (anchors.length > 0) {
        candidateBlocks.push({ blockEl: blk, anchors: anchors });
      }
    });

    const rootLooseAnchors = Array.prototype.slice
      .call(containerEl.querySelectorAll("sup.fn-ref a[data-fn]"))
      .filter(function (a) {
        const nearest = a.closest(drCiteBlockSelector);
        return !nearest || !containerEl.contains(nearest);
      });
    if (rootLooseAnchors.length > 0) {
      candidateBlocks.push({ blockEl: containerEl, anchors: rootLooseAnchors });
    }

    const chevronSvg =
      '<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"></polyline></svg>';

    candidateBlocks.forEach(function (item, bIdx) {
      const blockEl = item.blockEl;
      if (blockEl.getAttribute("data-dr-wired") === "1") return;
      const seenIds = new Set();
      const orderedIds = [];
      item.anchors.forEach(function (a) {
        const cid = String(a.getAttribute("data-fn") || "").trim();
        if (cid && !rejectedSet.has(cid) && srcLookup.has(cid) && !seenIds.has(cid)) {
          seenIds.add(cid);
          orderedIds.push(cid);
        }
      });
      if (orderedIds.length === 0) return;
      blockEl.setAttribute("data-dr-wired", "1");

      const drawerKey = String(scopePrefix || containerEl.id || "dr") + "::" + bIdx;
      let isOpen = Boolean(openMap && openMap[drawerKey]);

      const toggleBtn = document.createElement("button");
      toggleBtn.type = "button";
      toggleBtn.className = "dr-cite-toggle" + (isOpen ? " expanded" : "");
      toggleBtn.setAttribute("aria-expanded", isOpen ? "true" : "false");
      toggleBtn.title =
        orderedIds.length + (orderedIds.length === 1 ? " verified source" : " verified sources");
      toggleBtn.innerHTML = chevronSvg;

      const drawer = document.createElement("div");
      drawer.className = "dr-cite-drawer";
      drawer.hidden = !isOpen;

      const track = document.createElement("div");
      track.className = "dr-cite-track";

      const blockClaimContext = (function () {
        try {
          const clone = blockEl.cloneNode ? blockEl.cloneNode(true) : null;
          if (clone && typeof clone.querySelectorAll === "function") {
            clone.querySelectorAll("sup.fn-ref, .dr-cite-drawer, .dr-cite-toggle").forEach(function (n) {
              if (n && n.parentNode) n.parentNode.removeChild(n);
            });
            return String(clone.textContent || "").replace(/\s+/g, " ").trim();
          }
        } catch (_e) {}
        return String(blockEl.textContent || "")
          .replace(/\[\^[^\]]+\]/g, " ")
          .replace(/\s+/g, " ")
          .trim();
      })();

      const cardById = {};
      orderedIds.forEach(function (cid) {
        const entry = srcLookup.get(cid);
        if (!entry) return;
        const rawUrl = String(entry.src.resource || entry.src.url || "").trim();
        const rawTitle = String(entry.src.title || cid).trim();
        const isDirectWeb = /^https?:\/\//i.test(rawUrl) && !isBulkArchiveSourceUrl(rawUrl);
        const fav = buildDeepResearchFaviconSpec(rawUrl, entry.src, cid);
        const pathLabel = formatDeepResearchCardPath(rawUrl, cid);

        const card = document.createElement("a");
        card.className = "dr-cite-card";
        card.setAttribute("data-fn", cid);
        card.title = "[" + entry.num + "] " + rawTitle + (rawUrl ? "\n" + rawUrl : "");
        if (isDirectWeb) {
          const isPdfEntry = isPdfSourceEntry(rawUrl, entry.src);
          const hasCachedPdfText = isPdfEntry && Boolean(lookupPdfPreviewForUrl(rawUrl));
          let resolvedHref = rawUrl;
          if (!isPdfEntry) {
            const xQuote = String(entry.src["x-okstudio-quote"] || "").trim();
            let quoteForFrag = xQuote;
            if (!quoteForFrag && blockClaimContext) {
              const qm = blockClaimContext.match(/(?:"([^"]{20,240})"|«([^»]{20,240})»|“([^”]{20,240})”)/);
              if (qm) quoteForFrag = String(qm[1] || qm[2] || qm[3] || "").trim();
            }
            if (quoteForFrag) {
              resolvedHref = buildClientTextFragmentUrl(rawUrl, quoteForFrag);
            }
          }
          card.href = resolvedHref;
          card.target = "_blank";
          card.rel = "noopener noreferrer";
          if (
            isPdfEntry &&
            (hasCachedPdfText ||
              isEmbeddedSandboxedPreview() ||
              Boolean(entry.src["x-okstudio-inline-pdf-blocked"]))
          ) {
            card.addEventListener("click", function (ev) {
              ev.preventDefault();
              ev.stopPropagation();
              openPdfVerificationModal(surface, entry.src, cid, blockClaimContext);
            });
          }
        } else if (rawUrl && lookupPdfPreviewForUrl(rawUrl)) {
          card.href = "#okf-src-" + cid;
          card.addEventListener("click", function (ev) {
            ev.preventDefault();
            ev.stopPropagation();
            openPdfVerificationModal(surface, entry.src, cid, blockClaimContext);
          });
        } else {
          card.href = "#okf-src-" + cid;
          card.setAttribute("data-fn-jump", cid);
          card.addEventListener("click", function (ev) {
            ev.preventDefault();
            ev.stopPropagation();
            const localOkfCard = document.getElementById("okf-src-" + cid);
            if (localOkfCard) {
              localOkfCard.hidden = false;
              document.querySelectorAll(".okf-source-card").forEach(function (el) {
                el.classList.remove("highlight");
              });
              localOkfCard.classList.add("highlight");
              if (localOkfCard.scrollIntoView) {
                localOkfCard.scrollIntoView({ behavior: "smooth", block: "nearest" });
              }
            } else {
              jumpToOkfSourceFromStage2(surface, cid);
            }
          });
        }

        const titleDiv = document.createElement("div");
        titleDiv.className = "dr-cite-card-title";
        titleDiv.textContent = rawTitle;

        const footerDiv = document.createElement("div");
        footerDiv.className = "dr-cite-card-footer";

        const favSpan = document.createElement("span");
        favSpan.className = "dr-cite-favicon";
        favSpan.style.background = fav.bg;
        favSpan.style.color = fav.fg;
        favSpan.textContent = fav.glyph;

        const domSpan = document.createElement("span");
        domSpan.className = "dr-cite-domain";
        domSpan.textContent = pathLabel;

        footerDiv.appendChild(favSpan);
        footerDiv.appendChild(domSpan);
        card.appendChild(titleDiv);
        card.appendChild(footerDiv);
        track.appendChild(card);
        cardById[cid] = card;
      });
      drawer.appendChild(track);

      function setExpandedState(nextOpen) {
        isOpen = Boolean(nextOpen);
        drawer.hidden = !isOpen;
        toggleBtn.setAttribute("aria-expanded", isOpen ? "true" : "false");
        if (isOpen) {
          toggleBtn.classList.add("expanded");
        } else {
          toggleBtn.classList.remove("expanded");
          Object.keys(cardById).forEach(function (k) {
            cardById[k].classList.remove("dr-card-active");
          });
        }
        if (openMap) {
          if (isOpen) openMap[drawerKey] = true;
          else delete openMap[drawerKey];
        }
      }

      toggleBtn.addEventListener("click", function (ev) {
        ev.preventDefault();
        ev.stopPropagation();
        setExpandedState(!isOpen);
      });

      item.anchors.forEach(function (a) {
        const cid = String(a.getAttribute("data-fn") || "").trim();
        const targetCard = cardById[cid];
        if (!targetCard) return;
        a.addEventListener("click", function (ev) {
          const alreadyFocused = isOpen && targetCard.classList.contains("dr-card-active");
          if (!alreadyFocused) {
            ev.preventDefault();
            ev.stopPropagation();
            setExpandedState(true);
            Object.keys(cardById).forEach(function (k) {
              cardById[k].classList.remove("dr-card-active");
            });
            targetCard.classList.add("dr-card-active");
            if (targetCard.scrollIntoView) {
              targetCard.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "nearest" });
            }
            const sideSrcEl = document.getElementById("okf-src-" + cid);
            if (sideSrcEl) {
              sideSrcEl.hidden = false;
              document.querySelectorAll(".okf-source-card").forEach(function (el) {
                el.classList.remove("highlight");
              });
              sideSrcEl.classList.add("highlight");
              if (sideSrcEl.scrollIntoView) {
                sideSrcEl.scrollIntoView({ behavior: "smooth", block: "nearest" });
              }
            }
            return;
          }
          if (a.hasAttribute("data-fn-jump")) {
            ev.preventDefault();
            ev.stopPropagation();
            jumpToOkfSourceFromStage2(surface, cid);
          }
        });
      });

      const tagName = String(blockEl.tagName || "").toUpperCase();
      if (tagName === "LI") {
        let nestedList = null;
        for (let ci = 0; ci < blockEl.children.length; ci++) {
          const chTag = String(blockEl.children[ci].tagName || "").toUpperCase();
          if (chTag === "UL" || chTag === "OL") {
            nestedList = blockEl.children[ci];
            break;
          }
        }
        const spacer = document.createTextNode(" ");
        if (nestedList) {
          blockEl.insertBefore(spacer, nestedList);
          blockEl.insertBefore(toggleBtn, nestedList);
          blockEl.insertBefore(drawer, nestedList);
        } else {
          blockEl.appendChild(spacer);
          blockEl.appendChild(toggleBtn);
          blockEl.appendChild(drawer);
        }
      } else if (tagName === "P" && blockEl.parentNode) {
        blockEl.appendChild(document.createTextNode(" "));
        blockEl.appendChild(toggleBtn);
        if (blockEl.nextSibling) {
          blockEl.parentNode.insertBefore(drawer, blockEl.nextSibling);
        } else {
          blockEl.parentNode.appendChild(drawer);
        }
      } else {
        blockEl.appendChild(document.createTextNode(" "));
        blockEl.appendChild(toggleBtn);
        blockEl.appendChild(drawer);
      }
    });
  }

  function jumpToOkfSourceFromStage2(surface, fnId) {
    if (!surface || !fnId) return;
    const mainTabsComp = surface.components && surface.components["main_tabs"];
    if (mainTabsComp && Array.isArray(mainTabsComp.tabs)) {
      const okfIdx = mainTabsComp.tabs.findIndex(function (t) {
        return t && t.child === "tab_okf_markdown";
      });
      if (okfIdx !== -1) {
        surface.uiState.activeTabs["main_tabs"] = okfIdx;
      }
    }
    const refCandidateId = "references/" + fnId;
    const graphNodes =
      (typeof window !== "undefined" &&
        window.A2UI_SURFACE_PAYLOAD &&
        window.A2UI_SURFACE_PAYLOAD.bundleGraph &&
        window.A2UI_SURFACE_PAYLOAD.bundleGraph.nodes) ||
      [];
    const hasRefConcept = Array.isArray(graphNodes) && graphNodes.some(function (n) {
      const nid = (n && n.data && n.data.id) || (n && n.id) || "";
      return nid === refCandidateId;
    });
    if (hasRefConcept) {
      navigateOkfMarkdownConcept(surface, refCandidateId, fnId);
    }
    renderSurface();
    if (typeof document !== "undefined") {
      setTimeout(function () {
        const targetEl = document.getElementById("okf-src-" + fnId);
        if (targetEl) {
          targetEl.hidden = false;
          document.querySelectorAll(".okf-source-card").forEach(function (el) {
            el.classList.remove("highlight");
          });
          targetEl.classList.add("highlight");
          targetEl.scrollIntoView({ behavior: "smooth", block: "nearest" });
        }
      }, 20);
    }
  }

  function wireStage2CitationLinks(containerEl, surface) {
    if (!containerEl || typeof containerEl.querySelectorAll !== "function") return;
    containerEl.querySelectorAll("a[data-fn-jump]").forEach(function (a) {
      if (
        a.classList.contains("dr-cite-card") ||
        (a.parentElement &&
          a.parentElement.classList.contains("fn-ref") &&
          a.closest("[data-dr-wired='1']"))
      ) {
        return;
      }
      a.addEventListener("click", function (e) {
        e.preventDefault();
        e.stopPropagation();
        const fnId = a.getAttribute("data-fn-jump");
        if (fnId) {
          jumpToOkfSourceFromStage2(surface, fnId);
        }
      });
    });
  }

  function formatInlineLatexAndFootnotes(md, sources, rejectedSourceIds, preserveLeadingH1, stage2UrlMode) {
    const supMap = { "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹", "+": "⁺", "-": "⁻", "=": "⁼", "(": "⁽", ")": "⁾", a: "ᵃ", b: "ᵇ", c: "ᶜ", d: "ᵈ", e: "ᵉ", f: "ᶠ", g: "ᵍ", h: "ʰ", i: "ⁱ", j: "ʲ", k: "ᵏ", l: "ˡ", m: "ᵐ", n: "ⁿ", o: "ᵒ", p: "ᵖ", r: "ʳ", s: "ˢ", t: "ᵗ", u: "ᵘ", v: "ᵛ", w: "ʷ", x: "ˣ", y: "ʸ", z: "ᶻ" };
    const subMap = { "0": "₀", "1": "₁", "2": "₂", "3": "₃", "4": "₄", "5": "₅", "6": "₆", "7": "₇", "8": "₈", "9": "₉", "+": "₊", "-": "₋", a: "ₐ", e: "ₑ", h: "ₕ", i: "ᵢ", j: "ⱼ", k: "ₖ", l: "ₗ", m: "ₘ", n: "ₙ", o: "ₒ", p: "ₚ", r: "ᵣ", s: "ₛ", t: "ₜ", u: "ᵤ", v: "ᵥ", x: "ₓ" };
    let out = String(md || "");
    // Strip redundant leading H1 heading (# <Title>) in OkfMarkdown since the concept title is rendered in the card/panel header
    if (!preserveLeadingH1) {
      out = out.replace(/^\s*#\s+[^\r\n]+(?:\r?\n+---(?=\r?\n|$))?\r?\n*/, "");
    }
    // Strip idempotent adjudication HTML boundary comments so fallback Markdown parser never escapes them as visible text
    out = out.replace(/^\s*<!--\s*okf:adjudications-(?:start|end)\s*-->\s*$/gm, "");
    // Strip standalone bottom footnote definitions ([^id]: Title) and any stranded trailing empty citation heading
    out = out.replace(/^\s*\[\^([A-Za-z0-9_\-]+)\]:\s*(.+)$/gm, "");
    out = out.replace(/\r?\n+---\s*$/g, "");
    out = out.replace(/(?:\r?\n+---)?\r?\n+#{2,4}\s+[^\r\n]+(?:\r?\n+---)?\s*$/, "");
    out = out.replace(/\r?\n+---\s*$/g, "").trim();
    // Normalize stray BPE space immediately after list-item opening bold marker (e.g. '2. ** label**:' -> '2. **label**:')
    out = out.replace(/^(\s*(?:[-*+]|\d+[.)])\s+(?:\[[ xX]\]\s+)?)\*\*[ \t]+([^\s*\r\n][^*\r\n]*?\*\*)/gm, "$1**$2");
    // Format inline TeX math spans ($...$ and $$...$$) safely without matching currency $ pairs or table pipes
    out = replaceInlineLatexSpans(out, function (_, inner) {
      let cleaned = String(inner)
        .replace(/\\(?:left|right)\s*([()[\]|.])?/g, "$1")
        .replace(/\\mathcal\{R\}/g, "ℛ")
        .replace(/\\mathcal\{([A-Za-z])\}/g, "$1")
        .replace(/\\sqrt\{\s*([^{}]+?)\s*\}/g, "√($1)")
        .replace(/\\overline\{\s*([^{}]+?)\s*\}/g, "$1")
        .replace(/\\(?:hat|bar|tilde|vec)\{\s*([^{}]+?)\s*\}/g, "$1")
        .replace(/\\(?:[,;:]|\s+|quad\b|qquad\b)/g, " ")
        .replace(/~/g, " ")
        .replace(/\\!/g, "")
        .replace(/\\sim(?![a-zA-Z])/g, "~")
        .replace(/\\simeq(?![a-zA-Z])/g, "≃")
        .replace(/\\cong(?![a-zA-Z])/g, "≅")
        .replace(/\\propto(?![a-zA-Z])/g, "∝")
        .replace(/\\perp(?![a-zA-Z])/g, "⊥")
        .replace(/\\parallel(?![a-zA-Z])/g, "∥")
        .replace(/\\leftrightarrow/g, "↔")
        .replace(/\\Leftrightarrow|\\iff(?![a-zA-Z])/g, "⇔")
        .replace(/\\rightarrow|\\to(?![a-zA-Z])/g, "→")
        .replace(/\\Rightarrow|\\implies(?![a-zA-Z])/g, "⇒")
        .replace(/\\leftarrow/g, "←")
        .replace(/\\Leftarrow/g, "⇐")
        .replace(/\\(?:ge|geq)(?![a-zA-Z])/g, "≥")
        .replace(/\\(?:le|leq)(?![a-zA-Z])/g, "≤")
        .replace(/\\(?:neq|ne)(?![a-zA-Z])/g, "≠")
        .replace(/\\approx(?![a-zA-Z])/g, "≈")
        .replace(/\\equiv(?![a-zA-Z])/g, "≡")
        .replace(/\\ll(?![a-zA-Z])/g, "≪")
        .replace(/\\gg(?![a-zA-Z])/g, "≫")
        .replace(/\\times(?![a-zA-Z])/g, "×")
        .replace(/\\div(?![a-zA-Z])/g, "÷")
        .replace(/\\pm(?![a-zA-Z])/g, "±")
        .replace(/\\mp(?![a-zA-Z])/g, "∓")
        .replace(/\\cdot(?![a-zA-Z])/g, "·")
        .replace(/\\(?:dots|ldots|cdots)(?![a-zA-Z])/g, "…")
        .replace(/\\infty(?![a-zA-Z])/g, "∞")
        .replace(/\\partial(?![a-zA-Z])/g, "∂")
        .replace(/\\nabla(?![a-zA-Z])/g, "∇")
        .replace(/\\sum(?![a-zA-Z])/g, "∑")
        .replace(/\\prod(?![a-zA-Z])/g, "∏")
        .replace(/\\int(?![a-zA-Z])/g, "∫")
        .replace(/\\Delta\s+([a-zA-Z])(?![a-zA-Z])/g, "Δ$1")
        .replace(/\\Delta(?![a-zA-Z])/g, "Δ")
        .replace(/\\delta(?![a-zA-Z])/g, "δ")
        .replace(/\\mu(?![a-zA-Z])/g, "μ")
        .replace(/\\Omega(?![a-zA-Z])/g, "Ω")
        .replace(/\\omega(?![a-zA-Z])/g, "ω")
        .replace(/\\alpha(?![a-zA-Z])/g, "α")
        .replace(/\\beta(?![a-zA-Z])/g, "β")
        .replace(/\\gamma(?![a-zA-Z])/g, "γ")
        .replace(/\\Gamma(?![a-zA-Z])/g, "Γ")
        .replace(/\\lambda(?![a-zA-Z])/g, "λ")
        .replace(/\\Lambda(?![a-zA-Z])/g, "Λ")
        .replace(/\\pi(?![a-zA-Z])/g, "π")
        .replace(/\\Pi(?![a-zA-Z])/g, "Π")
        .replace(/\\sigma(?![a-zA-Z])/g, "σ")
        .replace(/\\Sigma(?![a-zA-Z])/g, "Σ")
        .replace(/\\rho(?![a-zA-Z])/g, "ρ")
        .replace(/\\theta(?![a-zA-Z])/g, "θ")
        .replace(/\\Theta(?![a-zA-Z])/g, "Θ")
        .replace(/\\tau(?![a-zA-Z])/g, "τ")
        .replace(/\\phi(?![a-zA-Z])|\\varphi(?![a-zA-Z])/g, "φ")
        .replace(/\\Phi(?![a-zA-Z])/g, "Φ")
        .replace(/\\eta(?![a-zA-Z])/g, "η")
        .replace(/\\kappa(?![a-zA-Z])/g, "κ")
        .replace(/\\epsilon(?![a-zA-Z])|\\varepsilon(?![a-zA-Z])/g, "ε")
        .replace(/\\zeta(?![a-zA-Z])/g, "ζ")
        .replace(/\\nu(?![a-zA-Z])/g, "ν")
        .replace(/\\xi(?![a-zA-Z])/g, "ξ")
        .replace(/\\chi(?![a-zA-Z])/g, "χ")
        .replace(/\\psi(?![a-zA-Z])/g, "ψ")
        .replace(/\\Psi(?![a-zA-Z])/g, "Ψ")
        .replace(/\\(?:ln|exp|log|sin|cos|tan|min|max|lim|sup|inf)(?![a-zA-Z])/g, function (m) {
          return m.slice(1);
        })
        .replace(/\\(?:circ|degree)(?![a-z])/g, "°");
      for (let pass = 0; pass < 3; pass++) {
        cleaned = cleaned
          .replace(/\\(?:text|mathrm|textbf|textit|mathit|mathsf|emph|operatorname)\{([^{}]*)\}/g, "$1")
          .replace(/\\(?:xrightleftharpoons|rightleftharpoons)(?:\[[^\]]*\])?(?:\{[^{}]*\})?/g, "⇌")
          .replace(/\\(?:xrightarrow|xleftarrow)(?:\[[^\]]*\])?(?:\{[^{}]*\})?/g, "→")
          .replace(/\^\{\s*(?:°|o)\s*([CFK])?\s*\}|\^°/g, "°$1")
          .replace(/\^\{\s*([0-9+\-=()a-pr-z]+)\s*\}|\^([0-9+\-a-pr-z])(?![a-zA-Z0-9])/g, function (_m, b, s) {
            return String(b || s).replace(/[0-9+\-=()a-pr-z]/g, function (d) {
              return supMap[d] || d;
            });
          })
          .replace(/_\{\s*([+-]?[0-9]+|[+-])\s*\}|_([+-]?[0-9])(?![0-9])/g, function (_m, b, s) {
            return String(b || s).replace(/[0-9+-]/g, function (d) {
              return subMap[d] || d;
            });
          })
          .replace(/_\{\s*([aehijklmnoprstuvx]+)\s*\}|_([aehijklmnoprstuvx])(?![a-zA-Z0-9])/g, function (_m, b, s) {
            return String(b || s).replace(/[aehijklmnoprstuvx]/g, function (d) {
              return subMap[d] || d;
            });
          })
          .replace(/_\{\s*([^{}]+?)\s*\}|_([a-zA-Z0-9,]+)(?![a-zA-Z0-9])/g, function (_m, b, s) {
            return "<sub>" + escapeHtml(String(b || s)) + "</sub>";
          })
          .replace(/\^\{\s*([^{}]+?)\s*\}|\^([a-zA-Z0-9+\-]+)(?![a-zA-Z0-9])/g, function (_m, b, s) {
            return "<sup>" + escapeHtml(String(b || s)) + "</sup>";
          })
          .replace(/\\frac\{\s*([^{}]+?)\s*\}\{\s*([^{}]+?)\s*\}/g, "$1/$2");
      }
      cleaned = cleaned
        .replace(/\\([$&%_#{}])/g, "$1")
        .replace(/\s+/g, " ")
        .trim();
      if (!/[\\{}^_]/.test(cleaned)) {
        return cleaned;
      }
      return "<code>" + escapeHtml(cleaned) + "</code>";
    });
    out = out.replace(/\x60(\/[A-Za-z0-9_\-\/]+\.md)\x60/g, '<a href="$1"><code>$1</code></a>');
    const rejectedFnSet = new Set(
      Array.isArray(rejectedSourceIds)
        ? rejectedSourceIds.map(function (r) {
            return String(r || "").trim();
          })
        : []
    );
    const stage2Lookup =
      stage2UrlMode && Array.isArray(sources) && sources.length > 0
        ? buildStage2SourceLookup(sources)
        : null;
    const okfLookup =
      !stage2Lookup && Array.isArray(sources) && sources.length > 0
        ? buildStage2SourceLookup(sources)
        : null;
    out = out.replace(/\[\^([^\]]+)\]/g, function (_, id) {
      const cleanId = String(id || "").trim();
      if (stage2Lookup) {
        return formatStage2FootnoteTagHtml(cleanId, stage2Lookup, rejectedFnSet);
      }
      const safeId = escapeHtml(cleanId);
      const isRej = rejectedFnSet.has(cleanId);
      if (!isRej && okfLookup && okfLookup.has(cleanId)) {
        const okfEntry = okfLookup.get(cleanId);
        const rawTitle = String((okfEntry.src && okfEntry.src.title) || cleanId)
          .replace(/\|/g, "·")
          .trim();
        const okfTip = escapeHtml("[" + okfEntry.num + "] " + rawTitle + " (" + cleanId + ")");
        return (
          '<sup class="fn-ref okf-num-cite"><a href="#okf-src-' +
          safeId +
          '" data-fn="' +
          safeId +
          '" title="' +
          okfTip +
          '">' +
          okfEntry.num +
          "</a></sup>"
        );
      }
      return (
        '<sup class="fn-ref' +
        (isRej ? " fn-rejected" : "") +
        '"><a href="#okf-src-' +
        safeId +
        '" data-fn="' +
        safeId +
        '">[' +
        safeId +
        "]</a></sup>"
      );
    });
    return out;
  }

  function renderInlineMarkdown(rawText, sources, rejectedSourceIds, stage2UrlMode) {
    const stash = [];
    function putStash(htmlFrag) {
      const idx = stash.length;
      stash.push(htmlFrag);
      return "\x00ISTASH_" + idx + "\x00";
    }
    let s = replaceInlineLatexSpans(String(rawText == null ? "" : rawText), function (_m, inner) {
      return escapeHtml(inner);
    });
    if (stage2UrlMode && Array.isArray(sources) && sources.length > 0) {
      const rejSet = new Set(
        Array.isArray(rejectedSourceIds)
          ? rejectedSourceIds.map(function (r) {
              return String(r || "").trim();
            })
          : []
      );
      const s2Lookup = buildStage2SourceLookup(sources);
      s = s.replace(/\[\^([A-Za-z0-9_\-]+)\]/g, function (_m, id) {
        const html = formatStage2FootnoteTagHtml(String(id || "").trim(), s2Lookup, rejSet);
        return html ? putStash(html) : "";
      });
    }
    s = s.replace(/\x60([^\x60\r\n]+)\x60/g, function (_m, code) {
      return putStash("<code>" + escapeHtml(code) + "</code>");
    });
    s = escapeHtml(s);
    s = s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, function (_m, lbl, rawHref) {
      const cleanHref = rawHref.replace(/&amp;/g, "&").replace(/&#39;/g, "'").replace(/&quot;/g, '"');
      const isExt = /^https?:\/\//i.test(cleanHref);
      const safeHref = /^(?:https?:\/\/|mailto:|\/|\.\/|\.\.\/|#|[A-Za-z0-9_\-\/]+\.md)/i.test(cleanHref)
        ? escapeHtml(cleanHref)
        : "#";
      const extAttrs = isExt ? ' target="_blank" rel="noopener noreferrer"' : "";
      return putStash("<a" + extAttrs + ' href="' + safeHref + '">' + lbl + "</a>");
    });
    s = s
      .replace(/\*\*\*([^*\r\n]+?)\*\*\*/g, "<strong><em>$1</em></strong>")
      .replace(/\*\*([^*\r\n]+?)\*\*/g, "<strong>$1</strong>")
      .replace(/(^|[\s(])__([^_\r\n]+?)__(?=$|[\s).,;:!?])/g, "$1<strong>$2</strong>")
      .replace(/(^|[^*])\*([^\s*][^*\r\n]*?)\*(?!\*)/g, "$1<em>$2</em>")
      .replace(/(^|[\s(])_([^\s_][^_\r\n]*?)_(?=$|[\s).,;:!?])/g, "$1<em>$2</em>")
      .replace(/~~([^~\r\n]+?)~~/g, "<del>$1</del>");
    for (let pass = 0; pass < 3; pass++) {
      if (s.indexOf("\x00ISTASH_") === -1) break;
      s = s.replace(/\x00ISTASH_(\d+)\x00/g, function (_m, n) {
        return stash[Number(n)] || "";
      });
    }
    return s;
  }

  function parseBuiltInMarkdown(rawMd) {
    const stash = [];
    function putStash(htmlFrag) {
      const idx = stash.length;
      stash.push(htmlFrag);
      return "\x00STASH_" + idx + "\x00";
    }
    let text = String(rawMd || "").replace(/\r\n/g, "\n");
    // Preserve trusted inline HTML emitted by formatInlineLatexAndFootnotes before escaping
    text = text.replace(
      /<sup class="fn-ref[^"]*"><a [^>]+>[^<]+<\/a><\/sup>|<(?:sub|sup|code)>[^<]*<\/(?:sub|sup|code)>|<a href="[^"]+"><code>[^<]+<\/code><\/a>/g,
      function (m) {
        return putStash(m);
      }
    );
    const fenceStash = [];
    text = text.replace(/^\x60\x60\x60([^\n]*)\n([\s\S]*?)^\x60\x60\x60\s*$/gm, function (_m, infoStr, codeBody) {
      const idx = fenceStash.length;
      const lang = String(infoStr || "").trim().toLowerCase().split(/\s+/)[0] || "";
      let diagHtml = "";
      if (lang === "mermaid") {
        const parsedMmd = parseMermaidFlowchart(codeBody);
        if (parsedMmd) {
          diagHtml = renderFlowDiagramHtml(parsedMmd, null, null, false, codeBody);
        }
      } else if (!lang || lang === "text" || lang === "plaintext" || lang === "ascii" || lang === "diagram") {
        const parsedAscii = parseAsciiBoxDiagram(codeBody);
        if (parsedAscii) {
          diagHtml = renderFlowDiagramHtml(parsedAscii, null, null, false, codeBody);
        }
      }
      fenceStash.push(
        diagHtml || "<pre><code>" + escapeHtml(codeBody.replace(/\n$/, "")) + "</code></pre>"
      );
      return "\x00FENCE_" + idx + "\x00";
    });
    function formatInline(s) {
      let line = String(s || "");
      line = line.replace(/\x60([^\x60\n]+)\x60/g, function (_m, code) {
        return putStash("<code>" + escapeHtml(code) + "</code>");
      });
      line = line
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
      line = line.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, function (_m, lbl, rawHref) {
        const cleanHref = rawHref.replace(/&amp;/g, "&").replace(/&quot;/g, '"');
        const isExt = /^https?:\/\//i.test(cleanHref);
        const safeHref = /^(?:https?:\/\/|mailto:|\/|\.\/|\.\.\/|#|[A-Za-z0-9_\-\/]+\.md)/i.test(cleanHref)
          ? escapeHtml(cleanHref)
          : "#";
        const extAttrs = isExt ? ' target="_blank" rel="noopener noreferrer"' : "";
        const unescapedLbl = lbl
          .replace(/&quot;/g, '"')
          .replace(/&lt;/g, "<")
          .replace(/&gt;/g, ">")
          .replace(/&amp;/g, "&");
        return putStash("<a" + extAttrs + ' href="' + safeHref + '">' + formatInline(unescapedLbl) + "</a>");
      });
      line = line
        .replace(/\*\*\*([^*\n]+?)\*\*\*/g, "<strong><em>$1</em></strong>")
        .replace(/\*\*([^*\n]+?)\*\*/g, "<strong>$1</strong>")
        .replace(/(^|[\s(])__([^_\n]+?)__(?=$|[\s).,;:!?])/g, "$1<strong>$2</strong>")
        .replace(/(^|[^*])\*([^\s*][^*\n]*?)\*(?!\*)/g, "$1<em>$2</em>")
        .replace(/(^|[\s(])_([^\s_][^_\n]*?)_(?=$|[\s).,;:!?])/g, "$1<em>$2</em>")
        .replace(/~~([^~\n]+?)~~/g, "<del>$1</del>");
      for (let pass = 0; pass < 3; pass++) {
        if (line.indexOf("\x00STASH_") === -1) break;
        line = line.replace(/\x00STASH_(\d+)\x00/g, function (_m, n) {
          return stash[Number(n)] || "";
        });
      }
      return line;
    }
    const lines = text.split("\n");
    const out = [];
    let i = 0;
    while (i < lines.length) {
      const rawLine = lines[i];
      const trimmed = rawLine.trim();
      if (!trimmed) {
        i++;
        continue;
      }
      const fenceM = trimmed.match(/^\x00FENCE_(\d+)\x00$/);
      if (fenceM) {
        out.push(fenceStash[Number(fenceM[1])] || "");
        i++;
        continue;
      }
      if (/^(?:---+|\*\*\*+|___+)$/.test(trimmed)) {
        out.push("<hr>");
        i++;
        continue;
      }
      const hM = trimmed.match(/^(#{1,6})\s+(.+?)\s*#*\s*$/);
      if (hM) {
        const lvl = hM[1].length;
        out.push("<h" + lvl + ">" + formatInline(hM[2]) + "</h" + lvl + ">");
        i++;
        continue;
      }
      if (
        trimmed.indexOf("|") !== -1 &&
        i + 1 < lines.length &&
        /^\s*\|?\s*:?-{2,}:?(?:\s*\|\s*:?-{2,}:?)+\s*\|?\s*$/.test(lines[i + 1])
      ) {
        const splitCells = function (rowStr) {
          return rowStr
            .trim()
            .replace(/^\|/, "")
            .replace(/\|$/, "")
            .split("|")
            .map(function (c) {
              return c.trim();
            });
        };
        const headers = splitCells(rawLine);
        i += 2;
        let tbl =
          "<table><thead><tr>" +
          headers
            .map(function (h) {
              return "<th>" + formatInline(h) + "</th>";
            })
            .join("") +
          "</tr></thead><tbody>";
        while (i < lines.length && lines[i].trim() && lines[i].indexOf("|") !== -1) {
          const cells = splitCells(lines[i]);
          tbl +=
            "<tr>" +
            headers
              .map(function (_h, cIdx) {
                return "<td>" + formatInline(cells[cIdx] || "") + "</td>";
              })
              .join("") +
            "</tr>";
          i++;
        }
        tbl += "</tbody></table>";
        out.push(tbl);
        continue;
      }
      if (/^>\s?/.test(trimmed)) {
        const qLines = [];
        while (i < lines.length && /^\s*>\s?/.test(lines[i])) {
          qLines.push(lines[i].replace(/^\s*>\s?/, ""));
          i++;
        }
        out.push("<blockquote>" + parseBuiltInMarkdown(qLines.join("\n")) + "</blockquote>");
        continue;
      }
      const listM = rawLine.match(/^(\s*)([-*+]|\d+[.)])\s+(.*)$/);
      if (listM) {
        const renderListBlock = function (baseIndent) {
          const firstM = lines[i].match(/^(\s*)([-*+]|\d+[.)])\s+(.*)$/);
          const isOrd = /^\d/.test(firstM[2]);
          const tag = isOrd ? "ol" : "ul";
          let listHtml = "<" + tag + ">";
          while (i < lines.length) {
            if (!lines[i].trim()) {
              if (i + 1 < lines.length && /^(\s*)([-*+]|\d+[.)])\s+/.test(lines[i + 1])) {
                i++;
                continue;
              }
              break;
            }
            const m = lines[i].match(/^(\s*)([-*+]|\d+[.)])\s+(.*)$/);
            if (!m) break;
            const ind = m[1].length;
            if (ind < baseIndent) break;
            if (ind > baseIndent) {
              listHtml = listHtml.replace(/<\/li>$/, "") + renderListBlock(ind) + "</li>";
              continue;
            }
            let itemBody = m[3];
            const taskM = itemBody.match(/^\[([ xX])\]\s+(.*)$/);
            let prefix = "";
            if (taskM) {
              prefix =
                '<input type="checkbox" disabled' +
                (taskM[1].toLowerCase() === "x" ? " checked" : "") +
                "> ";
              itemBody = taskM[2];
            }
            i++;
            while (
              i < lines.length &&
              lines[i].trim() &&
              !/^\s*([-*+]|\d+[.)])\s+/.test(lines[i]) &&
              !/^\s*(?:#{1,6}\s+|---+|\*\*\*+|>|\x60\x60\x60|\x00FENCE_)/.test(lines[i])
            ) {
              itemBody += " " + lines[i].trim();
              i++;
            }
            let subHtml = "";
            if (i < lines.length) {
              const nextM = lines[i].match(/^(\s*)([-*+]|\d+[.)])\s+/);
              if (nextM && nextM[1].length > baseIndent) {
                subHtml = renderListBlock(nextM[1].length);
              }
            }
            listHtml += "<li>" + prefix + formatInline(itemBody) + subHtml + "</li>";
          }
          listHtml += "</" + tag + ">";
          return listHtml;
        };
        out.push(renderListBlock(listM[1].length));
        continue;
      }
      const pLines = [];
      while (
        i < lines.length &&
        lines[i].trim() &&
        !/^\s*(?:#{1,6}\s+|---+|\*\*\*+|___+|>\s?|[-*+]\s+|\d+[.)]\s+|\x00FENCE_)/.test(lines[i]) &&
        !(
          lines[i].indexOf("|") !== -1 &&
          i + 1 < lines.length &&
          /^\s*\|?\s*:?-{2,}:?(?:\s*\|\s*:?-{2,}:?)+\s*\|?\s*$/.test(lines[i + 1])
        )
      ) {
        pLines.push(lines[i].trim());
        i++;
      }
      if (pLines.length > 0) {
        out.push("<p>" + formatInline(pLines.join(" ")) + "</p>");
      } else {
        i++;
      }
    }
    return out.join("\n");
  }

  function splitFlowNodeLines(rawLines, keepAllBullets) {
    const headers = [];
    const bullets = [];
    for (let i = 0; i < rawLines.length; i++) {
      const raw = String(rawLines[i] || "").replace(/\s+/g, " ").trim();
      if (!raw) continue;
      const bMatch = raw.match(/^(?:[-*•])\s+(.+)$/);
      if (bMatch) {
        bullets.push(bMatch[1].trim());
      } else if (bullets.length > 0) {
        const prev = bullets[bullets.length - 1];
        bullets[bullets.length - 1] = prev.endsWith("-")
          ? prev.slice(0, -1) + raw
          : prev + " " + raw;
      } else {
        headers.push(raw);
      }
    }
    const title = headers[0] || (keepAllBullets ? "" : bullets.shift()) || "";
    const subtitle = headers.slice(1).join(" · ").replace(/\s*\|\s*/g, " · ");
    return { title: title, subtitle: subtitle, bullets: bullets };
  }

  function parseMermaidNodeExpr(expr, currentGroup) {
    const trimmed = String(expr || "").trim();
    if (!trimmed) return null;
    const m = trimmed.match(
      /^([\p{L}\p{N}_-]+)\s*(?:(\(\[|\[\[|\(\(|\{\{|\[|\(|\{)([\s\S]*?)(\]\)|\]\]|\)\)|\}\}|\]|\)|\}))?$/u
    );
    if (!m) return null;
    const id = m[1];
    const openBr = m[2] || "";
    let rawInner = m[3] !== undefined ? String(m[3]).trim() : "";
    if (
      (rawInner.startsWith('"') && rawInner.endsWith('"')) ||
      (rawInner.startsWith("'") && rawInner.endsWith("'"))
    ) {
      rawInner = rawInner.slice(1, -1);
    }
    rawInner = rawInner.replace(/<br\s*\/?>/gi, "\n").replace(/\\n/g, "\n");
    let shape = "rect";
    if (openBr === "{" || openBr === "{{") shape = "diamond";
    else if (openBr === "([" || openBr === "((") shape = "stadium";
    else if (openBr === "(") shape = "round";
    if (!openBr) {
      return { id: id, hasExplicitLabel: false, title: id, subtitle: "", bullets: [], group: currentGroup || "", shape: shape };
    }
    const parts = splitFlowNodeLines(rawInner.split(/\r?\n/));
    return {
      id: id,
      hasExplicitLabel: true,
      title: parts.title || id,
      subtitle: parts.subtitle,
      bullets: parts.bullets,
      group: currentGroup || "",
      shape: shape,
    };
  }

  function normalizeMermaidInlineEdgeLabels(stmt) {
    let out = "";
    let i = 0;
    let quoteCh = "";
    let bracketDepth = 0;
    while (i < stmt.length) {
      const ch = stmt[i];
      if (quoteCh) {
        out += ch;
        if (ch === quoteCh && stmt[i - 1] !== "\\") quoteCh = "";
        i++;
        continue;
      }
      if (ch === '"' || ch === "'") {
        quoteCh = ch;
        out += ch;
        i++;
        continue;
      }
      if (ch === "[" || ch === "(" || ch === "{") {
        bracketDepth++;
        out += ch;
        i++;
        continue;
      }
      if (ch === "]" || ch === ")" || ch === "}") {
        if (bracketDepth > 0) bracketDepth--;
        out += ch;
        i++;
        continue;
      }
      if (bracketDepth === 0) {
        const rest = stmt.slice(i);
        const biInline = rest.match(/^<--(?:\s*("[^"|\n]+")\s*|\s+([^|\-\n]+?)\s+)-->/);
        if (biInline) {
          out += "<-->|" + (biInline[1] || biInline[2]).trim() + "|";
          i += biInline[0].length;
          continue;
        }
        const dirInline = rest.match(/^--(?:\s*("[^"|\n]+")\s*|\s+([^|\-\n]+?)\s+)-->/);
        if (dirInline) {
          out += "-->|" + (dirInline[1] || dirInline[2]).trim() + "|";
          i += dirInline[0].length;
          continue;
        }
        const dotInline = rest.match(/^-\.(?:\s*("[^"|\n]+")\s*|\s+([^|\n]+?)\s+)\.->/);
        if (dotInline) {
          out += "-.->|" + (dotInline[1] || dotInline[2]).trim() + "|";
          i += dotInline[0].length;
          continue;
        }
        const thickInline = rest.match(/^==(?:\s*("[^"|\n]+")\s*|\s+([^|=\n]+?)\s+)==>/);
        if (thickInline) {
          out += "==>|" + (thickInline[1] || thickInline[2]).trim() + "|";
          i += thickInline[0].length;
          continue;
        }
      }
      out += ch;
      i++;
    }
    return out;
  }

  function splitMermaidStatements(src) {
    const stmts = [];
    let cur = "";
    let quoteCh = "";
    let bracketDepth = 0;
    const cleanSrc = String(src || "").replace(/\r\n/g, "\n");
    for (let i = 0; i < cleanSrc.length; i++) {
      const ch = cleanSrc[i];
      if (quoteCh) {
        cur += ch;
        if (ch === quoteCh && cleanSrc[i - 1] !== "\\") quoteCh = "";
        continue;
      }
      if (ch === '"' || ch === "'") {
        quoteCh = ch;
        cur += ch;
        continue;
      }
      if (ch === "[" || ch === "(" || ch === "{") {
        bracketDepth++;
        cur += ch;
        continue;
      }
      if (ch === "]" || ch === ")" || ch === "}") {
        if (bracketDepth > 0) bracketDepth--;
        cur += ch;
        continue;
      }
      if (bracketDepth === 0 && (ch === "\n" || ch === ";")) {
        if (cur.trim()) stmts.push(cur.trim());
        cur = "";
        continue;
      }
      cur += ch;
    }
    if (cur.trim()) stmts.push(cur.trim());
    return stmts;
  }

  function tokenizeMermaidChain(stmt) {
    const normalized = normalizeMermaidInlineEdgeLabels(stmt);
    const parts = [];
    let cur = "";
    let quoteCh = "";
    let bracketDepth = 0;
    let i = 0;
    while (i < normalized.length) {
      const ch = normalized[i];
      if (quoteCh) {
        cur += ch;
        if (ch === quoteCh && normalized[i - 1] !== "\\") quoteCh = "";
        i++;
        continue;
      }
      if (ch === '"' || ch === "'") {
        quoteCh = ch;
        cur += ch;
        i++;
        continue;
      }
      if (ch === "[" || ch === "(" || ch === "{") {
        bracketDepth++;
        cur += ch;
        i++;
        continue;
      }
      if (ch === "]" || ch === ")" || ch === "}") {
        if (bracketDepth > 0) bracketDepth--;
        cur += ch;
        i++;
        continue;
      }
      if (bracketDepth === 0) {
        const rest = normalized.slice(i);
        const arrowMatch = rest.match(
          /^(<--+>|<==+>|<\.-\.->|<-+\.->|--+>|==+>|-\.+->|--+[ox]|---)(?:\s*\|([^|]*)\|)?/
        );
        if (arrowMatch) {
          parts.push({ type: "nodes", text: cur.trim() });
          cur = "";
          const op = arrowMatch[1];
          let lbl = (arrowMatch[2] || "").trim();
          if ((lbl.startsWith('"') && lbl.endsWith('"')) || (lbl.startsWith("'") && lbl.endsWith("'"))) {
            lbl = lbl.slice(1, -1).trim();
          }
          parts.push({
            type: "arrow",
            bidirectional: op.startsWith("<") && op.endsWith(">"),
            dashed: op.indexOf(".") !== -1,
            label: lbl.replace(/<br\s*\/?>/gi, " ").replace(/\\n/g, " "),
          });
          i += arrowMatch[0].length;
          continue;
        }
      }
      cur += ch;
      i++;
    }
    if (cur.trim()) parts.push({ type: "nodes", text: cur.trim() });
    return parts;
  }

  function splitAmpersandNodes(groupText) {
    const out = [];
    let cur = "";
    let quoteCh = "";
    let bracketDepth = 0;
    for (let i = 0; i < groupText.length; i++) {
      const ch = groupText[i];
      if (quoteCh) {
        cur += ch;
        if (ch === quoteCh && groupText[i - 1] !== "\\") quoteCh = "";
        continue;
      }
      if (ch === '"' || ch === "'") {
        quoteCh = ch;
        cur += ch;
        continue;
      }
      if (ch === "[" || ch === "(" || ch === "{") {
        bracketDepth++;
        cur += ch;
        continue;
      }
      if (ch === "]" || ch === ")" || ch === "}") {
        if (bracketDepth > 0) bracketDepth--;
        cur += ch;
        continue;
      }
      if (bracketDepth === 0 && ch === "&") {
        if (cur.trim()) out.push(cur.trim());
        cur = "";
        continue;
      }
      cur += ch;
    }
    if (cur.trim()) out.push(cur.trim());
    return out;
  }

  function parseMermaidFlowchart(rawCode) {
    const cleaned = String(rawCode || "")
      .replace(/^\s*---[\s\S]*?---\s*\n/, "")
      .replace(/^\s*%%.*$/gm, "")
      .trim();
    const headerMatch = cleaned.match(/^\s*(?:flowchart|graph)(?:[ \t]+(TD|TB|BT|LR|RL))?\s*(?:;|\r?\n|$)/i);
    if (!headerMatch) return null;
    let direction = String(headerMatch[1] || "TD").toUpperCase();
    if (direction === "TB" || direction === "BT") direction = "TD";
    const body = cleaned.slice(headerMatch[0].length);
    const statements = splitMermaidStatements(body);
    const nodeMap = new Map();
    const nodeOrder = [];
    const edges = [];
    const subgraphStack = [];
    const subgraphIds = new Set();

    function upsertNode(parsed) {
      if (!parsed || !parsed.id || subgraphIds.has(parsed.id)) return null;
      const existing = nodeMap.get(parsed.id);
      if (!existing) {
        const entry = {
          id: parsed.id,
          title: parsed.title || parsed.id,
          subtitle: parsed.subtitle || "",
          bullets: parsed.bullets || [],
          group: parsed.group || "",
          shape: parsed.shape || "rect",
          hasExplicitLabel: Boolean(parsed.hasExplicitLabel),
        };
        nodeMap.set(parsed.id, entry);
        nodeOrder.push(entry);
        return entry;
      }
      if (parsed.hasExplicitLabel && (!existing.hasExplicitLabel || parsed.bullets.length > existing.bullets.length)) {
        existing.title = parsed.title || existing.title;
        existing.subtitle = parsed.subtitle || existing.subtitle;
        existing.bullets = parsed.bullets.length > 0 ? parsed.bullets : existing.bullets;
        existing.shape = parsed.shape || existing.shape;
        existing.hasExplicitLabel = true;
      }
      if (!existing.group && parsed.group) {
        existing.group = parsed.group;
      }
      return existing;
    }

    for (let sIdx = 0; sIdx < statements.length; sIdx++) {
      const stmt = statements[sIdx].trim();
      if (!stmt || /^%%/.test(stmt)) continue;
      if (/^(?:classDef|class|style|linkStyle|click)\b/i.test(stmt)) continue;
      const dirOverride = stmt.match(/^direction\s+(TD|TB|BT|LR|RL)\b/i);
      if (dirOverride && subgraphStack.length === 0) {
        const d = dirOverride[1].toUpperCase();
        direction = d === "LR" || d === "RL" ? d : "TD";
        continue;
      }
      const subMatch = stmt.match(/^subgraph\s+(.+)$/i);
      if (subMatch) {
        const rawSub = subMatch[1].trim();
        const idBracket = rawSub.match(/^([\p{L}\p{N}_-]+)\s*\[\s*["']?([^"'\]]+)["']?\s*\]$/u);
        if (idBracket) {
          subgraphIds.add(idBracket[1]);
          subgraphStack.push(idBracket[2].trim());
        } else {
          const cleanSub = rawSub.replace(/^["']|["']$/g, "").trim();
          subgraphStack.push(cleanSub);
        }
        continue;
      }
      if (/^end$/i.test(stmt)) {
        if (subgraphStack.length > 0) subgraphStack.pop();
        continue;
      }

      const activeGroup = subgraphStack.length > 0 ? subgraphStack[subgraphStack.length - 1] : "";
      const chain = tokenizeMermaidChain(stmt);
      if (chain.length === 1 && chain[0].type === "nodes") {
        const singleNodes = splitAmpersandNodes(chain[0].text);
        for (let nIdx = 0; nIdx < singleNodes.length; nIdx++) {
          upsertNode(parseMermaidNodeExpr(singleNodes[nIdx], activeGroup));
        }
        continue;
      }
      for (let cIdx = 0; cIdx + 2 < chain.length; cIdx += 2) {
        const leftPart = chain[cIdx];
        const arrowPart = chain[cIdx + 1];
        const rightPart = chain[cIdx + 2];
        if (leftPart.type !== "nodes" || arrowPart.type !== "arrow" || rightPart.type !== "nodes") continue;
        const leftExprs = splitAmpersandNodes(leftPart.text);
        const rightExprs = splitAmpersandNodes(rightPart.text);
        const leftNodes = leftExprs.map(function (e) { return upsertNode(parseMermaidNodeExpr(e, activeGroup)); }).filter(Boolean);
        const rightNodes = rightExprs.map(function (e) { return upsertNode(parseMermaidNodeExpr(e, activeGroup)); }).filter(Boolean);
        for (let li = 0; li < leftNodes.length; li++) {
          for (let ri = 0; ri < rightNodes.length; ri++) {
            edges.push({
              from: leftNodes[li].id,
              to: rightNodes[ri].id,
              label: arrowPart.label || "",
              bidirectional: Boolean(arrowPart.bidirectional),
              dashed: Boolean(arrowPart.dashed),
            });
          }
        }
      }
    }

    if (nodeOrder.length === 0) return null;
    return {
      direction: direction,
      nodes: nodeOrder,
      edges: edges,
    };
  }

  function expandMonospaceGridLine(line) {
    let out = "";
    const str = String(line || "");
    for (let i = 0; i < str.length; i++) {
      const ch = str[i];
      out += ch;
      if (
        /[\u1100-\u115F\u2E80-\u303E\u3041-\u33FF\u3400-\u4DBF\u4E00-\u9FFF\uA960-\uA97C\uAC00-\uD7FF\uF900-\uFAFF\uFE10-\uFE6F\uFF01-\uFF60\uFFE0-\uFFE6]/.test(
          ch
        )
      ) {
        out += "\x00";
      }
    }
    return out;
  }

  function reflowCollapsedAsciiBoxLines(srcLines) {
    if (!Array.isArray(srcLines) || srcLines.length < 3) return null;
    const norm = srcLines.map(function (line) {
      return String(line || "")
        .replace(/[┌┐└┘├┤┬┴┼╭╮╯╰╔╗╚╝╠╣╦╩╬]/g, "+")
        .replace(/[─━═╌╍┄┅┈┉]/g, "-")
        .replace(/[│┃║╎╏┆┇┊┋]/g, "|")
        .replace(/[▼▾⬇↓]/g, "v")
        .replace(/[▲▴⬆↑]/g, "^")
        .replace(/[◄◂⬅←]/g, "<")
        .replace(/[►▸➡→]/g, ">");
    });
    const isPipeContent = function (idx) {
      if (idx < 0 || idx >= norm.length) return false;
      const t = norm[idx].trim();
      if (t.length < 3 || t[0] !== "|" || t[t.length - 1] !== "|") return false;
      return /[\p{L}\p{N}]/u.test(srcLines[idx]) || (t.match(/\|/g) || []).length >= 4;
    };
    const isBoxBorder = norm.map(function (line, idx) {
      const t = line.trim();
      if (!t || !/^[+\-\s]+$/.test(t) || !/\+[+\-]{7,}\+/.test(t)) return false;
      return isPipeContent(idx - 1) || isPipeContent(idx + 1);
    });

    const out = norm.slice();
    const rawOut = srcLines.map(function (l) { return String(l || ""); });
    let changed = false;

    let r = 0;
    while (r < norm.length) {
      if (!isBoxBorder[r]) {
        r++;
        continue;
      }
      let gEnd = r;
      while (gEnd + 1 < norm.length && (isBoxBorder[gEnd + 1] || isPipeContent(gEnd + 1))) {
        gEnd++;
      }
      if (gEnd <= r || !isBoxBorder[gEnd]) {
        r = gEnd + 1;
        continue;
      }
      const spans = [];
      const spanRe = /\+[+\-]{7,}\+/g;
      let sm;
      while ((sm = spanRe.exec(norm[r])) !== null) {
        spans.push({ c1: sm.index, w: sm[0].length - 1 });
      }
      const K = spans.length;
      if (K === 1) {
        let innerW = spans[0].w - 1;
        for (let rr = r; rr <= gEnd; rr++) {
          if (!isBoxBorder[rr] && isPipeContent(rr)) {
            const txt = rawOut[rr].trim().slice(1, -1).trim();
            if (txt.length + 2 > innerW) innerW = txt.length + 2;
          }
        }
        const c1 = spans[0].c1;
        for (let rr = r; rr <= gEnd; rr++) {
          if (isBoxBorder[rr]) {
            const chars = ("+" + "-".repeat(innerW) + "+").split("");
            for (let cc = c1 + 1; cc < Math.min(norm[rr].length - 1, c1 + innerW + 1); cc++) {
              if (norm[rr][cc] === "+") chars[cc - c1] = "+";
            }
            const nextLine = " ".repeat(c1) + chars.join("");
            if (nextLine !== rawOut[rr]) changed = true;
            rawOut[rr] = nextLine;
            out[rr] = nextLine;
          } else if (isPipeContent(rr)) {
            const txt = rawOut[rr].trim().slice(1, -1).trim();
            const nextLine = " ".repeat(c1) + "|" + (" " + txt).padEnd(innerW, " ") + "|";
            if (nextLine !== rawOut[rr]) changed = true;
            rawOut[rr] = nextLine;
            out[rr] = nextLine;
          }
        }
      } else if (K >= 2) {
        const boxW = spans.map(function (s) { return s.w - 1; });
        const gutW = [];
        for (let m = 0; m < K - 1; m++) {
          gutW.push(Math.max(1, spans[m + 1].c1 - (spans[m].c1 + spans[m].w) - 1));
        }
        for (let rr = r; rr <= gEnd; rr++) {
          if (!isBoxBorder[rr] && isPipeContent(rr)) {
            const toks = rawOut[rr].trim().split("|").slice(1, -1);
            if (toks.length === 2 * K - 1) {
              for (let m = 0; m < K; m++) {
                const bt = toks[2 * m].trim();
                if (bt.length + 2 > boxW[m]) boxW[m] = bt.length + 2;
              }
              for (let m = 0; m < K - 1; m++) {
                const gt = norm[rr].trim().split("|").slice(1, -1)[2 * m + 1].trim();
                if (gt.length > gutW[m]) gutW[m] = gt.length;
              }
            }
          }
        }
        const padLead = " ".repeat(spans[0].c1);
        for (let rr = r; rr <= gEnd; rr++) {
          if (isBoxBorder[rr]) {
            let line = padLead;
            for (let m = 0; m < K; m++) {
              line += "+" + "-".repeat(boxW[m]) + "+";
              if (m < K - 1) line += " ".repeat(gutW[m]);
            }
            if (line !== rawOut[rr]) changed = true;
            rawOut[rr] = line;
            out[rr] = line;
          } else if (isPipeContent(rr)) {
            const rawToks = rawOut[rr].trim().split("|").slice(1, -1);
            if (rawToks.length === 2 * K - 1) {
              let line = padLead;
              for (let m = 0; m < K; m++) {
                line += "|" + (" " + rawToks[2 * m].trim()).padEnd(boxW[m], " ") + "|";
                if (m < K - 1) {
                  const gt = rawToks[2 * m + 1].trim();
                  line += gt.padEnd(gutW[m], " ");
                }
              }
              if (line !== rawOut[rr]) changed = true;
              rawOut[rr] = line;
              out[rr] = line;
            }
          }
        }
      }
      r = gEnd + 1;
    }

    // Re-expand collapsed vertical wire rows (e.g. "          | |" / "          v v") beneath a T-split bar
    for (let i = 0; i < out.length; i++) {
      if (isBoxBorder[i] || isPipeContent(i)) continue;
      const t = out[i].trim();
      if (!/^[|vV^](?:\s+[|vV^])+$/.test(t)) continue;
      const wireToks = t.split(/\s+/);
      let splitCols = null;
      for (let up = i - 1; up >= Math.max(0, i - 4); up--) {
        if (isBoxBorder[up] || isPipeContent(up)) break;
        if (/\+[+\-]{4,}\+/.test(out[up])) {
          const cols = [];
          for (let c = 0; c < out[up].length; c++) {
            if (out[up][c] === "+") cols.push(c);
          }
          if (cols.length >= 2) {
            splitCols = cols;
            break;
          }
        }
      }
      if (!splitCols) continue;
      const targetCols =
        wireToks.length === 2
          ? [splitCols[0], splitCols[splitCols.length - 1]]
          : wireToks.length === splitCols.length
            ? splitCols
            : null;
      if (!targetCols) continue;
      const width = targetCols[targetCols.length - 1] + 1;
      if (out[i].trimEnd().length < width - 1) {
        const arr = new Array(width).fill(" ");
        for (let wi = 0; wi < wireToks.length; wi++) {
          arr[targetCols[wi]] = wireToks[wi];
        }
        const rebuilt = arr.join("");
        rawOut[i] = rebuilt;
        out[i] = rebuilt;
        changed = true;
      }
    }

    return changed ? rawOut : null;
  }

  function parseAsciiBoxDiagram(rawCode) {
    const srcLines = String(rawCode || "").replace(/\r\n/g, "\n").split("\n");
    if (srcLines.length < 3) return null;
    const direct = parseAsciiBoxDiagramLines(srcLines);
    if (direct) return direct;
    const reflowed = reflowCollapsedAsciiBoxLines(srcLines);
    return reflowed ? parseAsciiBoxDiagramLines(reflowed) : null;
  }

  function parseAsciiBoxDiagramLines(srcLines) {
    const rawLines = srcLines.map(expandMonospaceGridLine);
    let maxCols = 0;
    for (let r = 0; r < rawLines.length; r++) {
      if (rawLines[r].length > maxCols) maxCols = rawLines[r].length;
    }
    if (maxCols < 12 || maxCols > 260) return null;

    const normLines = rawLines.map(function (line) {
      return line
        .padEnd(maxCols, " ")
        .replace(/[┌┐└┘├┤┬┴┼╭╮╯╰╔╗╚╝╠╣╦╩╬]/g, "+")
        .replace(/[─━═╌╍┄┅┈┉]/g, "-")
        .replace(/[│┃║╎╏┆┇┊┋]/g, "|")
        .replace(/[▼▾⬇↓]/g, "v")
        .replace(/[▲▴⬆↑]/g, "^")
        .replace(/[◄◂⬅←]/g, "<")
        .replace(/[►▸➡→]/g, ">");
    });

    function isHorizBorder(r, c1, c2) {
      if (c2 - c1 < 8) return false;
      const row = normLines[r];
      if (row[c1] !== "+" || row[c2] !== "+") return false;
      for (let c = c1 + 1; c < c2; c++) {
        if (row[c] !== "-" && row[c] !== "+") return false;
      }
      return true;
    }

    const compartments = [];
    for (let r1 = 0; r1 < normLines.length - 2; r1++) {
      const row1 = normLines[r1];
      if (row1.indexOf("+") === -1) continue;
      const plusCols = [];
      for (let c = 0; c < maxCols; c++) {
        if (row1[c] === "+") plusCols.push(c);
      }
      for (let pi = 0; pi < plusCols.length; pi++) {
        const c1 = plusCols[pi];
        for (let pj = pi + 1; pj < plusCols.length; pj++) {
          const c2 = plusCols[pj];
          if (!isHorizBorder(r1, c1, c2)) continue;
          let r2 = -1;
          let wallsIntact = true;
          for (let r = r1 + 1; r < normLines.length; r++) {
            const leftCh = normLines[r][c1];
            const rightCh = normLines[r][c2];
            if (r >= r1 + 2 && isHorizBorder(r, c1, c2)) {
              r2 = r;
              break;
            }
            if ((leftCh !== "|" && leftCh !== "+") || (rightCh !== "|" && rightCh !== "+")) {
              wallsIntact = false;
              break;
            }
          }
          if (!wallsIntact || r2 === -1) continue;
          // Reject non-minimal outer frames split completely by an interior vertical wall
          let hasFullInteriorWall = false;
          for (let cm = c1 + 2; cm <= c2 - 2; cm++) {
            let allVert = true;
            for (let r = r1 + 1; r < r2; r++) {
              const ch = normLines[r][cm];
              if (ch !== "|" && ch !== "+") {
                allVert = false;
                break;
              }
            }
            if (allVert && normLines[r1][cm] === "+" && normLines[r2][cm] === "+") {
              hasFullInteriorWall = true;
              break;
            }
          }
          if (hasFullInteriorWall) continue;
          const innerLines = [];
          let hasAlphaNum = false;
          for (let r = r1 + 1; r < r2; r++) {
            const cellSlice = (rawLines[r] || "").padEnd(maxCols, " ").slice(c1 + 1, c2).replace(/\x00/g, "");
            if (/[\p{L}\p{N}]/u.test(cellSlice.trim())) hasAlphaNum = true;
            innerLines.push(cellSlice);
          }
          if (!hasAlphaNum) continue;
          compartments.push({ r1: r1, c1: c1, r2: r2, c2: c2, lines: innerLines });
          break;
        }
      }
    }

    if (compartments.length < 2) return null;
    compartments.sort(function (a, b) {
      return a.r1 - b.r1 || a.c1 - b.c1;
    });

    // Merge vertically stacked compartments sharing identical (c1, c2) across internal +---+ dividers
    const mergedBoxes = [];
    const usedComp = new Set();
    for (let i = 0; i < compartments.length; i++) {
      if (usedComp.has(i)) continue;
      usedComp.add(i);
      const cur = {
        r1: compartments[i].r1,
        c1: compartments[i].c1,
        r2: compartments[i].r2,
        c2: compartments[i].c2,
        sections: [compartments[i].lines],
      };
      let extended = true;
      while (extended) {
        extended = false;
        for (let j = i + 1; j < compartments.length; j++) {
          if (usedComp.has(j)) continue;
          if (
            compartments[j].r1 === cur.r2 &&
            compartments[j].c1 === cur.c1 &&
            compartments[j].c2 === cur.c2
          ) {
            usedComp.add(j);
            cur.r2 = compartments[j].r2;
            cur.sections.push(compartments[j].lines);
            extended = true;
          }
        }
      }
      mergedBoxes.push(cur);
    }

    if (mergedBoxes.length < 2) return null;

    const ownerGrid = Array.from({ length: normLines.length }, function () {
      return new Int16Array(maxCols).fill(-1);
    });
    for (let bi = 0; bi < mergedBoxes.length; bi++) {
      const b = mergedBoxes[bi];
      for (let r = b.r1; r <= b.r2; r++) {
        for (let c = b.c1; c <= b.c2; c++) {
          ownerGrid[r][c] = bi;
        }
      }
    }

    // Require at least one directional arrow character outside the boxes so plain ASCII tables stay <pre>
    let hasExteriorArrow = false;
    for (let r = 0; r < normLines.length && !hasExteriorArrow; r++) {
      for (let c = 0; c < maxCols; c++) {
        if (ownerGrid[r][c] === -1 && /[vV^<>]/.test(normLines[r][c])) {
          hasExteriorArrow = true;
          break;
        }
      }
    }
    if (!hasExteriorArrow) return null;

    const nodes = mergedBoxes.map(function (b, idx) {
      let title = "";
      let subtitle = "";
      let bullets = [];
      if (b.sections.length >= 2) {
        const hdr = splitFlowNodeLines(b.sections[0]);
        title = hdr.title;
        subtitle = hdr.subtitle;
        bullets = hdr.bullets.slice();
        for (let si = 1; si < b.sections.length; si++) {
          const sec = splitFlowNodeLines(b.sections[si], true);
          if (sec.title) bullets.push(sec.title);
          if (sec.subtitle) bullets.push(sec.subtitle);
          bullets = bullets.concat(sec.bullets);
        }
      } else {
        const single = splitFlowNodeLines(b.sections[0]);
        title = single.title;
        subtitle = single.subtitle;
        bullets = single.bullets;
      }
      return {
        id: "box_" + idx,
        title: title || "Box " + (idx + 1),
        subtitle: subtitle,
        bullets: bullets,
        shape: "rect",
      };
    });

    const edges = [];
    const seenEdges = new Set();
    let horizDirectedCount = 0;
    let vertDirectedCount = 0;
    function addEdge(fromIdx, toIdx, label, bidirectional) {
      if (fromIdx === toIdx || fromIdx < 0 || toIdx < 0) return false;
      const key = bidirectional
        ? Math.min(fromIdx, toIdx) + "<->" + Math.max(fromIdx, toIdx)
        : fromIdx + "->" + toIdx;
      if (seenEdges.has(key)) return false;
      seenEdges.add(key);
      edges.push({
        from: "box_" + fromIdx,
        to: "box_" + toIdx,
        label: label || "",
        bidirectional: Boolean(bidirectional),
      });
      return true;
    }

    // 1. Horizontal gutter bridges between side-by-side boxes
    for (let i = 0; i < mergedBoxes.length; i++) {
      for (let j = 0; j < mergedBoxes.length; j++) {
        if (i === j) continue;
        const left = mergedBoxes[i];
        const right = mergedBoxes[j];
        if (left.c2 >= right.c1 || right.c1 - left.c2 > 48) continue;
        const rOverlapStart = Math.max(left.r1, right.r1);
        const rOverlapEnd = Math.min(left.r2, right.r2);
        if (rOverlapEnd - rOverlapStart < 2) continue;
        let blocked = false;
        for (let r = rOverlapStart; r <= rOverlapEnd && !blocked; r++) {
          for (let c = left.c2 + 1; c < right.c1; c++) {
            if (ownerGrid[r][c] !== -1) {
              blocked = true;
              break;
            }
          }
        }
        if (blocked) continue;
        let hasLeftTip = false;
        let hasRightTip = false;
        const labelTokens = [];
        for (let r = rOverlapStart; r <= rOverlapEnd; r++) {
          const normSlice = normLines[r].slice(left.c2 + 1, right.c1).replace(/\x00/g, "").trim();
          const rawSlice = (rawLines[r] || "").padEnd(maxCols, " ").slice(left.c2 + 1, right.c1).replace(/\x00/g, "").trim();
          if (!normSlice) continue;
          if (/^<?[-=]+>?$/.test(normSlice)) {
            if (normSlice.startsWith("<")) hasLeftTip = true;
            if (normSlice.endsWith(">")) hasRightTip = true;
          } else {
            const inlineArrow = normSlice.match(/^(<)?[-=]+\s*(.+?)\s*[-=]+(>)?$/);
            if (inlineArrow && (inlineArrow[1] || inlineArrow[3])) {
              if (inlineArrow[1]) hasLeftTip = true;
              if (inlineArrow[3]) hasRightTip = true;
              const rawClean = rawSlice
                .replace(/^[<>=\-|]+\s*/, "")
                .replace(/\s*[<>=\-|]+$/, "")
                .trim();
              if (rawClean) labelTokens.push(rawClean);
            } else {
              const cleanLbl = rawSlice.replace(/^[<>=\-|]+|(?:--+|==+|[<>|])+$/g, "").trim();
              if (cleanLbl) labelTokens.push(cleanLbl);
            }
          }
        }
        if (hasLeftTip || hasRightTip) {
          let joinedLabel = "";
          for (let ti = 0; ti < labelTokens.length; ti++) {
            const tok = labelTokens[ti];
            if (!joinedLabel) joinedLabel = tok;
            else if (joinedLabel.endsWith("-")) joinedLabel = joinedLabel.slice(0, -1) + tok;
            else joinedLabel += " " + tok;
          }
          if (hasLeftTip && hasRightTip) addEdge(i, j, joinedLabel, true);
          else if (hasRightTip) {
            if (addEdge(i, j, joinedLabel, false)) horizDirectedCount++;
          } else {
            if (addEdge(j, i, joinedLabel, false)) horizDirectedCount++;
          }
        }
      }
    }

    // 2. Connected-component BFS over exterior vertical/orthogonal connector trees (|, +, -, v, ^)
    const visitedConn = Array.from({ length: normLines.length }, function () {
      return new Uint8Array(maxCols);
    });
    const isWireChar = function (ch) {
      return ch === "|" || ch === "+" || ch === "-" || ch === "v" || ch === "V" || ch === "^";
    };
    const dirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];
    for (let r = 0; r < normLines.length; r++) {
      for (let c = 0; c < maxCols; c++) {
        if (ownerGrid[r][c] !== -1 || visitedConn[r][c] || !isWireChar(normLines[r][c])) continue;
        const queue = [[r, c]];
        visitedConn[r][c] = 1;
        const sources = new Set();
        const targets = new Set();
        let head = 0;
        while (head < queue.length) {
          const cell = queue[head++];
          const cr = cell[0];
          const cc = cell[1];
          const ch = normLines[cr][cc];
          if (cr + 1 < normLines.length && ownerGrid[cr + 1][cc] !== -1) {
            const belowBox = ownerGrid[cr + 1][cc];
            if (ch === "v" || ch === "V") targets.add(belowBox);
            else if (ch === "|" || ch === "+") targets.add(belowBox);
          }
          if (cr - 1 >= 0 && ownerGrid[cr - 1][cc] !== -1) {
            const aboveBox = ownerGrid[cr - 1][cc];
            if (ch === "^") targets.add(aboveBox);
            else if (ch === "|" || ch === "+") sources.add(aboveBox);
          }
          for (let di = 0; di < dirs.length; di++) {
            const nr = cr + dirs[di][0];
            const nc = cc + dirs[di][1];
            if (
              nr >= 0 &&
              nr < normLines.length &&
              nc >= 0 &&
              nc < maxCols &&
              ownerGrid[nr][nc] === -1 &&
              !visitedConn[nr][nc] &&
              isWireChar(normLines[nr][nc])
            ) {
              visitedConn[nr][nc] = 1;
              queue.push([nr, nc]);
            }
          }
        }
        sources.forEach(function (sIdx) {
          targets.forEach(function (tIdx) {
            if (sIdx !== tIdx && addEdge(sIdx, tIdx, "", false)) vertDirectedCount++;
          });
        });
      }
    }

    if (edges.length === 0) return null;
    return {
      direction: vertDirectedCount === 0 && horizDirectedCount > 0 ? "LR" : "TD",
      nodes: nodes,
      edges: edges,
    };
  }

  function normalizeClientVerdictTone(rawStatus) {
    const s = String(rawStatus || "")
      .trim()
      .toLowerCase()
      .replace(/^[^a-z0-9]+/i, "")
      .replace(/[\s_]+/g, "-");
    if (!s) return "conditional";
    if (/(?:non-?compliant|not-?compliant|uncompliant|fail|breach|violation|defect|action-required|prohibited|blocked|critical|red|error)/.test(s)) {
      return "fail";
    }
    if (/(?:conditional|partial|mostly|substantial|warn|verify|watch|review|pending|grey|gray|amber|yellow|caveat|attention|minor-gap|gap)/.test(s)) {
      return "conditional";
    }
    if (/(?:^info$|^n\/?a$|not-applicable|deferred|neutral|out-of-scope)/.test(s)) {
      return "info";
    }
    if (/(?:pass|compliant|approved|ok|green|met|satisfied|exempt|clear|valid)/.test(s)) {
      return "pass";
    }
    return "conditional";
  }

  function getClientVerdictDot(tone) {
    if (tone === "pass") return "🟢";
    if (tone === "fail") return "🔴";
    if (tone === "info") return "🔵";
    return "🟡";
  }

  function getClientVerdictStatusText(surface, tone, customLabel) {
    if (customLabel && String(customLabel).trim()) {
      return String(customLabel).trim();
    }
    if (tone === "pass") return tAdjClient(surface, "verdictStatusPass");
    if (tone === "fail") return tAdjClient(surface, "verdictStatusFail");
    if (tone === "info") return tAdjClient(surface, "verdictStatusInfo");
    return tAdjClient(surface, "verdictStatusConditional");
  }

  function renderVerdictScorecardHtml(verdictObj, cardTitle, surface, sources, rejectedSourceIds, stage2UrlMode) {
    if (!verdictObj || typeof verdictObj !== "object" || Array.isArray(verdictObj)) return "";
    const criteria = Array.isArray(verdictObj.criteria) ? verdictObj.criteria : [];
    const headline = String(verdictObj.headline || "").trim();
    const summary = String(verdictObj.summary || "").trim();
    const scopeNote = String(verdictObj.scopeNote || "").trim();
    if (!headline && !summary && criteria.length === 0) return "";

    const overallTone = normalizeClientVerdictTone(verdictObj.status);
    const overallDot = getClientVerdictDot(overallTone);
    const overallBadgeText = getClientVerdictStatusText(surface, overallTone, verdictObj.badgeLabel);
    const eyebrow = String(cardTitle || tAdjClient(surface, "verdictCardTitle") || "").trim();
    const actionPrefix = tAdjClient(surface, "verdictActionPrefix") || "Action:";

    function fmtText(str) {
      return renderInlineMarkdown(
        String(str || ""),
        sources || [],
        rejectedSourceIds || [],
        Boolean(stage2UrlMode)
      );
    }

    let passCount = 0;
    let condCount = 0;
    let failCount = 0;
    let infoCount = 0;
    criteria.forEach(function (c) {
      if (!c || typeof c !== "object") return;
      const t = normalizeClientVerdictTone(c.status);
      if (t === "pass") passCount++;
      else if (t === "fail") failCount++;
      else if (t === "info") infoCount++;
      else condCount++;
    });

    let countChipsHtml = "";
    if (criteria.length > 0) {
      const chips = [];
      if (passCount > 0) {
        chips.push(
          '<span class="a2ui-verdict-count-chip">🟢 ' +
            escapeHtml(tAdjClient(surface, "verdictCountPass", { count: passCount })) +
            "</span>"
        );
      }
      if (condCount > 0) {
        chips.push(
          '<span class="a2ui-verdict-count-chip">🟡 ' +
            escapeHtml(tAdjClient(surface, "verdictCountConditional", { count: condCount })) +
            "</span>"
        );
      }
      if (failCount > 0) {
        chips.push(
          '<span class="a2ui-verdict-count-chip">🔴 ' +
            escapeHtml(tAdjClient(surface, "verdictCountFail", { count: failCount })) +
            "</span>"
        );
      }
      if (chips.length > 0) {
        countChipsHtml = '<div class="a2ui-verdict-counts">' + chips.join("") + "</div>";
      }
    }

    let html =
      '<section class="a2ui-verdict-card" data-a2ui-component="VerdictScorecard" data-verdict-status="' +
      escapeHtml(overallTone) +
      '" aria-label="' +
      escapeHtml(eyebrow || "Executive Verdict") +
      '">';
    html += '<div class="a2ui-verdict-banner tone-' + escapeHtml(overallTone) + '">';
    html += '<div class="a2ui-verdict-toprow">';
    html += '<div class="a2ui-verdict-title-group">';
    html +=
      '<span class="a2ui-verdict-pill tone-' +
      escapeHtml(overallTone) +
      '">' +
      overallDot +
      " " +
      escapeHtml(overallBadgeText) +
      "</span>";
    if (eyebrow) {
      html += '<span class="a2ui-verdict-eyebrow">' + escapeHtml(eyebrow) + "</span>";
    }
    html += "</div>";
    html += countChipsHtml;
    html += "</div>";

    if (headline) {
      html += '<h2 class="a2ui-verdict-headline">' + escapeHtml(headline) + "</h2>";
    }
    if (summary) {
      html += '<p class="a2ui-verdict-summary">' + fmtText(summary) + "</p>";
    }
    if (scopeNote) {
      html += '<p class="a2ui-verdict-scope-note">' + fmtText(scopeNote) + "</p>";
    }
    html += "</div>";

    if (criteria.length > 0) {
      html += '<div class="a2ui-verdict-rows">';
      criteria.forEach(function (c) {
        if (!c || typeof c !== "object") return;
        const cTone = normalizeClientVerdictTone(c.status);
        const cDot = getClientVerdictDot(cTone);
        const cBadge = getClientVerdictStatusText(surface, cTone, c.statusLabel);
        const reqTitle = String(c.requirement || "").trim();
        const basis = String(c.legalBasis || "").trim();
        const finding = String(c.finding || "").trim();
        const action = String(c.action || "").trim();
        html += '<div class="a2ui-verdict-row tone-' + escapeHtml(cTone) + '">';
        html += '<div class="a2ui-verdict-req-col">';
        html +=
          '<span class="a2ui-verdict-pill tone-' +
          escapeHtml(cTone) +
          '">' +
          cDot +
          " " +
          escapeHtml(cBadge) +
          "</span>";
        if (reqTitle) {
          html += '<div class="a2ui-verdict-req-title">' + escapeHtml(reqTitle) + "</div>";
        }
        if (basis) {
          html += '<span class="a2ui-verdict-basis">' + escapeHtml(basis) + "</span>";
        }
        html += "</div>";
        html += '<div class="a2ui-verdict-detail-col">';
        if (finding) {
          html += '<p class="a2ui-verdict-finding">' + fmtText(finding) + "</p>";
        }
        if (action) {
          html +=
            '<p class="a2ui-verdict-action"><span class="a2ui-verdict-action-prefix">' +
            escapeHtml(actionPrefix) +
            "</span> " +
            fmtText(action) +
            "</p>";
        }
        html += "</div>";
        html += "</div>";
      });
      html += "</div>";
    }

    html += "</section>";
    return html;
  }

  function renderFlowDiagramHtml(rawSpec, sources, rejectedSourceIds, stage2UrlMode, rawSource) {
    if (!rawSpec) return "";
    let spec = rawSpec;
    let sourceText = typeof rawSource === "string" ? rawSource : "";
    if (typeof spec === "string") {
      if (!sourceText) sourceText = spec;
      spec = parseMermaidFlowchart(spec) || parseAsciiBoxDiagram(spec);
    } else if (spec && typeof spec.mermaid === "string" && (!Array.isArray(spec.nodes) || spec.nodes.length === 0)) {
      if (!sourceText) sourceText = spec.mermaid;
      const parsed = parseMermaidFlowchart(spec.mermaid);
      if (!parsed) return "";
      spec = Object.assign({}, parsed, {
        title: spec.title || parsed.title,
        direction: spec.direction || parsed.direction,
      });
    } else if (spec && typeof spec.mermaid === "string" && !sourceText) {
      sourceText = spec.mermaid;
    }
    if (!spec || !Array.isArray(spec.nodes) || spec.nodes.length === 0) return "";

    const direction = String(spec.direction || "TD").toUpperCase();
    const nodes = spec.nodes;
    const edges = Array.isArray(spec.edges) ? spec.edges : [];
    const nodeById = new Map();
    const orderIdx = new Map();
    nodes.forEach(function (n, idx) {
      nodeById.set(String(n.id), n);
      orderIdx.set(String(n.id), idx);
    });

    // Directed edges (excluding bidirectional sibling bridges) determine topological ranks
    const forwardAdj = new Map();
    const inDegree = new Map();
    nodes.forEach(function (n) {
      forwardAdj.set(String(n.id), []);
      inDegree.set(String(n.id), 0);
    });
    edges.forEach(function (e) {
      const f = String(e.from || "");
      const t = String(e.to || "");
      if (!nodeById.has(f) || !nodeById.has(t) || f === t) return;
      if (e.bidirectional) return;
      forwardAdj.get(f).push(t);
      inDegree.set(t, (inDegree.get(t) || 0) + 1);
    });

    const rankById = new Map();
    const queue = [];
    nodes.forEach(function (n) {
      const id = String(n.id);
      if ((inDegree.get(id) || 0) === 0) {
        rankById.set(id, 0);
        queue.push(id);
      }
    });
    if (queue.length === 0 && nodes.length > 0) {
      const firstId = String(nodes[0].id);
      rankById.set(firstId, 0);
      queue.push(firstId);
    }

    let qHead = 0;
    const visitCount = new Map();
    while (qHead < queue.length) {
      const u = queue[qHead++];
      const uRank = rankById.get(u) || 0;
      const outs = forwardAdj.get(u) || [];
      for (let oi = 0; oi < outs.length; oi++) {
        const v = outs[oi];
        const vc = (visitCount.get(v) || 0) + 1;
        visitCount.set(v, vc);
        if (vc > nodes.length * 2) continue;
        const nextRank = uRank + 1;
        if (!rankById.has(v) || nextRank > rankById.get(v)) {
          rankById.set(v, nextRank);
          queue.push(v);
        }
      }
    }
    // Propagate rank across bidirectional edges when one side has an assigned rank and the other doesn't
    for (let pass = 0; pass < 3; pass++) {
      edges.forEach(function (e) {
        if (!e.bidirectional) return;
        const f = String(e.from || "");
        const t = String(e.to || "");
        if (rankById.has(f) && !rankById.has(t)) rankById.set(t, rankById.get(f));
        else if (rankById.has(t) && !rankById.has(f)) rankById.set(f, rankById.get(t));
      });
    }
    nodes.forEach(function (n) {
      const id = String(n.id);
      if (!rankById.has(id)) rankById.set(id, 0);
    });

    let maxRank = 0;
    rankById.forEach(function (r) {
      if (r > maxRank) maxRank = r;
    });
    const rankRows = [];
    for (let r = 0; r <= maxRank; r++) rankRows.push([]);
    nodes.forEach(function (n) {
      const r = rankById.get(String(n.id)) || 0;
      rankRows[r].push(n);
    });
    const nonEmptyRows = rankRows.filter(function (row) { return row.length > 0; });
    const isHorizontal =
      (direction === "LR" || direction === "RL") && nonEmptyRows.length <= 4;
    const colPosById = new Map();
    const rowIdxById = new Map();
    nonEmptyRows.forEach(function (row, rIdx) {
      row.sort(function (a, b) {
        return (orderIdx.get(String(a.id)) || 0) - (orderIdx.get(String(b.id)) || 0);
      });
      row.forEach(function (n, cIdx) {
        rowIdxById.set(String(n.id), rIdx);
        colPosById.set(String(n.id), (cIdx + 0.5) / row.length);
      });
    });

    function fmtText(str) {
      return renderInlineMarkdown(String(str || ""), sources || [], rejectedSourceIds || [], Boolean(stage2UrlMode));
    }

    // Index same-row bridges and jump edges (> 1 row)
    const siblingBridgeMap = new Map();
    const jumpNotesByTarget = new Map();
    edges.forEach(function (e) {
      const f = String(e.from || "");
      const t = String(e.to || "");
      if (!rowIdxById.has(f) || !rowIdxById.has(t)) return;
      const rf = rowIdxById.get(f);
      const rt = rowIdxById.get(t);
      if (rf === rt) {
        const pairKey = [f, t].sort().join("::");
        siblingBridgeMap.set(pairKey, e);
      } else if (Math.abs(rt - rf) > 1) {
        const srcNode = nodeById.get(f);
        const note = (srcNode ? srcNode.title : f) + (e.label ? " — " + e.label : "");
        if (!jumpNotesByTarget.has(t)) jumpNotesByTarget.set(t, []);
        jumpNotesByTarget.get(t).push(note);
      }
    });

    let html =
      '<div class="a2ui-flow-diagram" data-a2ui-component="FlowDiagram" data-ranks="' +
      nonEmptyRows.length +
      '" role="region" aria-label="' +
      escapeHtml(spec.title || "Flow diagram") +
      '">';
    if (spec.title) {
      html += '<div class="a2ui-flow-diagram-heading">' + fmtText(spec.title) + "</div>";
    }
    html += '<div class="a2ui-flow-ranks' + (isHorizontal ? " dir-lr" : "") + '">';

    for (let rIdx = 0; rIdx < nonEmptyRows.length; rIdx++) {
      const row = nonEmptyRows[rIdx];
      const isRootSingle = rIdx === 0 && row.length === 1 && nonEmptyRows.length > 1;
      html += '<div class="a2ui-flow-rank-row">';
      for (let cIdx = 0; cIdx < row.length; cIdx++) {
        const n = row[cIdx];
        const nid = String(n.id);
        const cardCls =
          "a2ui-flow-node-card" +
          (isRootSingle ? " is-root" : "") +
          (n.shape === "diamond" ? " shape-diamond" : "");
        html += '<div class="' + cardCls + '">';
        if (n.group) {
          html += '<div class="a2ui-flow-node-group">' + fmtText(n.group) + "</div>";
        }
        html += '<div class="a2ui-flow-node-title">' + fmtText(n.title) + "</div>";
        if (n.subtitle) {
          const subParts = String(n.subtitle)
            .split(/\s*(?:·|\|)\s*/)
            .map(function (s) { return s.trim(); })
            .filter(Boolean);
          if (subParts.length > 0) {
            html += '<div class="a2ui-flow-node-subtitles">';
            for (let si = 0; si < subParts.length; si++) {
              html += '<span class="a2ui-flow-node-subtitle">' + fmtText(subParts[si]) + "</span>";
            }
            html += "</div>";
          }
        }
        if (Array.isArray(n.bullets) && n.bullets.length > 0) {
          html += '<ul class="a2ui-flow-node-bullets">';
          for (let bi = 0; bi < n.bullets.length; bi++) {
            html += "<li>" + fmtText(n.bullets[bi]) + "</li>";
          }
          html += "</ul>";
        }
        const jNotes = jumpNotesByTarget.get(nid);
        if (jNotes && jNotes.length > 0) {
          for (let ji = 0; ji < jNotes.length; ji++) {
            html += '<div class="a2ui-flow-jump-note">↳ ' + fmtText(jNotes[ji]) + "</div>";
          }
        }
        html += "</div>";

        // Render inline horizontal bridge if an edge links this card to its immediate right neighbor
        if (cIdx + 1 < row.length) {
          const nextId = String(row[cIdx + 1].id);
          const pairKey = [nid, nextId].sort().join("::");
          const bridgeEdge = siblingBridgeMap.get(pairKey);
          if (bridgeEdge) {
            const isBi = Boolean(bridgeEdge.bidirectional);
            const leftToRight = String(bridgeEdge.from) === nid;
            const dashAttr = bridgeEdge.dashed ? ' stroke-dasharray="4 3"' : "";
            let bridgeSvg = '<svg viewBox="0 0 64 20" aria-hidden="true">';
            bridgeSvg +=
              '<line x1="8" y1="10" x2="56" y2="10" stroke="var(--flow-edge-primary)" stroke-width="2"' + dashAttr + " />";
            if (isBi || !leftToRight) {
              bridgeSvg += '<polygon points="11,5 3,10 11,15" fill="var(--flow-edge-primary)" />';
            }
            if (isBi || leftToRight) {
              bridgeSvg += '<polygon points="53,5 61,10 53,15" fill="var(--flow-edge-primary)" />';
            }
            bridgeSvg += "</svg>";
            html += '<div class="a2ui-flow-bridge">' + bridgeSvg;
            if (bridgeEdge.label) {
              html += '<span class="a2ui-flow-edge-pill">' + fmtText(bridgeEdge.label) + "</span>";
            }
            html += "</div>";
          }
        }
      }
      html += "</div>";

      // Render connector band between row rIdx and row rIdx + 1
      if (rIdx + 1 < nonEmptyRows.length && !isHorizontal) {
        const bandEdges = edges.filter(function (e) {
          const f = String(e.from || "");
          const t = String(e.to || "");
          return rowIdxById.get(f) === rIdx && rowIdxById.get(t) === rIdx + 1;
        });
        if (bandEdges.length > 0) {
          html += '<div class="a2ui-flow-connector-band" aria-hidden="true">';
          html += '<svg viewBox="0 0 1000 44" preserveAspectRatio="none">';
          const targetTips = new Set();
          const bandLabels = [];
          for (let ei = 0; ei < bandEdges.length; ei++) {
            const be = bandEdges[ei];
            const x1 = Math.round((colPosById.get(String(be.from)) || 0.5) * 1000);
            const x2 = Math.round((colPosById.get(String(be.to)) || 0.5) * 1000);
            const dashAttr = be.dashed ? ' stroke-dasharray="5 4"' : "";
            const pathD =
              x1 === x2
                ? "M " + x1 + " 0 V 38"
                : "M " + x1 + " 0 V 21 H " + x2 + " V 38";
            html +=
              '<path d="' +
              pathD +
              '" fill="none" stroke="var(--flow-edge)" stroke-width="2" vector-effect="non-scaling-stroke"' +
              dashAttr +
              " />";
            targetTips.add(x2);
            if (be.label) bandLabels.push(be.label);
          }
          html += "</svg>";
          targetTips.forEach(function (x2) {
            const pct = (x2 / 10).toFixed(2);
            html +=
              '<svg style="position:absolute;bottom:0;left:calc(' +
              pct +
              '% - 6px);width:12px;height:8px" viewBox="0 0 12 8"><polygon points="0,0 12,0 6,8" fill="var(--flow-edge)" /></svg>';
          });
          if (bandLabels.length > 0) {
            html += '<div class="a2ui-flow-band-labels">';
            for (let li = 0; li < bandLabels.length; li++) {
              html += '<span class="a2ui-flow-edge-pill">' + fmtText(bandLabels[li]) + "</span>";
            }
            html += "</div>";
          }
          html += "</div>";
        }
      } else if (rIdx + 1 < nonEmptyRows.length && isHorizontal) {
        const horizBandEdges = edges.filter(function (e) {
          const f = String(e.from || "");
          const t = String(e.to || "");
          return rowIdxById.get(f) === rIdx && rowIdxById.get(t) === rIdx + 1;
        });
        const isDashed = horizBandEdges.some(function (e) { return Boolean(e.dashed); });
        const isBiH = horizBandEdges.some(function (e) { return Boolean(e.bidirectional); });
        const isRev = direction === "RL";
        const dashAttr = isDashed ? ' stroke-dasharray="4 3"' : "";
        let hSvg = '<svg viewBox="0 0 48 20" aria-hidden="true">';
        hSvg += '<line x1="6" y1="10" x2="42" y2="10" stroke="var(--flow-edge)" stroke-width="2"' + dashAttr + " />";
        if (isBiH || isRev) {
          hSvg += '<polygon points="10,5 2,10 10,15" fill="var(--flow-edge)" />';
        }
        if (isBiH || !isRev) {
          hSvg += '<polygon points="38,5 46,10 38,15" fill="var(--flow-edge)" />';
        }
        hSvg += "</svg>";
        html += '<div class="a2ui-flow-bridge">' + hSvg;
        for (let hi = 0; hi < horizBandEdges.length; hi++) {
          if (horizBandEdges[hi].label) {
            html += '<span class="a2ui-flow-edge-pill">' + fmtText(horizBandEdges[hi].label) + "</span>";
          }
        }
        html += "</div>";
      }
    }

    html += "</div>";
    if (sourceText && sourceText.trim()) {
      html +=
        '<details class="a2ui-flow-source-disclosure"><summary title="View diagram markup">&lt;/&gt;</summary><pre class="a2ui-flow-raw-pre">' +
        escapeHtml(sourceText.replace(/\n$/, "")) +
        "</pre></details>";
    }
    html += "</div>";
    return html;
  }

  function renderMarkdownBlock(rawMd, sources, rejectedSourceIds, preserveLeadingH1, stage2UrlMode) {
    const preDiagStash = [];
    const mdWithoutDiagFences = String(rawMd || "")
      .replace(/\r\n/g, "\n")
      .replace(/^\x60\x60\x60([^\n]*)\n([\s\S]*?)^\x60\x60\x60\s*$/gm, function (fullFence, infoStr, codeBody) {
        const lang = String(infoStr || "").trim().toLowerCase().split(/\s+/)[0] || "";
        let diagHtml = "";
        if (lang === "mermaid") {
          const parsedMmd = parseMermaidFlowchart(codeBody);
          if (parsedMmd) {
            diagHtml = renderFlowDiagramHtml(parsedMmd, sources, rejectedSourceIds, stage2UrlMode, codeBody);
          }
        } else if (!lang || lang === "text" || lang === "plaintext" || lang === "ascii" || lang === "diagram") {
          const parsedAscii = parseAsciiBoxDiagram(codeBody);
          if (parsedAscii) {
            diagHtml = renderFlowDiagramHtml(parsedAscii, sources, rejectedSourceIds, stage2UrlMode, codeBody);
          }
        }
        if (!diagHtml) return fullFence;
        const idx = preDiagStash.length;
        preDiagStash.push(diagHtml);
        return "\n\nA2UIDIAGSTASH" + idx + "END\n\n";
      });
    const formatted = formatInlineLatexAndFootnotes(
      mdWithoutDiagFences,
      sources || [],
      rejectedSourceIds,
      preserveLeadingH1,
      stage2UrlMode
    );
    let html =
      typeof window !== "undefined" && window.marked && typeof window.marked.parse === "function"
        ? window.marked.parse(formatted)
        : parseBuiltInMarkdown(formatted);
    if (html.indexOf("<table") !== -1) {
      html = html.replace(/<table\b[\s\S]*?<\/table>/gi, function (tblHtml) {
        return '<div class="a2ui-table-scroll">' + tblHtml + "</div>";
      });
    }
    if (preDiagStash.length > 0) {
      html = html.replace(/(?:<p>\s*)?A2UIDIAGSTASH(\d+)END(?:\s*<\/p>)?/g, function (_m, g1) {
        return preDiagStash[Number(g1)] || "";
      });
    }
    return html;
  }

  // Component Renderer (Tier 1 A2UI v1.0 Basic Catalog + Tier 2 ICM/OKF Domain Catalog)
  function renderComponentById(surface, compId, scopeData, scopePath, itemIndex) {
    const comp = surface.components[compId];
    if (!comp) {
      const missing = document.createElement("div");
      missing.className = "a2ui-caption";
      if (compId !== undefined && compId !== null && String(compId) !== "" && typeof missing.setAttribute === "function") {
        missing.setAttribute("data-a2ui-id", String(compId));
      }
      missing.textContent = "[Missing component: " + compId + "]";
      return missing;
    }
    const el = renderComponent(surface, comp, scopeData, scopePath, itemIndex);
    if (
      el &&
      typeof el.setAttribute === "function" &&
      (typeof el.getAttribute !== "function" || !el.getAttribute("data-a2ui-id")) &&
      compId !== undefined &&
      compId !== null &&
      String(compId) !== ""
    ) {
      el.setAttribute("data-a2ui-id", String(compId));
    }
    return el;
  }

  function renderChildList(surface, childrenSpec, containerEl, scopeData, scopePath, itemIndex) {
    if (Array.isArray(childrenSpec)) {
      for (const childId of childrenSpec) {
        containerEl.appendChild(renderComponentById(surface, childId, scopeData, scopePath, itemIndex));
      }
    } else if (childrenSpec && typeof childrenSpec === "object" && childrenSpec.path && childrenSpec.componentId) {
      const listData = resolvePointer(surface.dataModel, childrenSpec.path, scopeData);
      if (Array.isArray(listData)) {
        listData.forEach((itemData, idx) => {
          const itemScopePath = (childrenSpec.path.startsWith("/") ? childrenSpec.path : (scopePath || "") + "/" + childrenSpec.path) + "/" + idx;
          containerEl.appendChild(renderComponentById(surface, childrenSpec.componentId, itemData, itemScopePath, idx));
        });
      }
    }
  }

  function appendVisualAttributionBadge(containerEl, attr) {
    if (!containerEl || !attr || typeof attr !== "object" || !attr.license) return;
    const span = document.createElement("span");
    span.className = "a2ui-visual-ref-attribution";
    const creditWho = String(attr.author || attr.owner || "").trim();
    const titleStr = String(attr.title || "").trim();
    const labelParts = [];
    if (titleStr) labelParts.push(titleStr);
    if (creditWho) labelParts.push(creditWho);
    const labelCore = labelParts.length > 0 ? labelParts.join(" — ") + " " : "";
    const fullLabel = "📷 Visual reference: " + labelCore + "(" + String(attr.license) + ")";
    const sUrl = String(attr.sourceUrl || "").trim();
    if (/^https?:\/\//i.test(sUrl)) {
      const link = document.createElement("a");
      link.className = "a2ui-visual-ref-link";
      link.href = sUrl;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.title = "View original verified open-licensed reference photograph";
      link.textContent = fullLabel;
      span.appendChild(link);
    } else {
      span.appendChild(document.createTextNode(fullLabel));
    }
    containerEl.appendChild(span);
  }

  function renderComponent(surface, comp, scopeData, scopePath, itemIndex) {
    const el = renderComponentNode(surface, comp, scopeData, scopePath, itemIndex);
    if (
      el &&
      typeof el.setAttribute === "function" &&
      comp &&
      comp.id !== undefined &&
      comp.id !== null &&
      String(comp.id) !== ""
    ) {
      el.setAttribute("data-a2ui-id", String(comp.id));
    }
    return el;
  }

  function renderComponentNode(surface, comp, scopeData, scopePath, itemIndex) {
    const type = comp.component;

    // --- TIER 1: A2UI v1.0 BASIC CATALOG PRIMITIVES ---
    if (type === "Column") {
      const el = document.createElement("div");
      el.className = "a2ui-col";
      renderChildList(surface, comp.children, el, scopeData, scopePath, itemIndex);
      return el;
    }

    if (type === "Row") {
      const el = document.createElement("div");
      el.className = "a2ui-row" + (comp.justify === "spaceBetween" ? " justify-between" : "");
      renderChildList(surface, comp.children, el, scopeData, scopePath, itemIndex);
      return el;
    }

    if (type === "List") {
      const el = document.createElement("div");
      el.className = comp.direction === "horizontal" ? "a2ui-row" : "a2ui-col";
      renderChildList(surface, comp.children, el, scopeData, scopePath, itemIndex);
      return el;
    }

    if (type === "Card") {
      const el = document.createElement("div");
      el.className = "a2ui-card";
      if (typeof comp.child === "string") {
        el.appendChild(renderComponentById(surface, comp.child, scopeData, scopePath, itemIndex));
      } else if (comp.children) {
        renderChildList(surface, comp.children, el, scopeData, scopePath, itemIndex);
      }
      return el;
    }

    if (type === "Divider") {
      const hr = document.createElement("hr");
      hr.className = "a2ui-divider";
      return hr;
    }

    if (type === "Text") {
      const variant = resolveDynamic(comp.variant, surface, scopeData, itemIndex) || "body";
      const rawText = String(resolveDynamicString(comp.text, surface, scopeData, itemIndex) ?? "");
      if (variant === "body" && rawText.indexOf("\n") === -1 && rawText.indexOf("\r") === -1) {
        const headingMatch = rawText.match(/^\s*(#{1,5})\s+(.+?)\s*#*\s*$/);
        if (headingMatch) {
          const hLvl = headingMatch[1].length;
          const hEl = document.createElement("h" + hLvl);
          hEl.className = "a2ui-h" + hLvl;
          hEl.innerHTML = renderInlineMarkdown(headingMatch[2]);
          return hEl;
        }
      }
      const tagMap = { h1: "h1", h2: "h2", h3: "h3", h4: "h4", h5: "h5", caption: "p", body: "div" };
      const el = document.createElement(tagMap[variant] || "div");
      el.className = "a2ui-" + (tagMap[variant] ? variant : "body");
      const okfSources = getSurfaceOkfSources(surface);
      const rejSources = getSurfaceRejectedSources(surface);
      const useStage2Urls = okfSources.length > 0;
      if (
        comp.markdown ||
        (variant === "body" &&
          (/[\r\n]/.test(rawText) ||
            /^(?:#{1,6}\s+|[-*+]\s+|\d+[.)]\s+|>\s?|---+)/.test(rawText.trim())))
      ) {
        el.style.whiteSpace = "normal";
        el.classList.add("okf-md-body");
        el.innerHTML = renderMarkdownBlock(rawText, okfSources, rejSources, true, useStage2Urls);
        attachDeepResearchCitations(el, surface, "txt_" + String(comp.id || "md"), okfSources, rejSources);
        wireStage2CitationLinks(el, surface);
      } else if (
        variant === "body" &&
        /(\*\*[^*]+\*\*|\x60[^\x60]+\x60|\[[^\]]+\]\([^)\s]+\)|\[\^[A-Za-z0-9_\-]+\])/.test(rawText)
      ) {
        el.innerHTML = renderInlineMarkdown(rawText, okfSources, rejSources, useStage2Urls);
        attachDeepResearchCitations(el, surface, "txt_" + String(comp.id || "in"), okfSources, rejSources);
        wireStage2CitationLinks(el, surface);
      } else {
        el.textContent = rawText;
      }
      return el;
    }

    if (type === "Badge") {
      const el = document.createElement("span");
      const tone = resolveDynamic(comp.tone, surface, scopeData, itemIndex) || "neutral";
      el.className = "a2ui-badge " + tone;
      el.textContent = String(resolveDynamicString(comp.text, surface, scopeData, itemIndex) ?? "");
      return el;
    }

    if (type === "Button") {
      const btn = document.createElement("button");
      const variant = comp.variant || "default";
      btn.className = "a2ui-btn " + variant;
      if (typeof comp.child === "string") {
        btn.appendChild(renderComponentById(surface, comp.child, scopeData, scopePath, itemIndex));
      } else {
        btn.textContent = String(resolveDynamicString(comp.label ?? comp.text, surface, scopeData, itemIndex) || "Action");
      }
      btn.addEventListener("click", () => {
        if (comp.action && comp.action.event) {
          const ctx = {};
          const rawCtx = comp.action.event.context || {};
          for (const k of Object.keys(rawCtx)) {
            ctx[k] = resolveDynamic(rawCtx[k], surface, scopeData, itemIndex);
          }
          dispatchClientAction(surface, comp.id, comp.action.event.name, ctx);
        } else if (comp.action && comp.action.functionCall) {
          evaluateFunctionCall(comp.action.functionCall, surface, scopeData, itemIndex);
        }
      });
      return btn;
    }

    if (type === "CheckBox") {
      const labelEl = document.createElement("label");
      const checkedVal = Boolean(resolveDynamic(comp.value, surface, scopeData, itemIndex));
      labelEl.className = "a2ui-checkbox-label" + (checkedVal ? " checked" : "");
      const input = document.createElement("input");
      input.type = "checkbox";
      input.checked = checkedVal;
      const span = document.createElement("span");
      span.textContent = String(resolveDynamicString(comp.label, surface, scopeData, itemIndex) ?? "").replace(
        /^\s*(?:[-*+•]\s+(?:\[[ xX]\]\s+)?|\[[ xX]\]\s+)/,
        ""
      );
      input.addEventListener("change", () => {
        const bindPath =
          comp.value && typeof comp.value === "object"
            ? comp.value["@path"] || comp.value.path
            : undefined;
        if (bindPath) {
          setPointer(surface.dataModel, bindPath, input.checked, scopePath);
          recomputeChecklistSummary(surface);
          syncChecklistToOkfBody(surface);
          dispatchClientAction(surface, comp.id, "checkboxChanged", {
            path: bindPath,
            checked: input.checked,
          });
          renderSurface();
        }
      });
      labelEl.appendChild(input);
      labelEl.appendChild(span);
      return labelEl;
    }

    if (type === "TextField") {
      const wrap = document.createElement("div");
      wrap.className = "a2ui-textfield";
      const lbl = resolveDynamicString(comp.label, surface, scopeData, itemIndex);
      if (lbl) {
        const l = document.createElement("label");
        l.textContent = String(lbl);
        wrap.appendChild(l);
      }
      const isLong = comp.variant === "longText";
      const input = document.createElement(isLong ? "textarea" : "input");
      if (isLong) {
        input.rows = 3;
      } else if (comp.variant === "number") {
        input.type = "number";
      } else if (comp.variant === "obscured") {
        input.type = "password";
      } else {
        input.type = "text";
      }
      input.value = String(resolveDynamicString(comp.value, surface, scopeData, itemIndex) ?? "");
      if (comp.placeholder) input.placeholder = String(comp.placeholder);
      input.addEventListener("input", () => {
        const bindPath =
          comp.value && typeof comp.value === "object"
            ? comp.value["@path"] || comp.value.path
            : undefined;
        if (bindPath) {
          const nextVal = comp.variant === "number" ? Number(input.value) : input.value;
          setPointer(surface.dataModel, bindPath, nextVal, scopePath);
        }
      });
      wrap.appendChild(input);
      return wrap;
    }

    if (type === "ChoicePicker") {
      const wrap = document.createElement("div");
      wrap.className = "a2ui-choice-group";
      const lbl = resolveDynamic(comp.label, surface, scopeData, itemIndex);
      if (lbl) {
        const l = document.createElement("div");
        l.className = "a2ui-h4";
        l.textContent = String(lbl);
        wrap.appendChild(l);
      }
      const options = resolveDynamic(comp.options, surface, scopeData, itemIndex) || [];
      const currentVal = resolveDynamic(comp.value, surface, scopeData, itemIndex);
      const isMulti = comp.variant === "multipleSelection";
      const selectedArr = Array.isArray(currentVal)
        ? currentVal.map(String)
        : currentVal != null && currentVal !== ""
          ? [String(currentVal)]
          : [];

      options.forEach((opt) => {
        const valStr = String(opt.value);
        const isSel = selectedArr.includes(valStr);
        const row = document.createElement("label");
        row.className = "a2ui-choice-opt" + (isSel ? " selected" : "");
        const inp = document.createElement("input");
        inp.type = isMulti ? "checkbox" : "radio";
        inp.checked = isSel;
        inp.addEventListener("change", () => {
          const bindPath =
            comp.value && typeof comp.value === "object"
              ? comp.value["@path"] || comp.value.path
              : undefined;
          if (bindPath) {
            if (isMulti) {
              const nextSet = new Set(selectedArr);
              if (inp.checked) {
                nextSet.add(valStr);
              } else {
                nextSet.delete(valStr);
              }
              setPointer(surface.dataModel, bindPath, Array.from(nextSet), scopePath);
            } else if (Array.isArray(currentVal)) {
              setPointer(surface.dataModel, bindPath, [valStr], scopePath);
            } else {
              setPointer(surface.dataModel, bindPath, valStr, scopePath);
            }
            renderSurface();
          }
        });
        const txt = document.createElement("span");
        txt.textContent = String(resolveDynamic(opt.label, surface, scopeData, itemIndex) ?? opt.value);
        row.appendChild(inp);
        row.appendChild(txt);
        wrap.appendChild(row);
      });
      return wrap;
    }

    if (type === "SpeechPlayer" || type === "AudioPlayer") {
      const wrap = document.createElement("div");
      wrap.className = "a2ui-row";
      wrap.style.flexWrap = "wrap";
      wrap.style.alignItems = "center";
      wrap.style.gap = "8px";
      const desc = String(resolveDynamic(comp.description, surface, scopeData, itemIndex) || "Audio Narration");
      const textToSpeak = String(resolveDynamic(comp.ttsText, surface, scopeData, itemIndex) || "");
      const rawUrl = resolveDynamic(
        type === "SpeechPlayer" ? comp.audioUrl ?? comp.url : comp.url,
        surface,
        scopeData,
        itemIndex
      );

      function buildWebSpeechControls(container) {
        const voiceNote = document.createElement("span");
        voiceNote.className = "a2ui-tts-voice-status";
        voiceNote.style.fontSize = "12px";
        voiceNote.style.display = "none";

        const playBtn = document.createElement("button");
        playBtn.className = "a2ui-btn primary";
        playBtn.textContent = tClient(surface, "listenNarration", { desc: desc });
        playBtn.addEventListener("click", () => {
          speakNarration(
            textToSpeak,
            function (info) {
              voiceNote.style.display = "inline-block";
              if (info && info.matchedTargetLanguage && info.voice) {
                voiceNote.style.color = "var(--text-muted)";
                voiceNote.textContent =
                  "🎙️ " + String(info.voice.name || info.effectiveLang) + " (" + info.effectiveLang + ")";
              } else if (info && !info.matchedTargetLanguage && info.targetLang && info.targetLang !== "en-US") {
                voiceNote.style.color = "var(--warn-fg)";
                voiceNote.textContent = tClient(surface, "missingBrowserVoiceHint", {
                  lang: info.targetLang,
                });
              } else {
                voiceNote.style.color = "var(--text-muted)";
                voiceNote.textContent = "🎙️ " + String((info && info.effectiveLang) || "TTS");
              }
            },
            surface
          );
        });
        const stopBtn = document.createElement("button");
        stopBtn.className = "a2ui-btn";
        stopBtn.textContent = tClient(surface, "stopNarration");
        stopBtn.addEventListener("click", () => {
          stopActiveSpeech();
          voiceNote.style.display = "none";
        });
        container.appendChild(playBtn);
        container.appendChild(stopBtn);
        container.appendChild(voiceNote);
      }

      const resolvedAudioSrc = resolveClientMediaUri(rawUrl, surface);
      const voicesLabel = String(
        resolveDynamic(comp.voicesLabel, surface, scopeData, itemIndex) || ""
      ).trim();

      if (resolvedAudioSrc && isAllowedMediaUrl(resolvedAudioSrc)) {
        const audio = document.createElement("audio");
        audio.controls = true;
        audio.preload = "metadata";
        audio.src = String(resolvedAudioSrc);
        audio.style.width = "100%";
        audio.style.maxWidth = "540px";
        audio.style.height = "40px";
        const studioBadge = document.createElement("span");
        studioBadge.className = "a2ui-badge neutral";
        studioBadge.textContent = voicesLabel
          ? tClient(surface, "studioAudioVoicesBadge", { voices: voicesLabel })
          : tClient(surface, "studioAudioBadge");
        audio.addEventListener("play", () => {
          if (typeof window !== "undefined" && window.speechSynthesis) {
            window.speechSynthesis.cancel();
          }
          if (typeof document !== "undefined" && typeof document.querySelectorAll === "function") {
            try {
              document.querySelectorAll("audio").forEach(function (other) {
                if (other !== audio && other && typeof other.pause === "function") {
                  try {
                    other.pause();
                  } catch (_e) {}
                }
              });
            } catch (_e) {}
          }
        });
        wrap.appendChild(audio);
        wrap.appendChild(studioBadge);
        if (type === "SpeechPlayer" && textToSpeak) {
          const fallbackWrap = document.createElement("div");
          fallbackWrap.className = "a2ui-row";
          fallbackWrap.style.display = "none";
          fallbackWrap.style.flexWrap = "wrap";
          fallbackWrap.style.alignItems = "center";
          fallbackWrap.style.gap = "8px";
          buildWebSpeechControls(fallbackWrap);
          audio.addEventListener("error", () => {
            audio.style.display = "none";
            studioBadge.style.display = "none";
            fallbackWrap.style.display = "flex";
          });
          wrap.appendChild(fallbackWrap);
        }
      } else if (type === "SpeechPlayer" || textToSpeak) {
        buildWebSpeechControls(wrap);
      }
      return wrap;
    }

    if (type === "Image") {
      const rawImgUrl = String(resolveDynamic(comp.url, surface, scopeData, itemIndex) || "");
      const resolvedImgUrl = resolveClientMediaUri(rawImgUrl, surface);
      if (!isAllowedMediaUrl(resolvedImgUrl)) {
        const emptyImg = document.createElement("span");
        emptyImg.style.display = "none";
        return emptyImg;
      }
      const altText = String(resolveDynamic(comp.description ?? comp.alt, surface, scopeData, itemIndex) || "");
      const img = document.createElement("img");
      img.src = resolvedImgUrl;
      img.alt = altText;
      img.loading = "lazy";
      if (comp.variant === "header") {
        const fig = document.createElement("figure");
        fig.style.margin = "0 0 8px 0";
        fig.style.borderRadius = "10px";
        fig.style.overflow = "hidden";
        fig.style.border = "1px solid var(--border)";
        fig.style.background = "var(--bg)";
        img.style.width = "100%";
        img.style.aspectRatio = "16 / 9";
        img.style.objectFit = String(comp.fit || "cover");
        img.style.display = "block";
        img.addEventListener("error", () => {
          fig.style.display = "none";
        });
        fig.appendChild(img);
        const heroAttr =
          comp.id === "overview_hero_image" && surface && surface.dataModel
            ? resolvePointer(surface.dataModel, "/stage2/overviewImageAttribution")
            : null;
        if (heroAttr && typeof heroAttr === "object" && heroAttr.license) {
          const heroCap = document.createElement("figcaption");
          heroCap.style.padding = "7px 12px";
          heroCap.style.fontSize = "12px";
          heroCap.style.color = "var(--text-muted)";
          heroCap.style.borderTop = "1px solid var(--border)";
          heroCap.style.background = "var(--surface-subtle)";
          appendVisualAttributionBadge(heroCap, heroAttr);
          fig.appendChild(heroCap);
        }
        return fig;
      }
      img.style.maxWidth = "100%";
      img.style.borderRadius = "8px";
      if (comp.fit) img.style.objectFit = String(comp.fit);
      img.addEventListener("error", () => {
        img.style.display = "none";
      });
      return img;
    }

    if (type === "Icon") {
      const iconName = resolveDynamic(comp.name, surface, scopeData, itemIndex);
      if (iconName && typeof iconName === "object" && typeof iconName.svgPath === "string") {
        const svgWrap = document.createElement("span");
        svgWrap.className = "a2ui-icon-svg";
        svgWrap.style.display = "inline-flex";
        svgWrap.style.alignItems = "center";
        const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
        svg.setAttribute("viewBox", "0 0 24 24");
        svg.setAttribute("width", "18");
        svg.setAttribute("height", "18");
        svg.setAttribute("aria-hidden", "true");
        const pathEl = document.createElementNS("http://www.w3.org/2000/svg", "path");
        pathEl.setAttribute("d", String(iconName.svgPath));
        pathEl.setAttribute("fill", "currentColor");
        svg.appendChild(pathEl);
        svgWrap.appendChild(svg);
        return svgWrap;
      }
      const span = document.createElement("span");
      span.className = "a2ui-badge neutral";
      span.textContent =
        typeof iconName === "object" && iconName && (iconName["@path"] || iconName.path)
          ? iconName["@path"] || iconName.path
          : String(iconName || "•");
      return span;
    }

    if (type === "Video") {
      const video = document.createElement("video");
      video.controls = true;
      const rawVidUrl = String(resolveDynamic(comp.url, surface, scopeData, itemIndex) || "");
      const resolvedVidUrl = resolveClientMediaUri(rawVidUrl, surface);
      if (isAllowedMediaUrl(resolvedVidUrl)) {
        video.src = resolvedVidUrl;
      }
      const rawPosterUrl = String(resolveDynamic(comp.posterUrl, surface, scopeData, itemIndex) || "");
      const resolvedPosterUrl = resolveClientMediaUri(rawPosterUrl, surface);
      if (resolvedPosterUrl && isAllowedMediaUrl(resolvedPosterUrl)) {
        video.poster = resolvedPosterUrl;
      }
      video.style.maxWidth = "100%";
      video.style.borderRadius = "8px";
      return video;
    }

    if (type === "Slider") {
      const wrap = document.createElement("div");
      wrap.className = "a2ui-textfield";
      const lbl = resolveDynamic(comp.label, surface, scopeData, itemIndex);
      const curVal = Number(resolveDynamic(comp.value, surface, scopeData, itemIndex) ?? comp.min ?? 0);
      if (lbl) {
        const l = document.createElement("label");
        l.textContent = String(lbl) + ": " + curVal;
        wrap.appendChild(l);
      }
      const inp = document.createElement("input");
      inp.type = "range";
      inp.min = String(comp.min ?? 0);
      inp.max = String(comp.max ?? 100);
      inp.value = String(curVal);
      inp.addEventListener("input", () => {
        const bindPath =
          comp.value && typeof comp.value === "object"
            ? comp.value["@path"] || comp.value.path
            : undefined;
        if (bindPath) {
          setPointer(surface.dataModel, bindPath, Number(inp.value), scopePath);
          renderSurface();
        }
      });
      wrap.appendChild(inp);
      return wrap;
    }

    if (type === "DateTimeInput") {
      const wrap = document.createElement("div");
      wrap.className = "a2ui-textfield";
      const lbl = resolveDynamic(comp.label, surface, scopeData, itemIndex);
      if (lbl) {
        const l = document.createElement("label");
        l.textContent = String(lbl);
        wrap.appendChild(l);
      }
      const inp = document.createElement("input");
      inp.type = comp.enableTime && comp.enableDate !== false ? "datetime-local" : comp.enableTime ? "time" : "date";
      inp.value = String(resolveDynamic(comp.value, surface, scopeData, itemIndex) || "");
      inp.addEventListener("change", () => {
        const bindPath =
          comp.value && typeof comp.value === "object"
            ? comp.value["@path"] || comp.value.path
            : undefined;
        if (bindPath) {
          setPointer(surface.dataModel, bindPath, inp.value, scopePath);
        }
      });
      wrap.appendChild(inp);
      return wrap;
    }

    if (type === "Modal") {
      const wrap = document.createElement("div");
      const trigId = comp.trigger || comp.entryPointChild;
      const contentId = comp.content || comp.contentChild;
      const isOpen = Boolean(surface.uiState["modal_" + comp.id]);
      if (typeof trigId === "string") {
        const trigEl = renderComponentById(surface, trigId, scopeData, scopePath);
        trigEl.addEventListener("click", () => {
          surface.uiState["modal_" + comp.id] = true;
          renderSurface();
        });
        wrap.appendChild(trigEl);
      }
      if (isOpen && typeof contentId === "string") {
        const backdrop = document.createElement("div");
        backdrop.className = "a2ui-modal-backdrop";
        const dialog = document.createElement("div");
        dialog.className = "a2ui-modal-dialog";
        const header = document.createElement("div");
        header.className = "a2ui-modal-header";
        header.innerHTML = "<strong>Modal</strong>";
        const closeBtn = document.createElement("button");
        closeBtn.className = "a2ui-btn";
        closeBtn.textContent = tClient(surface, "closeBtn");
        closeBtn.addEventListener("click", () => {
          surface.uiState["modal_" + comp.id] = false;
          renderSurface();
        });
        header.appendChild(closeBtn);
        const body = document.createElement("div");
        body.className = "a2ui-modal-body";
        body.appendChild(renderComponentById(surface, contentId, scopeData, scopePath));
        dialog.appendChild(header);
        dialog.appendChild(body);
        backdrop.appendChild(dialog);
        wrap.appendChild(backdrop);
      }
      return wrap;
    }

    if (type === "Tabs") {
      const wrap = document.createElement("div");
      const tabsList = comp.tabs || comp.tabItems || [];
      surface.uiState = surface.uiState || { activeTabs: {} };
      surface.uiState.activeTabs = surface.uiState.activeTabs || {};
      const activeIdx = surface.uiState.activeTabs[comp.id] || 0;

      const nav = document.createElement("div");
      nav.className = "a2ui-tabs-nav";
      tabsList.forEach((tab, idx) => {
        const btn = document.createElement("button");
        btn.className = "a2ui-tab-btn" + (idx === activeIdx ? " active" : "");
        btn.textContent = String(resolveDynamic(tab.title, surface, scopeData) || "Tab " + (idx + 1));
        btn.addEventListener("click", () => {
          stopActiveSpeech();
          surface.uiState.activeTabs[comp.id] = idx;
          renderSurface();
        });
        nav.appendChild(btn);
      });
      wrap.appendChild(nav);

      const activeTab = tabsList[activeIdx] || tabsList[0];
      if (activeTab && typeof activeTab.child === "string") {
        wrap.appendChild(renderComponentById(surface, activeTab.child, scopeData, scopePath));
      }
      return wrap;
    }

    // --- TIER 2: ICM + OKF v0.3 DOMAIN CUSTOM COMPONENTS ---
    if (type === "InteractiveChecklist") {
      const wrap = document.createElement("div");
      wrap.className = "a2ui-col";
      const groups = resolvePointer(surface.dataModel, comp.groupsPath || "/checklist/groups") || [];
      const summaryText = resolvePointer(surface.dataModel, "/checklist/summaryText") || "";
      const pct = Number(resolvePointer(surface.dataModel, "/checklist/percent") || 0);

      const headerCard = document.createElement("div");
      headerCard.className = "a2ui-card a2ui-col";
      const topRow = document.createElement("div");
      topRow.className = "a2ui-row justify-between";
      const titleEl = document.createElement("h2");
      titleEl.className = "a2ui-h2";
      titleEl.textContent = String(
        resolveDynamic(comp.title, surface, scopeData) || tClient(surface, "checklistShortTitle")
      );
      const badge = document.createElement("span");
      badge.className = "a2ui-badge " + (pct === 100 ? "success" : "primary");
      badge.textContent = summaryText;
      topRow.appendChild(titleEl);
      topRow.appendChild(badge);
      headerCard.appendChild(topRow);

      const progWrap = document.createElement("div");
      progWrap.className = "a2ui-progress-wrap";
      const progFill = document.createElement("div");
      progFill.className = "a2ui-progress-fill";
      progFill.style.width = pct + "%";
      progWrap.appendChild(progFill);
      headerCard.appendChild(progWrap);

      const btnRow = document.createElement("div");
      btnRow.className = "a2ui-row";
      const checkAllBtn = document.createElement("button");
      checkAllBtn.className = "a2ui-btn";
      checkAllBtn.textContent = tClient(surface, "checkAllBtn");
      checkAllBtn.addEventListener("click", () => dispatchClientAction(surface, comp.id, "checkAllChecklist", {}));
      const resetBtn = document.createElement("button");
      resetBtn.className = "a2ui-btn";
      resetBtn.textContent = tClient(surface, "resetChecklistBtn");
      resetBtn.addEventListener("click", () => dispatchClientAction(surface, comp.id, "resetChecklist", {}));
      btnRow.appendChild(checkAllBtn);
      btnRow.appendChild(resetBtn);
      headerCard.appendChild(btnRow);
      wrap.appendChild(headerCard);

      groups.forEach((grp, gIdx) => {
        const grpCard = document.createElement("div");
        grpCard.className = "a2ui-card a2ui-col";
        const grpHeader = document.createElement("div");
        grpHeader.className = "a2ui-row justify-between";
        const h3 = document.createElement("h3");
        h3.className = "a2ui-h3";
        h3.textContent = grp.title;
        const doneInGrp = (grp.items || []).filter((i) => i.checked).length;
        const subBadge = document.createElement("span");
        subBadge.className = "a2ui-badge " + (doneInGrp === (grp.items || []).length ? "success" : "neutral");
        subBadge.textContent = doneInGrp + " / " + (grp.items || []).length;
        grpHeader.appendChild(h3);
        grpHeader.appendChild(subBadge);
        grpCard.appendChild(grpHeader);

        const itemsCol = document.createElement("div");
        itemsCol.className = "a2ui-col";
        itemsCol.style.gap = "4px";
        (grp.items || []).forEach((item, iIdx) => {
          const itemPath = (comp.groupsPath || "/checklist/groups") + "/" + gIdx + "/items/" + iIdx + "/checked";
          const chkComp = {
            id: comp.id + "_" + grp.id + "_" + item.id,
            component: "CheckBox",
            label: item.label,
            value: { "@path": itemPath },
          };
          itemsCol.appendChild(renderComponent(surface, chkComp, undefined, undefined));
        });
        grpCard.appendChild(itemsCol);
        wrap.appendChild(grpCard);
      });

      return wrap;
    }

    if (type === "ModuleCarousel") {
      const isAnalysis = isAnalysisSurface(surface);
      const wrap = document.createElement("div");
      wrap.className = "a2ui-col";
      const modules = resolvePointer(surface.dataModel, comp.modulesPath || "/stage2/modules") || [];
      const activeIdxPath = comp.activeIndexPath || "/stage2/activeModuleIndex";
      let idx = Number(resolvePointer(surface.dataModel, activeIdxPath) || 0);
      if (idx < 0 || idx >= modules.length) idx = 0;

      if (modules.length === 0) {
        const empty = document.createElement("div");
        empty.className = "a2ui-card a2ui-caption";
        empty.textContent = tClient(surface, "noModulesEmpty");
        return empty;
      }

      const mod = modules[idx];
      const navRow = document.createElement("div");
      navRow.className = "a2ui-row justify-between";
      const pillRow = document.createElement("div");
      pillRow.className = "a2ui-row";
      modules.forEach((m, mIdx) => {
        const b = document.createElement("button");
        b.className = "a2ui-btn" + (mIdx === idx ? " primary" : "");
        b.textContent = (m.number || mIdx + 1) + ". " + m.title;
        b.addEventListener("click", () => {
          stopActiveSpeech();
          setPointer(surface.dataModel, activeIdxPath, mIdx);
          renderSurface();
        });
        pillRow.appendChild(b);
      });
      navRow.appendChild(pillRow);
      wrap.appendChild(navRow);

      const card = document.createElement("div");
      card.className = "a2ui-card a2ui-col";
      const headRow = document.createElement("div");
      headRow.className = "a2ui-row justify-between";
      const h2 = document.createElement("h2");
      h2.className = "a2ui-h2";
      const itemLabel = tClient(surface, isAnalysis ? "pillarPrefix" : "modulePrefix") + " ";
      h2.textContent = itemLabel + (mod.number || idx + 1) + ": " + mod.title;
      headRow.appendChild(h2);
      const badgeWrap = document.createElement("div");
      badgeWrap.className = "a2ui-row";
      if (mod.durationOrMeta) {
        const durBadge = document.createElement("span");
        durBadge.className = "a2ui-badge neutral";
        const durTxt = String(mod.durationOrMeta).trim();
        durBadge.textContent = durTxt.startsWith("⏱") ? durTxt : "⏱️ " + durTxt;
        badgeWrap.appendChild(durBadge);
      }
      if (mod.subtitleOrBasis) {
        const basisBadge = document.createElement("span");
        basisBadge.className = "a2ui-badge accent";
        basisBadge.textContent = mod.subtitleOrBasis;
        badgeWrap.appendChild(basisBadge);
      }
      if (badgeWrap.childNodes.length > 0) {
        headRow.appendChild(badgeWrap);
      }
      card.appendChild(headRow);

      const modImgSrc = resolveClientMediaUri(mod.imageUrl, surface);
      if (modImgSrc && isAllowedMediaUrl(modImgSrc)) {
        const fig = document.createElement("figure");
        fig.style.margin = "0";
        fig.style.borderRadius = "10px";
        fig.style.overflow = "hidden";
        fig.style.border = "1px solid var(--border)";
        fig.style.background = "var(--bg)";
        const figImg = document.createElement("img");
        figImg.src = String(modImgSrc);
        figImg.alt = String(mod.imageCaption || mod.title || "");
        figImg.loading = "lazy";
        figImg.style.width = "100%";
        figImg.style.aspectRatio = "16 / 9";
        figImg.style.objectFit = "cover";
        figImg.style.display = "block";
        figImg.addEventListener("error", () => {
          fig.style.display = "none";
        });
        fig.appendChild(figImg);
        const figCap = document.createElement("figcaption");
        figCap.style.padding = "8px 12px";
        figCap.style.fontSize = "12px";
        figCap.style.color = "var(--text-muted)";
        figCap.style.borderTop = "1px solid var(--border)";
        figCap.style.background = "var(--surface-subtle)";
        figCap.textContent =
          "🎨 " + String(mod.imageCaption || itemLabel + (mod.number || idx + 1) + ": " + mod.title);
        if (mod.imageAttribution && typeof mod.imageAttribution === "object" && mod.imageAttribution.license) {
          appendVisualAttributionBadge(figCap, mod.imageAttribution);
        }
        fig.appendChild(figCap);
        card.appendChild(fig);
      }

      const modOkfSources = getSurfaceOkfSources(surface);
      const modRejSources = getSurfaceRejectedSources(surface);
      const modUseStage2Urls = modOkfSources.length > 0;

      if (mod.diagram) {
        const diagHtml = renderFlowDiagramHtml(
          mod.diagram,
          modOkfSources,
          modRejSources,
          modUseStage2Urls
        );
        if (diagHtml) {
          const diagWrap = document.createElement("div");
          diagWrap.innerHTML = diagHtml;
          if (diagWrap.firstElementChild) {
            card.appendChild(diagWrap.firstElementChild);
          }
        }
      }

      if (mod.narration) {
        const narBox = document.createElement("div");
        narBox.className = "a2ui-body okf-md-body";
        narBox.style.padding = "14px 16px";
        narBox.style.background = "var(--surface-elevated)";
        narBox.style.borderRadius = "8px";
        narBox.style.border = "1px solid var(--border)";
        narBox.style.borderLeft = "4px solid var(--link)";
        narBox.style.whiteSpace = "normal";
        narBox.innerHTML = renderMarkdownBlock(
          mod.narration,
          modOkfSources,
          modRejSources,
          false,
          modUseStage2Urls
        );
        card.appendChild(narBox);

        const ttsPlayer = renderComponent(surface, {
          id: comp.id + "_tts_" + idx,
          component: "SpeechPlayer",
          "@catalogId": "https://a2ui.org/specification/v1_0/catalogs/icm-okf-v0.3/catalog.json",
          description: mod.title,
          ttsText: mod.spokenNarration || mod.narration,
          audioUrl: mod.audioUrl || "",
          voicesLabel: mod.audioVoices || "",
        });
        card.appendChild(ttsPlayer);
      }

      if (Array.isArray(mod.bullets) && mod.bullets.length > 0) {
        const ulWrap = document.createElement("div");
        ulWrap.className = "a2ui-col";
        const h4 = document.createElement("h4");
        h4.className = "a2ui-h4";
        h4.textContent = tClient(surface, isAnalysis ? "keyPointsAnalysis" : "keyPointsCourse");
        ulWrap.appendChild(h4);
        const ul = document.createElement("ul");
        ul.style.margin = "0";
        mod.bullets.forEach((bText) => {
          const li = document.createElement("li");
          li.innerHTML = renderInlineMarkdown(bText, modOkfSources, modRejSources, modUseStage2Urls);
          ul.appendChild(li);
        });
        ulWrap.appendChild(ul);
        card.appendChild(ulWrap);
      }

      if (mod.actionItem) {
        const actBox = document.createElement("div");
        actBox.className = "a2ui-callout ok";
        const actTitle = tClient(surface, isAnalysis ? "actionItemAnalysis" : "actionItemCourse");
        actBox.innerHTML =
          '<strong class="a2ui-callout-title ok">' +
          escapeHtml(actTitle) +
          "</strong><div class='okf-md-body' style='margin-top:4px'>" +
          renderMarkdownBlock(
            mod.actionItem,
            modOkfSources,
            modRejSources,
            false,
            modUseStage2Urls
          ) +
          "</div>";
        card.appendChild(actBox);
      }

      attachDeepResearchCitations(card, surface, "mod_" + idx, modOkfSources, modRejSources);
      wireStage2CitationLinks(card, surface);

      const pager = document.createElement("div");
      pager.className = "a2ui-row justify-between";
      const prevBtn = document.createElement("button");
      prevBtn.className = "a2ui-btn";
      prevBtn.disabled = idx === 0;
      prevBtn.textContent = tClient(surface, isAnalysis ? "prevModuleAnalysis" : "prevModuleCourse");
      prevBtn.addEventListener("click", () => {
        if (idx > 0) {
          stopActiveSpeech();
          setPointer(surface.dataModel, activeIdxPath, idx - 1);
          renderSurface();
        }
      });
      const nextBtn = document.createElement("button");
      nextBtn.className = "a2ui-btn primary";
      nextBtn.disabled = idx >= modules.length - 1;
      nextBtn.textContent = tClient(surface, isAnalysis ? "nextModuleAnalysis" : "nextModuleCourse");
      nextBtn.addEventListener("click", () => {
        if (idx < modules.length - 1) {
          stopActiveSpeech();
          setPointer(surface.dataModel, activeIdxPath, idx + 1);
          renderSurface();
        }
      });
      pager.appendChild(prevBtn);
      pager.appendChild(nextBtn);
      card.appendChild(pager);

      wrap.appendChild(card);
      return wrap;
    }

    if (type === "QuizRunner") {
      const wrap = document.createElement("div");
      wrap.className = "a2ui-col";
      const questions = resolvePointer(surface.dataModel, comp.questionsPath || "/stage2/quiz") || [];
      const answersPath = comp.answersPath || "/stage2/quizAnswers";
      const answers = resolvePointer(surface.dataModel, answersPath) || {};

      let answeredCount = 0;
      let correctCount = 0;
      questions.forEach((q) => {
        if (answers[q.id] !== undefined) {
          answeredCount++;
          const ansVal = Array.isArray(answers[q.id]) ? answers[q.id][0] : answers[q.id];
          if (String(ansVal) === String(q.correctValue)) correctCount++;
        }
      });

      const scoreCard = document.createElement("div");
      scoreCard.className = "a2ui-card a2ui-row justify-between";
      const scoreTitle = document.createElement("h2");
      scoreTitle.className = "a2ui-h2";
      scoreTitle.textContent = String(
        resolveDynamic(comp.title, surface, scopeData) || tClient(surface, "quizShortTitle")
      );
      const scoreBadge = document.createElement("span");
      scoreBadge.className = "a2ui-badge " + (correctCount === questions.length && questions.length > 0 ? "success" : "primary");
      scoreBadge.textContent = tClient(surface, "quizScoreBadge", {
        correct: correctCount,
        total: questions.length,
        answered: answeredCount,
      });
      scoreCard.appendChild(scoreTitle);
      scoreCard.appendChild(scoreBadge);
      wrap.appendChild(scoreCard);

      questions.forEach((q, qIdx) => {
        const qCard = document.createElement("div");
        qCard.className = "a2ui-card a2ui-col";
        const qHeadRow = document.createElement("div");
        qHeadRow.className = "a2ui-row justify-between";
        const qHead = document.createElement("h3");
        qHead.className = "a2ui-h3";
        qHead.innerHTML = renderInlineMarkdown((qIdx + 1) + ". " + q.question);
        qHeadRow.appendChild(qHead);
        if (q.sourceModule) {
          const srcModBadge = document.createElement("span");
          srcModBadge.className = "a2ui-badge neutral";
          srcModBadge.textContent = q.sourceModule;
          qHeadRow.appendChild(srcModBadge);
        }
        qCard.appendChild(qHeadRow);

        const picker = renderComponent(surface, {
          id: comp.id + "_q_" + q.id,
          component: "ChoicePicker",
          variant: "mutuallyExclusive",
          options: q.options,
          value: { "@path": answersPath + "/" + q.id },
        });
        qCard.appendChild(picker);

        const rawChosen = answers[q.id];
        const chosen = Array.isArray(rawChosen) ? rawChosen[0] : rawChosen;
        if (chosen !== undefined) {
          const quizOkfSources = getSurfaceOkfSources(surface);
          const quizRejSources = getSurfaceRejectedSources(surface);
          const isRight = String(chosen) === String(q.correctValue);
          const fb = document.createElement("div");
          fb.className = "a2ui-callout " + (isRight ? "ok" : "err");
          fb.innerHTML =
            '<strong class="a2ui-callout-title ' +
            (isRight ? "ok" : "err") +
            '">' +
            escapeHtml(tClient(surface, isRight ? "quizCorrect" : "quizIncorrect")) +
            "</strong> " +
            renderInlineMarkdown(
              q.explanation || "",
              quizOkfSources,
              quizRejSources,
              quizOkfSources.length > 0
            );
          attachDeepResearchCitations(fb, surface, "quiz_" + q.id, quizOkfSources, quizRejSources);
          wireStage2CitationLinks(fb, surface);
          qCard.appendChild(fb);
        }
        wrap.appendChild(qCard);
      });
      return wrap;
    }

    if (type === "CaseSimulator") {
      const isAnalysis = isAnalysisSurface(surface);
      const wrap = document.createElement("div");
      wrap.className = "a2ui-col";
      const cases = resolvePointer(surface.dataModel, comp.casesPath || "/stage2/cases") || [];
      const responsesPath = comp.responsesPath || "/stage2/caseResponses";
      const revealedPath = "/stage2/caseRevealed";
      const revealed = resolvePointer(surface.dataModel, revealedPath) || {};

      cases.forEach((c, cIdx) => {
        const card = document.createElement("div");
        card.className = "a2ui-card a2ui-col";
        const top = document.createElement("div");
        top.className = "a2ui-row justify-between";
        const h3 = document.createElement("h3");
        h3.className = "a2ui-h3";
        const casePrefix = tClient(surface, isAnalysis ? "scenarioPrefix" : "casePrefix") + " ";
        h3.textContent = casePrefix + (cIdx + 1) + ": " + c.title;
        top.appendChild(h3);
        if (c.basisOrContext) {
          const b = document.createElement("span");
          b.className = "a2ui-badge accent";
          b.textContent = c.basisOrContext;
          top.appendChild(b);
        }
        card.appendChild(top);

        const caseOkfSources = getSurfaceOkfSources(surface);
        const caseRejSources = getSurfaceRejectedSources(surface);
        const caseUseStage2Urls = caseOkfSources.length > 0;
        const scen = document.createElement("div");
        scen.className = "a2ui-body okf-md-body";
        scen.style.whiteSpace = "normal";
        scen.innerHTML = renderMarkdownBlock(
          c.scenario,
          caseOkfSources,
          caseRejSources,
          false,
          caseUseStage2Urls
        );
        card.appendChild(scen);

        const tf = renderComponent(surface, {
          id: comp.id + "_input_" + c.id,
          component: "TextField",
          variant: "longText",
          label: tClient(surface, isAnalysis ? "caseResponseLabelAnalysis" : "caseResponseLabelCourse"),
          placeholder: tClient(
            surface,
            isAnalysis ? "caseResponsePlaceholderAnalysis" : "caseResponsePlaceholderCourse"
          ),
          value: { "@path": responsesPath + "/" + c.id },
        });
        card.appendChild(tf);

        const isRev = Boolean(revealed[c.id]);
        if (c.recommendedAction) {
          const toggleBtn = document.createElement("button");
          toggleBtn.className = "a2ui-btn";
          toggleBtn.textContent = tClient(
            surface,
            isRev ? "hideRecommendedAction" : "showRecommendedAction"
          );
          toggleBtn.addEventListener("click", () => {
            setPointer(surface.dataModel, revealedPath + "/" + c.id, !isRev);
            renderSurface();
          });
          card.appendChild(toggleBtn);

          if (isRev) {
            const rec = document.createElement("div");
            rec.className = "a2ui-callout ok";
            const recHeader = tClient(surface, "recommendedActionHeader");
            rec.innerHTML =
              '<strong class="a2ui-callout-title ok">' +
              escapeHtml(recHeader) +
              "</strong><div class='okf-md-body' style='margin-top:6px'>" +
              renderMarkdownBlock(
                c.recommendedAction,
                caseOkfSources,
                caseRejSources,
                false,
                caseUseStage2Urls
              ) +
              "</div>";
            card.appendChild(rec);
          }
        }
        attachDeepResearchCitations(card, surface, "case_" + c.id, caseOkfSources, caseRejSources);
        wireStage2CitationLinks(card, surface);
        wrap.appendChild(card);
      });
      return wrap;
    }

    if (type === "FlowDiagram") {
      const rawDiagramObj = comp.diagram !== undefined ? resolveDynamic(comp.diagram, surface, scopeData, itemIndex) : null;
      const rawMermaid = comp.mermaid !== undefined ? resolveDynamic(comp.mermaid, surface, scopeData, itemIndex) : "";
      const rawNodes = comp.nodes !== undefined ? resolveDynamic(comp.nodes, surface, scopeData, itemIndex) : null;
      const rawEdges = comp.edges !== undefined ? resolveDynamic(comp.edges, surface, scopeData, itemIndex) : null;
      const rawTitle = comp.title !== undefined ? resolveDynamic(comp.title, surface, scopeData, itemIndex) : "";
      const rawDir = comp.direction !== undefined ? resolveDynamic(comp.direction, surface, scopeData, itemIndex) : "";
      const effectiveSpec =
        rawDiagramObj && typeof rawDiagramObj === "object"
          ? Object.assign(
              {},
              rawDiagramObj,
              rawTitle ? { title: String(rawTitle) } : {},
              rawDir ? { direction: String(rawDir) } : {}
            )
          : Array.isArray(rawNodes) && rawNodes.length > 0
            ? {
                title: rawTitle ? String(rawTitle) : "",
                direction: rawDir ? String(rawDir) : "TD",
                nodes: rawNodes,
                edges: Array.isArray(rawEdges) ? rawEdges : [],
              }
            : typeof rawMermaid === "string" && rawMermaid.trim()
              ? {
                  title: rawTitle ? String(rawTitle) : "",
                  direction: rawDir ? String(rawDir) : "",
                  mermaid: rawMermaid,
                }
              : null;
      const diagSources = getSurfaceOkfSources(surface);
      const diagRej = getSurfaceRejectedSources(surface);
      const rendered = effectiveSpec
        ? renderFlowDiagramHtml(effectiveSpec, diagSources, diagRej, diagSources.length > 0)
        : "";
      const holder = document.createElement("div");
      if (!rendered) {
        holder.style.display = "none";
        return holder;
      }
      holder.innerHTML = rendered;
      const diagRoot = holder.firstElementChild || holder;
      attachDeepResearchCitations(diagRoot, surface, "flow_" + comp.id, diagSources, diagRej);
      wireStage2CitationLinks(diagRoot, surface);
      return diagRoot;
    }

    if (type === "VerdictScorecard") {
      const verdictObj =
        comp.verdict !== undefined
          ? resolveDynamic(comp.verdict, surface, scopeData, itemIndex)
          : resolvePointer(surface.dataModel, comp.verdictPath || "/stage2/verdict");
      const rawTitle =
        comp.title !== undefined
          ? resolveDynamic(comp.title, surface, scopeData, itemIndex)
          : tAdjClient(surface, "verdictCardTitle");
      const vSources = getSurfaceOkfSources(surface);
      const vRej = getSurfaceRejectedSources(surface);
      const rendered =
        verdictObj && typeof verdictObj === "object"
          ? renderVerdictScorecardHtml(
              verdictObj,
              rawTitle ? String(rawTitle) : "",
              surface,
              vSources,
              vRej,
              vSources.length > 0
            )
          : "";
      const holder = document.createElement("div");
      if (!rendered) {
        holder.style.display = "none";
        return holder;
      }
      holder.innerHTML = rendered;
      const verdictRoot = holder.firstElementChild || holder;
      const activeRunScope = String(resolvePointer(surface.dataModel, "/meta/runId") || "");
      attachDeepResearchCitations(
        verdictRoot,
        surface,
        "verdict_" + (activeRunScope ? activeRunScope + "_" : "") + comp.id,
        vSources,
        vRej
      );
      wireStage2CitationLinks(verdictRoot, surface);
      return verdictRoot;
    }

    if (type === "OkfMarkdown") {
      const defaultVerifier = tClient(surface, "defaultVerifierActor") || "human:reviewer";
      const outerWrap = document.createElement("div");
      outerWrap.className = "okf-md-outer";
      const wrap = document.createElement("div");
      wrap.className = "okf-md-container okf-split";
      const bodyMd = String(resolveDynamic(comp.body, surface, scopeData) || "");
      const sources = resolveDynamic(comp.sources, surface, scopeData) || [];
      const trustTier = String(resolveDynamic(comp.trustTier, surface, scopeData) || "unverified");
      const statusVal = String(resolvePointer(surface.dataModel, "/okf/status") || "draft");
      const isStale = Boolean(resolveDynamic(comp.isStale, surface, scopeData));
      const editModePath = "/okf/editMode";
      const isEditing = Boolean(resolvePointer(surface.dataModel, editModePath));
      const viewingStub = Boolean(resolvePointer(surface.dataModel, "/okf/viewingStubConcept"));
      if (resolvePointer(surface.dataModel, "/okf/rejectedSources") === undefined) {
        setPointer(surface.dataModel, "/okf/rejectedSources", []);
      }
      if (resolvePointer(surface.dataModel, "/okf/replacedSources") === undefined) {
        setPointer(surface.dataModel, "/okf/replacedSources", {});
      }
      if (resolvePointer(surface.dataModel, "/okf/replaceOpenSources") === undefined) {
        setPointer(surface.dataModel, "/okf/replaceOpenSources", {});
      }
      if (resolvePointer(surface.dataModel, "/okf/addedSources") === undefined) {
        setPointer(surface.dataModel, "/okf/addedSources", []);
      }
      if (resolvePointer(surface.dataModel, "/okf/adjudicationDecisions") === undefined) {
        setPointer(surface.dataModel, "/okf/adjudicationDecisions", {});
      }
      const adjudications = Array.isArray(resolvePointer(surface.dataModel, "/okf/adjudications"))
        ? resolvePointer(surface.dataModel, "/okf/adjudications")
        : [];
      const rejectedSources = (resolvePointer(surface.dataModel, "/okf/rejectedSources") || []).map(String);
      const rejectedSet = new Set(rejectedSources);
      const replacedSources = resolvePointer(surface.dataModel, "/okf/replacedSources") || {};
      const replaceOpenSources = resolvePointer(surface.dataModel, "/okf/replaceOpenSources") || {};
      const addedSources = resolvePointer(surface.dataModel, "/okf/addedSources") || [];
      const activeSourcesList = sources.filter(function (s) {
        return s && !rejectedSet.has(String(s.id || ""));
      });
      const activeSourceCount = activeSourcesList.length;
      const replacedSourceCount = Object.keys(replacedSources).filter(function (k) {
        const tgt = String(replacedSources[k] || "").trim();
        return Boolean(tgt) && tgt !== k && !rejectedSet.has(tgt);
      }).length;
      const curationPrompts = buildCurationPrompts(surface);

      function bindCopyBtn(btn, getText, defaultLabel) {
        btn.addEventListener("click", function () {
          copyTextToStudioClipboard(getText());
          btn.textContent = tClient(surface, "copiedFeedback");
          setTimeout(function () {
            btn.textContent = defaultLabel;
          }, 1800);
        });
      }

      if (!viewingStub) {
        const curationBanner = document.createElement("div");
        curationBanner.className = "a2ui-card okf-curation-banner curation-card";
        curationBanner.id = "okf-curation-banner";

        const bannerTop = document.createElement("div");
        bannerTop.className = "a2ui-row justify-between";
        const bannerLeft = document.createElement("div");
        bannerLeft.className = "a2ui-row";
        const isStage1OnlyBanner = Boolean(resolvePointer(surface.dataModel, "/meta/isStage1Only"));
        const bannerTitle = document.createElement("strong");
        bannerTitle.className = "okf-curation-title";
        bannerTitle.textContent = tClient(
          surface,
          isStage1OnlyBanner ? "intermissionBannerStage1" : "intermissionBannerFull"
        );
        bannerLeft.appendChild(bannerTitle);

        const statusChip = document.createElement("span");
        statusChip.className = "a2ui-badge " + (statusVal === "stable" ? "success" : "warn");
        statusChip.textContent = "status: " + statusVal;
        bannerLeft.appendChild(statusChip);

        const trustChip = document.createElement("span");
        trustChip.className = "a2ui-badge " + (trustTier === "human-reviewed" ? "accent" : "primary");
        trustChip.textContent = "trust: " + trustTier;
        bannerLeft.appendChild(trustChip);

        const activeChip = document.createElement("span");
        activeChip.className = "a2ui-badge primary";
        activeChip.textContent = tClient(surface, "activeSourcesChip", { count: activeSourceCount });
        bannerLeft.appendChild(activeChip);

        if (rejectedSources.length > 0) {
          const rejChip = document.createElement("span");
          rejChip.className = "a2ui-badge danger";
          rejChip.textContent = tClient(surface, "rejectedSourcesChip", { count: rejectedSources.length });
          bannerLeft.appendChild(rejChip);
        }
        if (replacedSourceCount > 0) {
          const replChip = document.createElement("span");
          replChip.className = "a2ui-badge accent";
          replChip.textContent = tClient(surface, "replacedSourcesChip", { count: replacedSourceCount });
          bannerLeft.appendChild(replChip);
        }
        if (addedSources.length > 0) {
          const addChip = document.createElement("span");
          addChip.className = "a2ui-badge success";
          addChip.textContent = tClient(surface, "addedSourcesChip", { count: addedSources.length });
          bannerLeft.appendChild(addChip);
        }
        if (adjudications.length > 0) {
          const adjSummaryNow = collectStudioAdjudicationMaps(surface);
          const adjChip = document.createElement("span");
          adjChip.className = "a2ui-badge okf-adj-counter-chip";
          adjChip.id = "okf-adj-counter-chip";
          adjChip.textContent = formatAdjudicationCounterText(surface, adjSummaryNow);
          adjChip.addEventListener("click", function () {
            const firstBar =
              typeof document !== "undefined" && document.querySelector
                ? document.querySelector(".okf-adj-bar")
                : null;
            if (firstBar && firstBar.scrollIntoView) {
              firstBar.scrollIntoView({ behavior: "smooth", block: "center" });
            }
          });
          bannerLeft.appendChild(adjChip);
        }

        const jumpSourcesBtn = document.createElement("button");
        jumpSourcesBtn.type = "button";
        jumpSourcesBtn.className = "a2ui-btn";
        jumpSourcesBtn.id = "okf-jump-sources-btn";
        jumpSourcesBtn.style.padding = "3px 9px";
        jumpSourcesBtn.style.fontSize = "11.5px";
        jumpSourcesBtn.textContent = tClient(surface, "jumpToSourcesBtn", { count: sources.length });
        jumpSourcesBtn.addEventListener("click", function () {
          const panelEl = document.getElementById("okf-sources-panel");
          if (panelEl && panelEl.scrollIntoView) {
            panelEl.scrollIntoView({ behavior: "smooth", block: "start" });
          }
        });
        bannerLeft.appendChild(jumpSourcesBtn);

        const bannerRight = document.createElement("div");
        bannerRight.className = "a2ui-row";

        const verifierWrap = document.createElement("label");
        verifierWrap.className = "a2ui-row";
        verifierWrap.style.gap = "6px";
        verifierWrap.style.fontSize = "12px";
        verifierWrap.style.color = "var(--text-secondary)";
        verifierWrap.textContent = tClient(surface, "verifierLabel");
        const verifierInput = document.createElement("input");
        verifierInput.type = "text";
        verifierInput.className = "a2ui-input";
        verifierInput.id = "okf-verifier-actor-input";
        verifierInput.style.width = "175px";
        verifierInput.style.padding = "4px 8px";
        verifierInput.style.fontSize = "12px";
        let initialVerifier = String(resolvePointer(surface.dataModel, "/okf/verifierActor") || "").trim();
        const isMachineActorStr = function (actorStr) {
          if (!actorStr) return false;
          return (
            /^(?:process|team):/i.test(actorStr) ||
            /^icm-co-architect\b/i.test(actorStr) ||
            (!/^human:/i.test(actorStr) && actorStr.indexOf("/") !== -1)
          );
        };
        if (
          !initialVerifier ||
          isMachineActorStr(initialVerifier) ||
          initialVerifier === defaultVerifier ||
          initialVerifier === "human:reviewer"
        ) {
          if (isMachineActorStr(initialVerifier)) {
            initialVerifier = "";
          }
          try {
            const savedV =
              typeof localStorage !== "undefined"
                ? String(localStorage.getItem("icm_a2ui_verifier_actor") || "").trim()
                : "";
            if (savedV && !isMachineActorStr(savedV)) initialVerifier = savedV;
          } catch (_e) {}
        }
        const resolvedHumanVerifier = initialVerifier || defaultVerifier;
        verifierInput.value = resolvedHumanVerifier;
        setPointer(surface.dataModel, "/okf/verifierActor", resolvedHumanVerifier);
        verifierInput.placeholder = tClient(surface, "verifierPlaceholder");
        verifierInput.addEventListener("input", function () {
          const val = String(verifierInput.value || "").trim();
          setPointer(surface.dataModel, "/okf/verifierActor", val);
          try {
            if (typeof localStorage !== "undefined" && val && !isMachineActorStr(val)) {
              localStorage.setItem("icm_a2ui_verifier_actor", val);
            }
          } catch (_e) {}
          const updated = buildCurationPrompts(surface);
          const agyEl = document.getElementById("okf-curation-agy-text");
          if (agyEl) agyEl.textContent = updated.agyText;
          const cliEl = document.getElementById("okf-curation-cli-text");
          if (cliEl) cliEl.textContent = updated.cliText;
        });
        verifierWrap.appendChild(verifierInput);
        bannerRight.appendChild(verifierWrap);

        const canPingPong = Boolean(resolvePointer(surface.dataModel, "/meta/canPingPong"));
        if (canPingPong) {
          const pingPongLabel = tClient(surface, "approveAndSendBtn");
          const pingPongBtn = document.createElement("button");
          pingPongBtn.className = "a2ui-btn primary okf-pingpong-btn";
          pingPongBtn.id = "okf-pingpong-agy-btn";
          pingPongBtn.textContent = pingPongLabel;
          pingPongBtn.addEventListener("click", function () {
            const rawInputActor = String(
              verifierInput.value || resolvePointer(surface.dataModel, "/okf/verifierActor") || ""
            ).trim();
            const normalizedHumanActor =
              !rawInputActor || isMachineActorStr(rawInputActor)
                ? String(defaultVerifier || "human:reviewer").replace(/\s+/g, "-")
                : /^human:/i.test(rawInputActor)
                  ? "human:" + rawInputActor.replace(/^human:/i, "").trim().replace(/\s+/g, "-")
                  : "human:" + rawInputActor.replace(/\s+/g, "-");
            setPointer(surface.dataModel, "/okf/verifierActor", normalizedHumanActor);
            const currentPrompts = buildCurationPrompts(surface);
            const adjMaps = collectStudioAdjudicationMaps(surface);
            const payloadObj = {
              runId: String(resolvePointer(surface.dataModel, "/meta/runId") || ""),
              verifierActor: normalizedHumanActor,
              rejectedSources: (resolvePointer(surface.dataModel, "/okf/rejectedSources") || []).map(String),
              replacedSources: resolvePointer(surface.dataModel, "/okf/replacedSources") || {},
              addedSources: resolvePointer(surface.dataModel, "/okf/addedSources") || [],
              resolvedAdjudications: adjMaps.resolvedAdjudications,
              deferredAdjudications: adjMaps.deferredAdjudications,
              adjudicationNotes: adjMaps.adjudicationNotes,
              agyText: currentPrompts.agyText,
              cliText: currentPrompts.cliText,
              timestamp: new Date().toISOString(),
            };
            const jsonStr = JSON.stringify(payloadObj);
            const rpcCallObj = {
              version: "1.0",
              callAgentFunction: {
                surfaceId: surface.surfaceId,
                functionCallId: "verify_" + Date.now(),
                callFunction: {
                  "@call": "verifyOkfSources",
                  catalogId: "https://a2ui.org/specification/v1_0/catalogs/icm-okf-v0.3/catalog.json",
                  args: payloadObj,
                },
              },
            };
            actionLog.unshift(rpcCallObj);
            const rawPingPongEndpoint = String(
              resolvePointer(surface.dataModel, "/meta/pingPongUrl") ||
                (payload && payload.pingPongUrl) ||
                "http://127.0.0.1:44820/ping-pong"
            );
            const transportTargets = buildPingPongTransportTargets(rawPingPongEndpoint, payloadObj);
            if (typeof navigator !== "undefined" && navigator.clipboard && navigator.clipboard.writeText) {
              navigator.clipboard.writeText(currentPrompts.agyText).catch(function () {});
            }
            pingPongBtn.textContent = tClient(surface, "sendingToAgyBtn");

            let settled = false;
            function markDelivered() {
              if (settled) return;
              settled = true;
              pingPongBtn.textContent = tClient(surface, "sentToAgyBtn");
            }
            function markClipboardFallback() {
              if (settled) return;
              settled = true;
              pingPongBtn.textContent = tClient(surface, "copiedPasteInChatBtn");
            }

            const fetchOpts = {
              method: "POST",
              mode: "cors",
              headers: { "Content-Type": "text/plain;charset=utf-8" },
              body: JSON.stringify(rpcCallObj),
            };
            let abortTimer = null;
            if (typeof AbortController !== "undefined") {
              const ctrl = new AbortController();
              fetchOpts.signal = ctrl.signal;
              abortTimer = setTimeout(function () {
                try {
                  ctrl.abort();
                } catch (_e) {}
              }, 2500);
            }

            fetch(transportTargets.postUrl, fetchOpts)
              .then(function (res) {
                if (abortTimer) clearTimeout(abortTimer);
                if (res && res.ok) {
                  markDelivered();
                } else {
                  throw new Error("Non-OK Ping-Pong status");
                }
              })
              .catch(function () {
                if (abortTimer) clearTimeout(abortTimer);
                try {
                  const img = new Image();
                  const beaconTimer = setTimeout(function () {
                    markClipboardFallback();
                  }, 900);
                  img.onload = function () {
                    clearTimeout(beaconTimer);
                    markDelivered();
                  };
                  img.onerror = function () {
                    clearTimeout(beaconTimer);
                    markClipboardFallback();
                  };
                  img.src = transportTargets.gifBeaconUrl;
                } catch (_e) {
                  markClipboardFallback();
                }
              });
          });
          bannerRight.appendChild(pingPongBtn);
        }

        const copyAgyLabel = tClient(surface, "copyReplyForAgyBtn");
        const copyAgyBtn = document.createElement("button");
        copyAgyBtn.className = canPingPong ? "a2ui-btn" : "a2ui-btn primary";
        copyAgyBtn.id = "okf-copy-agy-btn";
        copyAgyBtn.textContent = copyAgyLabel;
        bindCopyBtn(
          copyAgyBtn,
          function () {
            return String(resolvePointer(surface.dataModel, "/okf/curationAgyText") || curationPrompts.agyText);
          },
          copyAgyLabel
        );

        const copyCliLabel = tClient(surface, "copyCliCommandBtn");
        const copyCliBtn = document.createElement("button");
        copyCliBtn.className = "a2ui-btn";
        copyCliBtn.id = "okf-copy-cli-btn";
        copyCliBtn.textContent = copyCliLabel;
        bindCopyBtn(
          copyCliBtn,
          function () {
            return String(resolvePointer(surface.dataModel, "/okf/curationCliText") || curationPrompts.cliText);
          },
          copyCliLabel
        );

        bannerRight.appendChild(copyAgyBtn);
        bannerRight.appendChild(copyCliBtn);
        bannerTop.appendChild(bannerLeft);
        bannerTop.appendChild(bannerRight);
        curationBanner.appendChild(bannerTop);

        const agyBox = document.createElement("div");
        agyBox.className = "okf-curation-prompt-box";
        agyBox.id = "okf-curation-agy-text";
        agyBox.textContent = curationPrompts.agyText;
        curationBanner.appendChild(agyBox);

        const cliBox = document.createElement("div");
        cliBox.className = "okf-curation-prompt-box";
        cliBox.id = "okf-curation-cli-text";
        cliBox.textContent = curationPrompts.cliText;
        curationBanner.appendChild(cliBox);

        outerWrap.appendChild(curationBanner);
      }

      const mainCard = document.createElement("div");
      mainCard.className = "a2ui-card a2ui-col";
      const toolbar = document.createElement("div");
      toolbar.className = "a2ui-row justify-between";
      const leftHead = document.createElement("div");
      leftHead.className = "a2ui-row";
      const tTitle = document.createElement("h3");
      tTitle.className = "a2ui-h3";
      tTitle.textContent = String(
        resolveDynamic(comp.title, surface, scopeData) ||
          tClient(surface, "stage1KnowledgeBaseTitle")
      );
      const trustBadge = document.createElement("span");
      trustBadge.className = "a2ui-badge " + (trustTier === "human-reviewed" ? "accent" : "primary");
      trustBadge.textContent = "trust: " + trustTier;
      const freshBadge = document.createElement("span");
      freshBadge.className = "a2ui-badge " + (isStale ? "danger" : "success");
      freshBadge.textContent = isStale ? "stale" : "fresh";
      leftHead.appendChild(tTitle);
      leftHead.appendChild(trustBadge);
      leftHead.appendChild(freshBadge);

      const rightActions = document.createElement("div");
      rightActions.className = "a2ui-row";
      if (viewingStub) {
        const activeCid = String(resolvePointer(surface.dataModel, "/okf/activeConceptId") || "");
        const cMeta = bundleGraph.conceptMeta && bundleGraph.conceptMeta[activeCid];
        const currentRunId = String(resolvePointer(surface.dataModel, "/meta/runId") || "");
        if (cMeta && cMeta.runId && cMeta.runId !== currentRunId && bundleRuns.some((r) => r.runId === cMeta.runId)) {
          const switchRunBtn = document.createElement("button");
          switchRunBtn.className = "a2ui-btn success";
          switchRunBtn.id = "okf-md-switch-run-btn";
          switchRunBtn.textContent = tClient(surface, "switchToRunWithId", { id: cMeta.runId });
          switchRunBtn.addEventListener("click", () => {
            switchActiveRun(surface, cMeta.runId);
          });
          rightActions.appendChild(switchRunBtn);
        }
        const backPrimaryBtn = document.createElement("button");
        backPrimaryBtn.className = "a2ui-btn primary";
        backPrimaryBtn.id = "okf-md-back-primary-btn";
        backPrimaryBtn.textContent = tClient(surface, "backToPrimaryConcept");
        backPrimaryBtn.addEventListener("click", () => {
          const primaryCid =
            resolvePointer(surface.dataModel, "/okf/primaryConceptId") ||
            "research/current";
          navigateOkfMarkdownConcept(surface, primaryCid);
          renderSurface();
        });
        rightActions.appendChild(backPrimaryBtn);
      }

      const editBtn = document.createElement("button");
      editBtn.className = "a2ui-btn";
      editBtn.textContent = tClient(
        surface,
        isEditing ? "previewOkfMarkdownBtn" : "editOkfMarkdownBtn"
      );
      editBtn.addEventListener("click", () => {
        if (isEditing) {
          syncOkfBodyToChecklist(surface);
        }
        setPointer(surface.dataModel, editModePath, !isEditing);
        renderSurface();
      });
      rightActions.appendChild(editBtn);
      toolbar.appendChild(leftHead);
      toolbar.appendChild(rightActions);
      mainCard.appendChild(toolbar);

      if (isEditing) {
        const editor = renderComponent(surface, {
          id: comp.id + "_editor",
          component: "TextField",
          variant: "longText",
          label: tClient(surface, "editableMarkdownLabel"),
          value: comp.body,
        });
        const ta = editor.querySelector("textarea");
        if (ta) {
          ta.rows = 22;
          ta.addEventListener("input", () => {
            syncOkfBodyToChecklist(surface);
          });
        }
        mainCard.appendChild(editor);
      } else {
        const mdBody = document.createElement("div");
        mdBody.className = "okf-md-body";
        mdBody.innerHTML = renderMarkdownBlock(bodyMd, sources, rejectedSources);
        const okfScopeKey =
          "okf_" +
          String(
            resolvePointer(surface.dataModel, "/okf/activeConceptId") ||
              resolvePointer(surface.dataModel, "/okf/primaryConceptId") ||
              "main"
          );
        attachDeepResearchCitations(mdBody, surface, okfScopeKey, sources, rejectedSources);
        // Wire internal /research/*.md concept links & fallback [^id] footnote scroll/highlight
        mdBody.querySelectorAll("a[href]").forEach((a) => {
          if (a.classList.contains("dr-cite-card")) return;
          const href = a.getAttribute("href") || "";
          const fnId = a.getAttribute("data-fn");
          if (fnId) {
            if (
              a.parentElement &&
              !a.parentElement.classList.contains("fn-rejected") &&
              a.closest("[data-dr-wired='1']")
            ) {
              return;
            }
            a.addEventListener("click", (e) => {
              e.preventDefault();
              const targetEl = document.getElementById("okf-src-" + fnId);
              if (targetEl) {
                targetEl.hidden = false;
                document.querySelectorAll(".okf-source-card").forEach((el) => el.classList.remove("highlight"));
                targetEl.classList.add("highlight");
                targetEl.scrollIntoView({ behavior: "smooth", block: "nearest" });
              }
            });
            return;
          }
          const activeCid =
            resolvePointer(surface.dataModel, "/okf/activeConceptId") ||
            resolvePointer(surface.dataModel, "/okf/primaryConceptId") ||
            "research/current";
          const conceptId = resolveClientConceptId(href, activeCid);
          if (conceptId) {
            a.classList.add("okf-concept-link");
            a.addEventListener("click", (e) => {
              e.preventDefault();
              navigateOkfMarkdownConcept(surface, conceptId, (a.textContent || conceptId).trim());
              renderSurface();
            });
          }
        });
        if (!viewingStub && adjudications.length > 0) {
          const decMapNow = resolvePointer(surface.dataModel, "/okf/adjudicationDecisions") || {};
          const refreshBannerLive = function () {
            const updatedPrompts = buildCurationPrompts(surface);
            if (typeof document !== "undefined" && document.getElementById) {
              const agyBoxEl = document.getElementById("okf-curation-agy-text");
              if (agyBoxEl) agyBoxEl.textContent = updatedPrompts.agyText;
              const cliBoxEl = document.getElementById("okf-curation-cli-text");
              if (cliBoxEl) cliBoxEl.textContent = updatedPrompts.cliText;
              const adjChipEl = document.getElementById("okf-adj-counter-chip");
              if (adjChipEl) {
                adjChipEl.textContent = formatAdjudicationCounterText(
                  surface,
                  collectStudioAdjudicationMaps(surface)
                );
              }
            }
          };

          const buildAdjudicationActionBar = function (item) {
            const itemId = String(item.id || "");
            const itemKind = String(item.kind || "open-gap");
            const dec =
              decMapNow[itemId] && typeof decMapNow[itemId] === "object"
                ? decMapNow[itemId]
                : {
                    status: item.status || "open",
                    selected: item.selected || "",
                    note: item.note || "",
                  };
            const curStatus = String(dec.status || "open");
            const curSelected = String(dec.selected || "");
            const curNote = String(dec.note || "");
            const decidedBy = String(dec.decided_by || item.decided_by || "").trim();

            const bar = document.createElement("div");
            bar.className = "okf-adj-bar";
            bar.setAttribute("data-adj-id", itemId);
            bar.setAttribute("data-adj-kind", itemKind);
            bar.setAttribute("data-adj-status", curStatus);

            if (curStatus === "resolved" || curStatus === "check-later") {
              const badgeRow = document.createElement("div");
              badgeRow.className = "okf-adj-pills-row";
              const badge = document.createElement("span");
              badge.className =
                "okf-adj-badge " + (curStatus === "resolved" ? "is-resolved" : "is-deferred");
              if (curStatus === "resolved") {
                let dispSel = curSelected;
                const replMatch = dispSel.match(/^replace:([^=]+)=(.+)$/i);
                if (replMatch) {
                  dispSel = replMatch[1] + " → " + replMatch[2];
                } else if (dispSel === "resolved") {
                  dispSel = curNote || "";
                }
                badge.textContent =
                  "✓ " +
                  tAdjClient(surface, "adjudicateResolved") +
                  (dispSel ? ": " + dispSel : "") +
                  (decidedBy ? " (" + decidedBy + ")" : "");
              } else {
                badge.textContent =
                  "⏳ " +
                  tAdjClient(surface, "adjudicateCheckLater") +
                  (curNote ? ": " + curNote : "") +
                  (decidedBy ? " (" + decidedBy + ")" : "");
              }
              badgeRow.appendChild(badge);
              bar.appendChild(badgeRow);
            }

            if (itemKind === "source-switch") {
              const pillsRow = document.createElement("div");
              pillsRow.className = "okf-adj-pills-row";
              const opts = Array.isArray(item.options) ? item.options : [];
              let primaryOldId = "source";
              if (opts[0] && opts[0].replaceSource && opts[0].replaceSource.oldId) {
                primaryOldId = String(opts[0].replaceSource.oldId);
              } else if (opts[0] && /^replace:([^=]+)=/i.test(String(opts[0].value || ""))) {
                primaryOldId = String(opts[0].value).replace(/^replace:([^=]+)=.*$/i, "$1");
              }
              let matchedPresetSwitch = false;
              opts.forEach(function (opt) {
                if (!opt) return;
                const rs = opt.replaceSource || null;
                const oldId = String((rs && rs.oldId) || primaryOldId).trim();
                const newTarget = String((rs && rs.newTarget) || "").trim();
                const optVal = String(
                  opt.value || (oldId && newTarget ? "replace:" + oldId + "=" + newTarget : "")
                ).trim();
                const isSel = curStatus === "resolved" && curSelected === optVal;
                if (isSel) matchedPresetSwitch = true;
                const swBtn = document.createElement("button");
                swBtn.type = "button";
                swBtn.className = "okf-adj-pill" + (isSel ? " is-selected" : "");
                swBtn.setAttribute("data-adj-action", "approve-switch");
                swBtn.textContent =
                  "⇄ " +
                  tAdjClient(surface, "adjudicateApproveSwitch") +
                  (oldId && newTarget
                    ? " (" + oldId + " → " + newTarget + ")"
                    : opt.label
                      ? " (" + opt.label + ")"
                      : "");
                swBtn.addEventListener("click", function () {
                  if (isSel) {
                    adjudicateItemInStudio(surface, itemId, { status: "open" });
                  } else {
                    adjudicateItemInStudio(surface, itemId, {
                      status: "resolved",
                      selected: optVal,
                      ...(oldId && newTarget
                        ? { replaceSource: { oldId: oldId, newTarget: newTarget } }
                        : {}),
                    });
                  }
                });
                pillsRow.appendChild(swBtn);
              });

              const deferBtn = document.createElement("button");
              deferBtn.type = "button";
              deferBtn.className =
                "okf-adj-pill" + (curStatus === "check-later" ? " is-deferred" : "");
              deferBtn.setAttribute("data-adj-action", "check-later");
              deferBtn.textContent = "⏳ " + tAdjClient(surface, "adjudicateCheckLater");
              deferBtn.addEventListener("click", function () {
                adjudicateItemInStudio(surface, itemId, {
                  status: curStatus === "check-later" ? "open" : "check-later",
                });
              });
              pillsRow.appendChild(deferBtn);
              bar.appendChild(pillsRow);

              const urlRow = document.createElement("div");
              urlRow.className = "okf-adj-note-row";
              const urlInput = document.createElement("input");
              urlInput.type = "url";
              urlInput.className = "okf-adj-note-input okf-adj-url-input";
              urlInput.placeholder = tAdjClient(surface, "adjudicateReplaceUrlPlaceholder");
              if (
                curStatus === "resolved" &&
                !matchedPresetSwitch &&
                /^replace:[^=]+=(.+)$/i.test(curSelected)
              ) {
                urlInput.value = curSelected.replace(/^replace:[^=]+=/i, "");
              }
              const useUrlBtn = document.createElement("button");
              useUrlBtn.type = "button";
              useUrlBtn.className = "okf-adj-pill";
              useUrlBtn.setAttribute("data-adj-action", "use-url");
              useUrlBtn.textContent = "⇄ " + tAdjClient(surface, "useUrlBtn");
              const applyCustomSwitchUrl = function () {
                const customUrl = String(urlInput.value || "").trim();
                if (!customUrl) return;
                adjudicateItemInStudio(surface, itemId, {
                  status: "resolved",
                  selected: "replace:" + primaryOldId + "=" + customUrl,
                  replaceSource: { oldId: primaryOldId, newTarget: customUrl },
                });
              };
              useUrlBtn.addEventListener("click", applyCustomSwitchUrl);
              urlInput.addEventListener("keydown", function (ev) {
                if (ev && ev.key === "Enter") {
                  ev.preventDefault();
                  applyCustomSwitchUrl();
                }
              });
              urlRow.appendChild(urlInput);
              urlRow.appendChild(useUrlBtn);
              bar.appendChild(urlRow);
            } else if (itemKind === "select-value") {
              const pillsRow = document.createElement("div");
              pillsRow.className = "okf-adj-pills-row";
              const opts = Array.isArray(item.options) ? item.options : [];
              let anyPillSelected = false;
              opts.forEach(function (opt) {
                if (!opt) return;
                const optVal = String(
                  opt.value !== undefined ? opt.value : opt.label || ""
                ).trim();
                const isSel = curStatus === "resolved" && curSelected === optVal;
                if (isSel) anyPillSelected = true;
                const optBtn = document.createElement("button");
                optBtn.type = "button";
                optBtn.className = "okf-adj-pill" + (isSel ? " is-selected" : "");
                optBtn.setAttribute("data-adj-action", "select-option");
                optBtn.setAttribute("data-adj-value", optVal);
                const sids = Array.isArray(opt.sourceIds) ? opt.sourceIds.filter(Boolean) : [];
                const rawLbl = String(opt.label || optVal);
                const citeSuffix =
                  sids.length > 0 && sids.length <= 2 && rawLbl.indexOf("[") === -1
                    ? " [" + sids.join(", ") + "]"
                    : "";
                optBtn.textContent = "✓ " + rawLbl + citeSuffix;
                if (sids.length > 0) {
                  optBtn.title = rawLbl + " [" + sids.join(", ") + "]";
                }
                optBtn.addEventListener("click", function () {
                  if (isSel) {
                    adjudicateItemInStudio(surface, itemId, { status: "open" });
                  } else {
                    adjudicateItemInStudio(surface, itemId, {
                      status: "resolved",
                      selected: optVal,
                    });
                  }
                });
                pillsRow.appendChild(optBtn);
              });

              const deferBtn = document.createElement("button");
              deferBtn.type = "button";
              deferBtn.className =
                "okf-adj-pill" + (curStatus === "check-later" ? " is-deferred" : "");
              deferBtn.setAttribute("data-adj-action", "check-later");
              deferBtn.textContent = "⏳ " + tAdjClient(surface, "adjudicateCheckLater");
              deferBtn.addEventListener("click", function () {
                adjudicateItemInStudio(surface, itemId, {
                  status: curStatus === "check-later" ? "open" : "check-later",
                });
              });
              pillsRow.appendChild(deferBtn);
              bar.appendChild(pillsRow);

              const noteRow = document.createElement("div");
              noteRow.className = "okf-adj-note-row";
              const noteInput = document.createElement("input");
              noteInput.type = "text";
              noteInput.className = "okf-adj-note-input";
              noteInput.placeholder = tAdjClient(surface, "adjudicateNotePlaceholder");
              noteInput.value = curNote;
              noteInput.addEventListener("input", function () {
                adjudicateItemInStudio(surface, itemId, {
                  note: noteInput.value,
                  skipRender: true,
                });
                refreshBannerLive();
              });
              const saveBtn = document.createElement("button");
              saveBtn.type = "button";
              saveBtn.className = "okf-adj-pill";
              saveBtn.setAttribute("data-adj-action", "save-note");
              saveBtn.textContent = tAdjClient(surface, "adjudicateSaveNote");
              const commitSelectNote = function () {
                const trimmed = String(noteInput.value || "").trim();
                if (trimmed && !anyPillSelected && curStatus !== "check-later") {
                  adjudicateItemInStudio(surface, itemId, {
                    status: "resolved",
                    selected: trimmed,
                    note: trimmed,
                  });
                } else {
                  adjudicateItemInStudio(surface, itemId, { note: trimmed });
                }
              };
              saveBtn.addEventListener("click", commitSelectNote);
              noteInput.addEventListener("keydown", function (ev) {
                if (ev && ev.key === "Enter") {
                  ev.preventDefault();
                  commitSelectNote();
                }
              });
              noteRow.appendChild(noteInput);
              noteRow.appendChild(saveBtn);
              bar.appendChild(noteRow);
            } else {
              const noteRow = document.createElement("div");
              noteRow.className = "okf-adj-note-row";
              const noteInput = document.createElement("input");
              noteInput.type = "text";
              noteInput.className = "okf-adj-note-input";
              noteInput.placeholder = tAdjClient(surface, "adjudicateNotePlaceholder");
              noteInput.value = curNote;
              noteInput.addEventListener("input", function () {
                adjudicateItemInStudio(surface, itemId, {
                  note: noteInput.value,
                  skipRender: true,
                });
                refreshBannerLive();
              });
              const resolveBtn = document.createElement("button");
              resolveBtn.type = "button";
              resolveBtn.className =
                "okf-adj-pill" + (curStatus === "resolved" ? " is-selected" : "");
              resolveBtn.setAttribute("data-adj-action", "resolve-gap");
              resolveBtn.textContent = "✓ " + tAdjClient(surface, "adjudicateResolved");
              resolveBtn.addEventListener("click", function () {
                const trimmed = String(noteInput.value || "").trim();
                if (curStatus === "resolved") {
                  adjudicateItemInStudio(surface, itemId, { status: "open" });
                } else {
                  adjudicateItemInStudio(surface, itemId, {
                    status: "resolved",
                    selected: trimmed || "resolved",
                    note: trimmed,
                  });
                }
              });
              noteInput.addEventListener("keydown", function (ev) {
                if (ev && ev.key === "Enter") {
                  ev.preventDefault();
                  const trimmed = String(noteInput.value || "").trim();
                  adjudicateItemInStudio(surface, itemId, {
                    status: "resolved",
                    selected: trimmed || "resolved",
                    note: trimmed,
                  });
                }
              });
              const deferBtn = document.createElement("button");
              deferBtn.type = "button";
              deferBtn.className =
                "okf-adj-pill" + (curStatus === "check-later" ? " is-deferred" : "");
              deferBtn.setAttribute("data-adj-action", "check-later");
              deferBtn.textContent = "⏳ " + tAdjClient(surface, "adjudicateCheckLater");
              deferBtn.addEventListener("click", function () {
                const trimmed = String(noteInput.value || "").trim();
                if (curStatus === "check-later") {
                  adjudicateItemInStudio(surface, itemId, { status: "open", note: trimmed });
                } else {
                  adjudicateItemInStudio(surface, itemId, {
                    status: "check-later",
                    note: trimmed,
                  });
                }
              });
              noteRow.appendChild(noteInput);
              noteRow.appendChild(resolveBtn);
              noteRow.appendChild(deferBtn);
              bar.appendChild(noteRow);
            }

            return bar;
          };

          const normAdjText = function (s) {
            return String(s || "")
              .toLowerCase()
              .replace(/\[\^[^\]]+\]/g, "")
              .replace(/[`*_~]/g, "")
              .replace(/\s+/g, " ")
              .trim();
          };

          const allOls =
            typeof mdBody.querySelectorAll === "function"
              ? Array.prototype.slice.call(mdBody.querySelectorAll("ol"))
              : [];
          const olCandidates = [];
          for (let oi = allOls.length - 1; oi >= 0; oi--) {
            const olEl = allOls[oi];
            const startNum =
              parseInt(String((olEl.getAttribute && olEl.getAttribute("start")) || "1"), 10) || 1;
            const directLis = Array.prototype.filter.call(olEl.children || [], function (ch) {
              return ch && String(ch.tagName || "").toUpperCase() === "LI";
            });
            for (let liIdx = 0; liIdx < directLis.length; liIdx++) {
              olCandidates.push({
                olEl: olEl,
                liEl: directLis[liIdx],
                num: startNum + liIdx,
                normText: normAdjText(directLis[liIdx].textContent || ""),
                used: false,
              });
            }
          }

          const matchedItemIds = new Set();
          const matchedOls = new Set();
          adjudications.forEach(function (item) {
            if (!item || !item.id) return;
            const normTitle = normAdjText(item.title || "");
            if (!normTitle) return;
            for (let ci = 0; ci < olCandidates.length; ci++) {
              const cand = olCandidates[ci];
              if (cand.used) continue;
              if (cand.normText && cand.normText.indexOf(normTitle) !== -1) {
                cand.used = true;
                matchedItemIds.add(String(item.id));
                matchedOls.add(cand.olEl);
                const d = decMapNow[item.id] || item;
                const stCls =
                  d.status === "resolved"
                    ? " is-resolved"
                    : d.status === "check-later"
                      ? " is-deferred"
                      : "";
                cand.liEl.className =
                  (cand.liEl.className ? cand.liEl.className + " " : "") +
                  "okf-adj-li-card" +
                  stCls;
                cand.liEl.appendChild(buildAdjudicationActionBar(item));
                break;
              }
            }
          });

          const fallbackTargetOl =
            matchedOls.size === 0 && allOls.length > 0 ? allOls[allOls.length - 1] : null;
          adjudications.forEach(function (item) {
            if (!item || !item.id || matchedItemIds.has(String(item.id))) return;
            if (item.number === undefined) return;
            for (let ci = 0; ci < olCandidates.length; ci++) {
              const cand = olCandidates[ci];
              if (cand.used) continue;
              const inTargetOl =
                matchedOls.has(cand.olEl) ||
                (fallbackTargetOl &&
                  cand.olEl === fallbackTargetOl &&
                  olCandidates.filter(function (x) {
                    return x.olEl === fallbackTargetOl;
                  }).length >= adjudications.length);
              if (inTargetOl && cand.num === Number(item.number)) {
                cand.used = true;
                matchedItemIds.add(String(item.id));
                const d = decMapNow[item.id] || item;
                const stCls =
                  d.status === "resolved"
                    ? " is-resolved"
                    : d.status === "check-later"
                      ? " is-deferred"
                      : "";
                cand.liEl.className =
                  (cand.liEl.className ? cand.liEl.className + " " : "") +
                  "okf-adj-li-card" +
                  stCls;
                cand.liEl.appendChild(buildAdjudicationActionBar(item));
                break;
              }
            }
          });

          const unmatchedItems = adjudications.filter(function (item) {
            return item && item.id && !matchedItemIds.has(String(item.id));
          });
          if (unmatchedItems.length > 0) {
            const buildFallbackCard = function (item, uIdx) {
              const d = decMapNow[item.id] || item;
              const stCls =
                d.status === "resolved"
                  ? " is-resolved"
                  : d.status === "check-later"
                    ? " is-deferred"
                    : "";
              const card = document.createElement("div");
              card.className = "okf-adj-fallback-card" + stCls;
              const titleDiv = document.createElement("div");
              titleDiv.className = "okf-adj-fallback-title";
              const numPrefix =
                item.number !== undefined ? String(item.number) + ". " : String(uIdx + 1) + ". ";
              titleDiv.textContent = numPrefix + String(item.title || item.id);
              card.appendChild(titleDiv);
              if (item.summary) {
                const sumDiv = document.createElement("div");
                sumDiv.className = "okf-adj-fallback-summary";
                sumDiv.innerHTML = renderInlineMarkdown(
                  String(item.summary),
                  sources,
                  rejectedSources,
                  false
                );
                card.appendChild(sumDiv);
              }
              card.appendChild(buildAdjudicationActionBar(item));
              return card;
            };

            const prominentUnmatched = [];
            const autoDeferredGapItems = [];
            unmatchedItems.forEach(function (item) {
              const d = decMapNow[item.id] || item;
              const st = String(d.status || "open");
              const nt = String(d.note || "").trim();
              if (String(item.kind || "open-gap") === "open-gap" && st === "check-later" && !nt) {
                autoDeferredGapItems.push(item);
              } else {
                prominentUnmatched.push(item);
              }
            });

            const fallbackList = document.createElement("div");
            fallbackList.className = "okf-adj-fallback-list";
            prominentUnmatched.forEach(function (item, uIdx) {
              fallbackList.appendChild(buildFallbackCard(item, uIdx));
            });

            if (autoDeferredGapItems.length > 0) {
              const autoDrawer = document.createElement("details");
              autoDrawer.className = "okf-adj-auto-drawer";
              const autoSummary = document.createElement("summary");
              autoSummary.className = "okf-adj-auto-drawer-summary";
              autoSummary.textContent =
                "⏳ " +
                String(autoDeferredGapItems.length) +
                " · " +
                tAdjClient(surface, "adjudicateCheckLater");
              autoDrawer.appendChild(autoSummary);
              const autoBody = document.createElement("div");
              autoBody.className = "okf-adj-auto-drawer-body";
              autoDeferredGapItems.forEach(function (item, uIdx) {
                autoBody.appendChild(buildFallbackCard(item, uIdx));
              });
              autoDrawer.appendChild(autoBody);
              fallbackList.appendChild(autoDrawer);
            }

            mdBody.appendChild(fallbackList);
          }
        }
        mainCard.appendChild(mdBody);
      }

      const sideCard = document.createElement("div");
      sideCard.className = "a2ui-card a2ui-col";
      sideCard.id = "okf-sources-panel";
      const sHead = document.createElement("h3");
      sHead.className = "a2ui-h3";
      const countDisplay =
        rejectedSources.length > 0
          ? activeSourceCount + " / " + sources.length
          : String(sources.length);
      sHead.textContent = tClient(surface, "sourcesAndProvenanceHeading", { count: countDisplay });
      sideCard.appendChild(sHead);

      const stage1Trace = resolvePointer(surface.dataModel, "/okf/stage1Trace") || null;
      const searchQueries =
        stage1Trace && Array.isArray(stage1Trace.searchQueries)
          ? stage1Trace.searchQueries
          : [];
      if (searchQueries.length > 0 && !viewingStub) {
        const searchDetails = document.createElement("details");
        searchDetails.className = "okf-search-log-details";
        const searchSummary = document.createElement("summary");
        searchSummary.textContent = tClient(surface, "stage1SearchQueriesSummary", {
          count: searchQueries.length,
        });
        searchDetails.appendChild(searchSummary);
        const qList = document.createElement("ol");
        qList.style.margin = "8px 0 0 18px";
        qList.style.padding = "0";
        searchQueries.forEach(function (q) {
          const li = document.createElement("li");
          li.style.marginBottom = "3px";
          li.textContent = String(q);
          qList.appendChild(li);
        });
        searchDetails.appendChild(qList);
        sideCard.appendChild(searchDetails);
      }

      if (!viewingStub) {
        const addBox = document.createElement("div");
        addBox.className = "okf-add-source-box";
        const addLabel = document.createElement("div");
        addLabel.style.fontWeight = "600";
        addLabel.style.fontSize = "12px";
        addLabel.textContent = tClient(surface, "addMissingSourceLabel");
        const urlInput = document.createElement("input");
        urlInput.type = "url";
        urlInput.id = "okf-add-source-url";
        urlInput.placeholder = "https://...";
        const titleInput = document.createElement("input");
        titleInput.type = "text";
        titleInput.id = "okf-add-source-title";
        titleInput.placeholder = tClient(surface, "optionalSourceTitlePlaceholder");
        const addBtn = document.createElement("button");
        addBtn.className = "a2ui-btn primary";
        addBtn.id = "okf-add-source-btn";
        addBtn.textContent = tClient(surface, "addSourceBtn");
        addBtn.addEventListener("click", function () {
          const u = (urlInput.value || "").trim();
          const t = (titleInput.value || "").trim();
          if (!u) return;
          addSourceInStudio(surface, u, t);
          urlInput.value = "";
          titleInput.value = "";
        });
        addBox.appendChild(addLabel);
        addBox.appendChild(urlInput);
        addBox.appendChild(titleInput);
        addBox.appendChild(addBtn);
        sideCard.appendChild(addBox);
      }

      const srcList = document.createElement("div");
      const statsMap = {};
      const preparedSources = sources.map((src) => {
        const rawId = String(src.id || "src");
        const isRej = rejectedSet.has(rawId);
        const rawReplacedTarget = String(replacedSources[rawId] || "").trim();
        const replacedTarget =
          rawReplacedTarget && rawReplacedTarget !== rawId && !rejectedSet.has(rawReplacedTarget)
            ? rawReplacedTarget
            : "";
        const citeStats = inspectSourceCitationsInBody(bodyMd, rawId, rejectedSources);
        statsMap[rawId] = citeStats;
        const prov = inspectClientSourceDomainProvenance(src);
        const mimeInfo = inferClientSourceMimeInfo(src);
        const attention = inspectClientSourceAttentionSignals(src, prov);
        return {
          src: src,
          rawId: rawId,
          isRej: isRej,
          replacedTarget: replacedTarget,
          citeStats: citeStats,
          prov: prov,
          mimeInfo: mimeInfo,
          attention: attention,
          isReviewCandidate: Boolean(attention.needsAttention || isRej || replacedTarget),
        };
      });

      let pdfCount = 0;
      let htmlCount = 0;
      let dataDocCount = 0;
      let reviewCount = 0;
      preparedSources.forEach((entry) => {
        if (entry.mimeInfo.group === "pdf") pdfCount++;
        else if (entry.mimeInfo.group === "html") htmlCount++;
        else if (entry.mimeInfo.group === "data" || entry.mimeInfo.group === "doc") dataDocCount++;
        if (entry.isReviewCandidate) reviewCount++;
      });

      let activeFilterMode = String(resolvePointer(surface.dataModel, "/okf/sourceFilterMode") || "all");
      if (
        (activeFilterMode === "data" && dataDocCount === 0) ||
        (activeFilterMode === "review" && reviewCount === 0)
      ) {
        activeFilterMode = "all";
      }
      let activeSearchQuery = String(resolvePointer(surface.dataModel, "/okf/sourceSearchQuery") || "");

      let filterStatusTextEl = null;
      let resetFilterBtnEl = null;
      let searchInputEl = null;
      const pillButtonsByMode = {};
      const pillBaseClassByMode = {};
      const sourceCardEls = [];

      function applySourceFiltersInPlace() {
        const qNorm = activeSearchQuery.trim().toLowerCase();
        let visibleCount = 0;
        sourceCardEls.forEach((cardEl) => {
          const mimeGroup = cardEl.getAttribute("data-mime-group") || "other";
          const isReview = cardEl.getAttribute("data-needs-review") === "1";
          const haystack = cardEl.getAttribute("data-search-haystack") || "";
          let modeMatches = true;
          if (activeFilterMode === "pdf") modeMatches = mimeGroup === "pdf";
          else if (activeFilterMode === "html") modeMatches = mimeGroup === "html";
          else if (activeFilterMode === "data") modeMatches = mimeGroup === "data" || mimeGroup === "doc";
          else if (activeFilterMode === "review") modeMatches = isReview;
          const queryMatches = !qNorm || haystack.indexOf(qNorm) !== -1;
          const show = modeMatches && queryMatches;
          cardEl.hidden = !show;
          if (show) visibleCount++;
        });
        Object.keys(pillButtonsByMode).forEach((m) => {
          const btn = pillButtonsByMode[m];
          if (btn) {
            const baseCls = pillBaseClassByMode[m] || "okf-filter-pill";
            btn.className = m === activeFilterMode ? baseCls + " active" : baseCls;
          }
        });
        const isFiltered = activeFilterMode !== "all" || Boolean(qNorm);
        if (filterStatusTextEl) {
          filterStatusTextEl.textContent = isFiltered
            ? tClient(surface, "showingSourcesCount", {
                visible: visibleCount,
                total: sources.length,
              })
            : "";
        }
        if (resetFilterBtnEl) {
          resetFilterBtnEl.hidden = !isFiltered;
        }
      }

      if (sources.length > 0) {
        const filterBar = document.createElement("div");
        filterBar.className = "okf-source-filter-bar";
        const pillRow = document.createElement("div");
        pillRow.className = "okf-filter-pills";

        const pillSpecs = [
          { mode: "all", label: tClient(surface, "filterAllPill", { count: sources.length }), cls: "" },
          { mode: "pdf", label: "📄 PDF (" + pdfCount + ")", cls: "" },
          { mode: "html", label: "🌐 HTML (" + htmlCount + ")", cls: "" },
        ];
        if (dataDocCount > 0) {
          pillSpecs.push({ mode: "data", label: "🗂️ XML/JSON (" + dataDocCount + ")", cls: "" });
        }
        if (reviewCount > 0) {
          pillSpecs.push({
            mode: "review",
            label: tClient(surface, "filterReviewPill", { count: reviewCount }),
            cls: "review-pill",
          });
        }

        pillSpecs.forEach((spec) => {
          const pBtn = document.createElement("button");
          pBtn.type = "button";
          const baseCls = "okf-filter-pill" + (spec.cls ? " " + spec.cls : "");
          pillBaseClassByMode[spec.mode] = baseCls;
          pBtn.className = baseCls + (activeFilterMode === spec.mode ? " active" : "");
          pBtn.setAttribute("data-filter-mode", spec.mode);
          pBtn.textContent = spec.label;
          pBtn.addEventListener("click", () => {
            activeFilterMode =
              activeFilterMode === spec.mode && spec.mode !== "all" ? "all" : spec.mode;
            setPointer(surface.dataModel, "/okf/sourceFilterMode", activeFilterMode);
            applySourceFiltersInPlace();
          });
          pillButtonsByMode[spec.mode] = pBtn;
          pillRow.appendChild(pBtn);
        });

        const searchRow = document.createElement("div");
        searchRow.className = "okf-source-search-row";
        searchInputEl = document.createElement("input");
        searchInputEl.type = "search";
        searchInputEl.className = "okf-source-search-input";
        searchInputEl.id = "okf-source-filter-input";
        searchInputEl.value = activeSearchQuery;
        searchInputEl.placeholder = tClient(surface, "filterSourcesPlaceholder");
        searchInputEl.addEventListener("input", () => {
          activeSearchQuery = searchInputEl.value || "";
          setPointer(surface.dataModel, "/okf/sourceSearchQuery", activeSearchQuery);
          applySourceFiltersInPlace();
        });
        searchRow.appendChild(searchInputEl);

        const statusRow = document.createElement("div");
        statusRow.className = "okf-source-filter-status";
        filterStatusTextEl = document.createElement("span");
        resetFilterBtnEl = document.createElement("button");
        resetFilterBtnEl.type = "button";
        resetFilterBtnEl.className = "a2ui-btn";
        resetFilterBtnEl.style.fontSize = "10.5px";
        resetFilterBtnEl.style.padding = "2px 7px";
        resetFilterBtnEl.hidden = true;
        resetFilterBtnEl.textContent = tClient(surface, "resetFilterBtn");
        resetFilterBtnEl.addEventListener("click", () => {
          activeFilterMode = "all";
          activeSearchQuery = "";
          if (searchInputEl) searchInputEl.value = "";
          setPointer(surface.dataModel, "/okf/sourceFilterMode", "all");
          setPointer(surface.dataModel, "/okf/sourceSearchQuery", "");
          applySourceFiltersInPlace();
        });
        statusRow.appendChild(filterStatusTextEl);
        statusRow.appendChild(resetFilterBtnEl);

        filterBar.appendChild(pillRow);
        filterBar.appendChild(searchRow);
        filterBar.appendChild(statusRow);
        sideCard.appendChild(filterBar);
      }

      preparedSources.forEach((entry) => {
        const src = entry.src;
        const sc = document.createElement("div");
        const rawId = entry.rawId;
        const isRej = entry.isRej;
        const replacedTarget = entry.replacedTarget;
        const isReplaceOpen = Boolean(replaceOpenSources[rawId]);
        sc.className =
          "okf-source-card" + (isRej ? " rejected" : replacedTarget ? " replaced" : "");
        const safeId = escapeHtml(rawId);
        const rawUrl = src.url || src.resource || "";
        const safeTitle = escapeHtml(src.title || rawUrl || "");
        const safeUrl = rawUrl ? escapeHtml(rawUrl) : "";
        const shortUrl = rawUrl ? escapeHtml(formatClientUrlMiddleEllipsis(rawUrl, 78)) : "";
        const citeStats = entry.citeStats;
        const prov = entry.prov;
        const mimeInfo = entry.mimeInfo;
        const attention = entry.attention;

        sc.setAttribute("data-mime-group", mimeInfo.group || "other");
        sc.setAttribute("data-needs-review", entry.isReviewCandidate ? "1" : "0");
        sc.setAttribute(
          "data-search-haystack",
          [
            rawId,
            src.title || "",
            rawUrl,
            prov.hostname || "",
            mimeInfo.mimeType || "",
            mimeInfo.shortLabel || "",
            attention.isHistoricalOrArchiveUrl
              ? "archive " + tClient(surface, "historicalArchiveBadge")
              : "",
            attention.domainMismatch ? "mismatch " + tClient(surface, "domainMismatchPrefix") : "",
            attention.isDeadHttpLink ? "dead broken http " + String(attention.httpStatus) : "",
          ]
            .join(" ")
            .toLowerCase()
        );

        sc.id = "okf-src-" + rawId;
        const headerHtml =
          '<div style="display:flex;align-items:flex-start;justify-content:space-between;gap:8px">' +
          '<div><strong>[^' +
          safeId +
          "]</strong> " +
          (safeUrl
            ? '<a class="okf-src-title" href="' +
              safeUrl +
              '" target="_blank" rel="noopener noreferrer">' +
              safeTitle +
              " ↗</a>"
            : '<span class="okf-src-title">' + safeTitle + "</span>") +
          (isRej
            ? ' <span class="src-chip rejected-badge">' +
              escapeHtml(tClient(surface, "rejectedBadge")) +
              "</span>"
            : "") +
          (replacedTarget
            ? ' <span class="src-chip replaced-badge">🔀 → ' + escapeHtml(replacedTarget) + "</span>"
            : "") +
          (src.addedByHuman
            ? ' <span class="src-chip added-badge">' +
              escapeHtml(tClient(surface, "addedBadge")) +
              "</span>"
            : "") +
          "</div>" +
          "</div>" +
          (safeUrl
            ? '<div style="margin-top:2px;font-size:11px;word-break:break-all"><a class="okf-src-url-sub" href="' +
              safeUrl +
              '" title="' +
              safeUrl +
              '" target="_blank" rel="noopener noreferrer">' +
              shortUrl +
              "</a></div>"
            : "") +
          "<div>" +
          (mimeInfo.badgeLabel
            ? '<span class="src-chip mime-badge ' +
              escapeHtml(mimeInfo.cssClass) +
              '" title="MIME: ' +
              escapeHtml(mimeInfo.mimeType) +
              '">' +
              escapeHtml(mimeInfo.badgeLabel) +
              "</span>"
            : "") +
          (prov.hostname
            ? '<span class="src-chip domain-host">🌐 ' +
              escapeHtml(prov.hostname) +
              "</span>"
            : "") +
          (attention.isHistoricalOrArchiveUrl
            ? '<span class="src-chip archive-hint" title="' +
              escapeHtml(rawUrl) +
              '">🕰️ ' +
              escapeHtml(tClient(surface, "historicalArchiveBadge")) +
              "</span>"
            : "") +
          (prov.domainMismatch && prov.hostname && prov.claimedPublisher
            ? '<span class="src-chip domain-mismatch">⚠️ ' +
              escapeHtml(tClient(surface, "domainMismatchPrefix")) +
              escapeHtml(prov.hostname) +
              ' ≠ "' +
              escapeHtml(prov.claimedPublisher) +
              '"</span>'
            : "") +
          (attention.isDeadHttpLink
            ? '<span class="src-chip domain-mismatch">⚠️ HTTP ' +
              escapeHtml(String(attention.httpStatus)) +
              "</span>"
            : "") +
          (src.retrieved_at
            ? '<span class="src-chip retrieved">retrieved: ' + escapeHtml(src.retrieved_at) + "</span>"
            : "") +
          (src.last_modified
            ? '<span class="src-chip modified">modified: ' + escapeHtml(src.last_modified) + "</span>"
            : "") +
          '<span class="src-chip citations">🔗 ' +
          citeStats.mentionCount +
          " " +
          escapeHtml(tClient(surface, "citationsWord")) +
          "</span>" +
          (citeStats.soleClaimLines.length > 0 && !replacedTarget
            ? '<span class="src-chip sole-warning">⚠️ ' +
              escapeHtml(
                tClient(surface, "soleSourceWarning", { count: citeStats.soleClaimLines.length })
              ) +
              "</span>"
            : "") +
          "</div>";
        sc.innerHTML = headerHtml;
        if (mimeInfo.group === "pdf" && rawUrl && isEmbeddedSandboxedPreview()) {
          sc.querySelectorAll("a.okf-src-title, a.okf-src-url-sub").forEach(function (aEl) {
            aEl.addEventListener("click", function (ev) {
              ev.preventDefault();
              ev.stopPropagation();
              openPdfVerificationModal(surface, src, rawId);
            });
          });
        }

        if (!viewingStub || rawUrl) {
          const actionRow = document.createElement("div");
          actionRow.style.marginTop = "6px";
          actionRow.style.display = "flex";
          actionRow.style.justifyContent = "flex-end";
          actionRow.style.gap = "6px";
          actionRow.style.flexWrap = "wrap";

          if (rawUrl && (mimeInfo.group === "pdf" || Boolean(lookupPdfPreviewForUrl(rawUrl)))) {
            const verifyPdfBtn = document.createElement("button");
            verifyPdfBtn.type = "button";
            verifyPdfBtn.className = "a2ui-btn okf-verify-pdf-btn";
            verifyPdfBtn.setAttribute("data-src-id", rawId);
            verifyPdfBtn.style.padding = "3px 8px";
            verifyPdfBtn.style.fontSize = "11.5px";
            verifyPdfBtn.textContent = tClient(surface, "verifyPdfBtn");
            verifyPdfBtn.addEventListener("click", function () {
              openPdfVerificationModal(surface, src, rawId);
            });
            actionRow.appendChild(verifyPdfBtn);
          }

          if (rawUrl) {
            const copyUrlLabel = tClient(surface, "copyUrlBtn");
            const copyUrlBtn = document.createElement("button");
            copyUrlBtn.type = "button";
            copyUrlBtn.className = "a2ui-btn okf-copy-url-btn";
            copyUrlBtn.setAttribute("data-src-id", rawId);
            copyUrlBtn.setAttribute("data-src-url", rawUrl);
            copyUrlBtn.title = rawUrl;
            copyUrlBtn.style.padding = "3px 8px";
            copyUrlBtn.style.fontSize = "11.5px";
            copyUrlBtn.textContent = copyUrlLabel;
            bindCopyBtn(
              copyUrlBtn,
              function () {
                return rawUrl;
              },
              copyUrlLabel
            );
            actionRow.appendChild(copyUrlBtn);
          }

          if (!viewingStub) {
            if (!isRej && citeStats.mentionCount > 0) {
              const swapBtn = document.createElement("button");
              swapBtn.type = "button";
              swapBtn.className = "a2ui-btn okf-open-replace-btn";
              swapBtn.setAttribute("data-src-id", rawId);
              swapBtn.style.padding = "3px 8px";
              swapBtn.style.fontSize = "11.5px";
              swapBtn.textContent = tClient(
                surface,
                replacedTarget
                  ? "undoReplaceBtn"
                  : isReplaceOpen
                    ? "closeReplaceBtn"
                    : "replaceSourceBtn"
              );
              swapBtn.addEventListener("click", function () {
                toggleReplacePanelInStudio(surface, rawId);
              });
              actionRow.appendChild(swapBtn);
            }

            const rejBtn = document.createElement("button");
            rejBtn.type = "button";
            rejBtn.className = "a2ui-btn okf-reject-btn" + (isRej ? "" : " danger");
            rejBtn.setAttribute("data-src-id", rawId);
            rejBtn.style.padding = "3px 8px";
            rejBtn.style.fontSize = "11.5px";
            rejBtn.textContent = tClient(surface, isRej ? "undoRejectBtn" : "rejectSourceBtn");
            rejBtn.addEventListener("click", function () {
              toggleRejectSourceInStudio(surface, rawId);
            });
            actionRow.appendChild(rejBtn);
          }
          sc.appendChild(actionRow);

          if (!viewingStub && (isRej || isReplaceOpen || Boolean(replacedTarget)) && citeStats.mentionCount > 0) {
            const replRow = document.createElement("div");
            replRow.className = "okf-replace-row" + (isRej ? "" : " swap-mode");
            const selectWrap = document.createElement("div");
            selectWrap.className = "okf-replace-select-wrap";
            const replLbl = document.createElement("label");
            replLbl.style.fontWeight = "600";
            replLbl.textContent = tClient(surface, "replaceCitationsWithLabel", {
              count: citeStats.mentionCount,
            });
            selectWrap.appendChild(replLbl);

            let matchedDropdownOption = false;
            if (activeSourcesList.length > 0 || replacedTarget) {
              const replSelect = document.createElement("select");
              replSelect.className = "okf-replace-select";
              replSelect.setAttribute("data-src-id", rawId);
              const defaultOpt = document.createElement("option");
              defaultOpt.value = "";
              defaultOpt.textContent = tClient(
                surface,
                isRej ? "letAgyChooseOption" : "selectOrPasteSourceOption"
              );
              replSelect.appendChild(defaultOpt);
              activeSourcesList.forEach(function (actSrc) {
                const actId = String(actSrc.id || "");
                const actUrl = String(actSrc.url || actSrc.resource || "");
                const optVal = actSrc.addedByHuman && actUrl ? actUrl : actId;
                if (!optVal || actId === rawId) return;
                if (replacedSources[actId] && actId !== replacedTarget && optVal !== replacedTarget) {
                  return;
                }
                const opt = document.createElement("option");
                opt.value = optVal;
                const shortT = String(actSrc.title || actUrl || actId);
                opt.textContent =
                  (actSrc.addedByHuman ? "➕ " : "") +
                  "[^" +
                  actId +
                  "] " +
                  (shortT.length > 52 ? shortT.slice(0, 52) + "…" : shortT);
                if (replacedTarget === optVal || replacedTarget === actId) {
                  opt.selected = true;
                  matchedDropdownOption = true;
                }
                replSelect.appendChild(opt);
              });
              if (replacedTarget && !matchedDropdownOption) {
                const customUrlOpt = document.createElement("option");
                customUrlOpt.value = replacedTarget;
                customUrlOpt.textContent =
                  "🌐 " +
                  (replacedTarget.length > 58
                    ? replacedTarget.slice(0, 58) + "…"
                    : replacedTarget);
                customUrlOpt.selected = true;
                replSelect.appendChild(customUrlOpt);
              }
              replSelect.addEventListener("change", function () {
                setReplaceSourceInStudio(surface, rawId, replSelect.value);
              });
              selectWrap.appendChild(replSelect);
            }
            replRow.appendChild(selectWrap);

            const urlWrap = document.createElement("div");
            urlWrap.className = "okf-replace-url-wrap";
            const urlInput = document.createElement("input");
            urlInput.type = "url";
            urlInput.className = "okf-replace-url-input";
            urlInput.setAttribute("data-src-id", rawId);
            urlInput.placeholder = tClient(surface, "pasteCanonicalUrlPlaceholder");
            if (replacedTarget && !matchedDropdownOption && /^https?:\/\//i.test(replacedTarget)) {
              urlInput.value = replacedTarget;
            }
            const urlBtn = document.createElement("button");
            urlBtn.type = "button";
            urlBtn.className = "a2ui-btn okf-replace-url-btn";
            urlBtn.textContent = tClient(surface, "useUrlBtn");
            urlBtn.addEventListener("click", function () {
              setReplaceSourceInStudio(surface, rawId, urlInput.value);
            });
            urlInput.addEventListener("keydown", function (ev) {
              if (ev && ev.key === "Enter") {
                ev.preventDefault();
                setReplaceSourceInStudio(surface, rawId, urlInput.value);
              }
            });
            urlWrap.appendChild(urlInput);
            urlWrap.appendChild(urlBtn);
            replRow.appendChild(urlWrap);
            sc.appendChild(replRow);
          }
        }

        if (citeStats.soleClaimLines.length > 0) {
          const soleDetails = document.createElement("details");
          soleDetails.className = "okf-sole-claims-details";
          const soleSummary = document.createElement("summary");
          soleSummary.textContent = tClient(surface, "showSoleClaimsSummary", {
            count: citeStats.soleClaimLines.length,
            id: rawId,
          });
          soleDetails.appendChild(soleSummary);
          const soleUl = document.createElement("ul");
          soleUl.style.margin = "5px 0 0 16px";
          soleUl.style.padding = "0";
          citeStats.soleClaimLines.forEach(function (cl) {
            const li = document.createElement("li");
            li.style.marginBottom = "3px";
            li.textContent = cl;
            soleUl.appendChild(li);
          });
          soleDetails.appendChild(soleUl);
          sc.appendChild(soleDetails);
        }

        sourceCardEls.push(sc);
        srcList.appendChild(sc);
      });
      setPointer(surface.dataModel, "/okf/sourceCitationStats", statsMap);
      applySourceFiltersInPlace();
      sideCard.appendChild(srcList);

      wrap.appendChild(mainCard);
      wrap.appendChild(sideCard);
      outerWrap.appendChild(wrap);
      return outerWrap;
    }

    if (type === "OkfKnowledgeGraph") {
      const backToConceptLabel = escapeHtml(tClient(surface, "backToConcept"));
      const wrap = document.createElement("div");
      wrap.className = "a2ui-col";
      const split = document.createElement("div");
      split.className = "okf-graph-split";
      const canvas = document.createElement("div");
      canvas.className = "okf-graph-canvas";
      const detail = document.createElement("div");
      detail.className = "okf-graph-detail";
      detail.id = "okf-graph-detail-view";
      detail.innerHTML =
        '<div class="a2ui-caption">' +
        escapeHtml(tClient(surface, "graphClickHint")) +
        "</div>";
      split.appendChild(canvas);
      split.appendChild(detail);
      wrap.appendChild(split);

      let cy = null;
      let lastConceptData = null;
      let currentSelectedNodeId = null;

      function renderGraphNodeDetail(d) {
        if (!d) return;
        currentSelectedNodeId = d.id || null;
        const rawBody = (bundleGraph.bodies && bundleGraph.bodies[d.id]) || "";
        const nodeSources = Array.isArray(d.sources) ? d.sources : [];
        const renderedNodeBody = renderMarkdownBlock(rawBody, nodeSources, []);
        const isSource = d.group === "source";
        const isSubNode = isSource || d.type === "Linked Concept";
        if (!isSubNode) {
          lastConceptData = d;
        }
        const displayTitle = d.fullTitle || d.label || d.id;

        let headerHtml = "";
        if (isSource) {
          headerHtml =
            '<div class="a2ui-row justify-between" style="margin-bottom:6px">' +
            '<div class="a2ui-row" style="gap:6px">' +
            '<span class="a2ui-badge success">' +
            escapeHtml(d.type || "Verified Source") +
            "</span>" +
            (d.trust_tier
              ? '<span class="a2ui-badge ' +
                (d.trust_tier === "human-reviewed" ? "accent" : "primary") +
                '">trust: ' +
                escapeHtml(d.trust_tier) +
                "</span>"
              : "") +
            "</div>" +
            '<button type="button" class="a2ui-btn" id="okf-graph-back-btn" style="padding:4px 10px;font-size:12px">' +
            backToConceptLabel +
            "</button>" +
            "</div>" +
            '<h3 class="a2ui-h3" style="margin-top:6px">' +
            escapeHtml(displayTitle) +
            "</h3>" +
            (d.description
              ? /^https?:\/\//i.test(d.description)
                ? '<p class="a2ui-caption" style="margin-top:4px;word-break:break-all"><a class="okf-graph-ext-link" href="' +
                  escapeHtml(d.description) +
                  '" target="_blank" rel="noopener noreferrer">' +
                  escapeHtml(d.description) +
                  " ↗</a></p>"
                : '<p class="a2ui-caption" style="margin-top:4px;word-break:break-all">' +
                  escapeHtml(d.description) +
                  "</p>"
              : "");
        } else {
          const badgesHtml =
            '<div class="a2ui-row" style="gap:6px">' +
            '<span class="a2ui-badge primary">' +
            escapeHtml(d.type || "Concept") +
            "</span>" +
            '<span class="a2ui-badge ' +
            (d.status === "stable" ? "success" : "warn") +
            '">status: ' +
            escapeHtml(d.status || "draft") +
            "</span>" +
            '<span class="a2ui-badge ' +
            (d.trust_tier === "human-reviewed" ? "accent" : "primary") +
            '">trust: ' +
            escapeHtml(d.trust_tier || "unverified") +
            "</span>" +
            '<span class="a2ui-badge ' +
            (d.stale ? "danger" : "success") +
            '">' +
            (d.stale ? "STALE" : "fresh") +
            "</span>" +
            "</div>";
          const activeRunId = resolvePointer(surface.dataModel, "/meta/runId");
          const canSwitchRun = Boolean(d.runId && d.runId !== activeRunId && bundleRuns.length > 1);
          headerHtml =
            (isSubNode
              ? '<div class="a2ui-row justify-between" style="margin-bottom:6px">' +
                badgesHtml +
                '<button type="button" class="a2ui-btn" id="okf-graph-back-btn" style="padding:4px 10px;font-size:12px">' +
                backToConceptLabel +
                "</button>" +
                "</div>"
              : '<div class="a2ui-row justify-between" style="margin-bottom:6px;flex-wrap:wrap;gap:6px">' +
                badgesHtml +
                (canSwitchRun
                  ? '<button type="button" class="a2ui-btn primary" id="okf-graph-switch-run-btn" style="padding:4px 10px;font-size:12px">' +
                    escapeHtml(tClient(surface, "switchToRun")) +
                    "</button>"
                  : "") +
                "</div>") +
            '<h3 class="a2ui-h3" style="margin-top:8px">' +
            escapeHtml(displayTitle) +
            "</h3>" +
            '<p class="a2ui-caption" style="margin-top:4px">' +
            escapeHtml(d.description || "") +
            "</p>";
        }

        let footerHtml = "";
        if (!isSource) {
          const backlinks = Array.isArray(d.backlinks) ? d.backlinks : [];
          if (nodeSources.length > 0 || backlinks.length > 0) {
            footerHtml += "<hr class='a2ui-divider'>";
            if (nodeSources.length > 0) {
              footerHtml +=
                '<div style="margin-bottom:10px"><strong style="font-size:12px;color:var(--text-secondary)">' +
                escapeHtml(tClient(surface, "sourcesCountHeading", { count: nodeSources.length })) +
                "</strong><div style='margin-top:6px;display:flex;flex-direction:column;gap:4px'>";
              nodeSources.forEach((s) => {
                const sid = escapeHtml(s.id || "src");
                const stitle = escapeHtml(s.title || s.resource || s.url || sid);
                footerHtml +=
                  '<div style="font-size:12px"><a class="okf-graph-fn-link" href="#fn-' +
                  sid +
                  '" data-fn="' +
                  sid +
                  '">[^' +
                  sid +
                  "] " +
                  stitle +
                  "</a></div>";
              });
              footerHtml += "</div></div>";
            }
            if (backlinks.length > 0) {
              footerHtml +=
                '<div><strong style="font-size:12px;color:var(--text-secondary)">' +
                escapeHtml(tClient(surface, "citedByCountHeading", { count: backlinks.length })) +
                "</strong><div style='margin-top:6px;display:flex;flex-direction:column;gap:4px'>";
              backlinks.forEach((bl) => {
                const bid = escapeHtml(bl.id || "");
                const btitle = escapeHtml(bl.title || bid);
                footerHtml +=
                  '<div style="font-size:12px"><a class="okf-concept-link" href="/' +
                  bid +
                  '.md">← ' +
                  btitle +
                  "</a></div>";
              });
              footerHtml += "</div></div>";
            }
          }
        }

        detail.innerHTML =
          headerHtml +
          "<hr class='a2ui-divider'>" +
          '<div class="okf-md-body">' +
          renderedNodeBody +
          "</div>" +
          footerHtml;

        const graphMdBodyEl = detail.querySelector(".okf-md-body");
        if (graphMdBodyEl) {
          attachDeepResearchCitations(
            graphMdBodyEl,
            surface,
            "graph_" + String(d.id || "node"),
            nodeSources,
            []
          );
        }

        const switchRunBtn = detail.querySelector("#okf-graph-switch-run-btn");
        if (switchRunBtn && d.runId) {
          switchRunBtn.addEventListener("click", () => {
            switchActiveRun(surface, d.runId);
          });
        }

        const backBtn = detail.querySelector("#okf-graph-back-btn");
        if (backBtn) {
          backBtn.addEventListener("click", () => {
            const parentWrapper = d.parentConceptId
              ? (bundleGraph.nodes || []).find((n) => (n.data && n.data.id === d.parentConceptId) || n.id === d.parentConceptId)
              : null;
            const fallbackWrapper = (bundleGraph.nodes || []).find(
              (n) =>
                (n.group === "concept" || (n.data && n.data.group === "concept")) &&
                (!n.data || n.data.type !== "Linked Concept")
            );
            const conceptData =
              lastConceptData ||
              (parentWrapper ? parentWrapper.data || parentWrapper : null) ||
              (fallbackWrapper ? fallbackWrapper.data || fallbackWrapper : null);
            if (conceptData) {
              if (cy) {
                cy.elements().unselect();
                cy.getElementById(conceptData.id).select();
              }
              renderGraphNodeDetail(conceptData);
              detail.scrollTop = 0;
            }
          });
        }

        detail.querySelectorAll("a[href^='http']").forEach((a) => {
          a.setAttribute("target", "_blank");
          a.setAttribute("rel", "noopener noreferrer");
        });
        detail.querySelectorAll("a[data-fn]").forEach((a) => {
          a.addEventListener("click", (ev) => {
            ev.preventDefault();
            const fnId = a.getAttribute("data-fn");
            const srcNodeId =
              (d.id &&
                bundleGraph.sourceNodeByFnId &&
                bundleGraph.sourceNodeByFnId[d.id] &&
                bundleGraph.sourceNodeByFnId[d.id][fnId]) ||
              (bundleGraph.sourceNodeByAnyFnId && bundleGraph.sourceNodeByAnyFnId[fnId]) ||
              "source:" + fnId;
            const found = (bundleGraph.nodes || []).find((n) => n.data && n.data.id === srcNodeId);
            const targetNode = found ? found.data : null;
            if (targetNode) {
              if (cy) {
                cy.elements().unselect();
                cy.getElementById(targetNode.id).select();
              }
              renderGraphNodeDetail(targetNode);
              detail.scrollTop = 0;
            }
          });
        });
        detail.querySelectorAll("a[href]").forEach((a) => {
          const href = a.getAttribute("href") || "";
          if (a.hasAttribute("data-fn") || href.startsWith("#") || /^https?:\/\//i.test(href)) {
            return;
          }
          const baseConceptForLink =
            d.group === "source" ? d.parentConceptId || "research/current" : d.id;
          const conceptId = resolveClientConceptId(href, baseConceptForLink);
          if (conceptId) {
            a.classList.add("okf-concept-link");
            a.addEventListener("click", (ev) => {
              ev.preventDefault();
              const found = (bundleGraph.nodes || []).find((n) => n.data && n.data.id === conceptId);
              const targetNode = found ? found.data : null;
              if (targetNode) {
                if (cy) {
                  cy.elements().unselect();
                  cy.getElementById(targetNode.id).select();
                }
                renderGraphNodeDetail(targetNode);
                detail.scrollTop = 0;
              }
            });
          }
        });
      }

      const nodesList = bundleGraph.nodes || [];
      const activeCidForGraph =
        resolvePointer(surface.dataModel, "/okf/activeConceptId") ||
        resolvePointer(surface.dataModel, "/okf/primaryConceptId");
      const initialNodeWrapper =
        (activeCidForGraph &&
          nodesList.find((n) => n.data && n.data.id === activeCidForGraph)) ||
        nodesList.find((n) => n.group === "concept" || (n.data && n.data.group === "concept")) ||
        nodesList[0];
      if (initialNodeWrapper && initialNodeWrapper.data) {
        renderGraphNodeDetail(initialNodeWrapper.data);
      }

      function buildGraphCytoscapeStyle(isDark) {
        return [
          {
            selector: "node",
            style: {
              "background-color": "data(color)",
              label: "data(label)",
              width: "data(size)",
              height: "data(size)",
              "font-size": 11,
              color: isDark ? "#f1f5f9" : "#0f172a",
              "text-outline-width": 2,
              "text-outline-color": isDark ? "#0b1120" : "#f8fafc",
              "border-width": 1.5,
              "border-color": isDark ? "#475569" : "#cbd5e1",
              "text-valign": "bottom",
              "text-margin-y": 5,
              "text-wrap": "wrap",
              "text-max-width": 140,
            },
          },
          {
            selector: "node:selected",
            style: {
              "border-width": 3,
              "border-color": isDark ? "#60a5fa" : "#1d4ed8",
            },
          },
          {
            selector: "edge",
            style: {
              width: 2,
              "line-color": isDark ? "#94a3b8" : "#64748b",
              "target-arrow-color": isDark ? "#94a3b8" : "#64748b",
              "target-arrow-shape": "triangle",
              "curve-style": "bezier",
            },
          },
        ];
      }

      setTimeout(() => {
        if (!window.cytoscape) {
          const allNodes = bundleGraph.nodes || [];
          const allEdges = bundleGraph.edges || [];
          if (allNodes.length === 0) {
            canvas.innerHTML =
              '<div style="padding:20px" class="a2ui-caption">' +
              escapeHtml(tClient(surface, "noGraphNodesEmpty")) +
              "</div>";
            return;
          }
          const ns = "http://www.w3.org/2000/svg";
          const W = 760;
          const H = 520;
          const svg = document.createElementNS(ns, "svg");
          svg.setAttribute("viewBox", "0 0 " + W + " " + H);
          svg.style.width = "100%";
          svg.style.height = "100%";
          svg.style.display = "block";
          svg.style.userSelect = "none";
          const concepts = allNodes.filter((n) => n && n.data && n.data.group !== "source");
          const sources = allNodes.filter((n) => n && n.data && n.data.group === "source");
          const posById = {};
          concepts.forEach((c, idx) => {
            if (concepts.length === 1) {
              posById[c.data.id] = { x: W / 2, y: H / 2 };
            } else {
              const ang = (2 * Math.PI * idx) / concepts.length - Math.PI / 2;
              posById[c.data.id] = { x: W / 2 + 110 * Math.cos(ang), y: H / 2 + 90 * Math.sin(ang) };
            }
          });
          sources.forEach((s, idx) => {
            const ang = (2 * Math.PI * idx) / Math.max(1, sources.length) - Math.PI / 2;
            posById[s.data.id] = { x: W / 2 + 270 * Math.cos(ang), y: H / 2 + 195 * Math.sin(ang) };
          });
          const edgeGroup = document.createElementNS(ns, "g");
          const nodeGroup = document.createElementNS(ns, "g");
          svg.appendChild(edgeGroup);
          svg.appendChild(nodeGroup);
          allEdges.forEach((e) => {
            if (!e || !e.data) return;
            const sp = posById[e.data.source];
            const tp = posById[e.data.target];
            if (!sp || !tp) return;
            const line = document.createElementNS(ns, "line");
            line.setAttribute("x1", String(sp.x));
            line.setAttribute("y1", String(sp.y));
            line.setAttribute("x2", String(tp.x));
            line.setAttribute("y2", String(tp.y));
            line.setAttribute("stroke", "var(--graph-edge)");
            line.setAttribute("stroke-width", "1.75");
            edgeGroup.appendChild(line);
          });
          const circleById = {};
          allNodes.forEach((n) => {
            if (!n || !n.data) return;
            const d = n.data;
            const p = posById[d.id] || { x: W / 2, y: H / 2 };
            const r = Math.max(11, Math.min(24, Number(d.size || 24) / 2));
            const g = document.createElementNS(ns, "g");
            g.style.cursor = "pointer";
            const circle = document.createElementNS(ns, "circle");
            circle.setAttribute("cx", String(p.x));
            circle.setAttribute("cy", String(p.y));
            circle.setAttribute("r", String(r));
            circle.setAttribute("fill", d.color || "var(--btn-primary-bg)");
            circle.setAttribute(
              "stroke",
              d.id === currentSelectedNodeId ? "var(--link)" : "var(--graph-node-stroke)"
            );
            circle.setAttribute("stroke-width", d.id === currentSelectedNodeId ? "3.5" : "1.5");
            circleById[d.id] = circle;
            const lbl = document.createElementNS(ns, "text");
            lbl.setAttribute("x", String(p.x));
            lbl.setAttribute("y", String(p.y + r + 13));
            lbl.setAttribute("text-anchor", "middle");
            lbl.setAttribute("font-size", "10.5");
            lbl.setAttribute("fill", "var(--text)");
            const rawLbl = String(d.label || d.id || "");
            lbl.textContent = rawLbl.length > 26 ? rawLbl.slice(0, 25) + "…" : rawLbl;
            g.appendChild(circle);
            g.appendChild(lbl);
            g.addEventListener("click", () => {
              Object.keys(circleById).forEach((k) => {
                circleById[k].setAttribute(
                  "stroke",
                  k === d.id ? "var(--link)" : "var(--graph-node-stroke)"
                );
                circleById[k].setAttribute("stroke-width", k === d.id ? "3.5" : "1.5");
              });
              renderGraphNodeDetail(d);
            });
            nodeGroup.appendChild(g);
          });
          cy = {
            elements: () => ({
              unselect: () => {
                Object.keys(circleById).forEach((k) => {
                  circleById[k].setAttribute("stroke", "var(--graph-node-stroke)");
                  circleById[k].setAttribute("stroke-width", "1.5");
                });
              },
            }),
            getElementById: (id) => ({
              select: () => {
                if (circleById[id]) {
                  circleById[id].setAttribute("stroke", "var(--link)");
                  circleById[id].setAttribute("stroke-width", "3.5");
                }
              },
            }),
          };
          canvas.innerHTML = "";
          canvas.appendChild(svg);
          return;
        }
        cy = window.cytoscape({
          container: canvas,
          elements: { nodes: bundleGraph.nodes || [], edges: bundleGraph.edges || [] },
          style: buildGraphCytoscapeStyle(getEffectiveStudioTheme() === "dark"),
          layout: { name: (bundleGraph.nodes || []).length > 1 ? "cose" : "grid", padding: 40 },
        });
        studioThemeListeners.push(function (nextTheme) {
          if (cy && typeof cy.style === "function" && canvas.isConnected !== false) {
            const nextSheet = buildGraphCytoscapeStyle(nextTheme === "dark");
            const styleObj = cy.style();
            if (styleObj && typeof styleObj.fromJson === "function") {
              styleObj.fromJson(nextSheet).update();
            } else {
              cy.style(nextSheet);
            }
          }
        });
        if (currentSelectedNodeId) {
          cy.getElementById(currentSelectedNodeId).select();
        }
        cy.on("tap", "node", (evt) => {
          renderGraphNodeDetail(evt.target.data());
        });
      }, 30);

      return wrap;
    }

    const fallback = document.createElement("div");
    fallback.className = "a2ui-card";
    fallback.textContent = "[" + type + ": " + comp.id + "]";
    return fallback;
  }

  function renderSurface() {
    const mount = document.getElementById("a2ui-surface-root");
    if (!mount) return;
    const prevScrollY = typeof window !== "undefined" ? window.scrollY : 0;
    const surface = surfaces[activeSurfaceId];
    if (!surface || !surface.components["root"]) {
      mount.textContent = "No active A2UI surface found.";
      return;
    }
    const nextTree = renderComponentById(surface, "root", undefined, "");
    mount.replaceChildren(nextTree);
    if (typeof window !== "undefined" && prevScrollY > 0) {
      window.scrollTo(0, prevScrollY);
    }
  }

  // Inspector Modal Wiring
  const modal = document.getElementById("a2ui-inspector-modal");
  const inspectBtn = document.getElementById("a2ui-open-inspector");
  const closeBtn = document.getElementById("a2ui-close-inspector");
  const exportBtn = document.getElementById("a2ui-export-json");

  if (inspectBtn) {
    const initSurf = surfaces[activeSurfaceId] || null;
    const ui = getClientUiLocale(initSurf);
    if (ui.inspectorButtonLabel && ui.inspectorButtonLabel !== DEFAULT_CLIENT_UI.inspectorButtonLabel) {
      inspectBtn.textContent = ui.inspectorButtonLabel;
    } else if (!inspectBtn.textContent || !inspectBtn.textContent.trim()) {
      inspectBtn.textContent =
        ui.inspectorButtonLabel || DEFAULT_CLIENT_UI.inspectorButtonLabel;
    }
  }
  if (inspectBtn && modal) {
    inspectBtn.addEventListener("click", () => {
      const surface = surfaces[activeSurfaceId];
      const pre = document.getElementById("a2ui-inspector-content");
      if (pre && surface) {
        pre.textContent = JSON.stringify(
          {
            protocolVersion: "1.0",
            surfaceId: surface.surfaceId,
            catalogId: surface.catalogId,
            componentCount: Object.keys(surface.components).length,
            dataModel: surface.dataModel,
            clientActionEvents: actionLog,
            serverToClientMessages: messages,
          },
          function (_k, v) {
            return typeof v === "string" && v.indexOf("data:") === 0 && v.length > 160
              ? v.slice(0, 64) + "... [inline base64, " + v.length + " chars]"
              : v;
          },
          2
        );
      }
      modal.hidden = false;
    });
  }
  if (closeBtn && modal) {
    closeBtn.addEventListener("click", () => {
      modal.hidden = true;
    });
  }
  if (exportBtn) {
    exportBtn.addEventListener("click", () => {
      const surface = surfaces[activeSurfaceId];
      if (surface) dispatchClientAction(surface, "topbar", "exportSurfaceJson", {});
    });
  }

  // Sandbox-Safe PDF Source Verification Reader Modal Wiring
  function isEmbeddedSandboxedPreview() {
    try {
      if (typeof window === "undefined") return false;
      if (window.self !== window.top) return true;
      if (typeof navigator !== "undefined" && navigator.pdfViewerEnabled === false) return true;
    } catch (_e) {
      return true;
    }
    return false;
  }

  function isPdfSourceEntry(rawUrl, srcObj) {
    const mime = String((srcObj && (srcObj.mime_type || srcObj.mimeType)) || "")
      .trim()
      .toLowerCase();
    if (mime.indexOf("application/pdf") === 0) return true;
    const cleanPath = String(rawUrl || "").split("#")[0].split("?")[0].toLowerCase();
    return /\.pdf$/.test(cleanPath) || /[?&](?:format|type|output)=pdf\b/i.test(String(rawUrl || ""));
  }

  function lookupPdfPreviewForUrl(rawUrl) {
    if (!rawUrl || !payload || !payload.pdfPreviewsByUrl) return null;
    const map = payload.pdfPreviewsByUrl;
    const clean = String(rawUrl).trim().split("#")[0];
    if (map[clean]) return map[clean];
    if (map[rawUrl]) return map[rawUrl];
    const lower = clean.toLowerCase();
    const keys = Object.keys(map);
    for (let i = 0; i < keys.length; i++) {
      if (keys[i].toLowerCase() === lower) return map[keys[i]];
    }
    return null;
  }

  function formatByteSizeHuman(bytes) {
    const n = Number(bytes || 0);
    if (!(n > 0)) return "";
    if (n >= 1024 * 1024) return (n / (1024 * 1024)).toFixed(2) + " MiB";
    if (n >= 1024) return (n / 1024).toFixed(1) + " KiB";
    return n + " B";
  }

  function cleanPdfClaimDisplayLabel(rawSegment) {
    const pre = String(rawSegment || "")
      .replace(/\[\^[^\]]+\]/g, "")
      .replace(/^[-*+>0-9.)\s|]+/, "")
      .replace(/\|/g, " · ");
    return cleanClientChecklistLabel(pre)
      .replace(/^(?:·\s*)+|(?:\s*·)+$/g, "")
      .replace(/\*\*|\x60/g, "")
      .replace(/\s+/g, " ")
      .trim();
  }

  function collectCitedClaimLinesForSource(surface, srcId) {
    if (!surface || !surface.dataModel || !srcId) return [];
    const md = String(
      resolvePointer(surface.dataModel, "/okf/body") ||
        resolvePointer(surface.dataModel, "/okf/markdown") ||
        ""
    );
    if (!md) return [];
    const needle = "[^" + srcId + "]";
    const out = [];
    md.split(/\r?\n/).forEach(function (line) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.indexOf("[^" + srcId + "]:") === 0) return;
      if (trimmed.indexOf(needle) === -1) return;
      const isTableRow = trimmed.charAt(0) === "|";
      const candidateSegments = [];
      if (!isTableRow) {
        const sentences = trimmed.split(/(?<=[.!?])\s+(?=[\p{Lu}0-9*`\["«(])/u);
        if (sentences.length > 1) {
          for (let si = 0; si < sentences.length; si++) {
            if (sentences[si].indexOf(needle) !== -1) {
              candidateSegments.push(sentences[si]);
            }
          }
        }
      }
      if (candidateSegments.length === 0) {
        candidateSegments.push(trimmed);
      }
      candidateSegments.forEach(function (seg) {
        let cleaned = cleanPdfClaimDisplayLabel(seg);
        if (cleaned.length < 18 && seg !== trimmed) {
          cleaned = cleanPdfClaimDisplayLabel(trimmed);
        }
        if (cleaned && out.indexOf(cleaned) === -1) out.push(cleaned);
      });
    });
    return out;
  }

  function encodeClientTextFragmentPart(val) {
    const collapsed = String(val || "").replace(/\s+/g, " ").trim();
    if (!collapsed) return "";
    return encodeURIComponent(collapsed)
      .replace(/-/g, "%2D")
      .replace(/,/g, "%2C")
      .replace(/&/g, "%26");
  }

  function buildClientTextFragmentUrl(baseUrl, exactText) {
    const trimmed = String(baseUrl || "").trim();
    if (!trimmed || !/^https?:\/\//i.test(trimmed) || trimmed.indexOf(":~:text=") !== -1) {
      return trimmed;
    }
    const hashIdx = trimmed.indexOf("#");
    if (hashIdx !== -1) {
      const frag = trimmed.slice(hashIdx + 1);
      if (/\.[a-z0-9]{2,5}$/i.test(frag) || frag.indexOf("/") !== -1) return trimmed;
    }
    const clean = String(exactText || "")
      .replace(/^\[Page\s+\d+\]\s*/gm, "")
      .replace(/\s+/g, " ")
      .trim();
    if (!clean) return trimmed;
    const words = clean.split(" ").filter(Boolean);
    const core =
      clean.length > 140 && words.length >= 10
        ? encodeClientTextFragmentPart(words.slice(0, 5).join(" ")) +
          "," +
          encodeClientTextFragmentPart(words.slice(-5).join(" "))
        : encodeClientTextFragmentPart(clean);
    if (!core) return trimmed;
    return hashIdx === -1 ? trimmed + "#:~:text=" + core : trimmed + ":~:text=" + core;
  }

  function normalizeClientSpanToken(raw) {
    if (!raw) return "";
    let s = String(raw).replace(/[\u0000-\u001F\u007F-\u009F\u00AD\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF]/g, "");
    s = s.replace(/[\u2080-\u2089\u2070\u00B9\u00B2\u00B3\u2074-\u2079]/g, function (ch) {
      return CLIENT_SUB_SUPER_DIGITS[ch] || ch;
    });
    s = s.replace(/(\d),(\d)/g, "$1.$2");
    return (s.normalize ? s.normalize("NFC") : s).toLowerCase();
  }

  function resolveClientPageAtOffset(sourceText, offset) {
    if (!sourceText || offset < 0) return null;
    const re = /^\[Page\s+(\d+)\]/gm;
    let page = null;
    let m;
    while ((m = re.exec(sourceText)) !== null) {
      if (m.index > offset) break;
      const p = Number(m[1]);
      if (Number.isFinite(p) && p >= 1) page = p;
    }
    return page;
  }

  function tokenizeClientSpanOffsets(text, skipPages) {
    const str = String(text || "");
    if (!str) return [];
    const pageHeaders = [];
    const pmRe = /^\[Page\s+(\d+)\][ \t]*/gm;
    let pm;
    while ((pm = pmRe.exec(str)) !== null) {
      pageHeaders.push({ s: pm.index, e: pm.index + pm[0].length, p: Number(pm[1]) || 1 });
    }
    const re = /[\p{L}\p{N}\u2080-\u2089\u2070\u00B9\u00B2\u00B3\u2074-\u2079]+(?:[\u00AD\u200B-\u200D\uFEFF]+[\p{L}\p{N}]+)*(?:[.,][\p{N}]+)*/gu;
    const out = [];
    let pCur = 0;
    let activePage = null;
    let m;
    while ((m = re.exec(str)) !== null) {
      const start = m.index;
      const raw = m[0];
      const end = start + raw.length;
      while (pCur < pageHeaders.length && pageHeaders[pCur].e <= start) {
        activePage = pageHeaders[pCur].p;
        pCur++;
      }
      if (pCur < pageHeaders.length && start >= pageHeaders[pCur].s && end <= pageHeaders[pCur].e) {
        activePage = pageHeaders[pCur].p;
        if (skipPages) continue;
      }
      const norm = normalizeClientSpanToken(raw);
      if (!norm) continue;
      const hasDigit = /\d/.test(norm);
      let weight = 1.0;
      if (hasDigit) {
        weight = (norm.match(/\d/g) || []).length >= 3 ? 4.0 : 3.2;
      } else if (CLIENT_CLAIM_STOPWORDS.has(norm) || norm.length <= 2) {
        weight = 0.2;
      } else if (raw.length >= 2 && raw.length <= 10 && /^\p{Lu}[\p{Lu}\p{N}-]+$/u.test(raw)) {
        weight = 2.5;
      } else if (norm.length >= 8) {
        weight = 2.0;
      } else if (norm.length >= 5) {
        weight = 1.4;
      }
      out.push({ raw: raw, norm: norm, start: start, end: end, page: activePage, isNumeric: hasDigit, weight: weight });
    }
    return out;
  }

  function bestClientLcsWindow(qToks, sToks, wStart, wEnd) {
    const m = qToks.length;
    const n = wEnd - wStart;
    if (m === 0 || n <= 0) return null;
    let prevLen = new Array(n + 1).fill(0);
    let currLen = new Array(n + 1).fill(0);
    let prevFirst = new Array(n + 1).fill(-1);
    let currFirst = new Array(n + 1).fill(-1);
    let bestM = 0;
    let bestF = -1;
    let bestL = -1;
    for (let i = 1; i <= m; i++) {
      const qn = qToks[i - 1].norm;
      currLen[0] = 0;
      currFirst[0] = -1;
      for (let j = 1; j <= n; j++) {
        if (qn === sToks[wStart + j - 1].norm) {
          const dl = prevLen[j - 1] + 1;
          const df = prevLen[j - 1] === 0 ? j - 1 : prevFirst[j - 1];
          currLen[j] = dl;
          currFirst[j] = df;
          const sl = j - 1 - df + 1;
          const bsl = bestL - bestF + 1;
          if (dl > bestM || (dl === bestM && df >= 0 && sl < bsl)) {
            bestM = dl;
            bestF = df;
            bestL = j - 1;
          }
        } else if (prevLen[j] >= currLen[j - 1]) {
          currLen[j] = prevLen[j];
          currFirst[j] = prevFirst[j];
        } else {
          currLen[j] = currLen[j - 1];
          currFirst[j] = currFirst[j - 1];
        }
      }
      const tl = prevLen; prevLen = currLen; currLen = tl;
      const tf = prevFirst; prevFirst = currFirst; currFirst = tf;
    }
    if (bestM <= 0 || bestF < 0 || bestL < bestF) return null;
    return { matches: bestM, firstIdx: wStart + bestF, lastIdx: wStart + bestL };
  }

  function alignClientClaimSpan(claimText, sourceText, srcObj) {
    const src = String(sourceText || "");
    if (!src) return null;
    // 1. Direct pre-verified x-okstudio-char-interval or RFC 5147 `#char=start,end` on source metadata
    const rawIntervalSpec =
      (srcObj &&
        typeof srcObj["x-okstudio-char-interval"] === "string" &&
        srcObj["x-okstudio-char-interval"]) ||
      (srcObj &&
        typeof (srcObj.resource || srcObj.url) === "string" &&
        ((String(srcObj.resource || srcObj.url).match(/#char=(\d+,\d+)/i) || [])[1] || ""));
    if (rawIntervalSpec) {
      const cm = String(rawIntervalSpec).match(/^(\d+)(?:\.\.|,)(\d+)$/);
      if (cm) {
        const s0 = Number(cm[1]);
        const e0 = Number(cm[2]);
        if (Number.isFinite(s0) && Number.isFinite(e0) && e0 > s0 && e0 <= src.length) {
          return {
            start: s0,
            end: e0,
            pageNumber:
              Number(srcObj && srcObj["x-okstudio-page"]) || resolveClientPageAtOffset(src, s0),
          };
        }
      }
    }
    const sToks = tokenizeClientSpanOffsets(src, true);
    if (sToks.length === 0) return null;
    const lookup = new Map();
    const addHit = function (k, pos) {
      const arr = lookup.get(k);
      if (arr) arr.push(pos);
      else lookup.set(k, [pos]);
    };
    for (let i = 0; i < sToks.length; i++) {
      addHit(sToks[i].norm, i);
      if (/^\d{1,4}$/.test(sToks[i].norm)) {
        let acc = sToks[i].norm;
        for (let k = 1; k <= 3 && i + k < sToks.length; k++) {
          if (!/^\d{2,4}$/.test(sToks[i + k].norm) || sToks[i + k].start - sToks[i + k - 1].end > 2) break;
          acc += sToks[i + k].norm;
          if (acc.length >= 4) addHit(acc, i);
        }
      }
    }

    const tryVerbatim = function (phrase, minCov) {
      const qToks = tokenizeClientSpanOffsets(phrase, false);
      const m = qToks.length;
      if (m < 2) return null;
      const fHits = lookup.get(qToks[0].norm) || [];
      for (let h = 0; h < fHits.length; h++) {
        const pos = fHits[h];
        if (pos + m > sToks.length) continue;
        let ok = true;
        for (let k = 1; k < m; k++) {
          if (sToks[pos + k].norm !== qToks[k].norm) { ok = false; break; }
        }
        if (ok) {
          return {
            start: sToks[pos].start,
            end: sToks[pos + m - 1].end,
            pageNumber: resolveClientPageAtOffset(src, sToks[pos].start),
          };
        }
      }
      const maxW = Math.min(sToks.length, Math.max(m + 6, m * 3 + 4));
      const starts = [];
      for (let qi = 0; qi < m; qi += Math.max(1, Math.floor(m / 12))) {
        const hits = lookup.get(qToks[qi].norm);
        if (!hits || hits.length > 60) continue;
        for (let h = 0; h < hits.length; h++) {
          const tp = sToks[hits[h]].page;
          let stIdx = Math.max(0, hits[h] - qi - 2);
          if (tp !== null) {
            while (stIdx < hits[h] && sToks[stIdx].page !== tp) stIdx++;
          }
          starts.push(stIdx);
        }
      }
      if (!starts.length) return null;
      starts.sort(function (a, b) { return a - b; });
      let best = null;
      let lastS = -999;
      const stride = Math.max(2, Math.floor(m / 3));
      let checked = 0;
      for (let si = 0; si < starts.length && checked < 48; si++) {
        if (starts[si] - lastS < stride) continue;
        lastS = starts[si];
        checked++;
        let we = Math.min(sToks.length, starts[si] + maxW);
        const wp = sToks[starts[si]].page;
        if (wp !== null) {
          let pe = starts[si] + 1;
          while (pe < we && sToks[pe].page === wp) pe++;
          we = pe;
        }
        const lcs = bestClientLcsWindow(qToks, sToks, starts[si], we);
        if (!lcs) continue;
        const cov = lcs.matches / m;
        const dens = lcs.matches / Math.max(1, lcs.lastIdx - lcs.firstIdx + 1);
        if (cov < minCov || dens < 0.3) continue;
        if (!best || lcs.matches > best.matches) best = lcs;
      }
      if (!best) return null;
      return {
        start: sToks[best.firstIdx].start,
        end: sToks[best.lastIdx].end,
        pageNumber: resolveClientPageAtOffset(src, sToks[best.firstIdx].start),
      };
    };

    if (
      srcObj &&
      typeof srcObj["x-okstudio-quote"] === "string" &&
      srcObj["x-okstudio-quote"].trim()
    ) {
      const xq = tryVerbatim(srcObj["x-okstudio-quote"].trim(), 0.72);
      if (xq) return xq;
    }

    const needle = String(claimText || "").replace(/\[\^[^\]]+\]/g, " ").replace(/\s+/g, " ").trim();
    if (!needle) return null;

    const qRe = /(?:"([^"]{16,260})"|«([^»]{16,260})»|“([^”]{16,260})”)/g;
    let qm;
    while ((qm = qRe.exec(needle)) !== null) {
      const inner = String(qm[1] || qm[2] || qm[3] || "").trim();
      if (inner) {
        const qHit = tryVerbatim(inner, 0.75);
        if (qHit) return qHit;
      }
    }

    const direct = tryVerbatim(needle, 0.65);
    if (direct) return direct;

    const cToks = tokenizeClientSpanOffsets(needle, false).filter(function (t) { return t.weight >= 1.0; });
    if (!cToks.length) return null;
    const weights = new Map();
    cToks.forEach(function (t) {
      if (!weights.has(t.norm)) {
        const df = (lookup.get(t.norm) || []).length;
        if (df > 0) {
          const scale = df > 40 ? 0.45 : df > 15 ? 0.75 : 1.0;
          weights.set(t.norm, { w: t.weight * scale, num: t.isNumeric });
        }
      }
    });
    if (!weights.size) return null;
    const stemWeights = new Map();
    weights.forEach(function (info, norm) {
      if (!info.num && norm.length >= 9) {
        const s8 = norm.slice(0, 8);
        if (!stemWeights.has(s8)) stemWeights.set(s8, { norm: norm, w: info.w * 0.75 });
      }
    });
    const anchors = [];
    weights.forEach(function (_v, norm) {
      const hits = lookup.get(norm) || [];
      if (hits.length <= 100) {
        for (let i = 0; i < hits.length; i++) anchors.push(hits[i]);
      }
    });
    if (stemWeights.size > 0) {
      for (let si = 0; si < sToks.length; si++) {
        const sn = sToks[si].norm;
        if (sn.length >= 9 && !weights.has(sn) && stemWeights.has(sn.slice(0, 8))) anchors.push(si);
      }
    }
    if (!anchors.length) return null;
    anchors.sort(function (a, b) { return a - b; });
    const winSpan = Math.min(34, Math.max(12, cToks.length * 2 + 6));
    let bestWin = null;
    let prevW = -999;
    for (let ai = 0; ai < anchors.length; ai++) {
      const ws = Math.max(0, anchors[ai] - 3);
      if (ws - prevW < 2) continue;
      prevW = ws;
      const we = Math.min(sToks.length, ws + winSpan);
      const startPage = resolveClientPageAtOffset(src, sToks[ws].start);
      const seen = new Set();
      let score = 0;
      let numM = 0;
      let fIdx = -1;
      let lIdx = -1;
      for (let idx = ws; idx < we; idx++) {
        if (startPage !== null && idx > ws && resolveClientPageAtOffset(src, sToks[idx].start) !== startPage) {
          break;
        }
        let mk = weights.has(sToks[idx].norm) ? sToks[idx].norm : null;
        let stemW = null;
        let extra = 0;
        if (!mk && sToks[idx].norm.length >= 9) {
          const sh = stemWeights.get(sToks[idx].norm.slice(0, 8));
          if (sh) { mk = sh.norm; stemW = sh.w; }
        }
        if (!mk && /^\d{1,4}$/.test(sToks[idx].norm)) {
          let acc = sToks[idx].norm;
          for (let k = 1; k <= 3 && idx + k < we; k++) {
            if (sToks[idx + k].start - sToks[idx + k - 1].end > 2) break;
            acc += sToks[idx + k].norm;
            if (weights.has(acc)) { mk = acc; extra = k; break; }
          }
        }
        if (!mk) continue;
        if (fIdx === -1) fIdx = idx;
        lIdx = Math.max(lIdx, idx + extra);
        if (!seen.has(mk)) {
          seen.add(mk);
          const info = weights.get(mk);
          score += stemW !== null ? stemW : info.w;
          if (info.num) numM++;
        }
      }
      if (fIdx === -1 || lIdx < fIdx) continue;
      const dm = seen.size;
      if (!(dm >= 3 || (numM >= 1 && dm >= 2) || (cToks.length <= 2 && dm === cToks.length))) continue;
      const winRaw = src.slice(sToks[fIdx].start, Math.min(src.length, sToks[lIdx].end + 40));
      const tocPen = /\.{5,}/.test(winRaw) ? 0.55 : 1.0;
      const wsScore = score * (1 + Math.min(0.25, dm / Math.max(4, lIdx - fIdx + 1))) * tocPen;
      if (!bestWin || wsScore > bestWin.score) {
        bestWin = { score: wsScore, fIdx: fIdx, lIdx: lIdx };
      }
    }
    if (!bestWin) return null;

    let s = sToks[bestWin.fIdx].start;
    const minS = Math.max(0, s - 110);
    while (s > minS) {
      const pc = src[s - 1];
      if (pc === "\n" || pc === "\r") break;
      if ((pc === "." || pc === "!" || pc === "?") && /\s/.test(src[s] || "")) break;
      s--;
    }
    while (s < sToks[bestWin.fIdx].start && /\s/.test(src[s])) s++;
    const leadP = src.slice(s, sToks[bestWin.fIdx].start + 16).match(/^\[Page\s+\d+\]\s*/);
    if (leadP) s = Math.min(sToks[bestWin.fIdx].start, s + leadP[0].length);

    let e = sToks[bestWin.lIdx].end;
    const maxE = Math.min(src.length, e + 110);
    while (e < maxE) {
      const cc = src[e];
      if (cc === "\n" || cc === "\r") break;
      if ((cc === "." || cc === "!" || cc === "?") && (!src[e + 1] || /\s/.test(src[e + 1]))) {
        e++;
        break;
      }
      e++;
    }
    while (e > sToks[bestWin.lIdx].end && /\s/.test(src[e - 1])) e--;

    return {
      start: s,
      end: e,
      pageNumber: resolveClientPageAtOffset(src, s),
    };
  }

  const pdfModal = document.getElementById("a2ui-pdf-reader-modal");
  const pdfCloseBtn = document.getElementById("a2ui-close-pdf-reader");
  const pdfCopyBtn = document.getElementById("a2ui-pdf-copy-url");
  const pdfOpenNativeLink = document.getElementById("a2ui-pdf-open-native");
  const pdfSearchInput = document.getElementById("a2ui-pdf-search-input");
  const pdfMatchCountEl = document.getElementById("a2ui-pdf-match-count");
  const pdfNextMatchBtn = document.getElementById("a2ui-pdf-next-match");
  const pdfTextPane = document.getElementById("a2ui-pdf-text-pane");
  let activePdfRawText = "";
  let activePdfUrl = "";
  let activePdfMatchIdx = 0;

  function renderPdfGroundedSpanInterval(surf, spanObj, rawUrl) {
    if (!pdfTextPane || !activePdfRawText || !spanObj) return false;
    const s = Math.max(0, Math.min(spanObj.start, activePdfRawText.length));
    const e = Math.max(s, Math.min(spanObj.end, activePdfRawText.length));
    if (e <= s) return false;
    pdfTextPane.textContent = activePdfRawText;
    pdfTextPane.innerHTML =
      escapeHtml(activePdfRawText.slice(0, s)) +
      '<mark class="a2ui-pdf-mark a2ui-pdf-span-grounded active-match" data-match-idx="0">' +
      escapeHtml(activePdfRawText.slice(s, e)) +
      "</mark>" +
      escapeHtml(activePdfRawText.slice(e));
    const badgeText = spanObj.pageNumber
      ? tClient(surf, "pdfGroundedSpanPageBadge", { page: spanObj.pageNumber, start: s, end: e })
      : tClient(surf, "pdfGroundedSpanBadge", { start: s, end: e });
    if (pdfMatchCountEl) pdfMatchCountEl.textContent = badgeText;
    if (pdfNextMatchBtn) pdfNextMatchBtn.hidden = true;
    const metaEl = document.getElementById("a2ui-pdf-meta-bar");
    if (metaEl && typeof metaEl.querySelector === "function") {
      let chip = metaEl.querySelector(".src-chip.span-grounded");
      if (!chip && typeof document !== "undefined" && document.createElement) {
        chip = document.createElement("span");
        chip.className = "src-chip span-grounded";
        metaEl.appendChild(chip);
      }
      if (chip) chip.textContent = badgeText;
    }
    if (pdfOpenNativeLink && !pdfOpenNativeLink.hidden && rawUrl && spanObj.pageNumber) {
      const cleanBase = String(rawUrl).split("#")[0];
      pdfOpenNativeLink.href = cleanBase + "#page=" + spanObj.pageNumber;
    }
    setTimeout(function () {
      focusPdfMatchAt(0);
    }, 15);
    return true;
  }

  function renderPdfTextWithHighlight(query) {
    if (!pdfTextPane) return;
    const q = String(query || "").trim();
    if (!activePdfRawText) {
      if (pdfMatchCountEl) pdfMatchCountEl.textContent = "";
      if (pdfNextMatchBtn) pdfNextMatchBtn.hidden = true;
      return;
    }
    if (!q) {
      pdfTextPane.textContent = activePdfRawText;
      if (pdfMatchCountEl) pdfMatchCountEl.textContent = "";
      if (pdfNextMatchBtn) pdfNextMatchBtn.hidden = true;
      return;
    }
    const escapedRe = q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const re = new RegExp(escapedRe, "gi");
    let count = 0;
    let lastIdx = 0;
    let html = "";
    let m;
    while ((m = re.exec(activePdfRawText)) !== null) {
      if (m[0].length === 0) {
        re.lastIndex++;
        continue;
      }
      html += escapeHtml(activePdfRawText.slice(lastIdx, m.index));
      html +=
        '<mark class="a2ui-pdf-mark" data-match-idx="' +
        count +
        '">' +
        escapeHtml(m[0]) +
        "</mark>";
      count++;
      lastIdx = m.index + m[0].length;
      if (count >= 500) break;
    }
    html += escapeHtml(activePdfRawText.slice(lastIdx));
    pdfTextPane.innerHTML = html;
    const surf = surfaces[activeSurfaceId] || null;
    if (pdfMatchCountEl) {
      pdfMatchCountEl.textContent = tClient(surf, "pdfMatchesCount", { count: count });
    }
    if (pdfNextMatchBtn) {
      pdfNextMatchBtn.hidden = count <= 1;
    }
    activePdfMatchIdx = 0;
    if (count > 0) focusPdfMatchAt(0);
  }

  function focusPdfMatchAt(idx) {
    if (!pdfTextPane) return;
    const marks = pdfTextPane.querySelectorAll("mark.a2ui-pdf-mark");
    if (!marks.length) return;
    const safeIdx = ((idx % marks.length) + marks.length) % marks.length;
    activePdfMatchIdx = safeIdx;
    marks.forEach(function (el, i) {
      if (i === safeIdx) el.classList.add("active-match");
      else el.classList.remove("active-match");
    });
    if (marks[safeIdx].scrollIntoView) {
      marks[safeIdx].scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }

  function openPdfVerificationModal(surface, srcObj, srcId, claimContextText) {
    if (!pdfModal) return;
    const surf = surface || surfaces[activeSurfaceId] || null;
    const rawUrl = String((srcObj && (srcObj.resource || srcObj.url)) || "").trim();
    const rawTitle = String((srcObj && srcObj.title) || srcId || rawUrl).trim();
    activePdfUrl = rawUrl;

    const titleEl = document.getElementById("a2ui-pdf-reader-title");
    const urlEl = document.getElementById("a2ui-pdf-reader-url");
    const bannerEl = document.getElementById("a2ui-pdf-sandbox-banner");
    const metaEl = document.getElementById("a2ui-pdf-meta-bar");
    const claimsEl = document.getElementById("a2ui-pdf-claims-box");
    const searchBarEl = document.getElementById("a2ui-pdf-search-bar");

    if (titleEl) {
      titleEl.textContent = "📄 " + (srcId ? "[^" + srcId + "] " : "") + rawTitle;
    }
    if (urlEl) {
      urlEl.textContent = rawUrl;
    }
    if (pdfCopyBtn) {
      pdfCopyBtn.textContent = tClient(surf, "copyUrlBtn");
    }
    const sandboxed = isEmbeddedSandboxedPreview();
    if (bannerEl) {
      bannerEl.hidden = !sandboxed;
      bannerEl.textContent = sandboxed ? tClient(surf, "pdfSandboxNotice") : "";
    }
    if (pdfOpenNativeLink) {
      if (!sandboxed && /^https?:\/\//i.test(rawUrl)) {
        if (typeof pdfOpenNativeLink.setAttribute === "function") {
          pdfOpenNativeLink.setAttribute("href", rawUrl);
        }
        pdfOpenNativeLink.href = rawUrl;
        pdfOpenNativeLink.hidden = false;
        pdfOpenNativeLink.textContent = tClient(surf, "openExternalPdfBtn");
      } else {
        pdfOpenNativeLink.hidden = true;
        if (typeof pdfOpenNativeLink.removeAttribute === "function") {
          pdfOpenNativeLink.removeAttribute("href");
        } else {
          pdfOpenNativeLink.href = "";
        }
      }
    }

    const preview = lookupPdfPreviewForUrl(rawUrl);
    if (metaEl) {
      const chips = ['<span class="src-chip mime-badge mime-pdf">📄 PDF · application/pdf</span>'];
      if (preview && preview.pageCount > 0) {
        chips.push('<span class="src-chip">📑 ' + escapeHtml(String(preview.pageCount)) + " pages</span>");
      }
      if (preview && preview.byteLength > 0) {
        chips.push('<span class="src-chip">📦 ' + escapeHtml(formatByteSizeHuman(preview.byteLength)) + "</span>");
      }
      if (srcObj && srcObj.last_modified) {
        chips.push('<span class="src-chip modified">modified: ' + escapeHtml(String(srcObj.last_modified)) + "</span>");
      }
      if (preview && preview.sha256) {
        chips.push(
          '<span class="src-chip" title="SHA-256: ' +
            escapeHtml(preview.sha256) +
            '">🔒 SHA-256: ' +
            escapeHtml(preview.sha256.slice(0, 16)) +
            "…</span>"
        );
      }
      metaEl.innerHTML = chips.join("");
    }

    const claims = collectCitedClaimLinesForSource(surf, srcId);
    const seedClaim = String(claimContextText || (claims.length > 0 ? claims[0] : "") || "").trim();
    const perClaimSrcMeta =
      srcObj && typeof srcObj === "object"
        ? {
            "x-okstudio-span-pages": srcObj["x-okstudio-span-pages"],
            spanGrounding: srcObj.spanGrounding
              ? { pages: srcObj.spanGrounding.pages }
              : undefined,
          }
        : null;
    const preAlignedSpans = [];

    if (claimsEl) {
      if (claims.length > 0) {
        const rawPreviewText = preview && preview.text && preview.text.trim() ? preview.text : "";
        let ch =
          "<details open><summary>" +
          escapeHtml(tClient(surf, "pdfCitedClaimsHeading", { count: claims.length })) +
          '</summary><ul class="a2ui-pdf-claims-list">';
        claims.slice(0, 8).forEach(function (c, idx) {
          let sp = rawPreviewText ? alignClientClaimSpan(c, rawPreviewText, perClaimSrcMeta) : null;
          if (!sp && idx === 0 && rawPreviewText) {
            sp = alignClientClaimSpan(c, rawPreviewText, srcObj);
          }
          preAlignedSpans.push(sp);
          const pageChipHtml =
            sp && sp.pageNumber
              ? '<span class="src-chip span-grounded" style="margin-right:6px;padding:1px 6px;font-size:11px">[Page ' +
                escapeHtml(String(sp.pageNumber)) +
                "]</span>"
              : "";
          ch +=
            '<li class="a2ui-pdf-claim-item" data-claim-idx="' +
            idx +
            '" title="Click to jump to grounded span in PDF text">🎯 ' +
            pageChipHtml +
            escapeHtml(c) +
            "</li>";
        });
        ch += "</ul></details>";
        claimsEl.innerHTML = ch;
        claimsEl.hidden = false;
        if (typeof claimsEl.querySelectorAll === "function") {
          const liNodes = claimsEl.querySelectorAll("li.a2ui-pdf-claim-item");
          liNodes.forEach(function (liEl, idx) {
            liEl.addEventListener("click", function () {
              liNodes.forEach(function (other) { other.classList.remove("active-claim"); });
              liEl.classList.add("active-claim");
              if (activePdfRawText) {
                const sp =
                  preAlignedSpans[idx] ||
                  alignClientClaimSpan(claims[idx], activePdfRawText, perClaimSrcMeta) ||
                  alignClientClaimSpan(claims[idx], activePdfRawText, srcObj);
                if (sp) renderPdfGroundedSpanInterval(surf, sp, rawUrl);
              }
            });
          });
        }
      } else {
        claimsEl.innerHTML = "";
        claimsEl.hidden = true;
      }
    }

    if (pdfSearchInput) pdfSearchInput.value = "";
    if (pdfMatchCountEl) pdfMatchCountEl.textContent = "";
    if (pdfNextMatchBtn) pdfNextMatchBtn.hidden = true;

    let highlightedGrounded = false;
    if (preview && preview.text && preview.text.trim()) {
      activePdfRawText = preview.text;
      if (searchBarEl) searchBarEl.hidden = false;
      const autoSpan = alignClientClaimSpan(seedClaim, activePdfRawText, srcObj);
      if (autoSpan) {
        highlightedGrounded = renderPdfGroundedSpanInterval(surf, autoSpan, rawUrl);
      }
      if (!highlightedGrounded && pdfTextPane) {
        pdfTextPane.textContent = activePdfRawText;
      }
    } else {
      activePdfRawText = "";
      if (searchBarEl) searchBarEl.hidden = true;
      if (pdfTextPane) {
        pdfTextPane.textContent =
          preview && preview.isScannedImageOnly
            ? tClient(surf, "pdfScannedNotice")
            : tClient(surf, "pdfUnavailableNotice");
      }
    }

    pdfModal.hidden = false;
    if (pdfSearchInput && activePdfRawText && !highlightedGrounded) {
      setTimeout(function () {
        try {
          pdfSearchInput.focus();
        } catch (_e) {}
      }, 20);
    }
  }

  function copyTextToStudioClipboard(txt) {
    const value = String(txt || "");
    if (!value) return;
    const fallbackExecCopy = function () {
      if (typeof document === "undefined" || !document.body || !document.createElement) return;
      try {
        const ta = document.createElement("textarea");
        ta.value = value;
        ta.setAttribute("readonly", "readonly");
        ta.style.position = "fixed";
        ta.style.top = "-9999px";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.focus();
        ta.select();
        if (document.execCommand) document.execCommand("copy");
        document.body.removeChild(ta);
      } catch (_e) {}
    };
    if (typeof navigator !== "undefined" && navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(value).catch(fallbackExecCopy);
    } else {
      fallbackExecCopy();
    }
  }

  if (pdfCopyBtn) {
    pdfCopyBtn.addEventListener("click", function () {
      const surf = surfaces[activeSurfaceId] || null;
      const restoreLabel = tClient(surf, "copyUrlBtn");
      copyTextToStudioClipboard(activePdfUrl);
      pdfCopyBtn.textContent = tClient(surf, "copiedFeedback");
      setTimeout(function () {
        pdfCopyBtn.textContent = restoreLabel;
      }, 1800);
    });
  }
  if (pdfCloseBtn && pdfModal) {
    pdfCloseBtn.addEventListener("click", function () {
      pdfModal.hidden = true;
    });
  }
  if (pdfModal) {
    pdfModal.addEventListener("click", function (ev) {
      if (ev.target === pdfModal) pdfModal.hidden = true;
    });
  }
  if (pdfSearchInput) {
    pdfSearchInput.addEventListener("input", function () {
      renderPdfTextWithHighlight(pdfSearchInput.value || "");
    });
    pdfSearchInput.addEventListener("keydown", function (ev) {
      if (ev.key === "Enter") {
        ev.preventDefault();
        focusPdfMatchAt(activePdfMatchIdx + 1);
      }
    });
  }
  if (pdfNextMatchBtn) {
    pdfNextMatchBtn.addEventListener("click", function () {
      focusPdfMatchAt(activePdfMatchIdx + 1);
    });
  }
  if (typeof document !== "undefined") {
    document.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape") {
        if (pdfModal && !pdfModal.hidden) pdfModal.hidden = true;
        else if (modal && !modal.hidden) modal.hidden = true;
      }
    });
  }

  initStudioTheme();
  renderSurface();
})();
