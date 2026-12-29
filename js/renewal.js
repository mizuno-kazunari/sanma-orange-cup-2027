/* 三麻オレンジ杯 — リニューアル版スクリプト
 * - ヘッダーのショートカットナビ（スムーズスクロール）とスマホ用メニュー
 * - 開幕カウントダウン（2027-04-09T00:00:00+09:00）
 * - 大会結果: data/results.json
 * - チーム紹介: data/teams.json ／ 実況・運営: data/staff.json
 * - 大会ルールの予選／決勝タブ
 */
(function () {
  "use strict";

  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function escapeHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  // —— Mobile drawer ——
  var burger = document.querySelector(".hdr__burger");
  var drawer = document.getElementById("drawer");
  var backdrop = document.querySelector("[data-drawer-close]");

  function setDrawer(open) {
    if (!burger || !drawer) return;
    burger.setAttribute("aria-expanded", open ? "true" : "false");
    burger.setAttribute("aria-label", open ? "メニューを閉じる" : "メニューを開く");
    drawer.hidden = !open;
    if (backdrop) backdrop.hidden = !open;
    document.body.classList.toggle("is-menu-open", open);
  }

  if (burger && drawer) {
    burger.addEventListener("click", function () {
      setDrawer(burger.getAttribute("aria-expanded") !== "true");
    });
  }
  if (backdrop) backdrop.addEventListener("click", function () { setDrawer(false); });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") setDrawer(false);
  });
  window.addEventListener("resize", function () {
    if (window.innerWidth >= 1024) setDrawer(false);
  });

  // —— Shortcut nav: smooth scroll to section ——
  document.querySelectorAll('a[data-nav][href^="#"], a[href^="#"]').forEach(function (link) {
    link.addEventListener("click", function (e) {
      var id = (link.getAttribute("href") || "").slice(1);
      var target = id ? document.getElementById(id) : null;
      if (!target) return;
      e.preventDefault();
      setDrawer(false);
      var header = document.getElementById("site-header");
      var offset = (header ? header.offsetHeight : 0) + 12;
      var top = id === "top" ? 0 : target.getBoundingClientRect().top + window.pageYOffset - offset;
      window.scrollTo({ top: Math.max(0, top), behavior: reduceMotion ? "auto" : "smooth" });
      if (window.history && window.history.replaceState) {
        window.history.replaceState(null, "", "#" + id);
      }
    });
  });

  // —— Active nav state ——
  var navLinks = Array.prototype.slice.call(document.querySelectorAll(".hdr__nav a[href^='#']"));
  var sections = navLinks
    .map(function (a) { return document.getElementById(a.getAttribute("href").slice(1)); })
    .filter(Boolean);

  function updateActiveNav() {
    var header = document.getElementById("site-header");
    var y = window.scrollY + (header ? header.offsetHeight : 0) + 40;
    var current = "";
    sections.forEach(function (sec) {
      if (sec.offsetTop <= y) current = sec.id;
    });
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4 && sections.length) {
      current = sections[sections.length - 1].id;
    }
    navLinks.forEach(function (a) {
      a.classList.toggle("is-active", a.getAttribute("href") === "#" + current);
    });
  }
  window.addEventListener("scroll", updateActiveNav, { passive: true });
  window.addEventListener("resize", updateActiveNav);
  updateActiveNav();

  // —— Countdown (開幕) ——
  var EVENT_END_ISO = "2027-04-17T23:59:59+09:00";
  var countdownRoots = Array.prototype.slice.call(document.querySelectorAll("[data-countdown]"));

  if (countdownRoots.length) {
    var pad = function (n) { return String(n).padStart(2, "0"); };

    var showStatus = function (root, text) {
      var grid = root.querySelector("[data-cd-grid]");
      var done = root.querySelector("[data-cd-done]");
      var label = root.querySelector(".cd__label");
      var sub = root.querySelector(".cd__sub");
      if (grid) grid.hidden = true;
      if (label) label.hidden = true;
      if (sub) sub.hidden = true;
      if (done) { done.hidden = false; done.textContent = text; }
      root.classList.add("is-live");
    };

    var tickKickoff = function (root, now) {
      var target = new Date(root.getAttribute("data-target") || "2027-04-09T00:00:00+09:00").getTime();
      var end = new Date(EVENT_END_ISO).getTime();
      if (now >= end) { showStatus(root, "大会終了"); return true; }
      var diff = target - now;
      if (diff <= 0) { showStatus(root, "大会期間中"); return false; }
      var set = function (key, val) {
        var el = root.querySelector('[data-cd="' + key + '"]');
        if (el) el.textContent = pad(val);
      };
      set("days", Math.floor(diff / 86400000));
      set("hours", Math.floor((diff % 86400000) / 3600000));
      set("mins", Math.floor((diff % 3600000) / 60000));
      set("secs", Math.floor((diff % 60000) / 1000));
      return false;
    };

    var tickAll = function () {
      var now = Date.now();
      var allDone = true;
      countdownRoots.forEach(function (root) { if (!tickKickoff(root, now)) allDone = false; });
      return allDone;
    };
    tickAll();
    var timer = setInterval(function () { if (tickAll()) clearInterval(timer); }, 1000);
  }

  // —— Rule tabs ——
  var tabsRoot = document.querySelector("[data-tabs]");
  if (tabsRoot) {
    var tabs = Array.prototype.slice.call(tabsRoot.querySelectorAll('[role="tab"]'));
    var selectTab = function (tab, focus) {
      tabs.forEach(function (t) {
        var on = t === tab;
        t.setAttribute("aria-selected", on ? "true" : "false");
        t.tabIndex = on ? 0 : -1;
        var panel = document.getElementById(t.getAttribute("aria-controls"));
        if (panel) panel.hidden = !on;
      });
      if (focus) tab.focus();
    };
    tabs.forEach(function (tab, i) {
      tab.addEventListener("click", function () { selectTab(tab, false); });
      tab.addEventListener("keydown", function (e) {
        if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
          e.preventDefault();
          var next = e.key === "ArrowRight" ? (i + 1) % tabs.length : (i - 1 + tabs.length) % tabs.length;
          selectTab(tabs[next], true);
        }
      });
    });
    var initial = tabs.filter(function (t) { return t.getAttribute("aria-selected") === "true"; })[0] || tabs[0];
    if (initial) selectTab(initial, false);
  }

  // —— Placeholders ——
  var SILHOUETTE = '<svg viewBox="0 0 64 64" aria-hidden="true" focusable="false"><circle cx="32" cy="23" r="12" fill="currentColor"/><path d="M10 60c1.5-13 11-20 22-20s20.5 7 22 20z" fill="currentColor"/></svg>';
  var TEAM_MARK = '<svg viewBox="0 0 64 64" aria-hidden="true" focusable="false"><circle cx="32" cy="35" r="20" fill="currentColor"/><path d="M32 15c2-6 8-8 13-7-2 5-7 8-13 7z" fill="currentColor"/></svg>';

  function placeholder(kind) {
    return '<span class="ph' + (kind === "team" ? " ph--team" : "") + '">' + (kind === "team" ? TEAM_MARK : SILHOUETTE) + "</span>";
  }

  function imageOrPlaceholder(src, alt, kind) {
    if (!src) return placeholder(kind);
    return '<img src="' + escapeHtml(src) + '" alt="' + escapeHtml(alt || "") + '" data-fallback="' + (kind || "person") + '">';
  }

  // 画像ファイルがないときはシルエット／プレースホルダーに切り替える
  document.addEventListener("error", function (e) {
    var img = e.target;
    if (!img || img.tagName !== "IMG" || !img.hasAttribute("data-fallback")) return;
    var wrap = document.createElement("span");
    wrap.innerHTML = placeholder(img.getAttribute("data-fallback"));
    if (wrap.firstChild && img.parentNode) img.parentNode.replaceChild(wrap.firstChild, img);
  }, true);

  var SNS_LABELS = { x: "X", youtube: "YouTube", live17: "17LIVE" };
  function snsLinks(links) {
    if (!links) return "";
    var items = Object.keys(SNS_LABELS).filter(function (k) { return links[k]; }).map(function (k) {
      return '<a href="' + escapeHtml(links[k]) + '" target="_blank" rel="noopener noreferrer">' + SNS_LABELS[k] + "</a>";
    });
    return items.length ? '<div class="sns">' + items.join("") + "</div>" : "";
  }

  function loadJson(path) {
    return fetch(path, { cache: "no-store" }).then(function (res) {
      if (!res.ok) throw new Error(path + " " + res.status);
      return res.json();
    });
  }

  // —— Teams ——
  function teamIdOf(team, i) {
    var id = team && team.id != null ? String(team.id).trim() : "";
    return id || "team-" + String(i + 1).padStart(2, "0");
  }

  // チーム番号: no があればそれを使い、なければ並び順（1始まり）。2桁表示（0 → 00）
  function teamNoLabel(team, i) {
    var raw = team && team.no != null ? String(team.no).trim() : "";
    var n = raw !== "" && /^\d+$/.test(raw) ? parseInt(raw, 10) : null;
    if (n == null) {
      if (raw !== "") return "TEAM " + raw;
      n = i + 1;
    }
    return "TEAM " + String(n).padStart(2, "0");
  }

  // 英語表記: nameEn を優先し、旧項目 sub があれば代わりに使う
  function teamNameEn(team) {
    var en = team && team.nameEn != null ? String(team.nameEn).trim() : "";
    if (!en && team && team.sub != null) en = String(team.sub).trim();
    return en;
  }

  var CROWN_SVG = '<svg class="leader-mark__crown" viewBox="0 0 24 18" aria-hidden="true" focusable="false">' +
    '<path d="M2.2 14.2 1.2 4.6l5.6 3.9L12 1.8l5.2 6.7 5.6-3.9-1 9.6z" fill="url(#leaderGold)" stroke="#8A5A12" stroke-width="0.7" stroke-linejoin="round"/>' +
    '<rect x="2.2" y="14.6" width="19.6" height="2.4" rx="0.8" fill="url(#leaderGold)" stroke="#8A5A12" stroke-width="0.6"/>' +
    '<circle cx="1.4" cy="3.9" r="1.2" fill="#F6D98A" stroke="#8A5A12" stroke-width="0.5"/>' +
    '<circle cx="12" cy="1.6" r="1.3" fill="#F6D98A" stroke="#8A5A12" stroke-width="0.5"/>' +
    '<circle cx="22.6" cy="3.9" r="1.2" fill="#F6D98A" stroke="#8A5A12" stroke-width="0.5"/>' +
    '<circle cx="12" cy="10.4" r="1.3" fill="#FFF6DC" stroke="#8A5A12" stroke-width="0.5"/>' +
    "</svg>";
  var crownDefsDone = false;
  function ensureCrownDefs() {
    if (crownDefsDone || document.getElementById("leaderGold")) { crownDefsDone = true; return; }
    var d = document.createElement("div");
    d.setAttribute("aria-hidden", "true");
    d.style.cssText = "position:absolute;width:0;height:0;overflow:hidden";
    d.innerHTML = '<svg width="0" height="0"><defs><linearGradient id="leaderGold" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0" stop-color="#FBE7A8"/><stop offset="0.45" stop-color="#E3B54A"/><stop offset="1" stop-color="#B8862B"/>' +
      "</linearGradient></defs></svg>";
    document.body.appendChild(d);
    crownDefsDone = true;
  }

  function isLeader(m) {
    return !!m && (m.leader === true || m.role === "リーダー");
  }

  function roleHtml(m) {
    if (isLeader(m)) {
      ensureCrownDefs();
      return '<span class="leader-mark" title="リーダー"><span class="sr-only">リーダー</span>' + CROWN_SVG + '<span class="leader-mark__text" aria-hidden="true">LEADER</span></span>';
    }
    return m.role ? '<span class="member__role">' + escapeHtml(m.role) + "</span>" : "";
  }

  function nameEnHtml(m) {
    var en = m && m.nameEn != null ? String(m.nameEn).trim() : "";
    return en ? '<span class="member__name-en" lang="en">' + escapeHtml(en) + "</span>" : "";
  }

  function teamCardHtml(team, i, clone) {
    var id = teamIdOf(team, i);
    var badge = teamNoLabel(team, i);
    var nameEn = teamNameEn(team);
    var members = (team.members || []).map(function (m) {
      var leader = isLeader(m);
      return (
        '<li class="member' + (leader ? " member--leader" : "") + '">' +
        '<div class="member__photo">' + imageOrPlaceholder(m.image, clone ? "" : m.name, "person") + "</div>" +
        '<div class="member__info">' +
        roleHtml(m) +
        '<p class="member__name"><span class="member__name-ja">' + escapeHtml(m.name) + "</span>" + nameEnHtml(m) + "</p>" +
        (m.sanmaRank ? '<p class="member__rank"><span class="member__rank-label">三麻最高段位</span>' + escapeHtml(m.sanmaRank) + "</p>" : "") +
        "</div></li>"
      );
    }).join("");
    return (
      '<a class="team-card" href="team.html?id=' + encodeURIComponent(id) + '"' + (clone ? ' tabindex="-1"' : "") + ">" +
      '<span class="team-card__badge">' + escapeHtml(badge) + "</span>" +
      '<div class="team-card__head">' +
      '<div class="team-card__logo">' + imageOrPlaceholder(team.logo, team.name ? team.name + " チームロゴ" : "", "team") + "</div>" +
      '<div class="team-card__titles">' +
      '<h3 class="team-card__name">' + escapeHtml(team.name) + "</h3>" +
      (nameEn ? '<p class="team-card__sub" lang="en">' + escapeHtml(nameEn) + "</p>" : "") +
      "</div></div>" +
      '<ul class="members">' + members + "</ul>" +
      '<span class="team-card__more">チーム詳細を見る</span>' +
      "</a>"
    );
  }

  var teamsData = null;
  var marquee = null;

  function renderTeams(data) {
    var root = document.querySelector("[data-teams]");
    if (!root) return;
    teamsData = data;
    var teams = (data && data.teams) || [];
    if (marquee) { marquee.destroy(); marquee = null; }
    if (!teams.length) {
      root.className = "teams teams--fit";
      root.innerHTML = '<p class="sect-lead">出場チームは順次公開予定です。</p>';
      return;
    }
    layoutTeams();
  }

  function layoutTeams() {
    var root = document.querySelector("[data-teams]");
    var slider = document.querySelector("[data-teams-slider]");
    if (!root || !teamsData) return;
    var teams = teamsData.teams || [];
    if (!teams.length) return;
    var sample = !!teamsData.sample;
    if (marquee) { marquee.destroy(); marquee = null; }
    slider.classList.remove("is-marquee");
    root.className = "teams";
    root.removeAttribute("aria-label");

    var cards = teams.map(function (t, i) { return teamCardHtml(t, i, false); }).join("");
    // まず1列に並べて、表示領域に収まるかを測る
    root.innerHTML = '<div class="teams__group" data-teams-group>' + cards + "</div>";
    var group = root.querySelector("[data-teams-group]");
    var shellWidth = root.clientWidth;
    var fits = teams.length <= 1 || group.getBoundingClientRect().width <= shellWidth + 1;
    if (fits) {
      root.classList.add("teams--fit");
      root.innerHTML = cards;
      return;
    }
    if (reduceMotion) {
      // 自動では流さず、手動の横スクロール
      root.classList.add("teams--manual");
      root.innerHTML = cards;
      root.setAttribute("tabindex", "0");
      root.setAttribute("aria-label", "チーム紹介（横にスクロールできます）");
      return;
    }
    root.removeAttribute("tabindex");
    slider.classList.add("is-marquee");
    // 画面幅を埋められるよう、足りなければ1セット内で繰り返す
    var setHtml = cards;
    var guard = 0;
    while (group.getBoundingClientRect().width < window.innerWidth + 40 && guard < 20) {
      group.insertAdjacentHTML("beforeend", teams.map(function (t, i) { return teamCardHtml(t, i, true); }).join(""));
      guard++;
    }
    var clone = group.cloneNode(true);
    clone.setAttribute("aria-hidden", "true");
    clone.removeAttribute("data-teams-group");
    clone.querySelectorAll("a").forEach(function (a) { a.setAttribute("tabindex", "-1"); });
    root.appendChild(clone);
    marquee = startMarquee(root, group);
  }

  function startMarquee(root, group) {
    var SPEED = 28; // px/秒
    var pos = 0;
    var last = 0;
    var raf = 0;
    var hover = false;
    var touching = false;
    var dragging = false;
    var focused = false;
    var resumeTimer = 0;
    var holdUntil = 0;
    var destroyed = false;
    var dragStartX = 0;
    var dragStartScroll = 0;
    var moved = false;
    var mouseDown = false;

    function loopWidth() {
      var gap = parseFloat(getComputedStyle(root).columnGap || getComputedStyle(root).gap) || 16;
      return group.getBoundingClientRect().width + gap;
    }
    function normalize() {
      var w = loopWidth();
      if (w <= 0) return;
      if (root.scrollLeft >= w) root.scrollLeft -= w * Math.floor(root.scrollLeft / w);
      pos = root.scrollLeft;
    }
    function paused() {
      return hover || touching || dragging || focused || Date.now() < holdUntil || document.hidden;
    }
    function frame(ts) {
      if (destroyed) return;
      if (!last) last = ts;
      var dt = Math.min(0.1, (ts - last) / 1000);
      last = ts;
      if (paused()) {
        pos = root.scrollLeft;
      } else {
        pos += SPEED * dt;
        var w = loopWidth();
        if (w > 0 && pos >= w) pos -= w;
        root.scrollLeft = pos;
      }
      raf = window.requestAnimationFrame(frame);
    }
    function hold(ms) { holdUntil = Date.now() + ms; }

    function onEnter(e) { if (e.pointerType === "mouse") hover = true; }
    function onLeave(e) { if (e.pointerType === "mouse") hover = false; }
    function onDown(e) {
      moved = false;
      if (e.pointerType === "mouse") {
        if (e.button !== 0) return;
        mouseDown = true;
        dragStartX = e.clientX;
        dragStartScroll = root.scrollLeft;
      } else {
        touching = true;
      }
    }
    function onMove(e) {
      if (!mouseDown) return;
      var dx = e.clientX - dragStartX;
      if (!dragging && Math.abs(dx) > 6) {
        dragging = true;
        root.classList.add("is-dragging");
      }
      if (dragging) {
        moved = true;
        root.scrollLeft = dragStartScroll - dx;
        normalize();
      }
    }
    function onUp(e) {
      if (e.pointerType === "mouse") {
        mouseDown = false;
        if (dragging) {
          dragging = false;
          root.classList.remove("is-dragging");
          window.setTimeout(function () { moved = false; }, 0);
        }
      } else {
        touching = false;
        hold(1200);
      }
    }
    function onClick(e) {
      if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; }
    }
    function onScroll() {
      var w = loopWidth();
      if (w > 0 && root.scrollLeft >= w) root.scrollLeft -= w;
    }
    function onFocusIn() { focused = true; }
    function onFocusOut(e) { if (!root.contains(e.relatedTarget)) focused = false; }
    function onWheel() { hold(1500); }

    root.addEventListener("pointerenter", onEnter);
    root.addEventListener("pointerleave", onLeave);
    root.addEventListener("pointerdown", onDown);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    root.addEventListener("click", onClick, true);
    root.addEventListener("scroll", onScroll, { passive: true });
    root.addEventListener("focusin", onFocusIn);
    root.addEventListener("focusout", onFocusOut);
    root.addEventListener("wheel", onWheel, { passive: true });
    root.addEventListener("dragstart", function (e) { e.preventDefault(); });

    raf = window.requestAnimationFrame(frame);
    return {
      destroy: function () {
        destroyed = true;
        window.cancelAnimationFrame(raf);
        window.clearTimeout(resumeTimer);
        root.removeEventListener("pointerenter", onEnter);
        root.removeEventListener("pointerleave", onLeave);
        root.removeEventListener("pointerdown", onDown);
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerup", onUp);
        window.removeEventListener("pointercancel", onUp);
        root.removeEventListener("click", onClick, true);
        root.removeEventListener("scroll", onScroll);
        root.removeEventListener("focusin", onFocusIn);
        root.removeEventListener("focusout", onFocusOut);
        root.removeEventListener("wheel", onWheel);
        root.classList.remove("is-dragging");
      }
    };
  }

  if (document.querySelector("[data-teams]")) {
    loadJson("data/teams.json").then(renderTeams).catch(function () {
      var root = document.querySelector("[data-teams]");
      if (root) { root.className = "teams teams--fit"; root.innerHTML = '<p class="sect-lead">出場チームは順次公開予定です。</p>'; }
    });
    var relayoutTimer = 0;
    var lastWidth = window.innerWidth;
    window.addEventListener("resize", function () {
      if (window.innerWidth === lastWidth) return;
      lastWidth = window.innerWidth;
      window.clearTimeout(relayoutTimer);
      relayoutTimer = window.setTimeout(layoutTeams, 150);
    });
    if (window.matchMedia) {
      var mq = window.matchMedia("(prefers-reduced-motion: reduce)");
      var onMq = function (e) { reduceMotion = e.matches; layoutTeams(); };
      if (mq.addEventListener) mq.addEventListener("change", onMq);
    }
  }

  // —— Staff ——
  function renderStaff(data) {
    var root = document.querySelector("[data-staff]");
    if (!root) return;
    var list = (data && data.staff) || [];
    root.innerHTML = list.map(function (p) {
      var soon = !!p.comingSoon;
      return (
        '<article class="staff-card' + (soon ? " staff-card--soon" : "") + '">' +
        '<div class="staff-card__photo">' + (soon ? placeholder("person") : imageOrPlaceholder(p.image, p.name, "person")) + "</div>" +
        '<div class="staff-card__body">' +
        (p.role ? '<p class="staff-card__role">' + escapeHtml(p.role) + "</p>" : "") +
        '<h3 class="staff-card__name">' + escapeHtml(p.name) + "</h3>" +
        (p.profile ? '<p class="staff-card__profile">' + escapeHtml(p.profile) + "</p>" : "") +
        snsLinks(p.links) +
        "</div></article>"
      );
    }).join("");
  }

  if (document.querySelector("[data-staff]")) {
    loadJson("data/staff.json").then(renderStaff).catch(function () {});
  }

  // —— Results: data/results.json ——
  function formatScore(score) {
    if (score == null || score === "") return "—";
    var n = Number(score);
    if (Number.isNaN(n)) return escapeHtml(score);
    var sign = n > 0 ? "+" : "";
    return sign + n.toLocaleString("ja-JP");
  }

  function showEmpty(container) {
    if (!container) return;
    var empty = container.querySelector("[data-empty-state]");
    var filled = container.querySelector("[data-filled-state]");
    if (empty) empty.hidden = false;
    if (filled) filled.hidden = true;
  }

  function showFilled(container) {
    if (!container) return;
    var empty = container.querySelector("[data-empty-state]");
    var filled = container.querySelector("[data-filled-state]");
    if (empty) empty.hidden = true;
    if (filled) filled.hidden = false;
  }

  function teamLabel(name, id) {
    var img = id ? '<img class="team-logo" src="images/teams/team-' + escapeHtml(id) + '.png" alt="" width="32" height="32" data-fallback="team">' : "";
    return '<span class="team-label">' + img + "<span>" + escapeHtml(name) + "</span></span>";
  }

  function renderTeamRanking(data) {
    var container = document.querySelector('[data-results="teamRanking"]');
    if (!container) return;
    var rows = (data && data.teamRanking) || [];
    var ready = data && data.updatedAt && rows.length && rows.some(function (r) { return r.score != null; });
    if (!ready) { showEmpty(container); return; }
    var tbody = container.querySelector('[data-results-body="teamRanking"]');
    if (!tbody) return;
    tbody.innerHTML = rows.slice().sort(function (a, b) { return (a.rank || 99) - (b.rank || 99); }).map(function (row) {
      var rankClass = "rank" + (row.rank === 1 ? " rank--1" : "");
      return (
        "<tr>" +
        '<td class="' + rankClass + '">' + escapeHtml(row.rank) + "</td>" +
        '<td class="name-cell">' + teamLabel(row.name, row.teamId) + "</td>" +
        '<td class="score">' + formatScore(row.score) + "</td>" +
        '<td class="games">' + escapeHtml(row.games != null ? row.games : "—") + "</td>" +
        "</tr>"
      );
    }).join("");
    showFilled(container);
  }

  function renderPlayerScores(data) {
    var container = document.querySelector('[data-results="playerScores"]');
    if (!container) return;
    var rows = (data && data.playerScores) || [];
    var ready = data && data.updatedAt && rows.length && rows.some(function (r) { return r.name; });
    if (!ready) { showEmpty(container); return; }
    var tbody = container.querySelector('[data-results-body="playerScores"]');
    if (!tbody) return;
    tbody.innerHTML = rows.slice().sort(function (a, b) { return (a.rank || 99) - (b.rank || 99); }).map(function (row) {
      var rankClass = "rank" + (row.rank === 1 ? " rank--1" : "");
      return (
        "<tr>" +
        '<td class="' + rankClass + '">' + escapeHtml(row.rank) + "</td>" +
        '<td class="name-cell">' + escapeHtml(row.name) + "</td>" +
        '<td class="team-cell">' + teamLabel(row.team, row.teamId) + "</td>" +
        '<td class="score">' + formatScore(row.score) + "</td>" +
        '<td class="games">' + escapeHtml(row.games != null ? row.games : "—") + "</td>" +
        "</tr>"
      );
    }).join("");
    showFilled(container);
  }

  function renderTopScores(data) {
    var container = document.querySelector('[data-results="topScores"]');
    if (!container) return;
    var rows = (data && data.topScores) || [];
    var ready = data && data.updatedAt && rows.length && rows.some(function (r) { return r.name; });
    if (!ready) { showEmpty(container); return; }
    var list = container.querySelector('[data-results-body="topScores"]');
    if (!list) return;
    list.innerHTML = rows.slice().sort(function (a, b) { return (a.rank || 99) - (b.rank || 99); }).slice(0, 3).map(function (row) {
      var metaParts = [];
      if (row.date) metaParts.push(escapeHtml(row.date));
      if (row.note) metaParts.push(escapeHtml(row.note));
      var meta = metaParts.length ? '<p class="top-score-card__meta">' + metaParts.join(" ／ ") + "</p>" : "";
      return (
        '<li class="top-score-card top-score-card--' + escapeHtml(row.rank) + '">' +
        '<span class="top-score-card__rank">TOP ' + escapeHtml(row.rank) + "</span>" +
        '<p class="top-score-card__score">' + formatScore(row.score) + "</p>" +
        '<p class="top-score-card__name">' + escapeHtml(row.name) + "</p>" +
        '<p class="top-score-card__team">' + teamLabel(row.team, row.teamId) + "</p>" +
        meta +
        "</li>"
      );
    }).join("");
    showFilled(container);
  }

  function applyResults(data) {
    var on = !!(data && data.sample);
    document.querySelectorAll("[data-sample-banner]").forEach(function (el) { el.hidden = !on; });
    if (!data || data.updatedAt == null) {
      showEmpty(document.querySelector('[data-results="teamRanking"]'));
      showEmpty(document.querySelector('[data-results="playerScores"]'));
      showEmpty(document.querySelector('[data-results="topScores"]'));
      return;
    }
    renderTeamRanking(data);
    renderPlayerScores(data);
    renderTopScores(data);
  }

  loadJson("data/results.json").then(applyResults).catch(function () {
    showEmpty(document.querySelector('[data-results="teamRanking"]'));
    showEmpty(document.querySelector('[data-results="playerScores"]'));
    showEmpty(document.querySelector('[data-results="topScores"]'));
  });
})();
