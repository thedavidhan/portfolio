/* ============================================================
   PROJECT.JS — renders project.html?p=<code> from content.js.
   One template, every article. Edit words in content.js only.
   ============================================================ */

(function () {
  "use strict";
  var C = window.CONTENT;

  /* ---------- theme (same behavior as the main page) ---------- */
  function applyTheme(t) {
    document.documentElement.setAttribute("data-theme", t);
    var btn = document.getElementById("theme-toggle");
    if (btn) btn.textContent = t === "dark" ? "LIGHT" : "DARK";
    try { localStorage.setItem("dh-theme", t); } catch (e) {}
  }
  var saved = null;
  try { saved = localStorage.getItem("dh-theme"); } catch (e) {}
  applyTheme(saved || (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"));
  document.getElementById("theme-toggle").addEventListener("click", function () {
    applyTheme(document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark");
  });

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  }

  /* ---------- find the project ---------- */
  var slug = (new URLSearchParams(location.search).get("p") || "").toLowerCase();
  var article = (C.articles || {})[slug];
  var brand = null;
  C.brands.forEach(function (b) { if (b.code.toLowerCase() === slug) brand = b; });

  if (!article || !brand) {
    document.getElementById("a-marker").textContent = "// 404";
    document.getElementById("a-title").textContent = "No such project";
    var back = el("p", "body-copy");
    var a = el("a", null, "Back to the site");
    a.href = "index.html";
    back.appendChild(a);
    document.getElementById("a-body").appendChild(back);
    return;
  }

  document.title = "David Han · " + article.title;

  /* ---------- header ---------- */
  // Project codes (HV-22, …) are internal slugs now — the marker shows just the name.
  document.getElementById("a-marker").textContent = "// " + brand.name.toUpperCase();
  document.getElementById("a-title").textContent = article.title;

  var meta = document.getElementById("a-meta");
  [brand.years, brand.role, brand.status, brand.cred].forEach(function (t) {
    if (t) meta.appendChild(el("span", null, t));
  });

  /* ---------- YouTube embed (e.g. the vending origin video) ---------- */
  if (article.youtubeId) {
    var vidWrap = el("div", "video-frame");
    var f2 = document.createElement("iframe");
    f2.src = "https://www.youtube-nocookie.com/embed/" + article.youtubeId;
    f2.title = article.title;
    f2.loading = "lazy";
    f2.allow = "accelerometer; encrypted-media; gyroscope; picture-in-picture; web-share";
    f2.allowFullscreen = true;
    vidWrap.appendChild(f2);
    var heroSlot = document.getElementById("a-hero");
    heroSlot.appendChild(vidWrap);
    if (article.videoLine) heroSlot.appendChild(el("p", "video-caption mono", article.videoLine));
  } else if (brand.img) {
    /* ---------- hero image (the card photo, big) ---------- */
    var hero = document.getElementById("a-hero");
    var img = el("img");
    img.src = brand.img;
    img.alt = brand.name;
    img.onerror = function () { hero.remove(); };
    hero.appendChild(img);
  }

  /* ---------- brand logo beside the title ---------- */
  if (article.logo) {
    var h1El = document.getElementById("a-title");
    var row = el("div", "a-title-row");
    var lg = el("img", "article-logo");
    lg.src = article.logo;
    lg.alt = brand.name + " logo";
    lg.onerror = function () { lg.remove(); };
    h1El.parentNode.insertBefore(row, h1El);
    row.appendChild(lg);
    row.appendChild(h1El);
  }

  /* ---------- faint watermark behind the page ---------- */
  if (article.watermark) {
    var wm = el("img", "article-watermark");
    wm.src = article.watermark;
    wm.alt = "";
    wm.setAttribute("aria-hidden", "true");
    wm.onerror = function () { wm.remove(); };
    document.body.appendChild(wm);
  }

  /* ---------- metrics strip ---------- */
  function metricStrip() {
    var ms = el("div", "metric-strip mono");
    article.metrics.forEach(function (t) { ms.appendChild(el("span", null, t)); });
    document.getElementById("a-body").appendChild(ms);
  }
  // case studies show metrics after the at-a-glance grid instead
  if (article.metrics && !article.glance) metricStrip();

  /* ---------- body ---------- */
  // Paragraphs that start with "// " render as mono section kickers —
  // same motif as the site markers. Everything else is a normal paragraph.
  var body = document.getElementById("a-body");
  article.body.forEach(function (p, i) {
    if (typeof p === "string" && p.slice(0, 3) === "// ") {
      body.appendChild(el("p", "marker mono article-kicker", p));
      return;
    }
    body.appendChild(el("p", (i === 0 && article.sections) ? "cs-lead" : null, p));
  });

  /* ---------- case study: at-a-glance grid ---------- */
  if (article.glance) {
    var gl = el("dl", "glance");
    article.glance.forEach(function (row) {
      var d = el("div");
      d.appendChild(el("dt", "mono", row[0]));
      d.appendChild(el("dd", null, row[1]));
      gl.appendChild(d);
    });
    body.appendChild(gl);
    if (article.metrics) metricStrip();
  }

  /* ---------- case study: numbered sections ---------- */
  (article.sections || []).forEach(function (sec, i) {
    var s = el("section", "cs-section");
    s.appendChild(el("p", "marker mono", "// " + String(i + 1).padStart(2, "0") + " · " + sec.label));
    s.appendChild(el("h2", null, sec.title));
    (sec.body || []).forEach(function (p) { s.appendChild(el("p", null, p)); });
    if (sec.bullets) {
      var ul = el("ul", "cs-bullets");
      sec.bullets.forEach(function (bl) {
        var li = el("li");
        li.appendChild(el("strong", null, bl[0]));
        li.appendChild(document.createTextNode(" " + bl[1]));
        ul.appendChild(li);
      });
      s.appendChild(ul);
    }
    if (sec.demo && article.demo) s.appendChild(cardSort(article.demo));
    body.appendChild(s);
  });

  /* ---------- playable mini card sort ---------- */
  function cardSort(d) {
    var wrap = el("div", "cs-demo");
    var head = el("div", "cs-demo-head mono");
    var count = el("span", null, "");
    head.appendChild(el("span", null, d.label));
    head.appendChild(count);
    wrap.appendChild(head);
    var stage = el("div", "cs-stage");
    wrap.appendChild(stage);
    var ctr = el("div", "cs-controls mono");
    var no = el("button", "cs-btn", "← NOT ME");
    var yes = el("button", "cs-btn cs-yes", "THAT'S ME →");
    no.type = yes.type = "button";
    ctr.appendChild(no); ctr.appendChild(yes);
    wrap.appendChild(ctr);
    wrap.appendChild(el("p", "cs-hint mono", "Drag the card, tap the buttons, or use ← → keys."));

    var i = 0, picked = [], busy = false, t0 = null, card = null;

    function render() {
      stage.replaceChildren();
      stage.style.height = "";
      count.textContent = Math.min(i + 1, d.cards.length) + " / " + d.cards.length;
      if (i >= d.cards.length) return finish();
      // the next card peeks out underneath
      if (d.cards[i + 1]) stage.appendChild(makeCard(d.cards[i + 1], true));
      card = makeCard(d.cards[i], false);
      stage.appendChild(card);
      drag(card);
    }
    function makeCard(c, under) {
      var n = el("div", "cs-card" + (under ? " under" : ""));
      n.appendChild(el("p", "mono cs-type", c[0]));
      n.appendChild(el("p", "cs-q", c[1]));
      return n;
    }
    function decide(isYes) {
      if (busy || i >= d.cards.length) return;
      if (t0 === null) t0 = Date.now();
      busy = true;
      if (isYes) picked.push(d.cards[i][0]);
      card.style.transition = "transform .28s ease, opacity .28s ease";
      card.style.transform = "translateX(" + (isYes ? 140 : -140) + "%) rotate(" + (isYes ? 14 : -14) + "deg)";
      card.style.opacity = "0";
      setTimeout(function () { i++; busy = false; render(); }, 280);
    }
    function drag(n) {
      var x0 = null, dx = 0;
      n.addEventListener("pointerdown", function (e) { x0 = e.clientX; dx = 0; n.setPointerCapture(e.pointerId); n.style.transition = "none"; });
      n.addEventListener("pointermove", function (e) {
        if (x0 === null) return;
        dx = e.clientX - x0;
        n.style.transform = "translateX(" + dx + "px) rotate(" + dx / 20 + "deg)";
        n.classList.toggle("lean-yes", dx > 40);
        n.classList.toggle("lean-no", dx < -40);
      });
      function up() {
        if (x0 === null) return;
        x0 = null;
        if (Math.abs(dx) > 90) decide(dx > 0);
        else { n.style.transition = "transform .2s ease"; n.style.transform = ""; n.classList.remove("lean-yes", "lean-no"); }
      }
      n.addEventListener("pointerup", up);
      n.addEventListener("pointercancel", up);
    }
    function finish() {
      ctr.hidden = true;
      count.textContent = "DONE";
      var secs = t0 ? Math.max(1, Math.round((Date.now() - t0) / 1000)) : 0;
      var r = el("div", "cs-result");
      r.appendChild(el("p", "cs-big", picked.length + " activities in " + secs + " seconds."));
      if (picked.length) r.appendChild(el("p", "mono cs-picked", picked.join(" · ")));
      r.appendChild(el("p", null, d.outro));
      var again = el("button", "cs-btn", "RUN IT AGAIN");
      again.type = "button";
      again.addEventListener("click", function () { i = 0; picked = []; t0 = null; ctr.hidden = false; render(); });
      r.appendChild(again);
      stage.style.height = "auto";
      stage.appendChild(r);
    }
    no.addEventListener("click", function () { decide(false); });
    yes.addEventListener("click", function () { decide(true); });
    wrap.tabIndex = 0;
    wrap.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight") { e.preventDefault(); decide(true); }
      if (e.key === "ArrowLeft") { e.preventDefault(); decide(false); }
    });
    render();
    return wrap;
  }

  /* ---------- optional links / actions ---------- */
  var linkRow = document.getElementById("a-link");
  var actions = [];
  if (article.link) actions.push(article.link);
  if (article.actions) actions = actions.concat(article.actions);
  actions.forEach(function (ac) {
    var la = el("a", null, ac.label);
    la.href = ac.url;
    if (/^https?:/i.test(ac.url)) { la.target = "_blank"; la.rel = "noopener"; }
    linkRow.appendChild(la);
  });

  /* ---------- gallery (images + playable videos) ---------- */
  var files = [];
  var keys = [];
  if (article.galleryKey) keys.push(article.galleryKey);
  if (article.galleryKeys) keys = keys.concat(article.galleryKeys);
  keys.forEach(function (key) {
    var listed = window.MANIFEST ? window.MANIFEST[key] : null;
    if (Array.isArray(listed)) {
      files = files.concat(listed);
    } else if (listed && typeof listed === "object") {
      Object.keys(listed).forEach(function (k) {
        if (Array.isArray(listed[k])) files = files.concat(listed[k]);
      });
    }
  });
  if (article.images) files = files.concat(article.images);
  // de-dupe + don't repeat the hero image
  var seen = {};
  files = files.filter(function (f) {
    if (seen[f] || f === brand.img || f === article.logo || f === article.watermark) return false;
    seen[f] = 1;
    return true;
  });

  var gal = document.getElementById("a-gallery");
  files.forEach(function (f) {
    if (/\.(mp4|webm)$/i.test(f)) {
      var vw = el("div", "g-item g-video");
      var v = document.createElement("video");
      v.src = f;
      v.controls = true;
      v.preload = "metadata";
      v.playsInline = true;
      v.setAttribute("playsinline", "");
      vw.appendChild(v);
      gal.appendChild(vw);
      return;
    }
    var w = el("button", "g-item");
    w.type = "button";
    var img = el("img");
    img.loading = "lazy";
    img.src = f;
    img.alt = article.title;
    img.onerror = function () { w.remove(); };
    w.appendChild(img);
    w.addEventListener("click", function () { openLightbox(f); });
    gal.appendChild(w);
  });

  /* ---------- lightbox ---------- */
  var lightbox = document.getElementById("lightbox");
  var lightboxBody = document.getElementById("lightbox-body");
  var lightboxClose = document.getElementById("lightbox-close");
  function openLightbox(src) {
    var img = el("img");
    img.src = src;
    lightboxBody.replaceChildren(img);
    lightbox.hidden = false;
    document.body.style.overflow = "hidden";
    lightboxClose.focus();
  }
  function closeLightbox() {
    lightbox.hidden = true;
    lightboxBody.replaceChildren();
    document.body.style.overflow = "";
  }
  lightboxClose.addEventListener("click", closeLightbox);
  lightbox.addEventListener("click", function (e) { if (e.target === lightbox) closeLightbox(); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !lightbox.hidden) closeLightbox(); });
})();
