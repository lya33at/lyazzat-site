/*
 * features.js — interactive and visual features (v2).
 * Each feature is a small function that only runs if its elements exist on the page.
 * Everything respects "prefers-reduced-motion" and works with the keyboard.
 * Depends on window.Site (from main.js) for translations.
 */
(function () {
  "use strict";

  var root = document.documentElement;
  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = window.matchMedia && window.matchMedia("(pointer: fine)").matches;
  var T = function (key) { return window.Site ? window.Site.t(key) : key; };
  var $ = function (sel, ctx) { return (ctx || document).querySelector(sel); };
  var $$ = function (sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); };

  /* Run a callback once, when an element scrolls into view */
  function onVisible(el, callback, threshold) {
    if (!("IntersectionObserver" in window)) { callback(); return; }
    var io = new IntersectionObserver(function (entries) {
      if (entries[0].isIntersecting) { io.disconnect(); callback(); }
    }, { threshold: threshold || 0.3 });
    io.observe(el);
  }

  /* ---------- 1. Toast messages ---------- */
  var toastEl = $(".toast");
  var toastTimer;
  function toast(message) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove("is-visible"); }, 2600);
  }

  /* ---------- 2. Dark / light theme ---------- */
  var themeMeta = $('meta[name="theme-color"]');
  function syncThemeUI() {
    var dark = root.getAttribute("data-theme") === "dark";
    $$("[data-theme-toggle]").forEach(function (b) { b.setAttribute("aria-pressed", String(dark)); });
    if (themeMeta) themeMeta.setAttribute("content", dark ? "#15100e" : "#f7f2eb");
  }
  function toggleTheme(ev) {
    var next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
    var apply = function () {
      root.setAttribute("data-theme", next);
      try { window.localStorage.setItem("site-theme", next); } catch (e) { /* storage blocked */ }
      syncThemeUI();
    };
    toast(T(next === "dark" ? "toast.dark" : "toast.light"));
    // Circular "ink" reveal from the button (View Transitions API); plain switch where unsupported
    if (!document.startViewTransition || reduceMotion) { apply(); return; }
    var btn = ev && ev.currentTarget && ev.currentTarget.getBoundingClientRect ? ev.currentTarget.getBoundingClientRect() : null;
    var x = btn ? btn.left + btn.width / 2 : window.innerWidth / 2;
    var y = btn ? btn.top + btn.height / 2 : window.innerHeight / 2;
    var r = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
    root.classList.add("theme-vt");
    var vt = document.startViewTransition(apply);
    vt.ready.then(function () {
      root.animate({ clipPath: ["circle(0px at " + x + "px " + y + "px)", "circle(" + r + "px at " + x + "px " + y + "px)"] },
        { duration: 650, easing: "cubic-bezier(.2,.7,.2,1)", pseudoElement: "::view-transition-new(root)" });
    }).catch(function () { /* transition skipped */ });
    vt.finished.then(function () { root.classList.remove("theme-vt"); }, function () { root.classList.remove("theme-vt"); });
  }
  $$("[data-theme-toggle]").forEach(function (b) { b.addEventListener("click", toggleTheme); });
  syncThemeUI();

  /* ---------- 3. Scroll progress bar, back-to-top, timeline line ---------- */
  var bar = $(".progress");
  var topBtn = $("[data-to-top]");
  var timeline = $("[data-timeline]");
  var ticking = false;
  function onScroll() {
    var max = document.documentElement.scrollHeight - window.innerHeight;
    var ratio = max > 0 ? window.scrollY / max : 0;
    if (bar) bar.style.transform = "scaleX(" + ratio.toFixed(4) + ")";
    if (topBtn) topBtn.classList.toggle("is-visible", window.scrollY > 600);
    if (timeline) {
      var r = timeline.getBoundingClientRect();
      var p = Math.min(1, Math.max(0, (window.innerHeight * 0.75 - r.top) / r.height));
      timeline.style.setProperty("--tl", p.toFixed(3));
    }
    ticking = false;
  }
  window.addEventListener("scroll", function () {
    if (!ticking) { ticking = true; window.requestAnimationFrame(onScroll); }
  }, { passive: true });
  onScroll();
  if (topBtn) topBtn.addEventListener("click", function () {
    window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
    var skip = $("#main"); if (skip) skip.setAttribute("tabindex", "-1");
  });

  /* ---------- 4. Reveal-on-scroll with a small stagger ---------- */
  var reveals = $$(".reveal");
  if (reduceMotion || !("IntersectionObserver" in window)) {
    reveals.forEach(function (el) { el.classList.add("is-visible"); });
  } else {
    var rio = new IntersectionObserver(function (entries) {
      var shown = 0;
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.style.setProperty("--d", (shown++ * 0.08) + "s");
          entry.target.classList.add("is-visible");
          rio.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    reveals.forEach(function (el) { rio.observe(el); });
  }

  /* ---------- 5. Headline: words rise one after another ---------- */
  function splitWords(el) {
    var i = 0;
    (function walk(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (child) {
        if (child.nodeType === 3) {
          var frag = document.createDocumentFragment();
          child.textContent.split(/(\s+)/).forEach(function (part) {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
            var span = document.createElement("span");
            span.className = "word";
            span.textContent = part;
            span.style.animationDelay = (0.15 + i++ * 0.07) + "s";
            frag.appendChild(span);
          });
          node.replaceChild(frag, child);
        } else if (child.nodeType === 1) {
          walk(child);
        }
      });
    })(el);
  }
  function splitHeadlines() { $$("[data-split]").forEach(splitWords); }
  splitHeadlines();

  /* ---------- 6. Animated counters ---------- */
  $$("[data-count]").forEach(function (el) {
    var target = parseInt(el.getAttribute("data-count"), 10);
    if (reduceMotion) return;
    el.textContent = "0";
    onVisible(el, function () {
      var start = null, duration = 1300;
      function step(ts) {
        if (!start) start = ts;
        var p = Math.min(1, (ts - start) / duration);
        el.textContent = String(Math.round(target * (1 - Math.pow(1 - p, 3))));
        if (p < 1) window.requestAnimationFrame(step);
      }
      window.requestAnimationFrame(step);
    }, 0.6);
  });

  /* ---------- 7. SQL terminal: the query types itself, then the result appears ---------- */
  $$("[data-typer]").forEach(function (pre) {
    var html = pre.innerHTML;
    var text = pre.textContent;
    var result = pre.parentNode.querySelector(".term-result");
    if (reduceMotion) return;
    pre.textContent = "";
    if (result) result.classList.add("is-hidden");
    var caret = document.createElement("span");
    caret.className = "caret";
    pre.appendChild(caret);
    onVisible(pre, function () {
      var i = 0;
      (function type() {
        i += 1;
        pre.textContent = text.slice(0, i);
        pre.appendChild(caret);
        if (i < text.length) {
          setTimeout(type, text[i - 1] === "\n" ? 180 : 28);
        } else {
          pre.innerHTML = html; // restore syntax colours
          if (result) setTimeout(function () { result.classList.remove("is-hidden"); }, 250);
        }
      })();
    }, 0.4);
  });

  /* ---------- 8. Mouse spotlight on cards + tilt on the portrait ---------- */
  if (finePointer && !reduceMotion) {
    document.addEventListener("pointermove", function (ev) {
      var card = ev.target.closest && ev.target.closest(".card");
      if (!card) return;
      var r = card.getBoundingClientRect();
      card.style.setProperty("--mx", (ev.clientX - r.left) + "px");
      card.style.setProperty("--my", (ev.clientY - r.top) + "px");
    }, { passive: true });

    $$("[data-tilt]").forEach(function (fig) {
      var frame = $(".portrait-frame", fig);
      fig.addEventListener("pointermove", function (ev) {
        var r = fig.getBoundingClientRect();
        var x = (ev.clientX - r.left) / r.width - 0.5;
        var y = (ev.clientY - r.top) / r.height - 0.5;
        frame.style.setProperty("--ry", (x * 10).toFixed(2) + "deg");
        frame.style.setProperty("--rx", (-y * 10).toFixed(2) + "deg");
      });
      fig.addEventListener("pointerleave", function () {
        frame.style.setProperty("--ry", "0deg");
        frame.style.setProperty("--rx", "0deg");
      });
    });
  }

  /* ---------- 9. Donut chart drawn from the legend's numbers ---------- */
  var donut = $("[data-donut]");
  if (donut) {
    var legendItems = $$(".legend li");
    var values = legendItems.map(function (li) { return parseInt($("b", li).textContent, 10); });
    var total = values.reduce(function (a, b) { return a + b; }, 0);
    var C = 2 * Math.PI * 90, GAP = 3, offset = 0, NS = "http://www.w3.org/2000/svg";
    var segments = values.map(function (v, i) {
      var len = (v / total) * C;
      var c = document.createElementNS(NS, "circle");
      c.setAttribute("cx", "120"); c.setAttribute("cy", "120"); c.setAttribute("r", "90");
      c.setAttribute("class", "seg c" + (i + 1));
      c.setAttribute("stroke-dasharray", Math.max(0, len - GAP) + " " + (C - Math.max(0, len - GAP)));
      c.setAttribute("transform", "rotate(" + (-90 + (offset / C) * 360) + " 120 120)");
      c.setAttribute("stroke-dashoffset", reduceMotion ? "0" : String(len));
      offset += len;
      donut.insertBefore(c, donut.querySelector("text"));
      return c;
    });
    if (!reduceMotion) onVisible(donut, function () {
      segments.forEach(function (c, i) { setTimeout(function () { c.setAttribute("stroke-dashoffset", "0"); }, i * 120); });
    }, 0.4);
    var highlight = function (i, on) {
      segments[i].classList.toggle("is-active", on);
      legendItems[i].classList.toggle("is-active", on);
    };
    legendItems.forEach(function (li, i) {
      li.addEventListener("pointerenter", function () { highlight(i, true); });
      li.addEventListener("pointerleave", function () { highlight(i, false); });
      segments[i].addEventListener("pointerenter", function () { highlight(i, true); });
      segments[i].addEventListener("pointerleave", function () { highlight(i, false); });
    });
  }

  /* ---------- 10. Subject filter ---------- */
  var filterGroup = $(".filters");
  if (filterGroup) {
    var cards = $$("#subject-grid [data-cat]");
    var status = $("[data-filter-status]");
    var buttons = $$("button[data-filter]", filterGroup);
    buttons.forEach(function (b) {
      var cat = b.getAttribute("data-filter");
      var n = cat === "all" ? cards.length : cards.filter(function (c) { return c.getAttribute("data-cat") === cat; }).length;
      $(".count", b).textContent = String(n);
    });
    var apply = function (cat) {
      var shown = 0;
      buttons.forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-filter") === cat)); });
      cards.forEach(function (c) {
        var match = cat === "all" || c.getAttribute("data-cat") === cat;
        c.hidden = !match;
        if (match) {
          shown++;
          c.classList.add("is-visible");
          if (!reduceMotion) { c.classList.remove("is-entering"); void c.offsetWidth; c.classList.add("is-entering"); }
        }
      });
      if (status) status.textContent = T("filter.status") + " " + shown;
    };
    buttons.forEach(function (b) { b.addEventListener("click", function () { apply(b.getAttribute("data-filter")); }); });
  }

  /* ---------- 11. Copy email + message character counter ---------- */
  $$("[data-copy]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var value = btn.getAttribute("data-copy");
      var done = function () { toast(T("toast.copied")); };
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(value).then(done, function () { toast(T("toast.copyFail")); });
      } else {
        toast(T("toast.copyFail"));
      }
    });
  });
  var textarea = $("#message"), counter = $("[data-counter]");
  if (textarea && counter) {
    var max = textarea.getAttribute("maxlength");
    var update = function () { counter.textContent = textarea.value.length + " / " + max; };
    textarea.addEventListener("input", update);
    update();
  }

  /* ---------- 12. Command palette (Ctrl+K / ⌘K) ---------- */
  var palette = $("#palette");
  if (palette) {
    var input = $(".palette-input", palette);
    var list = $(".palette-list", palette);
    var opener = null, items = [], active = 0;
    var pages = [["index", "nav.home"], ["education", "nav.education"], ["activities", "nav.activities"], ["plans", "nav.plans"], ["contact", "nav.contact"]];
    var go = function (page) { window.location.href = page + ".html?lang=" + window.Site.lang(); };
    var commands = function () {
      var c = pages.map(function (p) { return { label: T(p[1]), group: T("cmd.go"), run: function () { go(p[0]); } }; });
      c.push({ label: T("cmd.theme"), group: T("cmd.action"), run: toggleTheme });
      ["kk", "ru", "en"].forEach(function (l) {
        c.push({ label: T("cmd.lang." + l), group: T("cmd.action"), run: function () { window.Site.setLang(l); } });
      });
      c.push({ label: T("cmd.copy"), group: T("cmd.action"), run: function () {
        var b = $("[data-copy]");
        if (b) { b.click(); } else if (navigator.clipboard && window.isSecureContext) {
          navigator.clipboard.writeText("l_nurperzentova@kbtu.kz").then(function () { toast(T("toast.copied")); });
        }
      } });
      c.push({ label: T("cmd.top"), group: T("cmd.action"), run: function () { window.scrollTo({ top: 0 }); } });
      return c;
    };
    var render = function () {
      var q = input.value.trim().toLowerCase();
      items = commands().filter(function (c) { return !q || c.label.toLowerCase().indexOf(q) !== -1; });
      active = Math.min(active, Math.max(0, items.length - 1));
      list.innerHTML = "";
      if (!items.length) {
        var empty = document.createElement("li");
        empty.className = "palette-empty";
        empty.setAttribute("role", "option");
        empty.setAttribute("aria-disabled", "true");
        empty.textContent = T("palette.empty");
        list.appendChild(empty);
        input.removeAttribute("aria-activedescendant");
        return;
      }
      items.forEach(function (c, i) {
        var li = document.createElement("li");
        li.id = "pal-" + i;
        li.setAttribute("role", "option");
        li.setAttribute("aria-selected", String(i === active));
        var label = document.createElement("span");
        label.textContent = c.label;
        var small = document.createElement("small");
        small.textContent = c.group;
        li.appendChild(label); li.appendChild(small);
        li.addEventListener("click", function () { run(i); });
        li.addEventListener("pointermove", function () { if (active !== i) { active = i; mark(); } });
        list.appendChild(li);
      });
      input.setAttribute("aria-activedescendant", "pal-" + active);
    };
    var mark = function () {
      $$("li[role=option]", list).forEach(function (li, i) { li.setAttribute("aria-selected", String(i === active)); });
      input.setAttribute("aria-activedescendant", "pal-" + active);
      var cur = $("#pal-" + active); if (cur && cur.scrollIntoView) cur.scrollIntoView({ block: "nearest" });
    };
    var open = function () {
      opener = document.activeElement;
      palette.hidden = false;
      document.body.style.overflow = "hidden";
      input.value = ""; active = 0; render();
      input.focus();
    };
    var close = function () {
      palette.hidden = true;
      document.body.style.overflow = "";
      if (opener && opener.focus) opener.focus();
    };
    var run = function (i) { var c = items[i]; close(); if (c) c.run(); };

    $$("[data-palette-open]").forEach(function (b) { b.addEventListener("click", open); });
    $$("[data-palette-close]", palette).forEach(function (b) { b.addEventListener("click", close); });
    input.addEventListener("input", function () { active = 0; render(); });
    palette.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape") { ev.preventDefault(); close(); }
      else if (ev.key === "ArrowDown") { ev.preventDefault(); if (items.length) { active = (active + 1) % items.length; mark(); } }
      else if (ev.key === "ArrowUp") { ev.preventDefault(); if (items.length) { active = (active - 1 + items.length) % items.length; mark(); } }
      else if (ev.key === "Enter") { ev.preventDefault(); if (items.length) run(active); }
      else if (ev.key === "Tab") { ev.preventDefault(); input.focus(); } // keep focus inside the dialog
    });
    document.addEventListener("keydown", function (ev) {
      if ((ev.ctrlKey || ev.metaKey) && (ev.key === "k" || ev.key === "K")) {
        ev.preventDefault();
        if (palette.hidden) open(); else close();
      }
    });
  }


  /* ---------- 13. Magnetic buttons ---------- */
  if (finePointer && !reduceMotion) {
    $$(".btn, .icon-btn").forEach(function (el) {
      el.addEventListener("pointermove", function (ev) {
        var r = el.getBoundingClientRect();
        var dx = ev.clientX - (r.left + r.width / 2), dy = ev.clientY - (r.top + r.height / 2);
        el.style.translate = (dx * 0.22).toFixed(1) + "px " + (dy * 0.3).toFixed(1) + "px";
      });
      el.addEventListener("pointerleave", function () { el.style.translate = ""; });
    });
  }

  /* ---------- 14. Map: draw the route Aktobe → Almaty when visible ---------- */
  var map = $(".kz-map");
  if (map) {
    if (reduceMotion) map.classList.add("is-drawn");
    else onVisible(map, function () { map.classList.add("is-drawn"); }, 0.45);
  }

  /* ---------- Data helpers (books, dramas, songs come from data.js) ---------- */
  var DATA = window.SITE_DATA || { books: [], dramas: [], songs: [] };
  var L = function () { return window.Site ? window.Site.lang() : "en"; };
  var fmt = function (key, vars) {
    return T(key).replace(/\{(\w+)\}/g, function (m, k) { return vars[k] !== undefined ? vars[k] : m; });
  };

  /* ---------- 15. Bookshelf ---------- */
  var shelf = $("[data-shelf]");
  var detail = $("[data-book-detail]");
  var activeBook = -1;
  function showBook(i) {
    activeBook = i;
    $$(".book", shelf).forEach(function (b) { b.classList.toggle("is-active", +b.getAttribute("data-book") === i); });
    var book = DATA.books[i];
    detail.textContent = "";
    var strong = document.createElement("strong");
    strong.textContent = book.title[L()];
    var by = document.createElement("span");
    by.textContent = "— " + book.author[L()];
    detail.appendChild(strong); detail.appendChild(by);
  }
  function labelBooks() {
    if (!shelf) return;
    $$(".book", shelf).forEach(function (b) {
      var book = DATA.books[+b.getAttribute("data-book")];
      $("[data-book-title]", b).textContent = book.title[L()];
      b.setAttribute("aria-label", book.title[L()] + " — " + book.author[L()]);
    });
    if (activeBook >= 0) showBook(activeBook);
  }
  if (shelf && detail) {
    $$(".book", shelf).forEach(function (b) {
      var i = +b.getAttribute("data-book");
      b.addEventListener("click", function () { showBook(i); });
      b.addEventListener("focus", function () { showBook(i); });
      b.addEventListener("pointerenter", function () { showBook(i); });
    });
    labelBooks();
  }

  /* ---------- 16. Drama flip cards ---------- */
  var dramas = $("[data-dramas]");
  function labelDramas() {
    if (!dramas) return;
    $$(".drama", dramas).forEach(function (card) {
      var d = DATA.dramas[+card.getAttribute("data-drama")];
      $("[data-drama-title]", card).textContent = d.title[L()];
      card.setAttribute("title", T("dramas.flip"));
    });
  }
  if (dramas) {
    $$(".drama", dramas).forEach(function (card) {
      card.addEventListener("click", function () {
        card.setAttribute("aria-pressed", String(card.getAttribute("aria-pressed") !== "true"));
      });
    });
    labelDramas();
  }

  /* ---------- 17. Playlist player (titles only, no audio) ---------- */
  var player = $("[data-player]");
  var track = 0;
  function showTrack(i, animate) {
    var n = DATA.songs.length;
    track = (i + n) % n;
    var song = DATA.songs[track];
    var t = $("[data-np-title]", player), a = $("[data-np-artist]", player);
    t.textContent = song.title; a.textContent = song.artist;
    if (animate && !reduceMotion) [t, a].forEach(function (el) { el.classList.remove("is-new"); void el.offsetWidth; el.classList.add("is-new"); });
    $$("[data-track]", player).forEach(function (b) {
      if (+b.getAttribute("data-track") === track) b.setAttribute("aria-current", "true"); else b.removeAttribute("aria-current");
    });
    $("[data-np-count]", player).textContent = fmt("music.count", { i: track + 1, n: n });
  }
  if (player && DATA.songs.length) {
    $(".np", player).setAttribute("aria-live", "polite");
    $("[data-player-prev]", player).addEventListener("click", function () { showTrack(track - 1, true); });
    $("[data-player-next]", player).addEventListener("click", function () { showTrack(track + 1, true); });
    $("[data-player-shuffle]", player).addEventListener("click", function () {
      var r = track;
      while (DATA.songs.length > 1 && r === track) r = Math.floor(Math.random() * DATA.songs.length);
      showTrack(r, true);
    });
    var pauseBtn = $("[data-player-pause]", player);
    pauseBtn.addEventListener("click", function () {
      var paused = !player.classList.contains("is-paused");
      player.classList.toggle("is-paused", paused);
      pauseBtn.setAttribute("aria-pressed", String(paused));
    });
    if (reduceMotion) { player.classList.add("is-paused"); pauseBtn.setAttribute("aria-pressed", "true"); }
    $$("[data-track]", player).forEach(function (b) {
      b.addEventListener("click", function () { showTrack(+b.getAttribute("data-track"), true); });
    });
    showTrack(0, false);
  }

  /* ---------- 18. Live SQL playground ("ask my database") ---------- */
  var sqlBox = $("[data-sql]");
  function sqlTables() {
    var lang = L();
    var courseKeys = [["pp","prog"],["ads","prog"],["oop","prog"],["ds","prog"],["arch","prog"],["db","data"],["stat","data"],["calc","data"],["la","data"],["ict","is"],["ea","is"],["web","is"],["lang","lang"],["hum","lang"]];
    return {
      students: { cols: ["name", "programme", "year", "goal"], rows: [{ name: T("term.name"), programme: T("term.programme"), year: 3, goal: T("term.goal") }] },
      courses: { cols: ["name", "area"], rows: courseKeys.map(function (c) { return { name: T("edu.s." + c[0]), area: c[1] }; }) },
      books: { cols: ["title", "author"], rows: DATA.books.map(function (b) { return { title: b.title[lang], author: b.author[lang] }; }) },
      dramas: { cols: ["title", "year"], rows: DATA.dramas.map(function (d) { return { title: d.title[lang], year: d.year }; }) },
      songs: { cols: ["title", "artist"], rows: DATA.songs.map(function (s) { return { title: s.title, artist: s.artist }; }) },
      hobbies: { cols: ["name"], rows: ["act.h1.title", "act.h2.title", "act.h3.title", "act.h4.title"].map(function (k) { return { name: T(k) }; }) },
      languages: { cols: ["name"], rows: T("plans.sk8").split(" · ").map(function (n) { return { name: n }; }) }
    };
  }
  var SELECT_RE = /^select\s+(.+?)\s+from\s+([a-z_]+)(?:\s+where\s+([a-z_]+)\s*(=|!=|<>|>=|<=|>|<|like)\s*('[^']*'|"[^"]*"|-?\d+(?:\.\d+)?))?(?:\s+order\s+by\s+([a-z_]+)(?:\s+(asc|desc))?)?(?:\s+limit\s+(\d+))?$/i;
  function runSQL(query) {
    var q = query.trim().replace(/;\s*$/, "").replace(/\s+/g, " ");
    var tables = sqlTables();
    if (/^help$/i.test(q)) return { message: T("sql.help") };
    if (/^show tables$/i.test(q)) return { message: fmt("sql.tables", { list: Object.keys(tables).join(", ") }) };
    var m = SELECT_RE.exec(q);
    if (!m) return { error: T("sql.err.syntax") };
    var tname = m[2].toLowerCase(), table = tables[tname];
    if (!table) return { error: fmt("sql.err.table", { name: m[2] }) };
    var colErr = function (c) { return { error: fmt("sql.err.column", { name: c, table: tname }) }; };
    var rows = table.rows.slice();
    if (m[3]) {
      var wc = m[3].toLowerCase(); if (table.cols.indexOf(wc) === -1) return colErr(m[3]);
      var raw = m[5], isStr = /^['"]/.test(raw), val = isStr ? raw.slice(1, -1) : parseFloat(raw), op = m[4].toLowerCase();
      var likeRe = op === "like" ? new RegExp("^" + String(val).replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/%/g, ".*").replace(/_/g, ".") + "$", "i") : null;
      rows = rows.filter(function (r) {
        var v = r[wc];
        var a = typeof v === "number" ? v : String(v).toLowerCase(), b = typeof val === "number" ? val : String(val).toLowerCase();
        switch (op) {
          case "=": return a == b; // eslint-disable-line eqeqeq
          case "!=": case "<>": return a != b; // eslint-disable-line eqeqeq
          case ">": return a > b; case "<": return a < b; case ">=": return a >= b; case "<=": return a <= b;
          default: return likeRe.test(String(v));
        }
      });
    }
    if (m[6]) {
      var oc = m[6].toLowerCase(); if (table.cols.indexOf(oc) === -1) return colErr(m[6]);
      var dir = m[7] && m[7].toLowerCase() === "desc" ? -1 : 1;
      rows.sort(function (x, y) {
        var a = x[oc], b = y[oc];
        return (typeof a === "number" && typeof b === "number" ? a - b : String(a).localeCompare(String(b), L())) * dir;
      });
    }
    if (m[8]) rows = rows.slice(0, parseInt(m[8], 10));
    var sel = m[1].trim();
    if (/^count\(\s*\*\s*\)$/i.test(sel)) return { cols: ["count"], rows: [{ count: rows.length }] };
    var cols = sel === "*" ? table.cols : sel.split(",").map(function (c) { return c.trim().toLowerCase(); });
    for (var i = 0; i < cols.length; i++) if (table.cols.indexOf(cols[i]) === -1) return colErr(cols[i]);
    return { cols: cols, rows: rows };
  }
  if (sqlBox) {
    var sqlForm = $("[data-sql-form]", sqlBox), sqlInput = $("#sql-input", sqlBox), sqlOut = $("[data-sql-out]", sqlBox);
    var sqlHistory = [], hIndex = 0, lastQuery = null;
    var sqlRender = function (query) {
      var res = runSQL(query);
      sqlOut.textContent = "";
      var wrap = document.createElement("div");
      wrap.className = "is-new";
      var echo = document.createElement("p");
      echo.className = "sql-echo"; echo.textContent = "lyazzat=# " + query;
      wrap.appendChild(echo);
      if (res.error || res.message) {
        var p = document.createElement("p");
        p.className = res.error ? "sql-err" : "sql-meta";
        p.textContent = res.error || res.message;
        wrap.appendChild(p);
      } else {
        var table = document.createElement("table"), thead = document.createElement("thead"), tr = document.createElement("tr");
        res.cols.forEach(function (c) { var th = document.createElement("th"); th.scope = "col"; th.textContent = c; tr.appendChild(th); });
        thead.appendChild(tr); table.appendChild(thead);
        var tbody = document.createElement("tbody");
        res.rows.forEach(function (r) {
          var row = document.createElement("tr");
          res.cols.forEach(function (c) { var td = document.createElement("td"); td.textContent = String(r[c]); row.appendChild(td); });
          tbody.appendChild(row);
        });
        table.appendChild(tbody); wrap.appendChild(table);
        var meta = document.createElement("p");
        meta.className = "sql-meta"; meta.textContent = fmt("sql.rows", { n: res.rows.length });
        wrap.appendChild(meta);
      }
      sqlOut.appendChild(wrap);
      lastQuery = query;
    };
    var sqlExec = function (query) {
      if (!query.trim()) return;
      sqlRender(query.trim());
      if (sqlHistory[sqlHistory.length - 1] !== query.trim()) sqlHistory.push(query.trim());
      hIndex = sqlHistory.length;
    };
    sqlForm.addEventListener("submit", function (ev) { ev.preventDefault(); sqlExec(sqlInput.value); sqlInput.value = ""; });
    sqlInput.addEventListener("keydown", function (ev) {
      if (ev.key === "ArrowUp" && sqlHistory.length) { ev.preventDefault(); hIndex = Math.max(0, hIndex - 1); sqlInput.value = sqlHistory[hIndex]; }
      if (ev.key === "ArrowDown" && sqlHistory.length) { ev.preventDefault(); hIndex = Math.min(sqlHistory.length, hIndex + 1); sqlInput.value = sqlHistory[hIndex] || ""; }
    });
    $$("[data-query]", sqlBox).forEach(function (b) {
      b.addEventListener("click", function () { sqlExec(b.getAttribute("data-query")); });
    });
    window.Site.sql = runSQL; // exposed for automated tests
    sqlBox.rerender = function () { if (lastQuery) sqlRender(lastQuery); };
  }

  /* ---------- Re-render language-dependent parts after a language switch ---------- */
  document.addEventListener("site:lang", function () {
    splitHeadlines();
    labelBooks();
    labelDramas();
    if (sqlBox && sqlBox.rerender) sqlBox.rerender();
    var pressed = $(".filters button[aria-pressed='true']");
    var status = $("[data-filter-status]");
    if (pressed && status && status.textContent) pressed.click();
  });
})();
