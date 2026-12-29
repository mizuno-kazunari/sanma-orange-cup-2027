/* 三麻オレンジ杯 — チーム詳細ページ（team.html?id=<チームid>）
 * - data/teams.json から該当チームを表示（チーム番号・チーム名・英語表記・ロゴ・紹介文・メンバー）
 * - data/results.json に成績があれば表示、なければ「開幕後に更新」
 */
(function () {
  "use strict";

  var root = document.querySelector("[data-team-detail]");
  if (!root) return;

  function escapeHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function nl2br(str) {
    return escapeHtml(str).replace(/\r?\n/g, "<br>");
  }

  var SILHOUETTE = '<svg viewBox="0 0 64 64" aria-hidden="true" focusable="false"><circle cx="32" cy="23" r="12" fill="currentColor"/><path d="M10 60c1.5-13 11-20 22-20s20.5 7 22 20z" fill="currentColor"/></svg>';
  var TEAM_MARK = '<svg viewBox="0 0 64 64" aria-hidden="true" focusable="false"><circle cx="32" cy="35" r="20" fill="currentColor"/><path d="M32 15c2-6 8-8 13-7-2 5-7 8-13 7z" fill="currentColor"/></svg>';

  function placeholder(kind) {
    return '<span class="ph' + (kind === "team" ? " ph--team" : "") + '">' + (kind === "team" ? TEAM_MARK : SILHOUETTE) + "</span>";
  }

  function imageOrPlaceholder(src, alt, kind) {
    if (!src) return placeholder(kind);
    return '<img src="' + escapeHtml(src) + '" alt="' + escapeHtml(alt || "") + '" data-fallback="' + (kind || "person") + '">';
  }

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

  function teamIdOf(team, i) {
    var id = team && team.id != null ? String(team.id).trim() : "";
    return id || "team-" + String(i + 1).padStart(2, "0");
  }

  function teamNoLabel(team, i) {
    var raw = team && team.no != null ? String(team.no).trim() : "";
    var n = raw !== "" && /^\d+$/.test(raw) ? parseInt(raw, 10) : null;
    if (n == null) {
      if (raw !== "") return "TEAM " + raw;
      n = i + 1;
    }
    return "TEAM " + String(n).padStart(2, "0");
  }

  function teamNameEn(team) {
    var en = team && team.nameEn != null ? String(team.nameEn).trim() : "";
    if (!en && team && team.sub != null) en = String(team.sub).trim();
    return en;
  }

  var CROWN_SVG = '<svg class="leader-mark__crown" viewBox="0 0 24 18" aria-hidden="true" focusable="false">' +
    '<defs><linearGradient id="leaderGold" x1="0" y1="0" x2="0" y2="1">' +
    '<stop offset="0" stop-color="#FBE7A8"/><stop offset="0.45" stop-color="#E3B54A"/><stop offset="1" stop-color="#B8862B"/>' +
    "</linearGradient></defs>" +
    '<path d="M2.2 14.2 1.2 4.6l5.6 3.9L12 1.8l5.2 6.7 5.6-3.9-1 9.6z" fill="url(#leaderGold)" stroke="#8A5A12" stroke-width="0.7" stroke-linejoin="round"/>' +
    '<rect x="2.2" y="14.6" width="19.6" height="2.4" rx="0.8" fill="url(#leaderGold)" stroke="#8A5A12" stroke-width="0.6"/>' +
    '<circle cx="1.4" cy="3.9" r="1.2" fill="#F6D98A" stroke="#8A5A12" stroke-width="0.5"/>' +
    '<circle cx="12" cy="1.6" r="1.3" fill="#F6D98A" stroke="#8A5A12" stroke-width="0.5"/>' +
    '<circle cx="22.6" cy="3.9" r="1.2" fill="#F6D98A" stroke="#8A5A12" stroke-width="0.5"/>' +
    '<circle cx="12" cy="10.4" r="1.3" fill="#FFF6DC" stroke="#8A5A12" stroke-width="0.5"/>' +
    "</svg>";

  function isLeader(m) {
    return !!m && (m.leader === true || m.role === "リーダー");
  }

  function roleHtml(m) {
    if (isLeader(m)) {
      return '<span class="leader-mark" title="リーダー"><span class="sr-only">リーダー</span>' + CROWN_SVG + '<span class="leader-mark__text" aria-hidden="true">LEADER</span></span>';
    }
    return m.role ? '<span class="member__role">' + escapeHtml(m.role) + "</span>" : "";
  }

  function nameEnHtml(m) {
    var en = m && m.nameEn != null ? String(m.nameEn).trim() : "";
    return en ? '<span class="member__name-en" lang="en">' + escapeHtml(en) + "</span>" : "";
  }

  function formatScore(score) {
    if (score == null || score === "") return "—";
    var n = Number(score);
    if (Number.isNaN(n)) return escapeHtml(score);
    var sign = n > 0 ? "+" : "";
    return sign + n.toLocaleString("ja-JP");
  }

  function backLink() {
    return '<p class="td__back td__back--inline"><a href="index.html#teams">‹ チーム紹介に戻る</a></p>';
  }

  function showNotFound() {
    document.title = "チームが見つかりません｜三麻オレンジ杯";
    root.innerHTML =
      '<div class="td-missing">' +
      '<p class="td-missing__en">NOT FOUND</p>' +
      '<h1 class="td-missing__title">チームが見つかりません</h1>' +
      '<p class="td-missing__text">URLが正しいか、チーム紹介の一覧からもう一度お選びください。</p>' +
      '<a class="td-missing__btn" href="index.html#teams">チーム紹介の一覧へ戻る</a>' +
      "</div>";
    var bottom = document.querySelector(".td__back--bottom");
    if (bottom) bottom.hidden = true;
  }

  function rowMatchesTeam(row, team, id) {
    if (!row) return false;
    if (row.teamId != null && String(row.teamId) !== "") return String(row.teamId) === id;
    var names = [row.team, row.teamName];
    return names.some(function (n) { return n && team.name && String(n) === String(team.name); });
  }

  function renderResults(results, team, id) {
    var html = '<section class="td-block" aria-labelledby="td-results-heading">' +
      '<header class="td-block__head"><p class="td-block__en">RESULTS</p><h2 id="td-results-heading">大会成績</h2></header>';
    var ready = results && results.updatedAt != null;
    var ranking = ready ? (results.teamRanking || []).filter(function (r) {
      if (r.teamId != null && String(r.teamId) !== "") return String(r.teamId) === id;
      return r.name && team.name && String(r.name) === String(team.name);
    })[0] : null;
    var players = ready ? (results.playerScores || []).filter(function (r) { return rowMatchesTeam(r, team, id); }) : [];
    var tops = ready ? (results.topScores || []).filter(function (r) { return rowMatchesTeam(r, team, id); }) : [];

    if (!ranking && !players.length && !tops.length) {
      html += '<div class="td-empty"><p class="td-empty__badge"><span class="ribbon">COMING SOON</span></p><p class="td-empty__title">開幕後に更新</p></div>';
    } else {
      if (results.sample) html += '<p class="sample-banner">※これはお試し表示です（サンプルデータ）</p>';
      if (ranking) {
        html += '<dl class="td-stats">' +
          '<div><dt>チーム順位</dt><dd>' + (ranking.rank != null ? escapeHtml(ranking.rank) + "<small>位</small>" : "—") + "</dd></div>" +
          '<div><dt>合計スコア</dt><dd class="score">' + formatScore(ranking.score) + "</dd></div>" +
          '<div><dt>半荘数</dt><dd>' + escapeHtml(ranking.games != null ? ranking.games : "—") + "</dd></div>" +
          "</dl>";
      }
      if (players.length) {
        html += '<h3 class="td-block__sub">個人スコア</h3><div class="results-table-wrap"><table class="results-table"><thead><tr>' +
          '<th scope="col">順位</th><th scope="col">選手名</th><th scope="col">スコア</th><th scope="col">半荘数</th>' +
          "</tr></thead><tbody>" +
          players.slice().sort(function (a, b) { return (a.rank || 99) - (b.rank || 99); }).map(function (r) {
            return "<tr><td>" + escapeHtml(r.rank != null ? r.rank : "—") + '</td><td class="name-cell">' + escapeHtml(r.name) +
              '</td><td class="score">' + formatScore(r.score) + "</td><td>" + escapeHtml(r.games != null ? r.games : "—") + "</td></tr>";
          }).join("") +
          "</tbody></table></div>";
      }
      if (tops.length) {
        html += '<h3 class="td-block__sub">最高スコア TOP3 入り</h3><ul class="td-tops">' +
          tops.map(function (r) {
            return "<li><span class=\"td-tops__rank\">TOP " + escapeHtml(r.rank) + "</span><span>" + escapeHtml(r.name) + '</span><span class="score">' + formatScore(r.score) + "</span></li>";
          }).join("") + "</ul>";
      }
    }
    return html + "</section>";
  }

  function renderTeam(team, i, results) {
    var id = teamIdOf(team, i);
    document.title = (team.name || "チーム詳細") + "｜三麻オレンジ杯";
    var members = (team.members || []).map(function (m) {
      var leader = isLeader(m);
      return (
        '<li class="td-member' + (leader ? " td-member--leader" : "") + '">' +
        '<div class="td-member__photo">' + imageOrPlaceholder(m.image, m.name, "person") + "</div>" +
        '<div class="td-member__body">' +
        roleHtml(m) +
        '<p class="td-member__name"><span class="member__name-ja">' + escapeHtml(m.name) + "</span>" + nameEnHtml(m) + "</p>" +
        (m.sanmaRank ? '<p class="member__rank"><span class="member__rank-label">三麻最高段位</span>' + escapeHtml(m.sanmaRank) + "</p>" : "") +
        (m.profile ? '<p class="td-member__profile">' + nl2br(m.profile) + "</p>" : "") +
        snsLinks(m.links) +
        "</div>" +
        (m.comment ? '<div class="td-member__comment"><span class="td-member__comment-label">ひとこと</span><p>' + nl2br(m.comment) + "</p></div>" : "") +
        "</li>"
      );
    }).join("");

    root.innerHTML =
      '<article class="td-hero">' +
      '<div class="td-hero__logo">' + imageOrPlaceholder(team.logo, team.name ? team.name + " チームロゴ" : "", "team") + "</div>" +
      '<div class="td-hero__titles">' +
      '<p class="td-hero__en">' + escapeHtml(teamNoLabel(team, i)) + "</p>" +
      '<h1 class="td-hero__name" id="td-name">' + escapeHtml(team.name) + "</h1>" +
      (teamNameEn(team) ? '<p class="td-hero__sub" lang="en">' + escapeHtml(teamNameEn(team)) + "</p>" : "") +
      "</div></article>" +
      (team.description ? '<section class="td-block" aria-labelledby="td-desc-heading"><header class="td-block__head"><p class="td-block__en">ABOUT TEAM</p><h2 id="td-desc-heading">チーム紹介</h2></header><p class="td-desc">' + nl2br(team.description) + "</p></section>" : "") +
      '<section class="td-block" aria-labelledby="td-members-heading"><header class="td-block__head"><p class="td-block__en">MEMBERS</p><h2 id="td-members-heading">メンバー</h2></header>' +
      '<ul class="td-members">' + members + "</ul></section>" +
      renderResults(results, team, id);
  }

  var params = new URLSearchParams(window.location.search);
  var wanted = (params.get("id") || "").trim();

  Promise.all([
    loadJson("data/teams.json"),
    loadJson("data/results.json").catch(function () { return null; })
  ]).then(function (res) {
    var data = res[0];
    var results = res[1];
    var teams = (data && data.teams) || [];
    var index = -1;
    for (var i = 0; i < teams.length; i++) {
      if (wanted && teamIdOf(teams[i], i) === wanted) { index = i; break; }
    }
    if (index < 0) { showNotFound(); return; }
    renderTeam(teams[index], index, results);
  }).catch(function () {
    showNotFound();
  });
})();
