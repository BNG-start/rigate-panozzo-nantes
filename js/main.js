/* Rigate Panozzo — en-tête, menu, statut d'ouverture, composeur de panozzo */
(function () {
  "use strict";
  document.documentElement.classList.add("js");

  var IG = "rigate.panozzo";
  var BASE = 10.9;
  var header = document.querySelector(".header");
  var burger = document.querySelector(".burger");
  var nav = document.getElementById("nav");
  var fab = document.querySelector(".fab");
  var compose = document.getElementById("compose");

  function onScroll() {
    var y = window.scrollY;
    header.classList.toggle("is-scrolled", y > 30);
    var r = compose.getBoundingClientRect();
    var inCompose = r.top < window.innerHeight * 0.8 && r.bottom > 0;
    fab.classList.toggle("is-visible", y > window.innerHeight * 0.7 && !inCompose);
  }
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  function setMenu(open) {
    header.classList.toggle("is-open", open);
    burger.setAttribute("aria-expanded", String(open));
    burger.setAttribute("aria-label", open ? "Fermer le menu" : "Ouvrir le menu");
    document.body.style.overflow = open ? "hidden" : "";
  }
  burger.addEventListener("click", function () { setMenu(!header.classList.contains("is-open")); });
  nav.addEventListener("click", function (e) { if (e.target.closest("a")) setMenu(false); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") setMenu(false); });

  /* Horaires (heure de Nantes). Créneaux en heures décimales ; > 24 = après minuit, rattaché à la veille. */
  var HOURS = {
    0: [[18, 24]],
    1: [[11.5, 14.5], [18, 24]],
    2: [[11.5, 14.5], [18, 24]],
    3: [[11.5, 14.5], [18, 24]],
    4: [[11.5, 14.5], [18, 25]],
    5: [[18, 25]],
    6: [[11.5, 25]]
  };
  function fmt(h) {
    var hh = Math.floor(h) % 24, m = Math.round((h % 1) * 60);
    return hh + "h" + (m ? String(m).padStart(2, "0") : "");
  }
  function now() {
    var parts = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Paris", weekday: "short", hour: "2-digit", minute: "2-digit", hour12: false }).formatToParts(new Date());
    var get = function (t) { return parts.find(function (p) { return p.type === t; }).value; };
    var days = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
    return { day: days[get("weekday")], h: Number(get("hour")) % 24 + Number(get("minute")) / 60 };
  }
  function updateStatus() {
    var n = now(), text = "", open = false;
    var prev = HOURS[(n.day + 6) % 7];
    prev.forEach(function (s) { if (s[1] > 24 && n.h < s[1] - 24) { open = true; text = "Ouvert · jusqu’à " + fmt(s[1]); } });
    if (!open) {
      var today = HOURS[n.day];
      for (var i = 0; i < today.length; i++) {
        if (n.h >= today[i][0] && n.h < today[i][1]) { open = true; text = "Ouvert · jusqu’à " + fmt(today[i][1]); break; }
        if (n.h < today[i][0]) { text = "Fermé · ouvre à " + fmt(today[i][0]); break; }
      }
      if (!text) text = "Fermé · ouvre demain à " + fmt(HOURS[(n.day + 1) % 7][0][0]);
    }
    document.querySelectorAll("[data-status-text]").forEach(function (el) { el.textContent = text; });
    document.querySelectorAll("[data-status]").forEach(function (el) { el.classList.toggle("is-open", open); });
    document.querySelectorAll(".hours tr[data-day]").forEach(function (tr) {
      tr.classList.toggle("is-today", Number(tr.getAttribute("data-day")) === n.day);
    });
  }
  updateStatus();
  setInterval(updateStatus, 60000);

  /* Composeur */
  var form = document.getElementById("builder");
  var recap = document.getElementById("recap");
  var priceEl = document.getElementById("price");
  var hint = document.getElementById("hint");
  var ok = document.getElementById("ok");
  var euro = function (v) { return v.toFixed(2).replace(".", ",") + " €"; };

  function values(name) {
    return Array.prototype.slice.call(form.querySelectorAll('input[name="' + name + '"]:checked'));
  }
  function update() {
    form.querySelectorAll("fieldset[data-max]").forEach(function (fs) {
      var max = Number(fs.getAttribute("data-max"));
      var boxes = fs.querySelectorAll('input[type="checkbox"]');
      if (!boxes.length) return;
      var n = fs.querySelectorAll('input[type="checkbox"]:checked').length;
      boxes.forEach(function (b) { b.disabled = !b.checked && n >= max; });
    });
    var sauce = values("sauce")[0], fromage = values("fromage")[0];
    var garn = values("garniture"), charc = values("charcuterie");
    var balsa = values("balsamique")[0];
    var extra = charc.reduce(function (s, c) { return s + Number(c.getAttribute("data-extra") || 0); }, 0);
    var total = BASE + extra;
    var parts = [sauce.value, fromage.value].concat(garn.map(function (g) { return g.value; }), charc.map(function (c) { return c.value; }));
    if (balsa.value === "oui") parts.push("touche de balsamique");
    recap.textContent = parts.join(" · ");
    priceEl.textContent = euro(total);
    var left = [];
    if (garn.length < 4) left.push((4 - garn.length) + " garniture" + (4 - garn.length > 1 ? "s" : "") + " possible" + (4 - garn.length > 1 ? "s" : ""));
    if (charc.length < 2) left.push((2 - charc.length) + " charcuterie" + (2 - charc.length > 1 ? "s" : "") + " possible" + (2 - charc.length > 1 ? "s" : ""));
    hint.textContent = left.length ? "Encore " + left.join(" et ") + "." : "Ton panozzo est au complet.";
    return { text: parts.join(", "), total: total };
  }
  form.addEventListener("change", function () { ok.hidden = true; update(); });
  update();

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var p = update();
    var msg = "Salut Rigate ! Je veux un panozzo composé : " + p.text + " (" + euro(p.total) + ").";
    var open = function () { window.open("https://ig.me/m/" + IG, "_blank", "noopener"); ok.hidden = false; };
    if (navigator.clipboard) navigator.clipboard.writeText(msg).then(open, open); else open();
  });

  /* Apparitions */
  var items = document.querySelectorAll(".reveal");
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) {
    items.forEach(function (el) { el.classList.add("is-in"); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) { entry.target.classList.add("is-in"); io.unobserve(entry.target); }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
    items.forEach(function (el) {
      var i = Array.prototype.indexOf.call(el.parentElement.children, el);
      el.style.transitionDelay = Math.min(i, 4) * 90 + "ms";
      io.observe(el);
    });
  }
  document.querySelectorAll("[data-year]").forEach(function (el) { el.textContent = new Date().getFullYear(); });
})();
