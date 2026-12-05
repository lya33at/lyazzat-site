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
  function toggleTheme() {
    var next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
    root.setAttribute("data-theme", next);
    try { window.localStorage.setItem("site-theme", next); } catch (e) { /* storage blocked */ }
    syncThemeUI();
    toast(T(next === "dark" ? "toast.dark" : "toast.light"));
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

  /* ---------- Re-render language-dependent parts after a language switch ---------- */
  document.addEventListener("site:lang", function () {
    splitHeadlines();
    var pressed = $(".filters button[aria-pressed='true']");
    var status = $("[data-filter-status]");
    if (pressed && status && status.textContent) pressed.click();
  });
})();
