/* L'essaim : les 326 segments réels, dessinés en carrés qui changent de place.
   Une même forme sert à l'accueil et au mode présentation. */
(function () {
  "use strict";
  const doux = (x) => (x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2);
  const TEINTES = ["#74102d", "#861434", "#b72a4d", "#d3405e", "#e87586", "#f5aeb0", "#ffe9e7"];
  const teinte = (score) => TEINTES[Math.max(0, Math.min(6, Math.floor((score - 22) / 8.5)))];

  function creer(canvas, segments, { calme = false, surClic, surSurvol } = {}) {
    const ctx = canvas.getContext("2d"), points = segments.map((s, rang) => ({ s, rang, x: 0, y: 0, c: 0, a: 0, de: null, vers: null }));
    let L = 0, H = 0, forme = "grille", debut = 0, image = 0, survole = null, axe = 0;

    // Chaque forme donne une place, une taille et une opacité à chaque segment
    const FORMES = {
      grille() {
        const colonnes = Math.max(8, Math.round(Math.sqrt(points.length * L / H))), lignes = Math.ceil(points.length / colonnes), pas = Math.min(L / colonnes, H / lignes);
        const ordre = [...points].sort((a, b) => a.s.cat - b.s.cat || a.s.peau - b.s.peau || a.s.tranche - b.s.tranche);
        const x0 = (L - pas * colonnes) / 2, y0 = (H - pas * lignes) / 2;
        ordre.forEach((p, i) => { p.vers = { x: x0 + (i % colonnes + 0.5) * pas, y: y0 + (Math.floor(i / colonnes) + 0.5) * pas, c: pas * 0.8, a: 1 }; });
      },
      carte() {
        const m = 34, c = Math.max(8, Math.min(18, L / 46));
        for (const p of points) p.vers = { x: m + p.s.comp[0] / 100 * (L - m - 16), y: H - m - p.s.comp[1] / 100 * (H - m - 16), c: c * (0.6 + p.s.score / 100), a: 0.95 };
      },
      rang() {
        const cases = {}, min = 21, max = 89, nb = 34, large = (L - 20) / nb;
        const groupes = points.map((p) => Math.min(nb - 1, Math.max(0, Math.floor((p.s.score - min) / (max - min) * nb)))), haut = Math.max(...groupes.map((g) => groupes.filter((x) => x === g).length));
        const pas = Math.min(large, (H - 54) / haut);
        [...points].sort((a, b) => a.s.score - b.s.score).forEach((p) => {
          const g = groupes[p.rang], k = cases[g] = (cases[g] || 0) + 1;
          p.vers = { x: 10 + (g + 0.5) * large, y: H - 34 - (k - 0.5) * pas, c: Math.min(pas, large) * 0.84, a: p.s.score >= 65 ? 1 : 0.5 };
        });
        FORMES.seuil = 10 + (65 - min) / (max - min) * nb * large;
      },
      podium() {
        FORMES.rang();
        const c = Math.min(L, H) * 0.42;
        for (const p of points) p.vers = p.rang === 0 ? { x: L / 2, y: H * 0.44, c, a: 1 } : { x: p.vers.x, y: H - 34 - (H - 34 - p.vers.y) * 0.3, c: p.vers.c * 0.34, a: p.s.score >= 65 ? 0.9 : 0.4 };
      },
    };

    function dessiner(t) {
      const k = calme ? 1 : (t - debut) / 1000; let fini = true;
      ctx.clearRect(0, 0, L, H);
      const but = forme === "carte" || forme === "rang" ? 1 : 0; axe += (but - axe) * (calme ? 1 : 0.09); if (Math.abs(but - axe) > 0.01) fini = false;
      if (axe > 0.02) reperes();
      for (const p of points) {
        const avance = calme ? 1 : Math.max(0, Math.min(1, (k - p.rang * 0.0011) / 0.85)), e = doux(avance);
        if (avance < 1) fini = false;
        for (const q of ["x", "y", "c", "a"]) p[q] = p.de[q] + (p.vers[q] - p.de[q]) * e;
      }
      // Les meilleurs segments sont dessinés en dernier, donc au-dessus
      for (let i = points.length - 1; i >= 0; i--) carre(points[i], points[i] === survole);
      if (forme === "podium" && points[0].c > 60) {
        const p = points[0]; ctx.globalAlpha = p.a; ctx.fillStyle = "#5c0a22"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.font = `800 ${p.c * 0.42}px Anybody, sans-serif`; ctx.fillText(String(Math.round(p.s.score)), p.x, p.y - p.c * 0.04);
        ctx.font = `500 ${Math.max(12, p.c * 0.085)}px Figtree, sans-serif`; ctx.fillText("sur 100", p.x, p.y + p.c * 0.27);
      }
      ctx.globalAlpha = 1; image = fini ? 0 : requestAnimationFrame(dessiner);
    }
    function carre(p, vise) {
      const c = p.c * (vise ? 1.5 : 1), r = c * 0.24;
      ctx.globalAlpha = p.a; ctx.fillStyle = teinte(p.s.score); ctx.beginPath(); ctx.roundRect(p.x - c / 2, p.y - c / 2, c, c, r); ctx.fill();
      if (vise) { ctx.lineWidth = 3; ctx.strokeStyle = "#fff"; ctx.stroke(); }
    }
    function reperes() {
      ctx.globalAlpha = axe; ctx.strokeStyle = "#ffffff55"; ctx.fillStyle = "#ffe9e7"; ctx.lineWidth = 1; ctx.font = "500 14px Figtree, sans-serif"; ctx.textBaseline = "alphabetic";
      if (forme === "carte") {
        ctx.beginPath(); ctx.moveTo(26, 10); ctx.lineTo(26, H - 26); ctx.lineTo(L - 6, H - 26); ctx.stroke();
        ctx.textAlign = "right"; ctx.fillText("Plus d'avis", L - 8, H - 8);
        ctx.save(); ctx.translate(16, 12); ctx.rotate(-Math.PI / 2); ctx.fillText("Clientes plus déçues", 0, 0); ctx.restore();
      } else if (forme === "rang") {
        ctx.beginPath(); ctx.moveTo(10, H - 28); ctx.lineTo(L - 10, H - 28); ctx.stroke();
        ctx.setLineDash([5, 5]); ctx.strokeStyle = "#fff"; ctx.beginPath(); ctx.moveTo(FORMES.seuil, 24); ctx.lineTo(FORMES.seuil, H - 28); ctx.stroke(); ctx.setLineDash([]);
        ctx.textAlign = FORMES.seuil > L * 0.6 ? "right" : "left"; ctx.fillText("65 : prioritaire", FORMES.seuil + (FORMES.seuil > L * 0.6 ? -8 : 8), 34);
        ctx.textAlign = "left"; ctx.fillText("Score faible", 10, H - 8); ctx.textAlign = "right"; ctx.fillText("Score élevé", L - 10, H - 8);
      }
    }
    const lancer = () => { if (!image) image = requestAnimationFrame(dessiner); };
    function aller(nom, direct) {
      forme = nom; FORMES[nom](); debut = performance.now();
      for (const p of points) p.de = direct ? { ...p.vers } : { x: p.x, y: p.y, c: p.c, a: p.a };
      lancer();
    }
    function mesurer() {
      const r = canvas.getBoundingClientRect(); if (!r.width || !r.height) return;
      const zoom = Math.min(2, devicePixelRatio || 1); L = r.width; H = r.height; canvas.width = L * zoom; canvas.height = H * zoom; ctx.setTransform(zoom, 0, 0, zoom, 0, 0); aller(forme, true);
    }
    const sous = (ev) => { const r = canvas.getBoundingClientRect(), x = ev.clientX - r.left, y = ev.clientY - r.top; return points.find((p) => p.a > 0.3 && Math.abs(p.x - x) <= p.c / 2 + 2 && Math.abs(p.y - y) <= p.c / 2 + 2) || null; };
    canvas.addEventListener("pointermove", (ev) => { const p = sous(ev); if (p !== survole) { survole = p; canvas.style.cursor = p && surClic ? "pointer" : ""; surSurvol?.(p?.s || null); lancer(); } });
    canvas.addEventListener("pointerleave", () => { survole = null; surSurvol?.(null); lancer(); });
    canvas.addEventListener("click", (ev) => { const p = sous(ev); if (p) surClic?.(p.s); });
    const veille = new ResizeObserver(mesurer); veille.observe(canvas); mesurer();
    return { aller: (nom) => nom !== forme && L && aller(nom), get forme() { return forme; }, detruire() { veille.disconnect(); cancelAnimationFrame(image); image = 1; } };
  }
  window.LaunchEssaim = { creer };
})();
