/*
 * main.js — language switching, mobile navigation, scroll effects and the contact form.
 * No external libraries. Works on every page; page-specific parts check that their elements exist.
 */
(function () {
  "use strict";

  var SUPPORTED = ["kk", "ru", "en"];
  var DEFAULT_LANG = "en";
  var STORAGE_KEY = "site-lang";
  var dict = window.I18N || {};

  document.documentElement.classList.remove("no-js"); // also done early by theme.js

  /* ---------- Safe storage (private mode / blocked storage must not break the site) ---------- */
  function readStoredLang() {
    try { return window.localStorage.getItem(STORAGE_KEY); } catch (e) { return null; }
  }
  function storeLang(lang) {
    try { window.localStorage.setItem(STORAGE_KEY, lang); } catch (e) { /* ignore */ }
  }

  /* ---------- Decide the starting language ---------- */
  function initialLang() {
    var fromUrl = new URLSearchParams(window.location.search).get("lang");
    if (SUPPORTED.indexOf(fromUrl) !== -1) return fromUrl;
    var stored = readStoredLang();
    if (SUPPORTED.indexOf(stored) !== -1) return stored;
    var browser = (navigator.language || "").slice(0, 2).toLowerCase();
    if (SUPPORTED.indexOf(browser) !== -1) return browser;
    return DEFAULT_LANG;
  }

  /* ---------- Translation lookup with English fallback ---------- */
  function t(lang, key) {
    if (dict[lang] && Object.prototype.hasOwnProperty.call(dict[lang], key)) return dict[lang][key];
    if (dict.en && Object.prototype.hasOwnProperty.call(dict.en, key)) {
      if (window.console) console.warn("[i18n] missing '" + key + "' for " + lang);
      return dict.en[key];
    }
    return null;
  }

  /* ---------- Keep ?lang= on internal links so shared URLs open in the same language ---------- */
  function updateLinks(lang) {
    var links = document.querySelectorAll("a[data-internal]");
    for (var i = 0; i < links.length; i++) {
      var a = links[i];
      var base = a.getAttribute("data-href") || a.getAttribute("href");
      a.setAttribute("data-href", base);
      var parts = base.split("#");
      a.setAttribute("href", parts[0] + "?lang=" + lang + (parts[1] ? "#" + parts[1] : ""));
    }
  }

  function applyLang(lang) {
    if (SUPPORTED.indexOf(lang) === -1) lang = DEFAULT_LANG;
    var root = document.documentElement;
    root.setAttribute("lang", lang);

    var page = document.body.getAttribute("data-page");
    var title = t(lang, "meta." + page + ".title");
    if (title) document.title = title;
    var desc = t(lang, "meta." + page + ".desc");
    var metaDesc = document.querySelector('meta[name="description"]');
    if (desc && metaDesc) metaDesc.setAttribute("content", desc);

    var nodes = document.querySelectorAll("[data-i18n]");
    for (var i = 0; i < nodes.length; i++) {
      var val = t(lang, nodes[i].getAttribute("data-i18n"));
      if (val !== null) nodes[i].textContent = val;
    }
    // Only trusted, author-written strings from i18n.js are inserted as HTML.
    var htmlNodes = document.querySelectorAll("[data-i18n-html]");
    for (var j = 0; j < htmlNodes.length; j++) {
      var html = t(lang, htmlNodes[j].getAttribute("data-i18n-html"));
      if (html !== null) htmlNodes[j].innerHTML = html;
    }
    // data-i18n-attr="alt:home.photo.alt;aria-label:nav.label"
    var attrNodes = document.querySelectorAll("[data-i18n-attr]");
    for (var k = 0; k < attrNodes.length; k++) {
      var pairs = attrNodes[k].getAttribute("data-i18n-attr").split(";");
      for (var p = 0; p < pairs.length; p++) {
        var bits = pairs[p].split(":");
        var v = t(lang, bits[1]);
        if (v !== null) attrNodes[k].setAttribute(bits[0], v);
      }
    }

    var buttons = document.querySelectorAll(".lang-switch button");
    for (var b = 0; b < buttons.length; b++) {
      buttons[b].setAttribute("aria-pressed", String(buttons[b].getAttribute("data-lang") === lang));
    }

    updateLinks(lang);
    storeLang(lang);

    if (window.history && window.history.replaceState) {
      var url = new URL(window.location.href);
      url.searchParams.set("lang", lang);
      window.history.replaceState(null, "", url.toString());
    }

    // Let features.js re-render language-dependent widgets (headline animation, chart, palette).
    document.dispatchEvent(new CustomEvent("site:lang", { detail: { lang: lang } }));

    // Re-translate visible form errors so they match the new language.
    var errors = document.querySelectorAll(".error[data-error-key]");
    for (var e = 0; e < errors.length; e++) {
      var ek = errors[e].getAttribute("data-error-key");
      errors[e].textContent = ek ? t(lang, ek) : "";
    }
  }

  var currentLang = initialLang();
  // Small public API used by features.js
  window.Site = {
    t: function (key) { return t(currentLang, key); },
    lang: function () { return currentLang; },
    setLang: function (lang) { currentLang = lang; applyLang(lang); }
  };
  applyLang(currentLang);

  document.addEventListener("click", function (ev) {
    var btn = ev.target.closest(".lang-switch button[data-lang]");
    if (!btn) return;
    currentLang = btn.getAttribute("data-lang");
    applyLang(currentLang);
  });

  /* ---------- Mobile menu ---------- */
  var toggle = document.querySelector(".menu-toggle");
  var nav = document.getElementById("site-nav");
  if (toggle && nav) {
    toggle.addEventListener("click", function () {
      var open = toggle.getAttribute("aria-expanded") === "true";
      toggle.setAttribute("aria-expanded", String(!open));
      nav.classList.toggle("is-open", !open);
    });
    var closeMenu = function () {
      nav.classList.remove("is-open");
      toggle.setAttribute("aria-expanded", "false");
    };
    document.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape" && nav.classList.contains("is-open")) {
        closeMenu();
        toggle.focus();
      }
    });
    // Tap/click outside the open menu closes it (AC-07).
    document.addEventListener("click", function (ev) {
      if (nav.classList.contains("is-open") && !nav.contains(ev.target) && !toggle.contains(ev.target)) closeMenu();
    });
  }

  /* ---------- Header border on scroll ---------- */
  var header = document.querySelector(".site-header");
  if (header) {
    var onScroll = function () { header.classList.toggle("is-scrolled", window.scrollY > 8); };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  /* ---------- Contact form: validate, then open the visitor's email app ---------- */
  var form = document.getElementById("contact-form");
  if (form) {
    var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    var TO = "l_nurperzentova@kbtu.kz";
    var MAX_MAILTO = 1900; // some email apps cut longer mailto: links; Cyrillic letters take 6 characters when encoded

    var setError = function (field, key) {
      var input = form.elements[field];
      var err = document.getElementById(field + "-error");
      if (key) {
        input.setAttribute("aria-invalid", "true");
        err.setAttribute("data-error-key", key);
        err.textContent = t(currentLang, key);
      } else {
        input.removeAttribute("aria-invalid");
        err.removeAttribute("data-error-key");
        err.textContent = "";
      }
      return !key;
    };

    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var name = form.elements.name.value.trim();
      var email = form.elements.email.value.trim();
      var msg = form.elements.message.value.trim();
      var status = document.getElementById("form-status");
      status.textContent = "";

      var ok = true;
      ok = setError("name", name ? null : "contact.err.name") && ok;
      ok = setError("email", !email ? "contact.err.email" : (EMAIL_RE.test(email) ? null : "contact.err.emailFormat")) && ok;
      ok = setError("message", msg.length >= 10 ? null : "contact.err.msg") && ok;

      if (!ok) {
        var firstInvalid = form.querySelector('[aria-invalid="true"]');
        if (firstInvalid) firstInvalid.focus();
        return;
      }

      var subject = t(currentLang, "contact.subject") + " — " + name.slice(0, 80);
      var body = msg + "\n\n— " + name + " (" + email + ")";
      var mailto = "mailto:" + TO +
        "?subject=" + encodeURIComponent(subject) +
        "&body=" + encodeURIComponent(body);
      var action = ev.submitter ? ev.submitter.value : "gmail";
      if (action === "gmail") {
        window.open("https://mail.google.com/mail/?view=cm&fs=1&to=" + encodeURIComponent(TO) + "&su=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(body), "_blank", "noopener,noreferrer");
        status.textContent = t(currentLang, "contact.gmailStatus");
        return;
      }
      if (action === "copy") {
        var draft = "To: " + TO + "\nSubject: " + subject + "\n\n" + body;
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(draft).then(function () { status.textContent = t(currentLang, "contact.copiedMessage"); }, function () { status.textContent = t(currentLang, "contact.copyFailed"); });
        } else { status.textContent = t(currentLang, "contact.copyFailed"); }
        return;
      }
      if (mailto.length > MAX_MAILTO) {
        setError("message", "contact.err.long");
        form.elements.message.focus();
        return;
      }
      form.setAttribute("data-mailto", mailto); // kept for automated tests
      status.textContent = t(currentLang, "contact.ok");
      window.location.href = mailto;
    });
  }
})();
