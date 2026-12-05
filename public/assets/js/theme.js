/*
 * theme.js — runs in <head> before the page is painted, so there is no "flash" of the wrong theme.
 * 1. Marks that JavaScript works (html.js instead of html.no-js).
 * 2. Applies the saved theme, or the system preference (prefers-color-scheme).
 */
(function () {
  "use strict";
  var root = document.documentElement;
  root.classList.remove("no-js");
  root.classList.add("js");
  var saved = null;
  try { saved = window.localStorage.getItem("site-theme"); } catch (e) { /* storage blocked */ }
  var prefersDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
  root.setAttribute("data-theme", saved === "dark" || saved === "light" ? saved : (prefersDark ? "dark" : "light"));
})();
