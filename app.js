(function () {
  "use strict";
  var DATA = window.BLINDSLABS;
  var UNC = window.UNCERTAINTY;
  var FX = 7.0546;
  var PRICE = 750;

  var cards = DATA.cards.map(function (r, i) {
    var b = UNC.bands[i];
    return {
      id: i, name: r[0], set: r[1], code: r[2], lang: r[3], count: r[4],
      usd: r[5], dkk: r[6], kind: r[7], source: r[8],
      sales: r[14], variant: r[15], sourceLinks: r[16] === 1,
      img: "img/" + String(i).padStart(3, "0") + ".jpg",
      band: b
    };
  });
  var slabs = DATA.slabs.map(function (r, i) {
    return { crop: r[0], card: r[1], grade: r[2], dkk: r[3], usd: r[4], order: i + 1 };
  });

  function imgFor(slab) {
    return "img/slab_" + slab.crop + ".jpg";
  }
  function certOf(slab) {
    var c = window.CERTS[String(slab.crop)];
    return c ? c : "";
  }
  function certHtml(slab) {
    var c = certOf(slab);
    if (!c) return "cert ulæselig";
    return '<a href="https://www.psacard.com/cert/' + esc(c) + '" target="_blank" rel="noreferrer">PSA cert check ' + esc(c) + '</a>';
  }
  function bandFor(slab) {
    if (slab.grade === 8) return UNC.psa8band;
    return cards[slab.card].band;
  }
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
  function rangeKr(a, b) { return kr(a) + "–" + kr(b); }
  function rangePct(a, b) { return pct(a) + " til " + pct(b); }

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
    var t = (Math.log10(Math.max(v, 140)) - LOG_MIN) / (LOG_MAX - LOG_MIN);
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

  function bandText(slab) {
    var b = bandFor(slab);
    return kr(b.lo * FX) + "–" + kr(b.hi * FX);
  }

  function detailHtml(slab) {
    var c = cards[slab.card];
    var sales = salesFor(slab);
    var grade = slab.grade;
    var b = bandFor(slab);
    var html = '<div class="rp-detail">';
    html += '<img src="' + imgFor(slab) + '" alt="' + esc(c.name + " " + c.code + (grade === 8 ? " PSA 8" : "")) + '" width="168">';
    html += '<div style="min-width:0;flex:1">';
    html += '<div style="font-size:13px;color:#9aa8c2">Slab ' + slab.order + ' i videoen · label #' + slab.crop + '</div>';
    html += '<h3 style="margin:4px 0 6px;font-size:24px;line-height:1.15">' + esc(c.name) + (grade === 8 ? ' <span class="rp-badge">PSA 8</span>' : '') + '</h3>';
    html += '<div style="font-size:14px;line-height:1.45">' + esc(c.set) + ' · ' + esc(c.code) + ' · ' + esc(c.lang) + (c.variant ? ' · ' + esc(c.variant) : '') + '</div>';
    html += '<div style="font-size:14px;margin-top:4px">PSA ' + grade + ' · ' + c.count + ' stk. i puljen · værdi ' + kr(slab.dkk) + ' (' + usd(slab.usd) + ')</div>';
    html += '<div style="font-size:14px;margin-top:4px">Certifikat: ' + (certOf(slab) ? esc(certOf(slab)) + ' · ' : '') + certHtml(slab) + '</div>';
    html += '<div style="font-size:14px;margin-top:4px">Prisinterval: ' + bandText(slab) + ' (' + usd(b.lo) + '–' + usd(b.hi) + ')' + (b.band === "minmax" ? ", laveste til højeste af de viste salg" : ", et bredere interval, fordi der er få salg") + '</div>';
    if (grade === 8) html += '<div style="margin-top:6px;font-size:14px;font-weight:700">Denne slab er mærket NM-MT 8, ikke GEM MT 10. Billedet er slab #540 selv.</div>';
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
      html += '<p style="margin:8px 0 0;font-size:13px;color:#b7c2d6">Courtyard viser salgene uden link til den enkelte annonce. Linket åbner Courtyards side for kortet.</p>';
    }
    var srcName = c.kind === "pokeinvest" ? "PokeInvest" : c.kind === "courtyard" ? "Courtyard" : "GradeValue (PriceCharting)";
    html += '<p style="margin:10px 0 0;font-size:13px">Priskilde: <a href="' + esc(expand(c.source)) + '" target="_blank" rel="noreferrer">' + srcName + '</a>' + (c.kind === "guide" ? " · PriceCharting PSA 10-guide" : "") + '</p>';
    html += '<p style="margin:6px 0 0;font-size:12px;color:#9aa8c2">Billedet er slabben fra den oprindelige video.</p>';
    html += '</div></div>';
    return html;
  }

  function renderDetail() {
    document.getElementById("detalje").innerHTML = detailHtml(slabs[shownIndex()]);
    var circles = document.querySelectorAll("#plot circle.dot");
    circles.forEach(function (el, i) {
      var p = points[i];
      var active = i === shownIndex();
      var is8 = p.slab.grade === 8;
      el.setAttribute("r", active ? 7 : is8 ? 5.5 : 4.2);
      el.setAttribute("fill-opacity", active ? 1 : 0.78);
      el.setAttribute("stroke", active ? "#ffffff" : "#0e1628");
      el.setAttribute("stroke-width", active ? 2 : 0.6);
    });
    drawWhisker();
  }

  function choose(i, scroll) {
    selected = i;
    hover = null;
    renderDetail();
    if (scroll) document.getElementById("detalje").scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function drawWhisker() {
    var svg = document.getElementById("plot");
    var old = svg.querySelector("#whisker");
    if (old) old.remove();
    var p = points[shownIndex()];
    var b = bandFor(p.slab);
    var ns = "http://www.w3.org/2000/svg";
    var g = document.createElementNS(ns, "g");
    g.setAttribute("id", "whisker");
    var y1 = yOf(b.hi * FX);
    var y2 = yOf(b.lo * FX);
    function line(x1, yA, x2, yB) {
      var n = document.createElementNS(ns, "line");
      n.setAttribute("x1", x1); n.setAttribute("x2", x2);
      n.setAttribute("y1", yA); n.setAttribute("y2", yB);
      n.setAttribute("stroke", "#f4f7ff");
      n.setAttribute("stroke-width", "1.6");
      g.appendChild(n);
    }
    line(p.x, y1, p.x, y2);
    line(p.x - 6, y1, p.x + 6, y1);
    line(p.x - 6, y2, p.x + 6, y2);
    svg.appendChild(g);
    var dot = svg.querySelectorAll("circle.dot")[shownIndex()];
    if (dot) svg.appendChild(dot);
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
      svg.appendChild(el("line", { x1: ML, x2: VW - MR, y1: yOf(t), y2: yOf(t), stroke: "#243049" }));
      var tx = el("text", { x: ML - 8, y: yOf(t) + 4, "text-anchor": "end", "font-size": "13", fill: "#c5d0e4" });
      tx.textContent = num(t);
      svg.appendChild(tx);
    });
    var ylab = el("text", { x: 18, y: VH / 2, "text-anchor": "middle", "font-size": "13", fill: "#c5d0e4", transform: "rotate(-90 18 " + VH / 2 + ")" });
    ylab.textContent = "Værdi i kr.";
    svg.appendChild(ylab);
    GROUPS.forEach(function (g, i) {
      var plotW = VW - ML - MR;
      var gw = plotW / GROUPS.length;
      var x = ML + i * gw + gw / 2;
      if (i > 0) svg.appendChild(el("line", { x1: ML + i * gw, x2: ML + i * gw, y1: MT, y2: VH - MB, stroke: "#1c2740" }));
      var t = el("text", { x: x, y: VH - 28, "text-anchor": "middle", "font-size": "14", fill: "#d5deee" });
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
        fill: is8 ? "#7aa2ff" : over ? "#f5c542" : "#ff6b6b",
        "fill-opacity": 0.78,
        stroke: "#0e1628",
        "stroke-width": 0.6,
        "class": "dot"
      });
      var title = document.createElementNS(ns, "title");
      title.textContent = cards[p.slab.card].name + " · " + kr(p.slab.dkk) + (is8 ? " · PSA 8" : "");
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
      '<span><i style="background:#f5c542"></i>Over 750 kr. (' + above + ')</span>' +
      '<span><i style="background:#ff6b6b"></i>750 kr. eller mindre (' + (slabs.length - above) + ')</span>' +
      '<span><i style="background:#7aa2ff;border-radius:2px"></i>PSA 8</span>';
  }

  function filteredSlabs() {
    var terms = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
    var list = slabs.filter(function (s) {
      var c = cards[s.card];
      var hay = [c.name, c.set, c.code, c.lang, c.variant, "slab " + s.order, "label " + s.crop, s.grade === 8 ? "psa 8" : "psa 10"].join(" ").toLowerCase();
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

  function saleHtml(s) {
    var c = cards[s.card];
    var sales = salesFor(s);
    var latest = sales[0];
    if (latest) return '<a href="' + esc(expand(latest[3])) + '" target="_blank" rel="noreferrer">Seneste salg ' + fullDate(latest[0]) + ': ' + usd(latest[1]) + '</a>';
    return '<a href="' + esc(expand(c.source)) + '" target="_blank" rel="noreferrer">Guidepris, se kilden</a>';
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
      var gradeLabel = s.grade === 8 ? "PSA 8" : "PSA 10";
      html += '<div class="rp-row">';
      html += '<button type="button" class="rp-rowbtn" data-idx="' + idx + '">';
      html += '<img src="' + imgFor(s) + '" alt="' + esc(c.name + " " + c.code) + '" loading="lazy" width="46">';
      html += '<span class="rp-rowmain"><strong>' + s.order + '. ' + esc(c.name) + (s.grade === 8 ? ' <span class="rp-badge">PSA 8</span>' : '') + '</strong><span>' + esc(c.set) + ' · ' + esc(c.code) + ' · ' + esc(c.lang) + (s.grade === 8 ? " · PSA 8" : "") + ' · ' + bandText(s) + '</span></span>';
      html += '<span class="rp-col">' + esc(c.set) + ' · ' + esc(c.code) + '</span>';
      html += '<span class="rp-col">' + esc(c.lang) + '</span>';
      html += '<span class="rp-col">' + gradeLabel + '</span>';
      html += '<span class="rp-col">' + c.count + '</span>';
      html += '<span class="rp-rowprice"><strong>' + kr(s.dkk) + '</strong><span>' + usd(s.usd) + '</span></span>';
      html += '<span class="rp-col">' + bandText(s) + '</span>';
      html += '<span class="rp-col rp-sale">' + saleHtml(s) + '</span>';
      html += '<span class="rp-col rp-cert">' + certHtml(s) + '</span>';
      html += '</button>';
      html += '<div class="rp-rowlinks">' + saleHtml(s) + ' · ' + certHtml(s) + '</div>';
      html += '</div>';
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
    var ev95 = UNC.ev.p95, ev80 = UNC.ev.p80;
    var sh95 = UNC.share.p95, sh80 = UNC.share.p80;

    var rows = [
      ["Gennemsnit pr. slab", kr(mean), "95 %-interval " + rangeKr(ev95[0], ev95[1])],
      ["Hvis du sælger igen", kr(net), "Efter ca. 13 % i salgsgebyr"],
      ["Pris for én slab", kr(PRICE), "Det, du betaler ved standen"],
      ["Typisk slab", kr(median), "Halvdelen af slabsene er mindre værd"]
    ];
    document.getElementById("roi-note").textContent = "Afkast (ROI): " + pct(roi(mean)) + " før salgsgebyr og " + pct(roi(net)) + " efter. Det er gennemsnittet for hele puljen, ikke det, en enkelt køber typisk får.";
    document.getElementById("stats").innerHTML = rows.map(function (s) {
      return '<div class="rp-stat"><div class="rp-statlabel">' + s[0] + '</div><div class="rp-statvalue">' + s[1] + '</div><div class="rp-statdetail">' + s[2] + '</div></div>';
    }).join("");
    document.getElementById("sens").innerHTML = scenarios.map(function (s) {
      return '<div class="rp-sensrow"><div><strong>' + s.label + '</strong><div class="rp-muted">' + s.detail + '</div></div><div class="rp-track"><div class="rp-fill" style="width:' + (s.value / 1000 * 100) + '%;background:' + (s.value >= PRICE ? "#f5c542" : "#ff6b6b") + '"></div><div class="rp-refline"></div></div><div class="rp-sensval"><strong>' + kr(s.value) + '</strong><div class="rp-muted">ROI ' + pct(roi(s.value)) + '</div></div></div>';
    }).join("");
    document.getElementById("treecko").textContent = "Næsten alle slabs i puljen er PSA 10. Én Treecko, nummer 540 i videoen, er dog mærket PSA 8. Den er sat til 325 kr. De andre 59 Treecko er PSA 10 og sat til " + kr(cards[84].dkk) + ".";
    var sig = num(UNC.defaultSigma, 2);
    document.getElementById("method-unc").textContent = "De seneste salg af samme kort ligger ikke helt ens. Derfor er chancerne og gennemsnittet vist med et interval. Når et kort har mindst tre salg, bruger vi, hvor meget de salg svinger. Når der kun er ét eller to salg, eller kun en guidepris, bruger vi et bredere interval. Vi har gentaget beregningen 4.000 gange med priser, der svinger inden for det interval, og set hvor chancerne og gennemsnittet lander. For to slabs er den anden trukket blandt de slabs, der er tilbage.";
  }

  function drawHist() {
    var svg = document.getElementById("hist");
    var ns = "http://www.w3.org/2000/svg";
    var bins = UNC.hist;
    var W = 720, H = 280, ML2 = 46, MR2 = 16, MT2 = 16, MB2 = 42;
    var maxN = Math.max.apply(null, bins.map(function (b) { return b.n; }));
    var x0 = bins[0].x0, x1 = bins[bins.length - 1].x1;
    function X(v) { return ML2 + (v - x0) / (x1 - x0) * (W - ML2 - MR2); }
    function Y(n) { return MT2 + (1 - n / maxN) * (H - MT2 - MB2); }
    bins.forEach(function (b) {
      var r = document.createElementNS(ns, "rect");
      var x = X(b.x0) + 1;
      var w = Math.max(1, X(b.x1) - X(b.x0) - 2);
      r.setAttribute("x", x);
      r.setAttribute("y", Y(b.n));
      r.setAttribute("width", w);
      r.setAttribute("height", Math.max(0, Y(0) - Y(b.n)));
      r.setAttribute("fill", "#f5c542");
      r.setAttribute("fill-opacity", "0.78");
      svg.appendChild(r);
    });
    var axis = document.createElementNS(ns, "line");
    axis.setAttribute("x1", ML2); axis.setAttribute("x2", W - MR2);
    axis.setAttribute("y1", Y(0)); axis.setAttribute("y2", Y(0));
    axis.setAttribute("stroke", "#3a4a68");
    svg.appendChild(axis);
    [650, 700, 750, 800, 850, 900, 950, 1000].forEach(function (t) {
      if (t < x0 || t > x1) return;
      var tx = document.createElementNS(ns, "text");
      tx.setAttribute("x", X(t));
      tx.setAttribute("y", H - 16);
      tx.setAttribute("text-anchor", "middle");
      tx.setAttribute("font-size", "12");
      tx.setAttribute("fill", "#444");
      tx.textContent = num(t);
      svg.appendChild(tx);
    });
    var line = document.createElementNS(ns, "line");
    line.setAttribute("x1", X(PRICE)); line.setAttribute("x2", X(PRICE));
    line.setAttribute("y1", MT2); line.setAttribute("y2", Y(0));
    line.setAttribute("stroke", "#c0392b");
    line.setAttribute("stroke-width", "2.5");
    line.setAttribute("stroke-dasharray", "6 4");
    svg.appendChild(line);
    var lab = document.createElementNS(ns, "text");
    lab.setAttribute("x", X(PRICE) + 6);
    lab.setAttribute("y", MT2 + 14);
    lab.setAttribute("font-size", "12");
    lab.setAttribute("fill", "#c0392b");
    lab.setAttribute("font-weight", "700");
    lab.textContent = "750 kr.";
    svg.appendChild(lab);
    var cap = document.createElementNS(ns, "text");
    cap.setAttribute("x", (ML2 + W - MR2) / 2);
    cap.setAttribute("y", H - 2);
    cap.setAttribute("text-anchor", "middle");
    cap.setAttribute("font-size", "12");
    cap.setAttribute("fill", "#444");
    cap.textContent = "Simuleret gennemsnit pr. slab, kr.";
    svg.appendChild(cap);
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
    if (e.target.closest("a")) return;
    var btn = e.target.closest(".rp-rowbtn");
    if (!btn) return;
    choose(Number(btn.getAttribute("data-idx")), true);
  });


  function pct1(v) { return num(v * 100, 1) + " %"; }
  function oneIn(v) {
    if (v <= 0) return "";
    var x = 1 / v;
    var d = x >= 10 ? 0 : 1;
    return "1 ud af " + num(x, d);
  }
  function oddsLine(label, p, ci) {
    var html = '<div class="rp-oddline"><div class="rp-oddlabel">' + label + '</div>';
    html += '<div class="rp-oddbar"><div class="rp-oddfill" style="width:' + Math.max(1.2, p * 100) + '%"></div></div>';
    html += '<div class="rp-oddval"><strong>' + pct1(p) + '</strong><span>' + oneIn(p) + '</span>';
    html += '<span class="rp-muted">Interval ' + pct1(ci[0]) + '–' + pct1(ci[1]) + '</span></div></div>';
    return html;
  }
  function renderOdds() {
    var O = window.ODDS;
    var tiers = [
      { title: "Får pengene hjem", text: "Én slab: værd mindst 750 kr. To slabs: tilsammen mindst 1.500 kr., og mindst én af dem er mindst 750 kr.", one: "one_home", two: "two_home", extra: "180 af 600 slabs er mindst 750 kr. værd." },
      { title: "Dobbelt op", text: "Én slab: værd mindst 1.500 kr. To slabs: tilsammen mindst 3.000 kr.", one: "one_double", two: "two_double", extra: "21 slabs er mindst 1.500 kr. værd." },
      { title: "Stort hit", text: "En slab, der er mindst 2.500 kr. værd. Ved to slabs: mindst én af dem er et stort hit.", one: "one_big", two: "two_big", extra: "10 slabs: Umbreon VMAX, Pikachu ex (Ascended Heroes), Mega Charizard X ex, Zekrom ex, Reshiram ex, Mew ex, Charizard, Victini, Mega Darkrai ex og Vanillite." },
      { title: "Jackpot", text: "En slab, der er mindst 5.000 kr. værd. Ved to slabs: mindst én af dem er en jackpot.", one: "one_jack", two: "two_jack", extra: "5 slabs: Umbreon VMAX (23.601 kr.), Pikachu ex fra Ascended Heroes (8.995 kr.), Mega Charizard X ex (8.536 kr.), Zekrom ex (7.019 kr.) og Reshiram ex (5.799 kr.)." }
    ];
    var html = "";
    tiers.forEach(function (tier) {
      html += '<article class="rp-tier"><h3>' + tier.title + '</h3><p>' + tier.text + '</p>';
      html += oddsLine("1 slab", O.base[tier.one], O.ci[tier.one].p95);
      html += oddsLine("2 slabs", O.base[tier.two], O.ci[tier.two].p95);
      html += '<p class="rp-muted">' + tier.extra + '</p></article>';
    });
    html += '<article class="rp-tier"><h3>De helt store slabs</h3><p>Chancen for at få præcis denne slab.</p>';
    html += '<ul class="rp-tops">';
    html += '<li><strong>Umbreon VMAX</strong> · 23.601 kr. · 1 slab: 0,2 %, 1 ud af 600 · 2 slabs: 0,3 %, 1 ud af 300</li>';
    html += '<li><strong>Pikachu ex</strong>, Ascended Heroes · 8.995 kr. · 1 slab: 1 ud af 600 · 2 slabs: 1 ud af 300</li>';
    html += '<li><strong>Mega Charizard X ex</strong> · 8.536 kr. · 1 slab: 1 ud af 600 · 2 slabs: 1 ud af 300</li>';
    html += '</ul></article>';
    document.getElementById("odds").innerHTML = html;

    var waffle = "";
    slabs.forEach(function (s) {
      var cls = "w0";
      if (s.dkk >= 5000) cls = "w4";
      else if (s.dkk >= 2500) cls = "w3";
      else if (s.dkk >= 1500) cls = "w2";
      else if (s.dkk >= 750) cls = "w1";
      waffle += '<i class="' + cls + '" title="' + esc(cards[s.card].name + " · " + kr(s.dkk)) + '"></i>';
    });
    document.getElementById("waffle").innerHTML = waffle;
    document.getElementById("waffle-legend").innerHTML =
      '<span><i style="background:#d9d4cc"></i>Under 750 kr.</span>' +
      '<span><i style="background:#f5c542"></i>Mindst 750 kr.</span>' +
      '<span><i style="background:#7aa2ff"></i>Mindst 1.500 kr.</span>' +
      '<span><i style="background:#7c3aed"></i>Mindst 2.500 kr.</span>' +
      '<span><i style="background:#c58b12"></i>Mindst 5.000 kr.</span>';

    document.getElementById("typical").innerHTML =
      '<h3>Typisk får du…</h3>' +
      '<p>Den midterste slab er værd <strong>' + kr(median) + '</strong>. Halvdelen er mindre værd, og halvdelen er mere værd.</p>' +
      '<p>De kort, der er flest af i puljen:</p>' +
      '<ul class="rp-common">' +
      '<li>59 Treecko, PSA 10 · ca. 649 kr.</li>' +
      '<li>46 Sprigatito · ca. 952 kr.</li>' +
      '<li>29 Fennekin · ca. 550 kr.</li>' +
      '<li>29 Chimchar · ca. 250 kr.</li>' +
      '<li>28 Espeon ex · ca. 698 kr.</li>' +
      '</ul>';
  }


  var simPool = slabs.map(function (_, i) { return i; });
  var simPulls = [];
  var simOpen = false;

  function signedKr(v) {
    var n = Math.round(v);
    if (n > 0) return "+" + num(n) + " kr.";
    if (n < 0) return "−" + num(Math.abs(n)) + " kr.";
    return "0 kr.";
  }
  function drawOne() {
    if (!simPool.length) return null;
    var k = Math.floor(Math.random() * simPool.length);
    var idx = simPool[k];
    simPool.splice(k, 1);
    simPulls.push(idx);
    return idx;
  }
  function salesLinks(slab) {
    var c = cards[slab.card];
    var sales = salesFor(slab);
    if (!sales.length) {
      return '<a href="' + esc(expand(c.source)) + '" target="_blank" rel="noreferrer">Se priskilden</a>';
    }
    var latest = sales[0];
    var label = (c.sourceLinks || latest[3].indexOf("http") === 0) ? "Seneste salg" : "Seneste salg";
    return '<a href="' + esc(expand(latest[3])) + '" target="_blank" rel="noreferrer">' + label + " " + fullDate(latest[0]) + ": " + usd(latest[1]) + "</a>";
  }
  function renderSim() {
    var left = simPool.length;
    document.getElementById("sim-left").textContent = left + (left === 1 ? " slab tilbage" : " slabs tilbage");
    var buy = document.getElementById("sim-buy");
    var buy10 = document.getElementById("sim-buy10");
    buy.disabled = left === 0;
    buy10.disabled = left === 0;
    buy.textContent = simPulls.length ? "Simuler et køb til" : "Simuler et køb";
    var reveal = document.getElementById("sim-reveal");
    if (!simPulls.length) {
      reveal.innerHTML = '<p class="sim-empty">Tryk på “Simuler et køb” og se, hvad du trækker.</p>';
    } else {
      var idx = simPulls[simPulls.length - 1];
      var slab = slabs[idx];
      var c = cards[slab.card];
      var diff = slab.dkk - PRICE;
      var cls = diff > 0 ? "win" : diff < 0 ? "lose" : "even";
      reveal.innerHTML =
        '<div class="sim-card sim-flip">' +
          '<img src="' + imgFor(slab) + '" alt="' + esc(c.name) + '" width="220">' +
          '<div class="sim-info">' +
            '<div class="sim-name">' + esc(c.name) + (slab.grade === 8 ? ' <span class="rp-badge">PSA 8</span>' : "") + '</div>' +
            '<div class="sim-meta">' + esc(c.set) + " · " + esc(c.code) + " · PSA " + slab.grade + "</div>" +
            '<div class="sim-value">' + kr(slab.dkk) + "</div>" +
            '<div class="sim-diff ' + cls + '">' + signedKr(diff) + "</div>" +
            '<div class="sim-links">' + certHtml(slab) + " · " + salesLinks(slab) +
              ' · <button type="button" class="sim-details" data-idx="' + idx + '">Se detaljer</button></div>' +
          "</div>" +
        "</div>";
    }
    var hist = document.getElementById("sim-history");
    hist.innerHTML = simPulls.map(function (idx, n) {
      var slab = slabs[idx];
      var c = cards[slab.card];
      var diff = slab.dkk - PRICE;
      return '<button type="button" class="sim-thumb" data-idx="' + idx + '" title="' + esc(c.name + " · " + kr(slab.dkk)) + '">' +
        '<img src="' + imgFor(slab) + '" alt="' + esc(c.name) + '" loading="lazy" width="54">' +
        '<span class="' + (diff >= 0 ? "win" : "lose") + '">' + signedKr(diff) + "</span></button>";
    }).join("");
    var spent = simPulls.length * PRICE;
    var value = simPulls.reduce(function (a, idx) { return a + slabs[idx].dkk; }, 0);
    var profit = value - spent;
    var pcls = profit > 0 ? "win" : profit < 0 ? "lose" : "even";
    document.getElementById("sim-tally").innerHTML =
      '<div><span>Købt</span><strong>' + simPulls.length + "</strong></div>" +
      '<div><span>Betalt</span><strong>' + kr(spent) + "</strong></div>" +
      '<div><span>Værdi</span><strong>' + kr(value) + "</strong></div>" +
      '<div class="sim-profit ' + pcls + '"><span>Din profit</span><strong>' + signedKr(profit) + "</strong></div>";
  }
  function openSim() {
    var modal = document.getElementById("sim-modal");
    modal.hidden = false;
    simOpen = true;
    document.body.classList.add("sim-lock");
    renderSim();
    document.getElementById("sim-buy").focus();
  }
  function closeSim() {
    document.getElementById("sim-modal").hidden = true;
    simOpen = false;
    document.body.classList.remove("sim-lock");
    document.getElementById("sim-open").focus();
  }
  function buyN(n) {
    var last = null;
    for (var i = 0; i < n; i++) {
      var got = drawOne();
      if (got === null) break;
      last = got;
    }
    renderSim();
    var hist = document.getElementById("sim-history");
    hist.scrollLeft = hist.scrollWidth;
  }
  document.getElementById("sim-open").addEventListener("click", openSim);
  document.getElementById("sim-close").addEventListener("click", closeSim);
  document.getElementById("sim-backdrop").addEventListener("click", closeSim);
  document.getElementById("sim-buy").addEventListener("click", function () { buyN(1); });
  document.getElementById("sim-buy10").addEventListener("click", function () { buyN(10); });
  document.getElementById("sim-reset").addEventListener("click", function () {
    simPool = slabs.map(function (_, i) { return i; });
    simPulls = [];
    renderSim();
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && simOpen) closeSim();
  });
  document.getElementById("sim-modal").addEventListener("click", function (e) {
    var btn = e.target.closest("[data-idx]");
    if (!btn) return;
    var idx = Number(btn.getAttribute("data-idx"));
    closeSim();
    choose(idx, true);
  });
  renderSim();


  document.querySelectorAll(".bk-thumb").forEach(function (btn) {
    btn.addEventListener("click", function () {
      choose(Number(btn.getAttribute("data-idx")), true);
    });
  });

  renderStats();
  drawHist();
  drawPlot();
  renderDetail();
  renderList();
})();
