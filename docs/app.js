import { Chess } from "./vendor/chess.js";
import { COURSES, MODULES, LESSONS, NOTATION } from "./curriculum.js";
import {
  STORAGE_KEY,
  dateKey,
  streak,
  readState,
  validateState,
  complete,
  initialState,
  moveLabel,
  safeText as esc,
  DAY,
} from "./core.js";
import { pieceSVG, mascot, icon } from "./pieces.js";
const root = document.querySelector("#app"),
  modal = document.querySelector("#modal");
let state = readState(localStorage),
  page = "learn",
  moduleIndex = 0,
  library = [],
  session = null,
  orientation = state.side === "w" ? "w" : "b",
  query = "",
  filterCourse = "all",
  filterFav = false,
  libraryLimit = 24,
  sessionSerial = 0,
  toastTimer,
  saveFailed = false,
  pendingImport = null;
const compiled = new Map(),
  book = new Map();
const allItems = () => [...LESSONS, ...library];
const getItem = (id) =>
  LESSONS.find((x) => x.id === id) || library.find((x) => x.id === id);
const titleOf = (x) =>
  x.title ||
  x.name.replace(/^(French Defense|Caro-Kann Defense):?\s*/, "") ||
  COURSES[x.course].title;
const courseLessons = () => LESSONS.filter((l) => l.course === state.course);
const done = (id) => !!state.records[id];
const dayWord = (n) =>
  n % 100 === 1
    ? "dan"
    : n % 100 === 2
      ? "dneva"
      : n % 100 === 3 || n % 100 === 4
        ? "dni"
        : "dni";
const dueItems = () =>
  allItems().filter((l) => state.records[l.id]?.due <= Date.now());
const courseProgress = (course) => {
  const ls = LESSONS.filter((l) => l.course === course);
  return { total: ls.length, completed: ls.filter((l) => done(l.id)).length };
};
function save() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    saveFailed = false;
  } catch {
    saveFailed = true;
    toast("Shranjevanje napredka ni uspelo. Izvozi ga v nastavitvah.");
  }
}
function toast(msg) {
  document.querySelector("#toast").textContent = msg;
  document.querySelector("#toast").classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(
    () => document.querySelector("#toast").classList.remove("show"),
    4000,
  );
}
function sound(success = true) {
  if (!state.sound) return;
  try {
    const a = new (window.AudioContext || window.webkitAudioContext)(),
      o = a.createOscillator(),
      g = a.createGain();
    o.connect(g);
    g.connect(a.destination);
    o.frequency.setValueAtTime(success ? 660 : 220, a.currentTime);
    g.gain.setValueAtTime(0.05, a.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, a.currentTime + 0.12);
    o.start();
    o.stop(a.currentTime + 0.12);
    o.onended = () => a.close();
  } catch {}
}
function button(label, act, cls = "primary", attrs = "") {
  return `<button class="btn ${cls}" data-act="${act}" ${attrs}>${label}</button>`;
}
function smallIcon(name, act, label, attrs = "") {
  return `<button class="icon-btn" data-act="${act}" aria-label="${label}" title="${label}" ${attrs}>${icon(name)}</button>`;
}
function pill(txt, cls = "") {
  return `<span class="pill ${cls}">${txt}</span>`;
}
function progressBar(value, total, cls = "") {
  return `<div class="progress ${cls}" role="progressbar" aria-label="Napredek" aria-valuenow="${value}" aria-valuemin="0" aria-valuemax="${Math.max(1, total)}"><span style="width:${Math.min(100, (value / Math.max(1, total)) * 100)}%"></span></div>`;
}
function nav() {
  return [
    ["learn", "book", "Učna pot"],
    ["practice", "target", "Vadi"],
    ["library", "search", "Raziskuj"],
    ["progress", "chart", "Napredek"],
  ]
    .map(
      ([id, ic, name]) =>
        `<button data-act="nav" data-page="${id}" class="nav-link ${page === id ? "active" : ""}" ${page === id ? 'aria-current="page"' : ""}>${icon(ic)}<span>${name}</span>${id === "practice" && dueItems().length ? `<b>${dueItems().length}</b>` : ""}</button>`,
    )
    .join("");
}
function shell(content) {
  return `<aside class="sidebar"><a href="#learn" class="brand" data-act="nav" data-page="learn"><img src="./icon.svg" alt="">poteza</a><span class="brand-sub">VSAK DAN BOLJŠA IGRA</span><nav aria-label="Glavni meni">${nav()}</nav><div class="side-bottom"><div class="coach-mini">${mascot()}<p>Tvoja naslednja<br><strong>dobra poteza?</strong><br>Malo vaje vsak dan.</p></div><button class="help-link" data-act="guide">${icon("bulb")} Kako deluje Poteza</button><a class="help-link" href="https://github.com/vidpetre7-a11y/poteza-chess" target="_blank" rel="noopener">${icon("github")} Odprta koda</a></div></aside><div class="workspace"><header class="topbar"><a class="mobile-brand" href="#learn" data-act="nav" data-page="learn"><img src="./icon.svg" alt="">poteza</a><div class="breadcrumb">Tvoj prostor za šah <span>/</span> <strong>${{ learn: "Učna pot", practice: "Vadba", library: "Knjižnica otvoritev", progress: "Tvoj napredek" }[page]}</strong></div><div class="stats-top"><span class="stat-fire" title="Zaporedni dnevi učenja">${icon("flame")} ${streak(state)} <small>${dayWord(streak(state))}</small></span><span class="stat-xp" title="Skupne točke">${icon("bolt")} ${state.xp} <small>XP</small></span>${smallIcon("settings", "settings", "Nastavitve")}<span class="avatar" title="Tvoj profil">${icon("knight")}</span></div></header><main id="main" tabindex="-1">${saveFailed ? '<div class="warning">Napredek se trenutno ne shranjuje. Uporabi izvoz v nastavitvah.</div>' : ""}${content}</main><footer class="app-footer">Poteza za potezo, do samozavestne igre.<button data-act="guide">O aplikaciji in virih</button></footer></div><nav class="mobile-nav" aria-label="Mobilni meni">${nav()}</nav>`;
}
function render() {
  if (session) {
    renderSession();
    return;
  }
  root.innerHTML = shell(
    page === "learn"
      ? learnPage()
      : page === "practice"
        ? practicePage()
        : page === "library"
          ? libraryPage()
          : progressPage(),
  );
}
function chooseNext() {
  return courseLessons().find((l) => !done(l.id)) || courseLessons()[0];
}
function learnPage() {
  const next = chooseNext(),
    cp = courseProgress(state.course),
    mods = MODULES[state.course],
    mod = mods[moduleIndex] || mods[0],
    items = courseLessons().filter((l) => l.module === mod[0]);
  return `<section class="page-intro"><div><div class="eyebrow">MALO VAJE. VELIKO RAZLIKE.</div><h1>Tvoja naslednja dobra poteza.</h1><p>Osvoji otvoritve. Razumi načrte. Igraj samozavestno.</p></div>${pill("Dve obrambi. Ena navada.", "intro-pill")}</section><div class="dashboard-grid"><div class="learning-main"><section class="hero"><div class="hero-copy"><span class="hero-label">NADALJUJ SVOJO POT</span><h2>${COURSES[state.course].title}</h2><p>${COURSES[state.course].subtitle}<br>Danes je pravi dan za novo lekcijo.</p>${button(`${icon("play")} ${cp.completed ? "Nadaljuj učenje" : "Začni prvo lekcijo"}`, "start", "light", `data-id="${next.id}"`)}<div class="hero-meta">${icon("clock")} 3–5 min <span>•</span> do 40 XP na novo lekcijo</div></div><div class="hero-art">${mascot()}<span class="float-chip">${icon("star")} Dobra poteza!</span></div><div class="hero-dots"></div></section><div class="section-heading"><h2>Izberi svojo obrambo</h2><span>Učni poti</span></div><div class="course-grid">${Object.entries(
    COURSES,
  )
    .map(([id, c]) => {
      const p = courseProgress(id);
      return `<button class="course-card ${id === state.course ? "selected" : ""} ${c.color}" data-act="course" data-course="${id}"><span class="course-symbol">${icon(id === "french" ? "crown" : "shield")}</span><span class="course-info"><strong>${c.title}</strong><small>${c.start}</small><span class="course-progress">${p.completed} / ${p.total} lekcij ${progressBar(p.completed, p.total)}</span></span><span class="course-check">${id === state.course ? icon("check") : ""}</span></button>`;
    })
    .join(
      "",
    )}</div><div class="section-heading path-heading"><h2>Tvoja učna pot</h2><span>${cp.completed} / ${cp.total} opravljenih</span></div><div class="module-tabs" role="group" aria-label="Poglavja">${mods.map((m, i) => `<button data-act="module" data-index="${i}" class="module-tab ${i === moduleIndex ? "active" : ""}" title="${m[1]}" aria-label="Poglavje ${i + 1}: ${m[1]}" ${i === moduleIndex ? 'aria-pressed="true"' : 'aria-pressed="false"'}>${icon(m[3])}<span>${i + 1}</span></button>`).join("")}</div><section class="path-card"><div class="chapter-band"><div><span>POGLAVJE ${moduleIndex + 1} OD ${mods.length}</span><h3>${mod[1]}</h3><p>${mod[2]}</p></div>${icon(mod[3])}</div><div class="lesson-path">${items.map((l, i) => `<div class="path-row ${i % 2 ? "offset" : ""}"><button class="path-node ${done(l.id) ? "complete" : l.id === next.id ? "current" : ""}" data-act="start" data-id="${l.id}" aria-label="${esc(l.title)}${done(l.id) ? ", opravljeno" : ""}">${icon(done(l.id) ? "check" : i === items.length - 1 ? "crown" : i === 0 ? "star" : "knight")}</button><button class="path-text" data-act="start" data-id="${l.id}">${l.id === next.id ? '<span class="next-label">TVOJA NASLEDNJA LEKCIJA</span>' : ""}<strong>${l.title}</strong><span>${done(l.id) ? `Opravljeno · ${state.records[l.id].accuracy}% natančnost` : `${i === 0 ? "Osnovna ideja" : "Učenje + vaja + kviz"} · 3–5 min`}</span></button>${done(l.id) ? `<span class="stars" aria-label="Natančnost zadnje vaje">${state.records[l.id].accuracy >= 90 ? "★★★" : state.records[l.id].accuracy >= 70 ? "★★☆" : "★☆☆"}</span>` : ""}</div>`).join("")}</div><div class="path-footer">${icon("bulb")} Vsaka lekcija je odprta. Za najboljši začetek sledi poti.</div></section><button class="library-banner" data-act="nav" data-page="library"><span class="banner-icon">${icon("book")}</span><span><strong>Rad raziskuješ? Odpri knjižnico.</strong><small>${library.length} poimenovanih linij, od glavnih različic do gambitov.</small></span>${icon("chevron")}</button></div><aside class="right-rail">${goalCard()}${weekCard()}<section class="card tip-card"><span class="tip-icon">${icon("bulb")}</span><h3>Razumi »zakaj«.</h3><p>${state.course === "french" ? "V francoski obrambi napadaj temelj bele verige na d4. Tipičen začetek je …c5." : "V Caro-Kannu razvij lovca c8, preden z …e6 zapreš njegovo diagonalo."}</p><div class="notation-preview">${state.course === "french" ? "1. e4 e6 2. d4 d5<br>3. e5 <strong>c5!</strong>" : "1. e4 c6 2. d4 d5<br>3. e5 <strong>Bf5</strong>"}</div></section><section class="card small-note">${icon("shield")}<p><strong>Tvoj tempo, tvoja pot.</strong><br>Napake so del učenja. Namigi so vedno na voljo.</p></section></aside></div>`;
}
function goalCard() {
  const today = state.days[dateKey()] || 0,
    pct = Math.min(100, Math.round((today / state.goal) * 100));
  return `<section class="card goal-card"><div class="card-heading"><h3>Dnevni cilj</h3><button data-act="settings">Uredi</button></div><div class="goal-ring" style="--pct:${pct}%"><div>${icon(pct === 100 ? "check" : "bolt")}<strong>${today}<span> / ${state.goal} XP</span></strong></div></div><p>${pct === 100 ? "Cilj dosežen. Bravo!" : "Naredi nekaj dobrega za svojo igro."}</p>${progressBar(Math.min(today, state.goal), state.goal)}<small>${pct === 100 ? "Vsaka dodatna vaja šteje." : `Še ${state.goal - today} XP do današnjega cilja.`}</small></section>`;
}
function weekCard() {
  const d = new Date();
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return `<section class="card week-card"><h3>${icon("flame")} Vsak dan malo boljši</h3><div class="week-days">${[
    "P",
    "T",
    "S",
    "Č",
    "P",
    "S",
    "N",
  ]
    .map((l, i) => {
      const a = new Date(d);
      a.setDate(d.getDate() + i);
      const k = dateKey(a);
      return `<div><span>${l}</span><b class="${state.days[k] ? "earned" : ""} ${k === dateKey() ? "today" : ""}" title="${k}: ${state.days[k] || 0} XP">${state.days[k] ? icon("check") : ""}</b></div>`;
    })
    .join(
      "",
    )}</div><p>${streak(state) ? `${streak(state)} ${dayWord(streak(state))} zapored. Ohrani navado!` : "Tvoj niz se začne s prvo lekcijo."}</p></section>`;
}
function practicePage() {
  const due = dueItems(),
    mistakes = allItems().filter((l) => state.mistakes[l.id]),
    studied = allItems().filter((l) => done(l.id));
  return `<section class="page-intro"><div><div class="eyebrow">NAJ ZNANJE OSTANE.</div><h1>Majhna vaja. Močan spomin.</h1><p>Ponovi ob pravem času in utrdi poteze, ki ti še nagajajo.</p></div></section><div class="practice-options"><section class="card practice-feature"><span class="feature-icon green">${icon("repeat")}</span><h2>Pametno ponavljanje</h2><p>${due.length ? `${due.length} linij je pripravljenih za ponovno vajo.` : studied.length ? "Danes ni zapadlih ponovitev. Znanje lahko utrdiš tudi prej." : "Najprej opravi lekcijo. Tu te bodo počakale njene ponovitve."}</p>${button("Začni ponavljanje", "review", "primary", `${studied.length ? "" : "disabled"}`)}</section><section class="card practice-feature"><span class="feature-icon orange">${icon("target")}</span><h2>Utrdi težje poteze</h2><p>${mistakes.length ? `${mistakes.length} linij z napakami ali uporabljenimi namigi.` : "Tu se zberejo linije, pri katerih potrebuješ dodatno vajo."}</p>${button("Ponovi napake", "mistakes", "secondary", `${mistakes.length ? "" : "disabled"}`)}</section><section class="card practice-feature"><span class="feature-icon violet">${icon("bolt")}</span><h2>Preseneti me</h2><p>Naključna učna lekcija iz obeh obramb. Najprej razlaga, nato preizkus.</p>${button("Naključna lekcija", "random", "secondary")}</section></div><div class="section-heading"><h2>${due.length ? "Čaka te ponovitev" : "Tvoje osvojene linije"}</h2><span>${studied.length} osvojenih</span></div><div class="review-list">${
    (due.length ? due : studied)
      .slice(0, 30)
      .map(
        (l) =>
          `<button class="review-row" data-act="start-review" data-id="${l.id}"><span class="feature-icon ${COURSES[l.course].color}">${icon("repeat")}</span><span><strong>${esc(titleOf(l))}</strong><small>${COURSES[l.course].title} · ${state.records[l.id].accuracy}% natančnost</small></span>${pill(state.records[l.id].due <= Date.now() ? "Danes" : new Date(state.records[l.id].due).toLocaleDateString("sl-SI"))}${icon("chevron")}</button>`,
      )
      .join("") ||
    `<div class="empty">${icon("seed")}<h3>Tvoj repertoar še raste.</h3><p>Začni s temelji in se vrni po prvo ponovitev.</p>${button("Odpri učno pot", "nav", "primary", 'data-page="learn"')}</div>`
  }</div>`;
}
function filtered() {
  const q = query.trim().toLocaleLowerCase();
  return library.filter(
    (l) =>
      (filterCourse === "all" || l.course === filterCourse) &&
      (!filterFav || state.favorites.includes(l.id)) &&
      (!q ||
        `${l.name} ${l.eco} ${l.pgn} ${COURSES[l.course].title} ${translateName(l.name)}`
          .toLocaleLowerCase()
          .includes(q)),
  );
}
function translateName(name) {
  return name
    .replace("French Defense", "Francoska obramba")
    .replace("Caro-Kann Defense", "Caro-Kann obramba")
    .replaceAll("Advance", "Napredovalna")
    .replaceAll("Exchange", "Menjalna")
    .replaceAll("Classical", "Klasična")
    .replaceAll("Variation", "različica")
    .replaceAll("Attack", "napad")
    .replaceAll("Main Line", "glavna linija")
    .replaceAll("Two Knights", "Dva skakača")
    .replace("Maróczy", "Fantazijska Maróczy");
}
function libraryPage() {
  return `<section class="page-intro"><div><div class="eyebrow">TVOJ ATLAS OTVORITEV</div><h1>Toliko poti. Najdi svojo.</h1><p>${library.length} poimenovanih linij. Vsako lahko preigraš in vadiš na šahovnici.</p></div>${button(`${icon("download")} Izvozi PGN`, "export-pgn", "secondary")}</section><section class="library-toolbar"><label class="search-box">${icon("search")}<input id="search" type="search" placeholder="Poišči Winawer, Panov, B12, e4 …" value="${esc(query)}" aria-label="Iskanje različic"></label><div class="filter-buttons" role="group" aria-label="Filter obrambe">${[
    ["all", "Vse"],
    ["french", "Francoska"],
    ["caro", "Caro-Kann"],
  ]
    .map(
      ([v, n]) =>
        `<button data-act="filter" data-filter="${v}" class="${filterCourse === v ? "active" : ""}" aria-pressed="${filterCourse === v}">${n}</button>`,
    )
    .join(
      "",
    )}<button data-act="favorites-filter" class="${filterFav ? "active" : ""}" aria-pressed="${filterFav}" aria-label="Samo priljubljene">${icon("star")}</button></div></section><div id="library-results">${libraryResults()}</div><p class="source-note">Zbirka: <a href="https://github.com/lichess-org/chess-openings" target="_blank" rel="noopener">Lichess chess-openings</a> (CC0), posnetek 1. 12. 2026. Vključene so vse poimenovane linije obeh obramb iz te zbirke, tudi različni vrstni redi potez. Zbirka ne zajema vseh možnih nadaljevanj. Poimenovanje ne pomeni priporočila za igro.</p>`;
}
function libraryResults() {
  const rows = filtered();
  return `<div class="result-count" aria-live="polite">${rows.length} ${filterFav ? "priljubljenih " : ""}linij <span>Klasična mednarodna imena · oznake ECO</span></div><div class="opening-grid">${
    rows
      .slice(0, libraryLimit)
      .map(
        (l) =>
          `<article class="opening-card"><div class="opening-top">${pill(l.eco, COURSES[l.course].color)}<span>${COURSES[l.course].short}</span><button class="favorite ${state.favorites.includes(l.id) ? "on" : ""}" data-act="favorite" data-id="${l.id}" aria-label="${state.favorites.includes(l.id) ? "Odstrani iz" : "Dodaj med"} priljubljene: ${esc(titleOf(l))}" aria-pressed="${state.favorites.includes(l.id)}">${icon("star")}</button></div><h3>${esc(titleOf(l))}</h3><p class="pgn-line">${esc(l.pgn)}</p><div class="opening-bottom"><small>${Math.ceil(l.moves.length / 2)} potez${done(l.id) ? " · ✓ osvojeno" : ""}</small><div><button data-act="explore" data-id="${l.id}">Preigraj</button><button class="train-link" data-act="start" data-id="${l.id}">Vadi</button></div></div></article>`,
      )
      .join("") ||
    `<div class="empty">${icon("search")}<h3>Ni zadetkov.</h3><p>Poskusi drugo ime, oznako ECO ali odstrani filtre.</p>${button("Počisti filtre", "clear-filter", "secondary")}</div>`
  }</div>${rows.length > libraryLimit ? button(`Prikaži več (${rows.length - libraryLimit})`, "more", "secondary load-more") : ""}`;
}
function progressPage() {
  const completed = LESSONS.filter((l) => done(l.id)),
    learned = allItems().filter((l) => done(l.id)),
    acc = learned.length
      ? Math.round(
          learned.reduce((sum, l) => sum + state.records[l.id].accuracy, 0) /
            learned.length,
        )
      : 0;
  const badges = [
    ["seed", "Prva poteza", "Opravi prvo linijo.", learned.length >= 1],
    ["star", "V dobrem ritmu", "Zberi 200 XP.", state.xp >= 200],
    ["flame", "Tri dni zapored", "Uči se 3 dni zapored.", streak(state) >= 3],
    [
      "shield",
      "Dvojna obramba",
      "Opravi lekcijo iz obeh obramb.",
      completed.some((x) => x.course === "french") &&
        completed.some((x) => x.course === "caro"),
    ],
    [
      "crown",
      "Mojster učne poti",
      "Opravi vse vodene lekcije.",
      completed.length === LESSONS.length,
    ],
    [
      "target",
      "Raziskovalec",
      "Osvoji 20 linij iz knjižnice.",
      library.filter((x) => done(x.id)).length >= 20,
    ],
  ];
  return `<section class="page-intro"><div><div class="eyebrow">VSAKA VAJA ŠTEJE</div><h1>Poglej, kako daleč si.</h1><p>Majhni koraki se seštevajo v trdno znanje.</p></div>${button(`${icon("download")} Izvozi napredek`, "export", "secondary")}</section><div class="progress-stats">${[
    [icon("bolt"), state.xp, "skupaj XP"],
    [icon("book"), learned.length, "osvojenih linij"],
    [icon("flame"), streak(state), dayWord(streak(state)) + " zapored"],
    [icon("target"), `${acc}%`, "natančnost zadnjih vaj"],
  ]
    .map(
      ([i, n, t]) =>
        `<div class="card number-card">${i}<strong>${n}</strong><span>${t}</span></div>`,
    )
    .join(
      "",
    )}</div><div class="progress-two"><section class="card course-completion"><h2>Tvoj repertoar</h2>${Object.entries(
    COURSES,
  )
    .map(([id, c]) => {
      const p = courseProgress(id);
      return `<div class="completion-row"><span>${c.title}</span><strong>${p.completed} / ${p.total}</strong>${progressBar(p.completed, p.total)}</div>`;
    })
    .join(
      "",
    )}<p>Vodene lekcije in knjižnica se beležijo ločeno. Ponovitve podaljšujejo čas do naslednje vaje.</p></section><section class="card"><h2>Zadnjih 7 dni</h2><div class="bar-chart">${Array.from(
    { length: 7 },
    (_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - 6 + i);
      const xp = state.days[dateKey(d)] || 0,
        max = Math.max(state.goal, ...Object.values(state.days).slice(-7));
      return `<div><strong>${xp}</strong><span style="height:${Math.max(4, (xp / max) * 100)}px" class="${xp ? "has-xp" : ""}"></span><small>${d.toLocaleDateString("sl-SI", { weekday: "short" })}</small></div>`;
    },
  ).join(
    "",
  )}</div></section></div><div class="section-heading"><h2>Tvoji dosežki</h2><span>${badges.filter((x) => x[3]).length} / ${badges.length} osvojenih</span></div><div class="badge-grid">${badges.map(([ic, t, d, earned]) => `<section class="card badge-card ${earned ? "earned" : ""}"><span>${icon(ic)}</span><h3>${t}</h3><p>${d}</p>${pill(earned ? "Osvojeno" : "Še te čaka")}</section>`).join("")}</div>`;
}
function movesFor(item) {
  if (compiled.has(item.id)) return compiled.get(item.id);
  const c = new Chess();
  c.loadPgn(item.pgn);
  const m = c
    .history({ verbose: true })
    .map((x) => ({
      san: x.san,
      from: x.from,
      to: x.to,
      promotion: x.promotion,
      color: x.color,
      before: x.before,
      after: x.after,
    }));
  compiled.set(item.id, m);
  return m;
}
function start(id, mode = "learn") {
  const item = getItem(id);
  if (!item) return;
  sessionSerial++;
  session = {
    item,
    moves: movesFor(item),
    game: new Chess(),
    ply: 0,
    stage:
      mode === "explore" ? "explore" : mode === "review" ? "recall" : "intro",
    serial: sessionSerial,
    mode,
    errors: 0,
    hints: 0,
    correct: 0,
    selected: null,
    feedback: null,
    hint: false,
    busy: false,
    last: null,
    quizChoice: null,
    quizSolved: false,
    free: false,
    returnPage: page,
  };
  orientation = state.side === "w" ? "w" : "b";
  window.scrollTo({ top: 0 });
  render();
  if (mode === "review") autoMove();
}
function userTurn() {
  return state.side === "both" || session.game.turn() === state.side;
}
function autoMove() {
  const s = session;
  if (!s || !["learn", "recall"].includes(s.stage)) return;
  if (s.ply >= s.moves.length) {
    finishLine();
    return;
  }
  if (userTurn()) {
    s.busy = false;
    renderSession();
    return;
  }
  s.busy = true;
  renderSession();
  const serial = s.serial;
  setTimeout(() => {
    if (!session || session.serial !== serial) return;
    const m = s.game.move(s.moves[s.ply].san);
    s.ply++;
    s.last = m;
    s.selected = null;
    s.feedback = null;
    s.hint = false;
    autoMove();
  }, 420);
}
function beginStage(stage) {
  window.scrollTo({ top: 0 });
  const s = session;
  s.stage = stage;
  s.game.reset();
  s.ply = 0;
  s.selected = null;
  s.hint = false;
  s.feedback = null;
  s.busy = false;
  s.last = null;
  renderSession();
  autoMove();
}
function finishLine() {
  session.busy = false;
  session.stage =
    session.stage === "learn"
      ? "transition"
      : session.item.quiz
        ? "quiz"
        : "done";
  if (session.stage === "done") reward();
  renderSession();
  if (innerWidth <= 700) {
    if (session.stage === "done") window.scrollTo({ top: 0 });
    else
      root
        .querySelector(".lesson-panel")
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
  }
}
function reward() {
  if (session.rewarded) return;
  session.rewarded = complete(state, session.item.id, session);
  save();
  sound(true);
}
function attempt(from, to, promotion = "q") {
  const s = session;
  if (
    !s ||
    s.busy ||
    !["learn", "recall", "explore"].includes(s.stage) ||
    (s.stage === "explore" && !s.free)
  )
    return;
  let move;
  try {
    move = s.game.move({ from, to, promotion });
  } catch {
    s.feedback = {
      kind: "wrong",
      text: "Ta poteza ni dovoljena. Preveri gibanje figure in varnost svojega kralja.",
    };
    s.selected = null;
    renderSession();
    return;
  }
  if (s.stage === "explore") {
    s.last = move;
    s.ply = s.game.history().length;
    s.selected = null;
    s.feedback = null;
    renderSession();
    return;
  }
  const expected = s.moves[s.ply];
  if (
    move.from !== expected.from ||
    move.to !== expected.to ||
    (move.promotion || "") !== (expected.promotion || "")
  ) {
    s.game.undo();
    if (s.stage === "recall") s.errors++;
    s.selected = null;
    s.feedback = {
      kind: "wrong",
      text: "To je dovoljena poteza, vendar ne poteza te učne linije. Poskusi znova ali uporabi namig.",
    };
    sound(false);
    renderSession();
    return;
  }
  if (s.stage === "recall") s.correct++;
  s.ply++;
  s.last = move;
  s.selected = null;
  s.hint = false;
  s.feedback = { kind: "correct", text: "Pravilno! " + explainMove(s.ply - 1) };
  sound(true);
  s.busy = true;
  renderSession();
  const serial = s.serial;
  setTimeout(
    () => {
      if (session?.serial !== serial) return;
      s.busy = false;
      autoMove();
    },
    s.stage === "learn" ? 750 : 450,
  );
}
function selectSquare(sq) {
  const s = session;
  if (
    !s ||
    s.busy ||
    !["learn", "recall", "explore"].includes(s.stage) ||
    (s.stage === "explore" && !s.free)
  )
    return;
  const piece = s.game.get(sq);
  if (s.selected === sq) {
    s.selected = null;
    renderSession();
    return;
  }
  if (s.selected && (!piece || piece.color !== s.game.turn())) {
    attempt(s.selected, sq);
    return;
  }
  if (piece?.color === s.game.turn()) {
    s.selected = sq;
    s.feedback = null;
    renderSession();
    root
      .querySelector('[data-square="' + sq + '"]')
      ?.focus({ preventScroll: true });
  }
}
function explainMove(ply) {
  const s = session,
    move = s.moves[ply];
  if (s.item.notes?.[ply]) return s.item.notes[ply];
  const san = move?.san || "";
  if (/O-O/.test(san)) return "Rokada zavaruje kralja in poveže igro trdnjav.";
  if (san === "c5" && move.color === "b")
    return "Črni s c-pešakom pritisne na polje d4.";
  if (san === "e6" && move.color === "b")
    return "Pešak e6 podpre d5 in odpre diagonalo lovcu f8.";
  if (san === "d5" && move.color === "b")
    return "Osrednji pešak izzove e4 in zavzame prostor.";
  if (san === "Bf5")
    return "Lovec se razvije na aktivno diagonalo izven svoje pešakove verige.";
  if (san === "e5" && move.color === "w")
    return "Beli pridobi prostor in spremeni napetost v središču.";
  if (san.includes("x"))
    return "Menjava spremeni razmerje figur ali pešakovo strukturo. Opazuj odprte linije.";
  if (san.startsWith("N"))
    return "Skakač z novega polja sodeluje v boju za središče. Preveri njegova napadena polja.";
  if (san.startsWith("B"))
    return "Lovec se postavi na novo diagonalo. Preveri tarče in morebitne vezave.";
  if (san.startsWith("Q"))
    return "Opazuj novo diagonalo in linijo dame. Njene grožnje vedno poveži z razvojem.";
  return "Opazuj, katera polja ta poteza nadzoruje in kako se spremeni položaj.";
}
const pieceNames = {
  p: "pešak",
  n: "skakač",
  b: "lovec",
  r: "trdnjava",
  q: "dama",
  k: "kralj",
};
function boardHTML() {
  const s = session,
    files = orientation === "w" ? "abcdefgh" : "hgfedcba",
    ranks =
      orientation === "w" ? [8, 7, 6, 5, 4, 3, 2, 1] : [1, 2, 3, 4, 5, 6, 7, 8],
    targets = s.selected
      ? s.game.moves({ square: s.selected, verbose: true }).map((m) => m.to)
      : [],
    hintMove = s.hint ? s.moves[s.ply] : null;
  return `<div class="board" role="group" aria-label="Šahovnica, ${orientation === "w" ? "bele" : "črne"} figure spodaj">${ranks
    .map((rank, ri) =>
      [...files]
        .map((file, fi) => {
          const sq = file + rank,
            p = s.game.get(sq),
            dark = ("abcdefgh".indexOf(file) + rank) % 2 === 1,
            highlight = s.last && (s.last.from === sq || s.last.to === sq),
            hinted = hintMove && (hintMove.from === sq || hintMove.to === sq);
          return `<button class="square ${dark ? "dark" : "light"} ${s.selected === sq ? "selected" : ""} ${highlight ? "last-move" : ""} ${hinted ? "hinted" : ""}" data-square="${sq}" data-act="square" aria-label="${sq}${p ? ", " + (p.color === "w" ? "beli " : "črni ") + pieceNames[p.type] : ", prazno"}" tabindex="${sq === (s.selected || files[0] + ranks[0]) ? "0" : "-1"}" ${p ? 'draggable="true"' : ""}>${p ? pieceSVG(p.type, p.color) : ""}${targets.includes(sq) ? `<span class="legal-dot ${p ? "capture" : ""}"></span>` : ""}${fi === 0 ? `<span class="rank-label">${rank}</span>` : ""}${ri === 7 ? `<span class="file-label">${file}</span>` : ""}</button>`;
        })
        .join(""),
    )
    .join("")}</div>`;
}
function moveListHTML() {
  const s = session,
    display = s.free ? s.game.history({ verbose: true }) : s.moves,
    limit = s.stage === "recall" ? s.ply : display.length;
  return `<div class="moves-list" aria-label="Zapis potez">${
    display
      .slice(0, limit)
      .map(
        (m, i) =>
          `${i % 2 === 0 ? `<span class="move-number">${Math.floor(i / 2) + 1}.</span>` : ""}<button ${s.stage === "explore" && !s.free ? `data-act="jump" data-ply="${i + 1}"` : "disabled"} class="move-chip ${i === s.ply - 1 ? "current" : ""} ${i >= s.ply ? "future" : ""}">${m.san}</button>`,
      )
      .join("") || '<span class="muted">Poteze se prikažejo med vajo.</span>'
  }</div>`;
}
function sessionHeader() {
  const s = session,
    stage =
      s.stage === "explore"
        ? "Raziskuj"
        : s.stage === "intro" || s.stage === "learn"
          ? "Spoznaj"
          : s.stage === "transition" || s.stage === "recall"
            ? "Vadi"
            : s.stage === "quiz"
              ? "Preveri"
              : "Osvojeno";
  return `<header class="lesson-top">${smallIcon("close", "exit", "Zapri lekcijo")}<a class="brand" href="#learn" data-act="exit"><img src="./icon.svg" alt="">poteza</a><div class="lesson-progress">${progressBar(Math.min(s.ply, s.moves.length), s.moves.length)}<span>${stage} <b>·</b> ${s.free ? `${Math.ceil(s.ply / 2)} potez · prosta linija` : `${Math.ceil(s.ply / 2)} / ${Math.ceil(s.moves.length / 2)} potez`}</span></div>${smallIcon("settings", "settings", "Nastavitve")}<span class="lesson-xp">${icon("bolt")} ${state.xp} XP</span></header>`;
}
function renderSession() {
  const s = session;
  if (!s) return;
  let content;
  if (s.stage === "done") content = doneScreen();
  else if (s.stage === "intro") content = introScreen();
  else
    content = `<section class="lesson-heading"><div>${pill(COURSES[s.item.course].short, COURSES[s.item.course].color)}<h1>${esc(titleOf(s.item))}</h1></div><span class="mode-label">${s.stage === "explore" ? "Raziskovalna šahovnica" : s.stage === "learn" ? `1 / ${s.item.quiz ? 3 : 2} · Spoznaj linijo` : s.stage === "quiz" ? "3 / 3 · Preveri razumevanje" : `2 / ${s.item.quiz ? 3 : 2} · Ponovi iz spomina`}</span></section>${["learn", "recall"].includes(s.stage) ? `<div class="mobile-task" aria-live="polite">${icon("target")} <strong>${s.busy ? "Opazuj nasprotnikovo potezo …" : (s.stage === "learn" || s.hint) && s.moves[s.ply] ? "Odigraj " + moveLabel(s.ply, s.moves[s.ply].san) : "Na vrsti si. Spomni se naslednje poteze."}</strong></div>` : ""}<div class="lesson-grid"><section class="board-column"><div class="player-label"><span class="player-dot ${orientation === "w" ? "black" : ""}"></span><strong>${orientation === "w" ? "Črne figure" : "Bele figure"}</strong><span>${s.game.turn() === (orientation === "w" ? "b" : "w") ? "Na potezi" : ""}</span></div>${boardHTML()}<div class="player-label"><span class="player-dot ${orientation === "b" ? "black" : ""}"></span><strong>${orientation === "b" ? "Črne figure" : "Bele figure"}</strong><span>${s.game.turn() === orientation ? "Na potezi" : ""}</span><div class="board-actions">${smallIcon("flip", "flip", "Obrni šahovnico")}${smallIcon("repeat", "restart", "Začni linijo znova")}</div></div><p class="board-help">${s.stage === "explore" && !s.free ? "Premikaj se po zapisu ali vključi prosto raziskovanje." : "Klikni figuro, nato ciljno polje. Na računalniku jo lahko tudi povlečeš."}</p>${s.stage === "explore" ? explorerControls() : ""}</section><aside class="lesson-panel">${panelContent()}${s.stage !== "quiz" ? `<section class="card notation-card"><div class="card-heading"><h3>Zapis potez</h3><button data-act="notation">Pomoč</button></div>${moveListHTML()}</section>` : ""}</aside></div>`;
  root.innerHTML = `<div class="lesson-shell">${sessionHeader()}<main id="main" class="lesson-main" tabindex="-1">${content}</main><footer class="lesson-footer">${icon("shield")} Vadiš izbrano učno linijo. Druge legalne poteze so lahko prav tako dobre.</footer></div>`;
}
function introScreen() {
  const s = session,
    item = s.item;
  return `<div class="intro-lesson"><div class="intro-illustration">${mascot()}</div>${pill(COURSES[item.course].title, COURSES[item.course].color)}<h1>${esc(titleOf(item))}</h1><p class="intro-description">${esc(item.summary || "Spoznaj zaporedje te poimenovane različice, nato ga odigraj iz spomina.")}</p><div class="intro-steps"><span>${icon("book")} Spoznaj</span><i></i><span>${icon("target")} Vadi</span>${item.quiz ? `<i></i><span>${icon("check")} Preveri</span>` : ""}</div><div class="card intro-plan"><strong>Tvoj načrt</strong><p>${esc(item.plan || COURSES[item.course].description + " To je vaja zaporedja potez iz zbirke Lichess.")}</p><label for="intro-side">Katere poteze želiš vaditi?</label><select id="intro-side"><option value="b" ${state.side === "b" ? "selected" : ""}>Črne figure</option><option value="w" ${state.side === "w" ? "selected" : ""}>Bele figure</option><option value="both" ${state.side === "both" ? "selected" : ""}>Obe strani</option></select></div>${button("Začnimo", "begin", "primary big")}<small>${Math.ceil(s.moves.length / 2)} potez · Namigi so vedno na voljo</small></div>`;
}
function panelContent() {
  const s = session;
  if (s.stage === "quiz") return quizHTML();
  if (s.stage === "transition")
    return `<section class="card stage-card"><span class="feature-icon green">${icon("check")}</span><h2>Linijo že poznaš.</h2><p>Zdaj jo odigraj še iz spomina. Nasprotnikove poteze se bodo izvedle samodejno.</p>${button("Preizkusi spomin", "recall", "primary full")}</section><section class="card coach-note"><h3>${icon("bulb")} Zapomni si</h3><p>${esc(s.item.plan || COURSES[s.item.course].description)}</p></section>`;
  if (s.stage === "explore") return explorerPanel();
  const expected = s.moves[s.ply],
    show = s.stage === "learn" || s.hint;
  return `<section class="card instruction-card"><div class="instruction-top">${icon(s.stage === "learn" ? "book" : "target")}<span>${s.busy ? "Opazuj potezo …" : `Na potezi: ${s.game.turn() === "w" ? "beli" : "črni"}`}</span>${pill(s.stage === "learn" ? "Učenje" : "Spomin")}</div><h2>${s.busy ? "Dobra igra se gradi potezo za potezo." : show && expected ? `Odigraj ${moveLabel(s.ply, expected.san)}` : "Katera je naslednja poteza?"}</h2><p>${s.busy ? "Poglej, kako se je spremenil položaj." : show ? explainMove(s.ply) : "Spomni se načrta te različice in premakni pravo figuro."}</p>${!s.busy && show && expected ? `<div class="move-hint"><span>${expected.from}</span>${icon("chevron")}<strong>${expected.to}</strong></div>` : ""}<div class="feedback ${s.feedback?.kind || ""}" role="status" aria-live="polite">${s.feedback ? icon(s.feedback.kind === "correct" ? "check" : "bulb") + esc(s.feedback.text) : ""}</div><div class="instruction-actions">${button(`${icon("bulb")} Namig`, "hint", "secondary", s.busy ? "disabled" : "")}${s.stage === "learn" ? button("Prikaži potezo", "show-move", "text", s.busy ? "disabled" : "") : ""}</div></section><section class="card coach-note"><h3>${icon("bulb")} ${s.item.warning ? "Na kaj paziš?" : "Glavna ideja"}</h3><p>${esc(s.item.warning || COURSES[s.item.course].description)}</p></section>`;
}
function quizHTML() {
  const s = session,
    q = s.item.quiz;
  return `<section class="card quiz-card"><span class="eyebrow">POVEŽI POTEZE Z IDEJO</span><h2>${q.q}</h2><div class="quiz-options">${q.options.map((o, i) => `<button data-act="quiz" data-index="${i}" class="${s.quizChoice === i ? (i === q.answer ? "right" : "wrong") : ""}" ${s.quizSolved ? "disabled" : ""}><span>${String.fromCharCode(65 + i)}</span>${esc(o)}</button>`).join("")}</div>${s.quizChoice !== null ? `<div class="feedback ${s.quizSolved ? "correct" : "wrong"}" role="status">${s.quizSolved ? `${icon("check")} ${esc(q.explanation)}` : "Še en poskus. Pomisli na načrt in položaj figur."}</div>` : ""}${s.quizSolved ? button("Zaključi lekcijo", "finish", "primary full") : ""}</section>`;
}
function doneScreen() {
  const s = session,
    r = s.rewarded;
  return `<section class="done-screen"><div class="celebration">${icon("crown")}<span>✦</span><i>✦</i></div>${pill(r.clean ? "ODLIČNO OPRAVLJENO" : "DOBRO OPRAVLJENO", "green")}<h1>Ena linija več.<br>En korak naprej.</h1><p>Osvojeno: <strong>${esc(titleOf(s.item))}</strong></p><div class="result-cards"><div><span>${icon("bolt")} NAGRADA</span><strong>+${r.xp} XP</strong></div><div><span>${icon("target")} NATANČNOST</span><strong>${r.accuracy}%</strong></div><div><span>${icon("flame")} TVOJ NIZ</span><strong>${streak(state)} ${dayWord(streak(state))}</strong></div></div><p class="review-info">${icon("repeat")} Naslednja ponovitev: ${new Date(state.records[s.item.id].due).toLocaleDateString("sl-SI")}. ${s.errors || s.hints ? "To linijo najdeš tudi med vajami za utrjevanje." : ""}</p><div class="done-actions">${button("Nadaljuj pot", "next", "primary big")}${button("Ponovi linijo", "repeat-done", "secondary")}</div></section>`;
}
function explorerControls() {
  const s = session;
  return `<div class="explorer-controls">${smallIcon("repeat", "jump", "Na začetek", 'data-ply="0"')}${button("Nazaj", s.free ? "undo" : "step-back", "secondary", s.game.history().length ? "" : "disabled")}${button("Naprej", "step-forward", "secondary", !s.free && s.ply < s.moves.length ? "" : "disabled")}${button(s.free ? "Vrni učno linijo" : "Razišči od tu", "toggle-free", "secondary")}</div>`;
}
function explorerPanel() {
  const s = session,
    h = s.game.history(),
    node = book.get(h.join(" ")),
    branches = node ? [...node.entries()] : [];
  return `<section class="card instruction-card"><span class="eyebrow">${s.free ? "PROSTO RAZISKOVANJE" : "PREIGRAJ RAZLIČICO"}</span><h2>${s.game.isCheckmate() ? "Šah mat." : s.game.isStalemate() ? "Pat." : s.game.isDraw() ? "Remi po pravilih." : s.game.isCheck() ? "Kralj je v šahu." : s.free ? "Preizkusi svojo idejo." : "Sledi potezam."}</h2><p>${s.free ? "Izvajaj poljubne legalne poteze. Spodaj so nadaljevanja, ki jih vsebuje ta zbirka." : "Za ogled položaja klikni potezo v zapisu. Nato lahko vadiš isto linijo iz spomina."}</p>${button(`${icon("target")} Vadi izbrano učno linijo`, "train-current", "primary full")}<div class="feedback" role="status">${esc(s.feedback?.text || "")}</div></section><section class="card branch-card"><h3>Nadaljevanja v zbirki</h3>${branches.length ? branches.map(([san, count]) => `<button data-act="branch" data-san="${san}"><strong>${san}</strong><span>${count} linij</span>${icon("chevron")}</button>`).join("") : "<p>Za ta položaj ni nadaljevanj v izbrani zbirki. To ne pomeni, da poteze niso dobre.</p>"}<small>Število linij v zbirki ni pogostost poteze v partijah. Računalniška ocena ni vključena.</small></section>`;
}
function jump(ply) {
  const s = session;
  s.free = false;
  s.game.reset();
  for (let i = 0; i < ply; i++) s.game.move(s.moves[i].san);
  s.ply = ply;
  s.last = s.game.history({ verbose: true }).at(-1) || null;
  s.selected = null;
  renderSession();
}
function dialog(content) {
  modal.innerHTML = content;
  if (!modal.open) modal.showModal();
}
function settings() {
  dialog(
    `<div class="modal-head"><h2>Po tvoje.</h2>${smallIcon("close", "close-modal", "Zapri nastavitve")}</div><p class="muted">Napredek se shranjuje v tem brskalniku. Za prenos na drugo napravo ga izvozi in uvozi.</p><label class="setting-row">Dnevni cilj<select id="goal-select">${[30, 50, 100].map((n) => `<option value="${n}" ${state.goal === n ? "selected" : ""}>${n} XP na dan</option>`).join("")}</select></label><label class="setting-row">Privzeta stran<select id="side-select">${[
      ["b", "Črne figure"],
      ["w", "Bele figure"],
      ["both", "Obe strani"],
    ]
      .map(
        ([v, n]) =>
          `<option value="${v}" ${state.side === v ? "selected" : ""}>${n}</option>`,
      )
      .join(
        "",
      )}</select></label><label class="setting-row">Zvok potez<input id="sound-toggle" type="checkbox" ${state.sound ? "checked" : ""}></label><div class="settings-actions">${button("Izvozi napredek", "export", "secondary")}<label class="btn secondary import-label">Uvozi napredek<input id="import-file" type="file" accept="application/json,.json"></label></div><button class="danger-link" data-act="reset-prompt">Ponastavi napredek</button>`,
  );
}
function guide(notationOnly = false) {
  dialog(
    `<div class="modal-head"><h2>${notationOnly ? "Šahovski zapis" : "Dobrodošel v Potezi."}</h2>${smallIcon("close", "close-modal", "Zapri pomoč")}</div>${notationOnly ? "" : `<p>Izberi obrambo in lekcijo. Najprej spoznaš poteze z razlago, nato jih odigraš iz spomina in odgovoriš na vprašanje.</p><p><strong>${LESSONS.length} vodenih lekcij</strong> razloži glavne sisteme. Knjižnica vsebuje <strong>${library.length} poimenovanih linij</strong> (212 francoskih in 110 Caro-Kann), vključno s stranskimi sistemi in gambiti.</p><p>Učna pot je odprta. Zbirka ne obsega vseh možnih nadaljevanj, poimenovanje linije pa ne pomeni, da je vsaka njena poteza najboljša.</p><p><strong>Ponavljanje:</strong> prva ponovitev je čez en dan. Natančne ponovitve brez namigov podaljšajo razmik, napake ali namigi ga skrajšajo na en dan. Natančnost meri pravilne odgovore pri pomnjenju in kvizu; namigi se beležijo ločeno. Dnevni niz šteje dneve z zaključeno vajo.</p>`}<h3>Mednarodni zapis figur</h3><div class="notation-guide">${NOTATION.map(([s, t]) => `<span><b>${s}</b>${t}</span>`).join("")}</div><p>Pešak nima črke: e4 pomeni premik pešaka na e4. Tri pike označujejo črno potezo, npr. 1...e6. Na šahovnici lahko uporabljaš tudi puščice in tipko Enter.</p>${notationOnly ? "" : `<h3>Viri in zasebnost</h3><p>Podatki: <a href="https://github.com/lichess-org/chess-openings" target="_blank" rel="noopener">Lichess chess-openings</a> (CC0, 1. 12. 2026). Pravila: <a href="https://github.com/jhlywa/chess.js" target="_blank" rel="noopener">chess.js 1.4.0</a> (BSD-2-Clause). Razlage in podoba so pripravljene za Potezo. Aplikacija ni povezana z Duolingom.</p><p>Ni prijave, oglasov ali analitike. Napredek ostane v brskalniku. Po prvem obisku lahko učiš tudi brez povezave. V brskalniku lahko aplikacijo dodaš na začetni zaslon.</p>`}`,
  );
}
function download(name, data, type = "application/json") {
  const a = document.createElement("a"),
    u = URL.createObjectURL(new Blob([data], { type }));
  a.href = u;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(u), 1000);
}
function leave() {
  sessionSerial++;
  session = null;
  render();
  window.scrollTo({ top: 0 });
}
function exit() {
  if (session && ["recall", "quiz"].includes(session.stage)) {
    dialog(
      `<div class="modal-head"><h2>Zapreš trenutno vajo?</h2></div><p>Napredek te nedokončane vaje se še ne bo shranil. Prejšnje lekcije ostanejo shranjene.</p><div class="settings-actions">${button("Nadaljuj vajo", "close-modal", "primary")}${button("Zapri vajo", "confirm-exit", "secondary")}</div>`,
    );
  } else leave();
}
async function action(el) {
  const act = el.dataset.act,
    s = session,
    id = el.dataset.id;
  switch (act) {
    case "nav":
      page = el.dataset.page;
      sessionSerial++;
      session = null;
      history.replaceState(null, "", "#" + page);
      render();
      window.scrollTo({ top: 0 });
      break;
    case "course":
      state.course = el.dataset.course;
      moduleIndex = 0;
      save();
      render();
      break;
    case "module":
      moduleIndex = Number(el.dataset.index);
      render();
      break;
    case "start":
      start(id);
      break;
    case "start-review":
      start(id, "review");
      break;
    case "begin":
      beginStage("learn");
      break;
    case "recall":
      beginStage("recall");
      break;
    case "square":
      selectSquare(el.dataset.square);
      break;
    case "hint":
      if (s && !s.busy && !s.hint) {
        s.hint = true;
        if (s.stage === "recall") s.hints++;
        s.selected = s.moves[s.ply]?.from;
        renderSession();
      }
      break;
    case "show-move":
      if (s && !s.busy && s.stage === "learn") {
        const m = s.moves[s.ply];
        attempt(m.from, m.to, m.promotion);
      }
      break;
    case "flip":
      orientation = orientation === "w" ? "b" : "w";
      renderSession();
      break;
    case "restart":
      if (s.stage === "explore") jump(0);
      else if (["learn", "recall"].includes(s.stage)) {
        s.serial = ++sessionSerial;
        beginStage(s.stage);
      } else toast("Najprej nadaljuj z naslednjim korakom.");
      break;
    case "exit":
      exit();
      break;
    case "confirm-exit":
      modal.close();
      leave();
      break;
    case "quiz":
      if (!s.quizSolved) {
        s.quizChoice = Number(el.dataset.index);
        if (s.quizChoice === s.item.quiz.answer) {
          s.quizSolved = true;
          s.correct++;
          sound(true);
        } else {
          s.errors++;
          sound(false);
        }
        renderSession();
      }
      break;
    case "finish":
      if (s.quizSolved) {
        s.stage = "done";
        reward();
        renderSession();
        window.scrollTo({ top: 0 });
      }
      break;
    case "next": {
      const item = s.item,
        returnPage = s.returnPage;
      leave();
      if (returnPage === "practice") {
        page = "practice";
        render();
        break;
      }
      if (!item.quiz) {
        page = "library";
        render();
        break;
      }
      state.course = item.course;
      const list = courseLessons(),
        n = list[list.findIndex((x) => x.id === item.id) + 1];
      if (n) {
        moduleIndex = MODULES[state.course].findIndex((x) => x[0] === n.module);
        start(n.id);
      } else {
        page = "learn";
        render();
      }
      break;
    }
    case "repeat-done":
      start(s.item.id, "review");
      break;
    case "review": {
      const item =
        dueItems()[0] ||
        allItems()
          .filter((l) => done(l.id))
          .sort((a, b) => state.records[a.id].due - state.records[b.id].due)[0];
      if (item) start(item.id, "review");
      break;
    }
    case "mistakes": {
      const item = allItems()
        .filter((l) => state.mistakes[l.id])
        .sort((a, b) => state.mistakes[b.id] - state.mistakes[a.id])[0];
      if (item) start(item.id, "review");
      break;
    }
    case "random":
      start(LESSONS[Math.floor(Math.random() * LESSONS.length)].id);
      break;
    case "filter":
      filterCourse = el.dataset.filter;
      libraryLimit = 24;
      render();
      break;
    case "favorites-filter":
      filterFav = !filterFav;
      libraryLimit = 24;
      render();
      break;
    case "clear-filter":
      query = "";
      filterCourse = "all";
      filterFav = false;
      render();
      break;
    case "favorite":
      state.favorites = state.favorites.includes(id)
        ? state.favorites.filter((v) => v !== id)
        : [...state.favorites, id];
      save();
      document.querySelector("#library-results").innerHTML = libraryResults();
      break;
    case "more":
      libraryLimit += 24;
      document.querySelector("#library-results").innerHTML = libraryResults();
      break;
    case "explore":
      start(id, "explore");
      break;
    case "train-current":
      start(s.item.id);
      break;
    case "jump":
      jump(Number(el.dataset.ply));
      break;
    case "step-back":
      jump(Math.max(0, s.ply - 1));
      break;
    case "step-forward":
      jump(Math.min(s.moves.length, s.ply + 1));
      break;
    case "toggle-free":
      s.free = !s.free;
      if (!s.free) jump(Math.min(s.ply, s.moves.length));
      else renderSession();
      break;
    case "undo":
      s.game.undo();
      s.ply = s.game.history().length;
      s.last = s.game.history({ verbose: true }).at(-1) || null;
      s.selected = null;
      renderSession();
      break;
    case "branch":
      s.free = true;
      {
        const m = s.game.move(el.dataset.san);
        s.last = m;
        s.ply = s.game.history().length;
        s.selected = null;
        renderSession();
      }
      break;
    case "settings":
      settings();
      break;
    case "guide":
      guide();
      break;
    case "notation":
      guide(true);
      break;
    case "close-modal":
      modal.close();
      break;
    case "export":
      download(
        "poteza-napredek-" + dateKey() + ".json",
        JSON.stringify(state, null, 2),
      );
      toast("Napredek je pripravljen za prenos.");
      break;
    case "export-pgn":
      download(
        "poteza-otvoritve.pgn",
        filtered()
          .map(
            (l) =>
              `[Event "Poteza opening study"]\n[Opening "${l.name.replaceAll('"', "'")}"]\n[ECO "${l.eco}"]\n[Result "*"]\n\n${l.pgn} *`,
          )
          .join("\n\n"),
        "application/x-chess-pgn",
      );
      break;
    case "reset-prompt":
      dialog(
        `<div class="modal-head"><h2>Ponastavi ves napredek?</h2></div><p>Iz tega brskalnika bodo odstranjene točke, opravljene lekcije in priljubljene linije. Pred ponastavitvijo lahko izvoziš varnostno kopijo.</p><div class="settings-actions">${button("Izvozi kopijo", "export", "secondary")}${button("Prekliči", "close-modal", "primary")}${button("Ponastavi", "reset", "danger")}</div>`,
      );
      break;
    case "reset":
      state = initialState();
      save();
      modal.close();
      sessionSerial++;
      session = null;
      page = "learn";
      moduleIndex = 0;
      render();
      toast("Napredek je ponastavljen.");
      break;
  }
}
document.addEventListener("click", (e) => {
  const el = e.target.closest("[data-act]");
  if (!el || el.disabled) return;
  e.preventDefault();
  action(el);
});
document.addEventListener("input", (e) => {
  if (e.target.id === "search") {
    query = e.target.value;
    libraryLimit = 24;
    document.querySelector("#library-results").innerHTML = libraryResults();
  }
});
document.addEventListener("change", async (e) => {
  const t = e.target;
  if (t.id === "goal-select") {
    state.goal = Number(t.value);
    save();
    render();
  }
  if (["side-select", "intro-side"].includes(t.id)) {
    state.side = t.value;
    orientation = state.side === "w" ? "w" : "b";
    save();
    if (session && ["learn", "recall"].includes(session.stage)) {
      session.serial = ++sessionSerial;
      beginStage(session.stage);
    } else render();
  }
  if (t.id === "sound-toggle") {
    state.sound = t.checked;
    save();
    sound(true);
  }
  if (t.id === "import-file" && t.files[0]) {
    try {
      if (t.files[0].size > 2e6) throw Error();
      const imported = validateState(JSON.parse(await t.files[0].text()));
      if (!imported) throw Error();
      pendingImport = imported;
      dialog(
        `<div class="modal-head"><h2>Uvozi shranjeni napredek?</h2></div><p>Kopija vsebuje ${imported.xp} XP in ${Object.keys(imported.records).length} linij. Zamenjala bo trenutni napredek v tem brskalniku.</p><div class="settings-actions">${button("Prekliči", "close-modal", "secondary")}<button class="btn primary" id="confirm-import">Uvozi kopijo</button></div>`,
      );
    } catch {
      toast("Datoteka ni veljavna varnostna kopija Poteze.");
    }
  }
});
document.addEventListener("click", (e) => {
  if (e.target.id === "confirm-import" && pendingImport) {
    state = pendingImport;
    pendingImport = null;
    save();
    modal.close();
    sessionSerial++;
    session = null;
    render();
    toast("Napredek je uvožen.");
  }
});
root.addEventListener("dragstart", (e) => {
  const el = e.target.closest("[data-square]");
  if (!el || !session) return;
  const p = session.game.get(el.dataset.square);
  if (
    session.busy ||
    !p ||
    p.color !== session.game.turn() ||
    !["learn", "recall", "explore"].includes(session.stage) ||
    (session.stage === "explore" && !session.free)
  ) {
    e.preventDefault();
    return;
  }
  e.dataTransfer.setData("text/plain", el.dataset.square);
  e.dataTransfer.effectAllowed = "move";
});
root.addEventListener("dragover", (e) => {
  if (e.target.closest("[data-square]")) e.preventDefault();
});
root.addEventListener("drop", (e) => {
  const el = e.target.closest("[data-square]");
  if (el) {
    e.preventDefault();
    const from = e.dataTransfer.getData("text/plain");
    if (/^[a-h][1-8]$/.test(from)) attempt(from, el.dataset.square);
  }
});
root.addEventListener("keydown", (e) => {
  const sq = e.target.closest("[data-square]");
  if (
    !sq ||
    !["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key)
  )
    return;
  e.preventDefault();
  const squares = [...root.querySelectorAll("[data-square]")],
    idx = squares.indexOf(sq),
    delta = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -8, ArrowDown: 8 }[e.key],
    to = idx + delta;
  if (to >= 0 && to < 64) {
    sq.tabIndex = -1;
    squares[to].tabIndex = 0;
    squares[to].focus();
  }
});
modal.addEventListener("click", (e) => {
  if (e.target === modal) {
    const r = modal.getBoundingClientRect();
    if (
      e.clientX < r.left ||
      e.clientX > r.right ||
      e.clientY < r.top ||
      e.clientY > r.bottom
    )
      modal.close();
  }
});
async function init() {
  try {
    const response = await fetch("./openings.json");
    if (!response.ok) throw Error("Podatki niso dosegljivi");
    const data = await response.json();
    library = data.openings;
    for (const item of library) {
      for (let i = 0; i < item.moves.length; i++) {
        const key = item.moves.slice(0, i).join(" ");
        if (!book.has(key)) book.set(key, new Map());
        const node = book.get(key),
          san = item.moves[i];
        node.set(san, (node.get(san) || 0) + 1);
      }
    }
  } catch {
    toast("Knjižnice ni mogoče naložiti. Vodene lekcije so še vedno na voljo.");
  }
  const hash = location.hash.slice(1);
  if (["learn", "practice", "library", "progress"].includes(hash)) page = hash;
  moduleIndex = Math.max(
    0,
    MODULES[state.course].findIndex((x) => x[0] === chooseNext().module),
  );
  render();
  if ("serviceWorker" in navigator)
    navigator.serviceWorker.register("./sw.js").catch(() => {});
}
init();
