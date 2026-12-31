(function () {
  "use strict";
  var DATA = window.BLINDSLABS;
  var FX = 7.0546;
  var PRICE = 750;

  var cards = DATA.cards.map(function (r, i) {
    return {
      id: i, name: r[0], set: r[1], code: r[2], lang: r[3], count: r[4],
      usd: r[5], dkk: r[6], kind: r[7], source: r[8],
      sales: r[14], variant: r[15], sourceLinks: r[16] === 1,
      img: "img/" + String(i).padStart(3, "0") + ".jpg"
    };
  });
  var slabs = DATA.slabs.map(function (r, i) {
    return { crop: r[0], card: r[1], grade: r[2], dkk: r[3], usd: r[4], order: i + 1 };
  });

  function expand(u) {
    if (u.indexOf("http") === 0) return u;
    if (u.indexOf("e") === 0) return "https://www.ebay.com/itm/" + u.slice(1);
    if (u.indexOf("f") === 0) return "https://sales-history.fanaticscollect.com/items/" + u.slice(1);
    if (u.indexOf("g") === 0) return "https://goldin.co/item/" + u.slice(1);
    if (u.indexOf("v") === 0) return "https://gradevalue.com/market/cards/" + u.slice(1);
    return u;
  }
  function venueName(v) {
    if (v === "e") return "eBay";
    if (v === "f") return "Fanatics Collect";
    if (v === "g") return "Goldin";
    return v;
  }
  function fullDate(d) {
    var p = d.split("-");
    return p[2] + "." + p[1] + ".20" + p[0];
  }
  function num(v, d) {
    d = d || 0;
    return v.toLocaleString("da-DK", { minimumFractionDigits: d, maximumFractionDigits: d });
  }
  function kr(v) { return num(v) + " kr."; }
  function usd(v) { return "$" + num(v, 2); }
  function pct(v) { return (v > 0 ? "+" : v < 0 ? "−" : "") + num(Math.abs(v), 1) + " %"; }
  function sum(a) { return a.reduce(function (x, y) { return x + y; }, 0); }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (ch) {
      return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch];
    });
  }

  var values = slabs.map(function (s) { return s.dkk; }).sort(function (a, b) { return b - a; });
  var total = sum(values);
  var mean = total / values.length;
  var asc = values.slice().sort(function (a, b) { return a - b; });
  var median = (asc[asc.length / 2 - 1] + asc[asc.length / 2]) / 2;
  var above = values.filter(function (v) { return v > PRICE; }).length;
  var net = mean * 0.87;
  function roi(v) { return (v - PRICE) / PRICE * 100; }
  var guideCount = slabs.filter(function (s) { return cards[s.card].kind === "guide"; }).length;

  var scenarios = [
    { label: "Grundberegning", detail: "Hele puljen på 600 slabs", value: mean },
    { label: "Uden Umbreon VMAX", detail: "De 599 øvrige slabs", value: sum(values.slice(1)) / (values.length - 1) },
    { label: "Uden de 3 dyreste", detail: "De 597 øvrige slabs", value: sum(values.slice(3)) / (values.length - 3) },
    { label: "Uden de 5 dyreste", detail: "De 595 øvrige slabs", value: sum(values.slice(5)) / (values.length - 5) },
    { label: "30th Celebration til $30", detail: guideCount + " slabs, der kun har en guidepris, sat til $30 stykket (hypotese)", value: sum(slabs.map(function (s) { return cards[s.card].kind === "guide" ? 30 * FX : s.dkk; })) / slabs.length },
    { label: "Efter ca. 13 % salgsgebyr", detail: "Hele puljen fratrukket 13 %", value: net }
  ];

  var GROUPS = ["MEP-promoer", "30th Celebration", "Øvrige engelske", "Japanske", "Kinesiske"];
  function groupOf(c) {
    if (c.code.indexOf("MEP") === 0) return 0;
    if (c.code.indexOf("30C") === 0 || c.code.indexOf("M6a") === 0) return 1;
    if (c.lang.indexOf("Kinesisk") === 0) return 4;
    if (c.lang === "Japansk") return 3;
    return 2;
  }
  function hash(n) {
    var x = Math.sin(n * 12.9898 + 78.233) * 43758.5453;
    return x - Math.floor(x);
  }
  var VW = 1000, VH = 640, ML = 72, MR = 18, MT = 28, MB = 62;
  var LOG_MIN = Math.log10(140), LOG_MAX = Math.log10(32000);
  function yOf(v) {
    var t = (Math.log10(v) - LOG_MIN) / (LOG_MAX - LOG_MIN);
    return MT + (1 - t) * (VH - MT - MB);
  }
  function xOf(group, crop) {
    var plotW = VW - ML - MR;
    var gw = plotW / GROUPS.length;
    var pad = gw * 0.12;
    return ML + group * gw + pad + hash(crop) * (gw - pad * 2);
  }
  var TICKS = [200, 500, 750, 1000, 2000, 5000, 10000, 20000];
  var points = slabs.map(function (s) {
    var g = groupOf(cards[s.card]);
    return { slab: s, x: xOf(g, s.crop), y: yOf(s.dkk), group: g };
  });

  function salesFor(slab) {
    if (slab.grade === 8) return DATA.psa8;
    return cards[slab.card].sales;
  }

  var selected = 0;
  var hover = null;
  var q = "";
  var sort = "order";
  var desc = false;
  var page = 0;
  var pageSize = 40;

  function shownIndex() { return hover !== null ? hover : selected; }

  function detailHtml(slab) {
    var c = cards[slab.card];
    var sales = salesFor(slab);
    var grade = slab.grade;
    var html = '<div class="rp-detail">';
    html += '<img src="' + c.img + '" alt="' + esc(c.name + " " + c.code) + '" width="168">';
    html += '<div style="min-width:0;flex:1">';
    html += '<div style="font-size:13px;color:#5c5c5c">Slab ' + slab.order + ' i videoen · label #' + slab.crop + '</div>';
    html += '<h3 style="margin:4px 0 6px;font-size:24px;line-height:1.15">' + esc(c.name) + '</h3>';
    html += '<div style="font-size:14px;line-height:1.45">' + esc(c.set) + ' · ' + esc(c.code) + ' · ' + esc(c.lang) + (c.variant ? ' · ' + esc(c.variant) : '') + '</div>';
    html += '<div style="font-size:14px;margin-top:4px">PSA ' + grade + ' · ' + c.count + ' stk. i puljen · værdi ' + kr(slab.dkk) + ' (' + usd(slab.usd) + ')</div>';
    if (grade === 8) html += '<div style="margin-top:6px;font-size:14px;font-weight:700">Denne slab er mærket NM-MT 8, ikke GEM MT 10.</div>';
    html += '<div style="margin-top:12px;font-weight:700;font-size:14px">' + (sales.length > 0 ? (grade === 8 ? "Seneste PSA 8-salg" : "Seneste PSA 10-salg") : "Ingen PSA 10-salg i stikprøven") + '</div>';
    if (sales.length > 0) {
      html += '<div style="overflow-x:auto;margin-top:6px"><table><thead><tr><th>Dato</th><th style="text-align:right">USD</th><th style="text-align:right">DKK</th><th>Sted</th><th>Link</th></tr></thead><tbody>';
      sales.forEach(function (s) {
        var label = (c.sourceLinks || s[3].indexOf("http") === 0) ? "Courtyard" : "Se salget";
        html += '<tr><td>' + fullDate(s[0]) + '</td><td style="text-align:right;white-space:nowrap">' + usd(s[1]) + '</td><td style="text-align:right;white-space:nowrap">' + kr(s[1] * FX) + '</td><td>' + esc(venueName(s[2])) + '</td><td><a href="' + esc(expand(s[3])) + '" target="_blank" rel="noreferrer">' + label + '</a></td></tr>';
      });
      html += '</tbody></table></div>';
    } else {
      html += '<p style="margin:6px 0 0;font-size:14px">Prisen er en guidepris på ' + usd(c.usd) + ' (' + kr(c.dkk) + '), ikke et enkelt salg.</p>';
    }
    if (c.sourceLinks && sales.length > 0) {
      html += '<p style="margin:8px 0 0;font-size:13px;color:#444">Courtyard viser salgene uden link til den enkelte annonce. Linket åbner Courtyards side for kortet.</p>';
    }
    var srcName = c.kind === "pokeinvest" ? "PokeInvest" : c.kind === "courtyard" ? "Courtyard" : "GradeValue (PriceCharting)";
    html += '<p style="margin:10px 0 0;font-size:13px">Priskilde: <a href="' + esc(expand(c.source)) + '" target="_blank" rel="noreferrer">' + srcName + '</a>' + (c.kind === "guide" ? " · PriceCharting PSA 10-guide" : "") + '</p>';
    html += '<p style="margin:6px 0 0;font-size:12px;color:#555">Billedet er slabben fra den oprindelige video.</p>';
    html += '</div></div>';
    return html;
  }

  function renderDetail() {
    document.getElementById("detalje").innerHTML = detailHtml(slabs[shownIndex()]);
    var circles = document.querySelectorAll("#plot circle");
    circles.forEach(function (el, i) {
      var p = points[i];
      var active = i === shownIndex();
      var is8 = p.slab.grade === 8;
      el.setAttribute("r", active ? 7 : is8 ? 5.5 : 4.2);
      el.setAttribute("fill-opacity", active ? 1 : 0.78);
      el.setAttribute("stroke", active ? "#111" : "#fff");
      el.setAttribute("stroke-width", active ? 2 : 0.6);
    });
  }

  function choose(i, scroll) {
    selected = i;
    hover = null;
    renderDetail();
    if (scroll) document.getElementById("detalje").scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function drawPlot() {
    var svg = document.getElementById("plot");
    var ns = "http://www.w3.org/2000/svg";
    function el(name, attrs) {
      var n = document.createElementNS(ns, name);
      Object.keys(attrs).forEach(function (k) { n.setAttribute(k, attrs[k]); });
      return n;
    }
    TICKS.forEach(function (t) {
      svg.appendChild(el("line", { x1: ML, x2: VW - MR, y1: yOf(t), y2: yOf(t), stroke: "#e4e4e4" }));
      var tx = el("text", { x: ML - 8, y: yOf(t) + 4, "text-anchor": "end", "font-size": "13", fill: "#444" });
      tx.textContent = num(t);
      svg.appendChild(tx);
    });
    var ylab = el("text", { x: 18, y: VH / 2, "text-anchor": "middle", "font-size": "13", fill: "#444", transform: "rotate(-90 18 " + VH / 2 + ")" });
    ylab.textContent = "Pris i kr. (logaritmisk)";
    svg.appendChild(ylab);
    GROUPS.forEach(function (g, i) {
      var plotW = VW - ML - MR;
      var gw = plotW / GROUPS.length;
      var x = ML + i * gw + gw / 2;
      if (i > 0) svg.appendChild(el("line", { x1: ML + i * gw, x2: ML + i * gw, y1: MT, y2: VH - MB, stroke: "#f0f0f0" }));
      var t = el("text", { x: x, y: VH - 28, "text-anchor": "middle", "font-size": "14", fill: "#333" });
      t.textContent = g;
      svg.appendChild(t);
    });
    svg.appendChild(el("line", { x1: ML, x2: VW - MR, y1: yOf(PRICE), y2: yOf(PRICE), stroke: "#c0392b", "stroke-width": "2.5", "stroke-dasharray": "7 5" }));
    svg.appendChild(el("rect", { x: VW - MR - 148, y: yOf(PRICE) - 24, width: 146, height: 20, rx: 4, fill: "#c0392b" }));
    var lab = el("text", { x: VW - MR - 75, y: yOf(PRICE) - 10, "text-anchor": "middle", "font-size": "13", fill: "#fff", "font-weight": "700" });
    lab.textContent = "Din pris: 750 kr.";
    svg.appendChild(lab);

    points.forEach(function (p, i) {
      var over = p.slab.dkk > PRICE;
      var is8 = p.slab.grade === 8;
      var c = el("circle", {
        cx: p.x, cy: p.y,
        r: is8 ? 5.5 : 4.2,
        fill: is8 ? "#1d4ed8" : over ? "#1f7a4d" : "#c4562a",
        "fill-opacity": 0.78,
        stroke: "#fff",
        "stroke-width": 0.6
      });
      var title = document.createElementNS(ns, "title");
      title.textContent = cards[p.slab.card].name + " · " + kr(p.slab.dkk);
      c.appendChild(title);
      c.addEventListener("pointerenter", function (e) {
        if (e.pointerType === "mouse") { hover = i; renderDetail(); }
      });
      c.addEventListener("pointerleave", function (e) {
        if (e.pointerType === "mouse") { hover = null; renderDetail(); }
      });
      c.addEventListener("click", function () { choose(i, false); });
      svg.appendChild(c);
    });

    document.getElementById("legend").innerHTML =
      '<span><i style="background:#1f7a4d"></i>Over 750 kr. (' + above + ')</span>' +
      '<span><i style="background:#c4562a"></i>750 kr. eller mindre (' + (slabs.length - above) + ')</span>' +
      '<span><i style="background:#1d4ed8;border-radius:2px"></i>PSA 8</span>';
  }

  function filteredSlabs() {
    var terms = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
    var list = slabs.filter(function (s) {
      var c = cards[s.card];
      var hay = [c.name, c.set, c.code, c.lang, c.variant, "slab " + s.order, s.grade === 8 ? "psa 8" : "psa 10"].join(" ").toLowerCase();
      return terms.every(function (t) { return hay.indexOf(t) !== -1; });
    });
    return list.slice().sort(function (a, b) {
      var cmp = 0;
      if (sort === "price") cmp = a.dkk - b.dkk;
      else if (sort === "name") cmp = cards[a.card].name.localeCompare(cards[b.card].name, "da");
      else if (sort === "set") cmp = cards[a.card].set.localeCompare(cards[b.card].set, "da");
      else cmp = a.order - b.order;
      if (cmp === 0) cmp = a.order - b.order;
      return desc ? -cmp : cmp;
    });
  }

  function renderList() {
    var filtered = filteredSlabs();
    var pages = Math.max(1, Math.ceil(filtered.length / pageSize));
    var safePage = Math.min(page, pages - 1);
    page = safePage;
    var slice = filtered.slice(safePage * pageSize, safePage * pageSize + pageSize);
    document.getElementById("count").textContent = filtered.length + " slabs · side " + (safePage + 1) + " af " + pages;
    document.getElementById("empty").hidden = filtered.length !== 0;
    var html = "";
    slice.forEach(function (s) {
      var c = cards[s.card];
      var idx = slabs.indexOf(s);
      var sales = salesFor(s);
      var latest = sales[0];
      html += '<div class="rp-row">';
      html += '<button type="button" class="rp-rowbtn" data-idx="' + idx + '">';
      html += '<img src="' + c.img + '" alt="' + esc(c.name + " " + c.code) + '" loading="lazy" width="46">';
      html += '<span class="rp-rowmain"><strong>' + s.order + '. ' + esc(c.name) + '</strong><span>' + esc(c.set) + ' · ' + esc(c.code) + ' · ' + esc(c.lang) + (s.grade === 8 ? " · PSA 8" : "") + '</span></span>';
      html += '<span class="rp-rowprice"><strong>' + kr(s.dkk) + '</strong><span>' + usd(s.usd) + '</span></span>';
      html += '</button>';
      html += '<div class="rp-rowlinks">';
      if (latest) html += '<a href="' + esc(expand(latest[3])) + '" target="_blank" rel="noreferrer">Seneste salg ' + fullDate(latest[0]) + ': ' + usd(latest[1]) + '</a>';
      else html += '<a href="' + esc(expand(c.source)) + '" target="_blank" rel="noreferrer">Guidepris, se kilden</a>';
      html += '</div></div>';
    });
    document.getElementById("list").innerHTML = html;
    document.getElementById("prev").disabled = safePage === 0;
    document.getElementById("next").disabled = safePage >= pages - 1;
    document.querySelectorAll("[data-sort]").forEach(function (b) {
      var k = b.getAttribute("data-sort");
      var label = k === "order" ? "Rækkefølge" : k === "price" ? "Pris" : k === "name" ? "Navn" : "Sæt";
      b.textContent = label + (sort === k ? (desc ? " ↓" : " ↑") : "");
      b.classList.toggle("active", sort === k);
    });
  }

  function renderStats() {
    var rows = [
      ["Pris pr. BlindSlab", kr(PRICE), "Én tilfældig slab"],
      ["Forventet værdi", kr(mean), "Gennemsnit af alle 600 slabs"],
      ["ROI før gebyrer", pct(roi(mean)), num(mean - PRICE) + " kr. over prisen"],
      ["ROI efter salgsgebyr", pct(roi(net)), kr(net) + " efter ca. 13 %"],
      ["Medianværdi", kr(median), "Halvdelen er mindre værd"],
      ["Over 750 kr.", num(above / slabs.length * 100) + " %", above + " af 600 slabs"],
      ["Puljen", "600 slabs", cards.length + " forskellige kort"],
      ["Samlet værdi", kr(total), "Markedsværdi af hele puljen"]
    ];
    document.getElementById("stats").innerHTML = rows.map(function (s) {
      return '<div class="rp-stat"><div class="rp-statlabel">' + s[0] + '</div><div class="rp-statvalue">' + s[1] + '</div><div class="rp-statdetail">' + s[2] + '</div></div>';
    }).join("");
    document.getElementById("sens").innerHTML = scenarios.map(function (s) {
      return '<div class="rp-sensrow"><div><strong>' + s.label + '</strong><div class="rp-muted">' + s.detail + '</div></div><div class="rp-track"><div class="rp-fill" style="width:' + (s.value / 1000 * 100) + '%;background:' + (s.value >= PRICE ? "#1f7a4d" : "#c4562a") + '"></div><div class="rp-refline"></div></div><div class="rp-sensval"><strong>' + kr(s.value) + '</strong><div class="rp-muted">ROI ' + pct(roi(s.value)) + '</div></div></div>';
    }).join("");
    document.getElementById("treecko").textContent = "Puljen markedsføres som garanteret PSA 10, men Treecko MEP #055 på label #540 er mærket NM-MT 8. Den er værdisat til $46 (325 kr.) ud fra et PSA 8-salg den 11. oktober 2026. Samme kort som PSA 10 står til " + usd(cards[84].usd) + ".";
  }

  document.getElementById("q").addEventListener("input", function (e) {
    q = e.target.value;
    page = 0;
    renderList();
  });
  document.querySelectorAll("[data-sort]").forEach(function (b) {
    b.addEventListener("click", function () {
      var k = b.getAttribute("data-sort");
      if (sort === k) desc = !desc;
      else { sort = k; desc = k === "price"; }
      page = 0;
      renderList();
    });
  });
  document.getElementById("prev").addEventListener("click", function () { page = Math.max(0, page - 1); renderList(); });
  document.getElementById("next").addEventListener("click", function () { page = page + 1; renderList(); });
  document.getElementById("list").addEventListener("click", function (e) {
    var btn = e.target.closest(".rp-rowbtn");
    if (!btn) return;
    choose(Number(btn.getAttribute("data-idx")), true);
  });

  drawPlot();
  renderDetail();
  renderList();
  renderStats();
})();
