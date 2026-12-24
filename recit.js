/* Le récit : histoire animée de l'accueil et mode présentation. */
window.LaunchRecit = function (o) {
  "use strict";
  const { M, d, $, $$, esc, nombre, dec, pct, calme, typo } = o;
  const segments = M.segments(), top = segments[0], concept = M.concept(top), prioritaires = segments.filter((s) => s.score >= 65).length, tout = M.kpi(), reproches = M.plaintes();
  const nomTop = `${d.categories_fr[top.cat]} pour peau ${d.peaux[top.peau].toLowerCase()}`;

  /* ---------- Accueil : l'essaim change de forme pendant le défilement ---------- */
  const PAS = [
    ["carte", "Chacun prend sa place", "Les mêmes carrés, rangés autrement. À droite, beaucoup d'avis. En haut, des clientes déçues. Les bonnes idées se trouvent là où les deux se rejoignent."],
    ["rang", `${prioritaires} passent la barre`, "Le score ajoute deux critères : peu de concurrents et des avis qui augmentent. À partir de 65 sur 100, le segment est prioritaire."],
    ["podium", "Une piste sort du lot", `${esc(nomTop)}, ${M.prixTexte(top.tranche)}. Prix conseillé : ${concept.prix} $. Défaut à éviter : ${esc((concept.eviter[0]?.nom || "").toLowerCase())}.${top.nbProduits < 5 ? ` Avec ${top.nbProduits} produits seulement, elle reste à confirmer.` : ""}`],
  ];
  function accueil() {
    const z = $("#histoire"); if (!z) return;
    $("#histoire-pas").innerHTML = PAS.map(([, t, x], i) => `<li data-pas="${i}"><div><h2>${typo(t)}</h2><p>${typo(x)}</p>${i === PAS.length - 1 ? '<a class="b b-clair" href="#recommandations">Voir toutes les pistes</a>' : ""}</div></li>`).join("");
    const e = window.LaunchEssaim.creer($("#histoire-essaim"), segments, { calme, surClic: (s) => o.ouvrirStudio(s), surSurvol: (s) => { $("#histoire-legende").textContent = s ? `${M.nomSegment(s)} : ${dec(s.score, 0)} sur 100` : ""; } });
    const veille = new IntersectionObserver((l) => { for (const x of l) if (x.isIntersecting) { e.aller(PAS[+x.target.dataset.pas][0]); $$("#histoire-pas li").forEach((li) => li.classList.toggle("vu", li === x.target)); } }, { rootMargin: "-45% 0px -45% 0px" });
    $$("#histoire-pas li").forEach((li) => veille.observe(li));
  }

  /* ---------- Mode présentation ---------- */
  const barres = (l, max, format) => `<div class="p-barres">${l.map(([n, v], i) => `<div style="--i:${i};--w:${v / max * 100}%"><span>${esc(n)}</span><i></i><b>${format(v)}</b></div>`).join("")}</div>`;
  const courbe = () => {
    const s = M.tendance(), v = s.valeurs.map((_, i) => (s.valeurs[i] + (s.valeurs[i - 1] ?? s.valeurs[i]) + (s.valeurs[i - 2] ?? s.valeurs[i])) / 3), m = Math.max(...v), n = v.length;
    return `<svg class="p-courbe" viewBox="0 0 640 320" role="img" aria-label="Avis par mois de ${s.mois[0]} à ${s.mois[n - 1]}"><polyline pathLength="1" points="${v.map((x, i) => `${(i / (n - 1) * 640).toFixed(1)},${(306 - x / m * 290).toFixed(1)}`).join(" ")}"/></svg><p class="p-note">Avis par mois, de ${s.mois[0].slice(0, 4)} à ${s.mois[n - 1].slice(0, 4)}</p>`;
  };
  const SCENES = [
    { titre: "Quel soin lancer ?", texte: "Une petite marque choisit souvent à l'intuition. LaunchIQ choisit avec ce que les clientes écrivent.", essaim: "grille" },
    { titre: `${nombre(tout.n)} avis analysés`, compte: tout.n, texte: `${nombre(tout.nbProduits)} produits, ${nombre(tout.nbMarques)} marques. ${nombre(d.qualite.avis_doublons)} doublons écartés. Chaque ligne retirée est comptée.`, visuel: courbe },
    { titre: "Un entrepôt en étoile", texte: "Python nettoie, l'entrepôt range. Power BI, le site et l'assistant lisent les mêmes tables.", visuel: () => o.etoile() },
    { titre: `« ${reproches[0].nom} »`, texte: `C'est le premier reproche des clientes : ${pct(reproches[0].part)} des avis. ${reproches[0].conseil}`, visuel: () => barres(reproches.slice(0, 7).map((p) => [p.nom, p.part * 100]), reproches[0].part * 100, (v) => dec(v, 1) + " %") },
    { titre: "Quatre critères, un score", texte: `Exemple : ${nomTop}, ${M.prixTexte(top.tranche)}. Demande 35 %, insatisfaction 30 %, faible concurrence 20 %, dynamique 15 %. Résultat : ${dec(top.score, 0)} sur 100.`, visuel: () => barres(M.CRITERES.map((c, i) => [c, top.comp[i]]), 100, (v) => dec(v, 0)) },
    { titre: `${prioritaires} segments sur ${segments.length} passent la barre`, texte: "Les poids ont été changés 300 fois pour vérifier que le haut du classement tient.", essaim: "rang" },
    { titre: nomTop, texte: `Prix conseillé : ${concept.prix} $. Actifs à étudier : ${concept.actifs.map((a) => a.nom).join(", ")}. À éviter : ${concept.eviter.map((p) => p.nom.toLowerCase()).join(", ")}.`, essaim: "podium" },
    { titre: "Ce que l'outil ne dit pas", texte: "Une bonne décision garde ces limites en tête.", visuel: () => `<ul class="p-limites">${["Un avis montre un intérêt, pas une vente.", "Les données viennent d'un seul vendeur, surtout américain, jusqu'en mars 2023.", "Un actif lié à une bonne note n'en est pas la cause.", "Pour la Tunisie, il faut des avis et des prix tunisiens."].map((t, i) => `<li style="--i:${i}">${t}</li>`).join("")}</ul>` },
  ];
  let scene = 0, essaim = null, auto = null;
  function presenter() {
    const f = $("#presentation"); scene = 0;
    f.innerHTML = `<div class="p-scene"><div class="p-texte" id="p-texte" aria-live="polite"></div><div class="p-visuel"><canvas id="p-essaim" aria-hidden="true"></canvas><div id="p-visuel"></div></div></div>
      <footer class="p-pied"><button type="button" class="b b-clair" data-scene="avant">Précédent</button><button type="button" class="b b-clair" data-scene="apres">Suivant</button><button type="button" class="b p-nu" data-scene="auto" aria-pressed="false">Lecture automatique</button><div class="p-points" aria-hidden="true">${SCENES.map(() => "<i></i>").join("")}</div><span id="p-numero"></span><button type="button" class="b p-nu" data-scene="fin">Quitter</button></footer>`;
    f.showModal(); f.requestFullscreen?.().catch(() => { /* plein écran refusé : la fenêtre suffit */ });
    essaim = window.LaunchEssaim.creer($("#p-essaim"), segments, { calme }); montrer(0);
  }
  function montrer(i) {
    scene = Math.max(0, Math.min(SCENES.length - 1, i)); const s = SCENES[scene], t = $("#p-texte"), v = $("#p-visuel"), c = $("#p-essaim");
    t.innerHTML = `<h2>${typo(s.titre)}</h2><p>${typo(s.texte)}</p>`; t.classList.remove("entre-scene"); void t.offsetWidth; t.classList.add("entre-scene");
    if (s.compte && !calme) { const h = $("h2", t), t0 = performance.now(), pas = (x) => { if (!h.isConnected) return; const k = Math.min(1, (x - t0) / 1300); h.textContent = `${nombre(Math.round(s.compte * (1 - (1 - k) ** 4)))} avis analysés`; if (k < 1) requestAnimationFrame(pas); }; requestAnimationFrame(pas); }
    c.classList.toggle("cache", !s.essaim); if (s.essaim) essaim.aller(s.essaim);
    v.innerHTML = s.visuel ? s.visuel() : ""; v.classList.toggle("vide-visuel", !s.visuel);
    $$(".p-points i").forEach((p, k) => p.classList.toggle("fait", k <= scene)); $("#p-numero").textContent = `${scene + 1} sur ${SCENES.length}`;
    $('[data-scene="avant"]').disabled = !scene; $('[data-scene="apres"]').disabled = scene === SCENES.length - 1; if (scene === SCENES.length - 1) arreter();
  }
  function arreter() { clearInterval(auto); auto = null; const b = $('[data-scene="auto"]'); if (b) { b.setAttribute("aria-pressed", "false"); b.textContent = "Lecture automatique"; } }
  function piloter(ordre) {
    if (ordre === "fin") return $("#presentation").close();
    if (ordre === "auto") { if (auto) return arreter(); if (scene === SCENES.length - 1) montrer(0); auto = setInterval(() => montrer(scene + 1), 7000); const b = $('[data-scene="auto"]'); b.setAttribute("aria-pressed", "true"); b.textContent = "Arrêter la lecture"; return; }
    arreter(); montrer(scene + (ordre === "apres" ? 1 : -1));
  }
  const f = $("#presentation");
  f.addEventListener("close", () => { arreter(); essaim?.detruire(); essaim = null; if (document.fullscreenElement) document.exitFullscreen().catch(() => { /* déjà fermé */ }); f.innerHTML = ""; });
  document.addEventListener("keydown", (ev) => {
    if (!f.open) return;
    const k = { ArrowRight: "apres", PageDown: "apres", ArrowLeft: "avant", PageUp: "avant" }[ev.key] || (ev.key === " " && ev.target.tagName !== "BUTTON" ? "apres" : null);
    if (k) { ev.preventDefault(); piloter(k); }
  });
  return { accueil, presenter, piloter };
};
