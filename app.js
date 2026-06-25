(function () {
  const STORAGE_KEY = "ielts-vocab-coach-v1";
  const REVIEW_INTERVALS = [1, 2, 4, 7, 15, 30];
  const todayIso = () => new Date().toISOString().slice(0, 10);
  const dayMs = 24 * 60 * 60 * 1000;

  const els = {
    todayDate: document.getElementById("todayDate"),
    doneCount: document.getElementById("doneCount"),
    targetCount: document.getElementById("targetCount"),
    newCount: document.getElementById("newCount"),
    reviewCount: document.getElementById("reviewCount"),
    weakCount: document.getElementById("weakCount"),
    selectedChapterLabel: document.getElementById("selectedChapterLabel"),
    clearChapterBtn: document.getElementById("clearChapterBtn"),
    sessionHint: document.getElementById("sessionHint"),
    wordText: document.getElementById("wordText"),
    ipaText: document.getElementById("ipaText"),
    meaningText: document.getElementById("meaningText"),
    exampleText: document.getElementById("exampleText"),
    answerPanel: document.getElementById("answerPanel"),
    cardState: document.getElementById("cardState"),
    cardChapter: document.getElementById("cardChapter"),
    revealBtn: document.getElementById("revealBtn"),
    knownBtn: document.getElementById("knownBtn"),
    fuzzyBtn: document.getElementById("fuzzyBtn"),
    forgotBtn: document.getElementById("forgotBtn"),
    speakBtn: document.getElementById("speakBtn"),
    cardSpeakBtn: document.getElementById("cardSpeakBtn"),
    shuffleBtn: document.getElementById("shuffleBtn"),
    queueList: document.getElementById("queueList"),
    weakList: document.getElementById("weakList"),
    chapterGrid: document.getElementById("chapterGrid"),
    chapterAllBtn: document.getElementById("chapterAllBtn"),
    chapterDetailTitle: document.getElementById("chapterDetailTitle"),
    chapterDetailMeta: document.getElementById("chapterDetailMeta"),
    chapterStudyBtn: document.getElementById("chapterStudyBtn"),
    chapterWordList: document.getElementById("chapterWordList"),
    planGrid: document.getElementById("planGrid"),
    rebuildPlanBtn: document.getElementById("rebuildPlanBtn"),
    importText: document.getElementById("importText"),
    parseImportBtn: document.getElementById("parseImportBtn"),
    fileInput: document.getElementById("fileInput"),
    exportBtn: document.getElementById("exportBtn"),
    downloadTemplateBtn: document.getElementById("downloadTemplateBtn"),
    loadSampleBtn: document.getElementById("loadSampleBtn"),
    totalWords: document.getElementById("totalWords"),
    learnedWords: document.getElementById("learnedWords"),
    dueWords: document.getElementById("dueWords"),
    masteredWords: document.getElementById("masteredWords"),
    wordTable: document.getElementById("wordTable"),
    newTargetInput: document.getElementById("newTargetInput"),
    dailyCapInput: document.getElementById("dailyCapInput"),
    startDateInput: document.getElementById("startDateInput"),
    speechModeInput: document.getElementById("speechModeInput"),
    nativeVoiceInput: document.getElementById("nativeVoiceInput"),
    voiceLocaleInput: document.getElementById("voiceLocaleInput"),
    themeInput: document.getElementById("themeInput"),
    customAccentInput: document.getElementById("customAccentInput"),
    customPaperInput: document.getElementById("customPaperInput"),
    customPanelInput: document.getElementById("customPanelInput"),
    customInkInput: document.getElementById("customInkInput"),
    speechStatus: document.getElementById("speechStatus"),
    saveSettingsBtn: document.getElementById("saveSettingsBtn"),
    resetBtn: document.getElementById("resetBtn")
  };

  const defaultSettings = {
    newTarget: 120,
    dailyCap: 180,
    startDate: todayIso(),
    speechMode: "browser",
    nativeVoice: "Samantha",
    voiceLocale: "en-US",
    theme: "morandi",
    customAccent: "#8b7d8c",
    customPaper: "#f3f0ee",
    customPanel: "#ffffff",
    customInk: "#27252a"
  };

  let state = loadState();
  let session = [];
  let currentIndex = 0;

  function loadState() {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        let words = Array.isArray(parsed.words) ? parsed.words.map(normalizeWord) : seedWords();
        let progress = parsed.progress || {};
        let history = parsed.history || {};
        const bookVersion = window.BOOK_DATA_VERSION || "sample";
        if (window.BOOK_WORDS && window.BOOK_WORDS.length && (words.length !== window.BOOK_WORDS.length || parsed.dataVersion !== bookVersion)) {
          words = seedWords();
        }
        migrateSampleChapter(words);
        return {
          settings: { ...defaultSettings, ...(parsed.settings || {}) },
          words,
          progress,
          history,
          selectedChapter: parsed.selectedChapter || "all",
          previewChapter: parsed.previewChapter || "",
          dataVersion: bookVersion
        };
      } catch (error) {
        console.warn(error);
      }
    }
    return {
      settings: { ...defaultSettings },
      words: seedWords(),
      progress: {},
      history: {},
      selectedChapter: "all",
      previewChapter: "",
      dataVersion: window.BOOK_DATA_VERSION || "sample"
    };
  }

  function seedWords() {
    return (window.BOOK_WORDS && window.BOOK_WORDS.length ? window.BOOK_WORDS : window.SAMPLE_WORDS || []).map(normalizeWord);
  }

  function migrateSampleChapter(words) {
    const sampleKeys = new Set(["situation", "nature", "petrol", "gasoline"]);
    const looksLikeSample = words.some((word) => sampleKeys.has(word.word.toLowerCase()));
    if (!looksLikeSample) return;
    words.forEach((word) => {
      if (!word.chapter || word.chapter === "未分章") word.chapter = "Chapter 1 自然地理";
    });
  }

  function saveState() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }

  function applyTheme() {
    const theme = state.settings.theme || "morandi";
    document.body.dataset.theme = theme;
    const customVars = ["--accent", "--accent-strong", "--paper", "--panel", "--ink"];
    customVars.forEach((name) => document.body.style.removeProperty(name));
    if (theme !== "custom") return;
    document.body.style.setProperty("--accent", state.settings.customAccent || "#8b7d8c");
    document.body.style.setProperty("--accent-strong", state.settings.customAccent || "#8b7d8c");
    document.body.style.setProperty("--paper", state.settings.customPaper || "#f3f0ee");
    document.body.style.setProperty("--panel", state.settings.customPanel || "#ffffff");
    document.body.style.setProperty("--ink", state.settings.customInk || "#27252a");
  }

  function normalizeWord(item, index = 0) {
    const chapter = String(item.chapter || item.unit || item.section || "未分章").trim() || "未分章";
    const word = String(item.word || "").trim();
    const ipa = String(item.ipa || "").trim();
    const meaning = String(item.meaning || item.translation || "").trim();
    const pos = String(item.pos || "").trim();
    const example = String(item.example || "").trim();
    const id = item.id || stableId(word, ipa, index);
    return { id, chapter, word, ipa, pos, meaning, example };
  }

  function stableId(word, ipa, index) {
    return `${word.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${hash(`${word}|${ipa}|${index}`)}`;
  }

  function hash(text) {
    let value = 0;
    for (let i = 0; i < text.length; i += 1) {
      value = (value * 31 + text.charCodeAt(i)) >>> 0;
    }
    return value.toString(36);
  }

  function daysBetween(start, end) {
    const a = new Date(`${start}T00:00:00`);
    const b = new Date(`${end}T00:00:00`);
    return Math.max(0, Math.floor((b - a) / dayMs));
  }

  function addDays(dateIso, days) {
    const date = new Date(`${dateIso}T00:00:00`);
    date.setDate(date.getDate() + days);
    return date.toISOString().slice(0, 10);
  }

  function getProgress(wordId) {
    return state.progress[wordId] || null;
  }

  function getTodayProgress() {
    const key = todayIso();
    state.history[key] ||= { done: [], known: 0, fuzzy: 0, forgot: 0 };
    return state.history[key];
  }

  function getFilteredWords() {
    if (!state.selectedChapter || state.selectedChapter === "all") return state.words;
    return state.words.filter((word) => word.chapter === state.selectedChapter);
  }

  function getChapterName() {
    return state.selectedChapter && state.selectedChapter !== "all" ? state.selectedChapter : "全部章节";
  }

  function buildSession(force = false) {
    const today = todayIso();
    const doneSet = new Set(getTodayProgress().done);
    const cap = Number(state.settings.dailyCap);
    const newTarget = Number(state.settings.newTarget);

    const due = [];
    const weak = [];
    const fresh = [];

    getFilteredWords().forEach((word, order) => {
      if (doneSet.has(word.id)) return;
      const progress = getProgress(word.id);
      if (!progress) {
        fresh.push({ word, type: "new", order });
        return;
      }
      if (progress.status === "weak" || progress.status === "forgot") {
        weak.push({ word, type: "weak", order });
      } else if (progress.dueDate <= today) {
        due.push({ word, type: "review", order });
      }
    });

    due.sort(byDueThenOrder);
    weak.sort(byDueThenOrder);
    fresh.sort((a, b) => a.order - b.order);

    const priority = [...weak, ...due];
    const slotsLeft = Math.max(0, cap - priority.length);
    const newSlots = Math.min(newTarget, slotsLeft);
    const newItems = fresh.slice(0, newSlots);
    const priorityCapped = priority.slice(0, cap - newItems.length);

    session = [...priorityCapped, ...newItems];
    if (force) session = shuffle(session);
    currentIndex = 0;
    render();
  }

  function byDueThenOrder(a, b) {
    const ap = getProgress(a.word.id);
    const bp = getProgress(b.word.id);
    if ((ap?.dueDate || "") !== (bp?.dueDate || "")) {
      return (ap?.dueDate || "").localeCompare(bp?.dueDate || "");
    }
    return a.order - b.order;
  }

  function shuffle(items) {
    const copy = [...items];
    for (let i = copy.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function answer(result) {
    const item = session[currentIndex];
    if (!item) return;

    const today = todayIso();
    const previous = getProgress(item.word.id) || {
      stage: -1,
      lapses: 0,
      status: "new",
      firstSeen: today
    };

    let stage = previous.stage;
    let dueDate = today;
    let status = "learning";
    let lapses = previous.lapses || 0;

    if (result === "known") {
      stage = Math.min(stage + 1, REVIEW_INTERVALS.length - 1);
      dueDate = addDays(today, REVIEW_INTERVALS[stage]);
      status = stage >= REVIEW_INTERVALS.length - 1 ? "mastered" : "learning";
    }

    if (result === "fuzzy") {
      stage = Math.max(0, stage);
      dueDate = addDays(today, 1);
      status = "weak";
    }

    if (result === "forgot") {
      stage = 0;
      lapses += 1;
      dueDate = today;
      status = "forgot";
    }

    state.progress[item.word.id] = {
      stage,
      dueDate,
      status,
      lapses,
      firstSeen: previous.firstSeen || today,
      lastSeen: today,
      seenCount: (previous.seenCount || 0) + 1
    };

    const todayProgress = getTodayProgress();
    if (!todayProgress.done.includes(item.word.id)) todayProgress.done.push(item.word.id);
    todayProgress[result] += 1;

    saveState();
    currentIndex += 1;
    render();
  }

  function render() {
    renderHeader();
    renderCard();
    renderLists();
    renderChapters();
    renderPlan();
    renderLibrary();
    renderSettings();
  }

  function renderHeader() {
    const today = todayIso();
    const todayProgress = getTodayProgress();
    const newCount = session.filter((item) => item.type === "new").length;
    const reviewCount = session.filter((item) => item.type === "review").length;
    const weakCount = session.filter((item) => item.type === "weak").length;
    const chapterName = getChapterName();
    els.todayDate.textContent = new Intl.DateTimeFormat("zh-CN", {
      dateStyle: "full"
    }).format(new Date(`${today}T00:00:00`));
    els.selectedChapterLabel.textContent = chapterName;
    els.clearChapterBtn.style.display = state.selectedChapter === "all" ? "none" : "inline-flex";
    els.sessionHint.textContent = state.selectedChapter === "all"
      ? "系统会优先安排到期复习和记不清的词，再加入新词。"
      : `当前只复习：${chapterName}`;
    els.doneCount.textContent = todayProgress.done.length;
    els.targetCount.textContent = String(session.length || state.settings.dailyCap);
    els.newCount.textContent = newCount;
    els.reviewCount.textContent = reviewCount;
    els.weakCount.textContent = weakCount;
  }

  function renderCard() {
    const item = session[currentIndex];
    els.answerPanel.classList.remove("show");

    if (!item) {
      els.cardState.textContent = session.length ? "今日完成" : "没有可学习的单词";
      els.wordText.textContent = session.length ? "今天收工" : "请先导入词库";
      els.ipaText.textContent = "";
      els.meaningText.textContent = session.length ? "今日队列已完成。明天会自动安排复习。" : "可以在词库页粘贴 OCR 文本、导入 CSV 或 JSON。";
      els.exampleText.textContent = "";
      els.cardChapter.textContent = getChapterName();
      setActionDisabled(true);
      return;
    }

    setActionDisabled(false);
    els.cardState.textContent = item.type === "new" ? "新词" : item.type === "weak" ? "记不清回收" : "到期复习";
    els.cardChapter.textContent = item.word.chapter || "未分章";
    els.wordText.textContent = item.word.word;
    els.ipaText.textContent = item.word.ipa || "音标待补充";
    els.meaningText.textContent = `${item.word.pos ? item.word.pos + " " : ""}${item.word.meaning || "释义待补充"}`;
    els.exampleText.textContent = item.word.example || "";
    fitWordText();
  }

  function fitWordText() {
    requestAnimationFrame(() => {
      const word = els.wordText;
      const card = document.getElementById("studyCard");
      if (!word || !card) return;
      word.style.fontSize = "";
      const max = 104;
      const min = 42;
      const available = Math.max(260, card.clientWidth - 170);
      let size = max;
      word.style.fontSize = `${size}px`;
      while (word.scrollWidth > available && size > min) {
        size -= 2;
        word.style.fontSize = `${size}px`;
      }
    });
  }

  function setActionDisabled(disabled) {
    [els.revealBtn, els.knownBtn, els.fuzzyBtn, els.forgotBtn, els.speakBtn, els.cardSpeakBtn].forEach((button) => {
      button.disabled = disabled;
    });
  }

  function renderLists() {
    els.queueList.innerHTML = session
      .slice(currentIndex, currentIndex + 24)
      .map((item) => queueItemHtml(item))
      .join("") || `<div class="queue-item"><b>今日暂无</b><span></span></div>`;

    const weakItems = getFilteredWords()
      .filter((word) => {
        const progress = getProgress(word.id);
        return progress && (progress.status === "weak" || progress.status === "forgot");
      })
      .slice(0, 24)
      .map((word) => ({ word, type: getProgress(word.id).status }));

    els.weakList.innerHTML = weakItems.map((item) => queueItemHtml(item)).join("") || `<div class="queue-item"><b>暂无错词</b><span></span></div>`;
  }

  function queueItemHtml(item) {
    const label = item.type === "new" ? "新" : item.type === "review" ? "复" : "弱";
    return `<div class="queue-item"><b>${escapeHtml(item.word.word)}</b><span>${label}</span></div>`;
  }

  function renderChapters() {
    const today = todayIso();
    const groups = new Map();
    state.words.forEach((word) => {
      const name = word.chapter || "未分章";
      if (!groups.has(name)) groups.set(name, []);
      groups.get(name).push(word);
    });

    const chapterEntries = [...groups.entries()];
    if (!state.previewChapter || !groups.has(state.previewChapter)) {
      state.previewChapter = state.selectedChapter !== "all" && groups.has(state.selectedChapter)
        ? state.selectedChapter
        : chapterEntries[0]?.[0] || "";
    }

    const cards = chapterEntries.map(([chapter, words]) => {
      const learned = words.filter((word) => getProgress(word.id)).length;
      const due = words.filter((word) => {
        const progress = getProgress(word.id);
        return progress && progress.dueDate <= today;
      }).length;
      const active = state.previewChapter === chapter ? " active" : "";
      return `
        <article class="chapter-card${active}">
          <div>
            <h3>${escapeHtml(chapter)}</h3>
            <span>${learned ? "已开始" : "未开始"}</span>
          </div>
          <div class="chapter-meta">
            <div><b>${words.length}</b><span>总词</span></div>
            <div><b>${learned}</b><span>已学</span></div>
            <div><b>${due}</b><span>到期</span></div>
          </div>
          <div class="chapter-actions">
            <button class="ghost-button chapter-preview" data-chapter="${escapeHtml(chapter)}">查看单词</button>
            <button class="primary-button chapter-start" data-chapter="${escapeHtml(chapter)}">复习本章</button>
          </div>
        </article>
      `;
    });

    els.chapterGrid.innerHTML = cards.join("") || `<div class="chapter-card"><h3>暂无章节</h3><span>导入词库时加上 chapter 列即可。</span></div>`;
    renderChapterDetail(groups);
  }

  function renderChapterDetail(groups) {
    const chapter = state.previewChapter;
    const words = groups.get(chapter) || [];
    els.chapterDetailTitle.textContent = chapter || "章节单词";
    els.chapterDetailMeta.textContent = words.length ? `${words.length} 个单词` : "选择章节后查看完整词表。";
    els.chapterStudyBtn.disabled = !words.length;
    els.chapterWordList.innerHTML = words.map((word, index) => {
      return `
        <div class="chapter-word-row">
          <span>${index + 1}</span>
          <b>${escapeHtml(word.word)}</b>
          <em>${escapeHtml(word.ipa || "")}</em>
          <p>${escapeHtml([word.pos, word.meaning].filter(Boolean).join(" "))}</p>
          <button class="icon-button row-speak" data-word="${escapeHtml(word.word)}" title="播放发音">▶</button>
        </div>
      `;
    }).join("");
  }

  function renderPlan() {
    const start = state.settings.startDate;
    const today = todayIso();
    const learnedBefore = new Set(Object.keys(state.progress));
    const planWords = getFilteredWords();
    const remaining = Math.max(0, planWords.length - planWords.filter((word) => learnedBefore.has(word.id)).length);
    const target = Number(state.settings.newTarget);
    const cards = [];

    for (let i = 0; i < 30; i += 1) {
      const date = addDays(start, i);
      const dayNumber = i + 1;
      const due = planWords.filter((word) => {
        const progress = getProgress(word.id);
        return progress && progress.dueDate === date;
      }).length;
      const plannedNew = Math.min(target, Math.max(0, remaining - i * target));
      const total = Math.min(Number(state.settings.dailyCap), due + plannedNew);
      const isToday = date === today ? " today" : "";
      cards.push(`
        <div class="day-card${isToday}">
          <h3>Day ${dayNumber}</h3>
          <p>${date}</p>
          <p>新词约 ${plannedNew} 个</p>
          <p>到期复习 ${due} 个</p>
          <p>预计总量 ${total} 个</p>
        </div>
      `);
    }

    els.planGrid.innerHTML = cards.join("");
  }

  function renderLibrary() {
    const today = todayIso();
    const progressEntries = Object.values(state.progress);
    els.totalWords.textContent = state.words.length;
    els.learnedWords.textContent = progressEntries.length;
    els.dueWords.textContent = progressEntries.filter((item) => item.dueDate <= today).length;
    els.masteredWords.textContent = progressEntries.filter((item) => item.status === "mastered").length;

    els.wordTable.innerHTML = state.words.slice(0, 220).map((word) => {
      const progress = getProgress(word.id);
      const status = progress ? statusLabel(progress.status) : "未学";
      return `
        <div class="word-row">
          <b>${escapeHtml(word.word)}</b>
          <span>${escapeHtml(word.ipa || "")}</span>
          <span>${escapeHtml(word.chapter || "未分章")}</span>
          <span>${escapeHtml([word.pos, word.meaning].filter(Boolean).join(" "))}</span>
          <button class="icon-button row-speak" data-word="${escapeHtml(word.word)}" title="播放发音">🔊</button>
          <span>${status}</span>
        </div>
      `;
    }).join("");
  }

  function statusLabel(status) {
    return {
      learning: "学习中",
      weak: "记不清",
      forgot: "不记得",
      mastered: "掌握"
    }[status] || status;
  }

  function renderSettings() {
    els.newTargetInput.value = state.settings.newTarget;
    els.dailyCapInput.value = state.settings.dailyCap;
    els.startDateInput.value = state.settings.startDate;
    els.speechModeInput.value = state.settings.speechMode;
    if (els.nativeVoiceInput) els.nativeVoiceInput.value = state.settings.nativeVoice;
    els.voiceLocaleInput.value = state.settings.voiceLocale;
    els.themeInput.value = state.settings.theme || "morandi";
    els.customAccentInput.value = state.settings.customAccent || "#8b7d8c";
    els.customPaperInput.value = state.settings.customPaper || "#f3f0ee";
    els.customPanelInput.value = state.settings.customPanel || "#ffffff";
    els.customInkInput.value = state.settings.customInk || "#27252a";
    els.speechStatus.textContent = "发音：使用浏览器英文发音";
  }

  async function speak(word) {
    const text = word || session[currentIndex]?.word.word;
    if (!text) return;
    speakBrowser(text);
  }

  function speakBrowser(text) {
    if (!window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = state.settings.voiceLocale;
    utterance.rate = 0.78;
    utterance.pitch = 1;
    const voices = window.speechSynthesis.getVoices();
    const voice = voices.find((item) => /Samantha|Alex|Daniel|Karen/i.test(item.name))
      || voices.find((item) => item.lang === state.settings.voiceLocale)
      || voices.find((item) => item.lang.startsWith("en"));
    if (voice) utterance.voice = voice;
    window.speechSynthesis.speak(utterance);
  }

  function loadNativeVoices() {
  }

  function reveal() {
    els.answerPanel.classList.add("show");
  }

  function parseImport(raw) {
    const text = raw.trim();
    if (!text) return [];

    if (text.startsWith("[") || text.startsWith("{")) {
      const data = JSON.parse(text);
      const list = Array.isArray(data) ? data : data.words || [];
      return list.map(normalizeWord).filter((item) => item.word);
    }

    if (text.includes(",") && /word|ipa|meaning/i.test(text.split(/\r?\n/)[0])) {
      return parseCsv(text).map(normalizeWord).filter((item) => item.word);
    }

    return parseOcrText(text);
  }

  function parseCsv(text) {
    const rows = text.split(/\r?\n/).filter(Boolean).map(splitCsvLine);
    const headers = rows.shift().map((item) => item.trim().toLowerCase());
    return rows.map((row) => {
      const item = {};
      headers.forEach((header, index) => {
        item[header] = row[index] || "";
      });
      return item;
    });
  }

  function splitCsvLine(line) {
    const values = [];
    let value = "";
    let quoted = false;
    for (let i = 0; i < line.length; i += 1) {
      const char = line[i];
      if (char === "\"") {
        quoted = !quoted;
      } else if (char === "," && !quoted) {
        values.push(value);
        value = "";
      } else {
        value += char;
      }
    }
    values.push(value);
    return values.map((item) => item.trim().replace(/^"|"$/g, ""));
  }

  function parseOcrText(text) {
    const lines = text
      .replace(/\t/g, " ")
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);

    const words = [];
    let current = null;
    let currentChapter = "未分章";
    const head = /^([A-Za-z][A-Za-z -]{1,40})\s+([/\\[][^\n/\\[\]]+[/\\]])(.*)$/;
    const meaningLine = /^((?:n|v|adj|adv|prep|conj|pron|phr|num)\.?(?:\s*;\s*(?:n|v|adj|adv)\.?)*)\s*(.+)$/i;
    const chapterLine = /^(Chapter\s*\d+)\s+(.+)$/i;

    lines.forEach((line) => {
      const clean = line.replace(/\s+/g, " ");
      const chapterMatch = clean.match(chapterLine);
      if (chapterMatch) {
        currentChapter = `${chapterMatch[1].replace(/\s+/g, " ")} ${chapterMatch[2].trim()}`;
        return;
      }
      const match = clean.match(head);
      if (match) {
        if (current) words.push(current);
        current = {
          chapter: currentChapter,
          word: match[1].trim(),
          ipa: match[2].replace(/\\/g, "/").trim(),
          pos: "",
          meaning: "",
          example: ""
        };
        const rest = match[3].trim();
        if (rest) applyDetail(current, rest, meaningLine);
        return;
      }
      if (current) applyDetail(current, clean, meaningLine);
    });

    if (current) words.push(current);
    return words.map(normalizeWord).filter((item) => item.word && item.ipa);
  }

  function applyDetail(item, line, meaningLine) {
    const compact = line.replace(/^【[^】]+】\s*/, "");
    const meaning = compact.match(meaningLine);
    if (meaning && !item.meaning) {
      item.pos = meaning[1].trim();
      item.meaning = meaning[2].trim();
      return;
    }
    if (/^[A-Z]/.test(compact) && !item.example) {
      item.example = compact;
      return;
    }
    if (!item.meaning && /[\u4e00-\u9fa5]/.test(compact)) {
      item.meaning = compact;
    }
  }

  function importWords(words) {
    const seen = new Set();
    state.words = words
      .map(normalizeWord)
      .filter((item) => {
        const key = item.word.toLowerCase();
        if (!item.word || seen.has(key)) return false;
        seen.add(key);
        return true;
      });
    state.progress = {};
    state.history = {};
    saveState();
    buildSession();
  }

  function download(filename, content, type) {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  function escapeHtml(text) {
    return String(text).replace(/[&<>"']/g, (char) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      "\"": "&quot;",
      "'": "&#39;"
    }[char]));
  }

  function showView(viewId) {
    document.querySelectorAll(".tab").forEach((item) => {
      item.classList.toggle("active", item.dataset.view === viewId);
    });
    document.querySelectorAll(".view").forEach((item) => {
      item.classList.toggle("active", item.id === viewId);
    });
    render();
  }

  document.querySelectorAll(".tab").forEach((tab) => {
    tab.addEventListener("click", () => showView(tab.dataset.view));
  });

  els.revealBtn.addEventListener("click", reveal);
  els.knownBtn.addEventListener("click", () => answer("known"));
  els.fuzzyBtn.addEventListener("click", () => answer("fuzzy"));
  els.forgotBtn.addEventListener("click", () => answer("forgot"));
  els.speakBtn.addEventListener("click", () => speak());
  els.cardSpeakBtn.addEventListener("click", () => speak());
  els.shuffleBtn.addEventListener("click", () => buildSession(true));
  els.clearChapterBtn.addEventListener("click", () => {
    state.selectedChapter = "all";
    saveState();
    buildSession();
  });
  els.chapterAllBtn.addEventListener("click", () => {
    state.selectedChapter = "all";
    saveState();
    buildSession();
    showView("studyView");
  });
  els.rebuildPlanBtn.addEventListener("click", () => {
    state.settings.startDate = todayIso();
    saveState();
    buildSession();
  });

  els.parseImportBtn.addEventListener("click", () => {
    try {
      const parsed = parseImport(els.importText.value);
      if (!parsed.length) {
        alert("没有解析到单词。建议使用 CSV：chapter,word,ipa,pos,meaning,example");
        return;
      }
      importWords(parsed);
      alert(`已导入 ${parsed.length} 个单词。`);
    } catch (error) {
      alert(`导入失败：${error.message}`);
    }
  });

  els.fileInput.addEventListener("change", async (event) => {
    const file = event.target.files[0];
    if (!file) return;
    const text = await file.text();
    els.importText.value = text;
    els.parseImportBtn.click();
    event.target.value = "";
  });

  els.exportBtn.addEventListener("click", () => {
    download(`ielts-vocab-progress-${todayIso()}.json`, JSON.stringify(state, null, 2), "application/json");
  });

  els.downloadTemplateBtn.addEventListener("click", () => {
    download("vocab-template.csv", "chapter,word,ipa,pos,meaning,example\nChapter 1 自然地理,situation,/ˌsɪtʃuˈeɪʃən/,n.,情况；处境；形势,Example sentence\n", "text/csv;charset=utf-8");
  });

  els.loadSampleBtn.addEventListener("click", () => {
    if (confirm("恢复样例词会清空当前词库和进度，确定吗？")) {
      importWords(seedWords());
    }
  });

  els.wordTable.addEventListener("click", (event) => {
    const button = event.target.closest(".row-speak");
    if (button) speak(button.dataset.word);
  });

  els.chapterGrid.addEventListener("click", (event) => {
    const previewButton = event.target.closest(".chapter-preview");
    if (previewButton) {
      state.previewChapter = previewButton.dataset.chapter;
      saveState();
      render();
      return;
    }
    const button = event.target.closest(".chapter-start");
    if (!button) return;
    state.selectedChapter = button.dataset.chapter;
    state.previewChapter = button.dataset.chapter;
    saveState();
    buildSession();
    showView("studyView");
  });

  els.chapterStudyBtn.addEventListener("click", () => {
    if (!state.previewChapter) return;
    state.selectedChapter = state.previewChapter;
    saveState();
    buildSession();
    showView("studyView");
  });

  els.chapterWordList.addEventListener("click", (event) => {
    const button = event.target.closest(".row-speak");
    if (button) speak(button.dataset.word);
  });

  els.saveSettingsBtn.addEventListener("click", () => {
    state.settings.newTarget = Math.min(160, Math.max(20, Number(els.newTargetInput.value) || 120));
    state.settings.dailyCap = Math.min(180, Math.max(80, Number(els.dailyCapInput.value) || 180));
    state.settings.startDate = els.startDateInput.value || todayIso();
    state.settings.speechMode = els.speechModeInput.value || "browser";
    state.settings.nativeVoice = els.nativeVoiceInput ? els.nativeVoiceInput.value || "Samantha" : "Samantha";
    state.settings.voiceLocale = els.voiceLocaleInput.value || "en-US";
    state.settings.theme = els.themeInput.value || "morandi";
    state.settings.customAccent = els.customAccentInput.value || "#8b7d8c";
    state.settings.customPaper = els.customPaperInput.value || "#f3f0ee";
    state.settings.customPanel = els.customPanelInput.value || "#ffffff";
    state.settings.customInk = els.customInkInput.value || "#27252a";
    applyTheme();
    saveState();
    buildSession();
  });

  els.resetBtn.addEventListener("click", () => {
    if (confirm("确定清空所有学习进度吗？词库会保留。")) {
      state.progress = {};
      state.history = {};
      saveState();
      buildSession();
    }
  });

  window.speechSynthesis?.addEventListener?.("voiceschanged", render);
  [els.themeInput, els.customAccentInput, els.customPaperInput, els.customPanelInput, els.customInkInput].forEach((input) => {
    input.addEventListener("input", () => {
      state.settings.theme = els.themeInput.value || "morandi";
      state.settings.customAccent = els.customAccentInput.value || "#8b7d8c";
      state.settings.customPaper = els.customPaperInput.value || "#f3f0ee";
      state.settings.customPanel = els.customPanelInput.value || "#ffffff";
      state.settings.customInk = els.customInkInput.value || "#27252a";
      applyTheme();
      saveState();
    });
  });
  applyTheme();
  loadNativeVoices();
  buildSession();
})();
