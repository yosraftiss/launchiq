/* Interface de LaunchIQ : pages, navigation, assistant, projets et exports. */
{
  "use strict";
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const { nombre, dec, pct, plat } = LaunchAssistant, X = LaunchExports;
  const calme = matchMedia("(prefers-reduced-motion:reduce)").matches;
  const signe = (x, k = 1) => x == null ? "–" : (x >= 0 ? "+" : "−") + pct(Math.abs(x), k);
  const dollars = (p) => dec(p, p % 1 ? 2 : 0) + " $";
  let M, A, d, P, R, graphes = [], api = null;

  const ICONES = {
    recommandations: '<path d="M12 3l2.6 5.6 6 .8-4.4 4.2 1.1 6L12 16.7 6.7 19.6l1.1-6L3.4 9.4l6-.8z"/>', assistant: '<path d="M4 5h16v11H10l-5 4v-4H4z"/><path d="M8.5 10.5h7"/>', tableau: '<path d="M4 19V9M10 19V5M16 19v-7M21 19H3"/>', ingredients: '<path d="M12 3.5c3.4 4 5.5 6.8 5.5 9.8a5.5 5.5 0 0 1-11 0c0-3 2.1-5.8 5.5-9.8z"/><path d="M9.5 14a2.6 2.6 0 0 0 2.5 2.3"/>', powerbi: '<path d="M5 20v-7h4v7M9 20V9h5v11M14 20V4h5v16M3 20h18"/>', demarche: '<circle cx="5.5" cy="6" r="2.5"/><circle cx="18.5" cy="12" r="2.5"/><circle cx="5.5" cy="18" r="2.5"/><path d="M8 6h5a3 3 0 0 1 3 3v.6M8 18h5a3 3 0 0 0 3-3v-.6"/>', menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    opportunites: '<circle cx="8" cy="15" r="4"/><circle cx="17" cy="8" r="2.6"/><circle cx="18" cy="17" r="1.6"/><circle cx="7" cy="5" r="1.4"/>', studio: '<path d="M9 3h6M10 3v6l-5.5 9.5A1.7 1.7 0 0 0 6 21h12a1.7 1.7 0 0 0 1.5-2.5L14 9V3"/><path d="M7.5 15h9"/>',
    reproches: '<path d="M12 4l9 16H3z"/><path d="M12 10v4.5M12 17.3v.1"/>', concurrents: '<path d="M7 9h10l1.2 11.5H5.8z"/><path d="M9 9V6.5a3 3 0 0 1 6 0V9"/>', projets: '<path d="M3.5 6.5h6l2 2.5h9v10.5h-17z"/>', exports: '<path d="M12 4v11M7.5 11 12 15.5 16.5 11M4 20h16"/>', verification: '<path d="M4 12.5 9.5 18 20 6.5"/>',
  };
  const icone = (n) => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONES[n]}</svg>`;
  const GROUPES = [["Analyser", ["tableau", "opportunites", "reproches", "ingredients", "concurrents"]], ["Décider", ["recommandations", "studio", "projets"]], ["Partager", ["assistant", "exports", "powerbi"]], ["Le projet", ["demarche", "verification"]]];
  const PAGES = { tableau: "Tableau de bord", opportunites: "Opportunités", reproches: "Reproches", ingredients: "Ingrédients", concurrents: "Concurrents", recommandations: "Recommandations", studio: "Studio", projets: "Projets", assistant: "Assistant", exports: "Exports", powerbi: "Power BI", demarche: "Démarche", verification: "Vérification" };

  /* ---------- État gardé dans le navigateur ---------- */
  const SANS_SERVEUR = location.hostname.endsWith("github.io"); // site seul : pas de comptes, les projets restent dans le navigateur
  const lireLocal = (c, v) => { try { return { ...v, ...JSON.parse(localStorage.getItem("launchiq." + c) || "{}") }; } catch { return v; } };
  const ecrireLocal = (c, v) => { try { localStorage.setItem("launchiq." + c, JSON.stringify(v)); } catch { /* navigation privée */ } };
  const E = {
    filtre: {}, poids: [35, 30, 20, 15], profil: lireLocal("profil", { strategie: "equilibre", peau: null, cat: null, tranches: [], prudent: true, refus: [] }),
    idee: lireLocal("idee", { cat: null, peau: null, prix: 25, actifs: [] }), chats: lireLocal("chats", { liste: [], actif: null }), projets: lireLocal("projets", { liste: [] }).liste, compte: null, tri: ["n", -1], recherche: "",
  };
  const garder = (c) => ecrireLocal(c, E[c]);

  /* ---------- Petits outils d'interface ---------- */
  /* Espaces insécables françaises : pas de « » » ni de « $ » seuls en début de ligne */
  const typo = (h) => h.replace(/« /g, "«\u00a0").replace(/ (?=[»%$?!:](?:[\s<.,)]|$))/g, "\u00a0");
  function dire(texte) { const p = document.createElement("p"); p.textContent = texte; $("#messages").append(p); setTimeout(() => p.remove(), 4200); }
  const teinte = (s) => { const i = s == null ? 0 : s >= 72 ? 4 : s >= 62 ? 3 : s >= 50 ? 2 : s >= 36 ? 1 : 0; return `--t:var(--s${i});--tt:var(--e${i})`; };
  const barres = (lignes, { max, unite = "", decimales = 1 } = {}) => { const m = max || Math.max(...lignes.map((l) => l.valeur)); return `<div class="barres">${lignes.map((l) => `<div class="l ${lignes.some((x) => x.actif) && !l.actif ? "faible" : ""}"><span>${esc(l.nom)}</span><span class="p"><i style="--w:${Math.max(1, l.valeur / m * 100).toFixed(1)}%"></i></span><b>${dec(l.valeur, max === 100 ? 0 : decimales)}${unite}</b></div>`).join("")}</div>`; };
  const options = (liste, choisi, tous) => (tous ? `<option value="">${tous}</option>` : "") + liste.map(([v, n]) => `<option value="${v}" ${v === choisi ? "selected" : ""}>${esc(n)}</option>`).join("");
  const listeCats = (soins) => d.categories_fr.map((n, i) => [i, n]).filter(([i]) => !soins || d.soin[i]).sort((a, b) => a[1].localeCompare(b[1], "fr"));
  const listePeaux = () => d.peaux.map((n, i) => [i, n]).filter(([i]) => i !== M.PEAU_INCONNUE);
  const menuExport = (id, png) => `<details class="menu-export"><summary>Exporter</summary><div>${["PDF", "Excel", "CSV", "JSON", ...(png ? ["Image"] : [])].map((f) => `<button type="button" data-export="${id}" data-format="${f}">${f}</button>`).join("")}</div></details>`;
  const tete = (titre, texte, exp, png) => `<div class="bloc-tete"><div><h2>${titre}</h2>${texte ? `<p>${texte}</p>` : ""}</div>${exp ? menuExport(exp, png) : ""}</div>`;
  const choix = (nom, legende, liste, choisis, type = "radio") => `<fieldset class="choix"><legend>${legende}</legend>${liste.map(([v, n, aide]) => `<label title="${esc(aide || "")}"><input type="${type}" name="${nom}" value="${v}" ${choisis.includes(v) ? "checked" : ""}><span>${esc(n)}</span></label>`).join("")}</fieldset>`;
  const chiffres = (l) => `<div class="chiffres">${l.map(([n, v, brut, f]) => `<div><b ${brut != null ? `data-compte="${brut}" data-f="${f}"` : ""}>${v}</b><span>${n}</span></div>`).join("")}</div>`;
  const FORMATS = { nombre, dec: (v) => dec(v), pct: (v) => pct(v), signe: (v) => signe(v), prix: (v) => dec(v, 0) + " $" };
  function compter(racine) {
    if (calme) return;
    for (const b of $$("[data-compte]", racine)) { const fin = +b.dataset.compte, f = FORMATS[b.dataset.f], t0 = performance.now(); const pas = (t) => { if (!b.isConnected) return; const k = Math.min(1, (t - t0) / 700); b.textContent = f(fin * (1 - (1 - k) ** 3)); if (k < 1) requestAnimationFrame(pas); else b.textContent = f(fin); }; requestAnimationFrame(pas); }
  }
  const sonde = document.createElement("i"); sonde.hidden = true; document.body.append(sonde);
  const couleur = (n) => { sonde.style.color = `var(--${n})`; return getComputedStyle(sonde).color; };
  function habiller(opt) {
    const encre = couleur("encre"), doux = couleur("doux"), trait = couleur("trait");
    const axe = (a) => a && ({ ...a, axisLine: { lineStyle: { color: trait } }, axisTick: { show: false }, axisLabel: { color: doux, fontSize: 13, ...(a.type === "value" && { formatter: (v) => v.toLocaleString("fr-FR") }), ...a.axisLabel }, splitLine: { lineStyle: { color: trait }, show: a.type === "value", ...a.splitLine }, nameTextStyle: { color: doux, fontSize: 13 } });
    return { textStyle: { fontFamily: "Figtree, sans-serif" }, animation: !calme, animationDuration: 700, backgroundColor: "transparent", aria: { enabled: true }, ...opt, ...(opt.xAxis && { xAxis: axe(opt.xAxis), yAxis: axe(opt.yAxis) }), tooltip: { backgroundColor: couleur("fond"), borderColor: trait, textStyle: { color: encre, fontFamily: "Figtree, sans-serif" }, confine: true, ...opt.tooltip } };
  }
  function graphe(id, opt, clic) {
    const el = document.getElementById(id); if (!el || !window.echarts) return null;
    const g = echarts.init(el, null, { renderer: "canvas" }); g.setOption(habiller(opt)); if (clic) g.on("click", clic); graphes.push(g); return g;
  }
  // Garde le même graphique et change ses données : ECharts anime le passage
  const changer = (g, opt, fusion = false) => g?.setOption(habiller(opt), !fusion);
  const nettoyer = () => { graphes.forEach((g) => g.dispose()); graphes = []; };
  addEventListener("resize", () => graphes.forEach((g) => g.resize()));
  matchMedia("(prefers-color-scheme:dark)").addEventListener("change", () => M && !$("#appli").hidden && afficher(false));

  /* ---------- Tables à exporter ---------- */
  const col = (nom, cle, format) => ({ nom, cle, format });
  const TABLES = {
    segments: () => ({ titre: "Opportunités", colonnes: [col("Catégorie", "c"), col("Peau", "p"), col("Prix", "t"), col("Score", "score", "nombre"), col("Verdict", "v"), col("Avis", "n", "nombre"), col("Produits", "nbProduits", "nombre"), col("Note ajustée", "note", "dec"), col("Évolution", "croissance", "pct"), col("Confiance", "conf")], lignes: M.segments(E.filtre, E.poids).map((s) => ({ ...s, c: d.categories_fr[s.cat], p: d.peaux[s.peau], t: d.tranches[s.tranche], v: M.verdict(s.score), conf: M.confiance(s) })) }),
    recommandations: () => ({ titre: "Recommandations", colonnes: [col("Produit à étudier", "nom"), col("Score", "score", "nombre"), col("Confiance", "confiance"), col("Prix conseillé", "px", "prix"), col("Actifs", "act"), col("À éviter", "ev"), col("Avis", "n", "nombre"), col("Produits", "nbProduits", "nombre")], lignes: recos().map((r) => ({ ...r, px: r.concept.prix, act: r.concept.actifs.map((a) => a.nom).join(", "), ev: r.concept.eviter.map((a) => a.nom).join(", ") })) }),
    reproches: () => ({ titre: "Reproches", colonnes: [col("Reproche", "nom"), col("Avis", "n", "nombre"), col("Part des avis", "part", "pct"), col("Conseil", "conseil")], lignes: M.plaintes(E.filtre) }),
    marques: () => ({ titre: "Marques", colonnes: [col("Marque", "nom"), col("Avis", "n", "nombre"), col("Part des avis", "part", "pct"), col("Produits", "nbProduits", "nombre"), col("Note", "note", "dec"), col("Prix médian", "prix", "prix")], lignes: M.marques(E.filtre) }),
    produits: () => ({ titre: "Produits", colonnes: [col("Produit", "nom"), col("Marque", "m"), col("Catégorie", "c"), col("Prix", "prix", "prix"), col("Avis", "n", "nombre"), col("Note", "note", "dec"), col("Recommandent", "reco", "pct"), col("Actifs", "act")], lignes: produitsFiltres().map((p) => ({ ...p, m: d.marques[p.marque], c: d.categories_fr[p.cat], act: p.actifs.map((a) => d.actifs[a]).join(", ") })) }),
    actifs: () => ({ titre: "Actifs", colonnes: [col("Actif", "nom"), col("Écart de note", "ecart", "dec"), col("Borne basse", "bas", "dec"), col("Borne haute", "haut", "dec"), col("Produits", "nbProduits", "nombre"), col("Conclusion", "conclusion")], lignes: M.effetActifs(E.filtre.cat) }),
    mois: () => { const s = M.tendance(E.filtre.cat); return { titre: "Avis par mois", colonnes: [col("Mois", "m"), col("Avis", "v", "nombre")], lignes: s.mois.map((m, i) => ({ m, v: s.valeurs[i] })) }; },
    categories: () => ({ titre: "Catégories", colonnes: [col("Catégorie", "nom"), col("Avis", "n", "nombre"), col("Note", "note", "dec"), col("Recommandent", "reco", "pct"), col("Avec reproche", "tauxPlainte", "pct"), col("Produits", "nbProduits", "nombre"), col("Prix médian", "prixMedian", "prix"), col("Évolution", "croissance", "pct")], lignes: categoriesTriees() }),
    projets: () => ({ titre: "Projets", colonnes: [col("Projet", "titre"), col("Segment", "nom"), col("Prix", "prix", "prix"), col("Score", "score", "nombre"), col("Verdict", "verdict"), col("Statut", "statut"), col("Note", "note")], lignes: E.projets.map((p) => { const s = M.simuler(p.idee); return { titre: p.titre, nom: s.nom, prix: p.idee.prix, score: s.score, verdict: s.verdict, statut: p.statut, note: p.note }; }) }),
  };
  async function exporter(id, format, bouton) {
    try {
      const n = (x, e) => `launchiq_${x}_${X.jour()}.${e}`;
      if (id === "rapport") await X.enregistrer(n("rapport", "pdf"), X.pdfRapport(M, E.profil));
      else if (id === "classeur") await X.enregistrer(n("classeur", "xlsx"), X.excel(["recommandations", "segments", "produits", "marques", "reproches", "actifs", "categories", "mois", ...(E.projets.length ? ["projets"] : [])].map((t) => TABLES[t]())));
      else if (id === "conversation") { const c = chatActif(); if (!c || !c.messages.length) return dire("La conversation est vide."); await X.enregistrer(n("conversation", "pdf"), X.pdfConversation(c.messages)); }
      else if (id === "idee") { const s = M.simuler(E.idee); await X.enregistrer(n("fiche", "pdf"), X.pdfConcept(M, s)); }
      else if (format === "Image") { const g = graphes.find((x) => x.getDom().dataset.table === id); if (!g) return; const b = await (await fetchData(g.getDataURL({ type: "png", pixelRatio: 2, backgroundColor: couleur("fond") }))); await X.enregistrer(n(id, "png"), b); }
      else {
        const t = TABLES[id](); if (!t.lignes.length) return dire("Rien à exporter avec ces filtres.");
        if (format === "PDF") await X.enregistrer(n(id, "pdf"), X.pdfTable(t)); if (format === "Excel") await X.enregistrer(n(id, "xlsx"), X.excel([t]));
        if (format === "CSV") await X.enregistrer(n(id, "csv"), X.csv(t), "text/csv;charset=utf-8"); if (format === "JSON") await X.enregistrer(n(id, "json"), X.json(t), "application/json");
      }
      dire("Fichier prêt.");
    } catch (e) { console.error(e); dire(e?.message?.includes("disponible") ? e.message : "Le fichier n'a pas été enregistré. Réessaie."); }
    bouton?.closest("details")?.removeAttribute("open");
  }
  const fetchData = async (url) => { const [, b] = url.split(","), t = atob(b); return new Blob([Uint8Array.from(t, (c) => c.charCodeAt(0))], { type: "image/png" }); };
  let pdfPret = null; // la bibliothèque PDF (450 Ko) est chargée au premier besoin
  const charger = (src) => new Promise((ok, non) => { const s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = () => non(new Error("La création de PDF n'est pas disponible.")); document.body.append(s); });
  const avecPdf = () => pdfPret ||= charger("libs/jspdf.umd.min.js").then(() => charger("libs/jspdf.plugin.autotable.min.js"));

  /* ---------- Données dérivées ---------- */
  const cle = (s) => [s.cat, s.peau, s.tranche].join("-");
  function recos() { const p = E.profil; return M.recommander(p, 6 + p.refus.length).filter((r) => !p.refus.includes(cle(r))).slice(0, 6); }
  function categoriesTriees(f = E.filtre) { return d.categories_fr.map((nom, cat) => ({ nom, cat, ...M.kpi({ ...f, cat }) })).filter((c) => c.n >= 30).sort((a, b) => b.n - a.n); }
  function produitsFiltres() { const q = plat(E.recherche).split(" ").filter(Boolean), [c, s] = E.tri; const l = M.produits(E.filtre).filter((p) => { if (!q.length) return true; const t = plat(p.nom + " " + d.marques[p.marque]); return q.every((m) => t.includes(m)); }); return l.sort((a, b) => (typeof a[c] === "string" ? a[c].localeCompare(b[c]) : (a[c] ?? -1) - (b[c] ?? -1)) * s || b.n - a.n); }
  const filtres = (quoi = "cat peau tranche") => `<form class="filtres" id="filtres">${quoi.includes("cat") ? `<label class="champ">Catégorie<select id="f-cat" name="cat">${options(listeCats(), E.filtre.cat, "Toutes")}</select></label>` : ""}${quoi.includes("peau") ? `<label class="champ">Type de peau<select id="f-peau" name="peau">${options(d.peaux.map((n, i) => [i, n]), E.filtre.peau, "Tous")}</select></label>` : ""}${quoi.includes("tranche") ? `<label class="champ">Prix<select id="f-tranche" name="tranche">${options(d.tranches.map((n, i) => [i, n]), E.filtre.tranche, "Tous")}</select></label>` : ""}${Object.values(E.filtre).some((x) => x != null) ? '<button type="button" class="b b-nu" data-action="effacer-filtres">Effacer les filtres</button>' : ""}</form>`;

  /* ---------- Pages ---------- */
  const VUES = {
    recommandations() {
      const p = E.profil, l = recos();
      return { html: `<h1>${l[0] ? "Que lancer ? Commence par ces pistes." : "Aucune piste avec ces choix"}</h1><p class="chapo">Règle ton profil : le classement change aussitôt. Une piste refusée est remplacée par la suivante.</p>
        <form class="profil" id="profil">${choix("strategie", "Ta stratégie", Object.entries(M.POIDS).map(([k, v]) => [k, v.nom, v.aide]), [p.strategie])}
        <div class="rang">${choix("tranches", "Prix de vente", d.tranches.map((n, i) => [i, n]), p.tranches, "checkbox")}</div>
        <div class="rang"><label class="champ">Catégorie<select id="p-cat" name="cat">${options(listeCats(true), p.cat, "Toutes les catégories de soin")}</select></label><label class="champ">Type de peau<select id="p-peau" name="peau">${options(listePeaux(), p.peau, "Tous les types")}</select></label>${choix("prudent", "Fiabilité", [["oui", "Écarter les pistes fragiles"]], p.prudent ? ["oui"] : [], "checkbox")}</div></form>
        ${l.length ? `<div class="bloc-tete"><div><h2>${M.POIDS[p.strategie].nom} : ${l.length} pistes</h2><p>${M.POIDS[p.strategie].aide}.</p></div>${p.refus.length ? `<button type="button" class="b b-nu" data-action="oublier-refus">Revoir les ${p.refus.length} refusées</button>` : ""}<button type="button" class="b b-doux" data-export="rapport">Rapport PDF</button>${menuExport("recommandations")}</div><div class="recos">${l.map(carteReco).join("")}</div>` : `<div class="vide"><p>Aucun segment n'a assez d'avis avec ces choix. Élargis le prix ou la catégorie.</p><button type="button" class="b" data-action="remettre-profil">Remettre le profil de départ</button></div>`}` };
    },
    assistant() {
      const c = chatActif(), liste = E.chats.liste;
      const idees = ["Je veux lancer un sérum à 25 $ pour peau grasse", "Quelles catégories progressent le plus ?", "Compare le rétinol et la vitamine C", "Produits similaires à Soy Hydrating Gentle Face Cleanser"];
      return { html: `<div class="dialogue"><section class="fil"><div class="bulles" id="bulles" aria-live="polite">${c && c.messages.length ? c.messages.map((m, i) => message(m, i)).join("") : `<div class="accueil-chat"><h1>Pose ta question sur le marché du soin</h1><p class="note">Je réponds avec les chiffres de ${nombre(M.kpi().n)} avis. Tu peux enchaîner : « et pour peau sèche ? ».</p><div class="suites">${["Recommande-moi un produit à lancer", ...idees].map((s) => `<button type="button" data-demander="${esc(s)}">${esc(s)}</button>`).join("")}</div></div>`}</div>
        <div class="saisie"><form id="demande"><label class="evite" for="question">Ta question</label><textarea id="question" rows="1" maxlength="300" placeholder="Écris ta question"></textarea><button class="b" type="submit">Envoyer</button></form></div></section>
        <aside class="cote" aria-label="Conversations"><button type="button" class="b" data-action="nouveau-chat">Nouvelle conversation</button><div><h2>Conversations</h2><div class="fils">${liste.length ? liste.slice(0, 8).map((x) => `<button type="button" data-chat="${x.id}" ${x.id === E.chats.actif ? 'aria-current="true"' : ""}>${esc(x.titre)}</button>`).join("") : '<p class="note">Elles apparaîtront ici.</p>'}</div></div><div class="idees"><h2>À essayer</h2>${idees.map((s) => `<button type="button" data-demander="${esc(s)}">${esc(s)}</button>`).join("")}</div>${c?.messages.length ? `<button type="button" class="b b-doux" data-export="conversation">Exporter en PDF</button><button type="button" class="b b-nu" data-action="supprimer-chat">Supprimer la conversation</button>` : ""}</aside></div>`, apres: () => { const q = $("#question"); if (innerWidth > 820) q.focus({ preventScroll: true }); if (c?.messages.length) q.scrollIntoView({ block: "end" }); } };
    },
    opportunites() {
      const l = M.segments(E.filtre, E.poids), top = l.slice(0, 40);
      return { html: `<h1>${l[0] ? esc(M.nomSegment(l[0])) + ` : ${dec(l[0].score, 0)} sur 100` : "Aucun segment noté avec ces filtres"}</h1><p class="chapo">Chaque point est un segment. En haut à droite : beaucoup de clientes, et des clientes déçues.</p>${filtres()}
        <form class="poids" id="poids">${M.CRITERES.map((c, i) => `<label>${c} <output>${E.poids[i]}</output><input type="range" id="w${i}" name="w${i}" min="0" max="100" step="5" value="${E.poids[i]}"></label>`).join("")}</form>
        ${l.length ? `<div class="duo"><section class="tout">${tete("Carte des segments", "La taille montre la faible concurrence. Clique sur un point pour le tester.", "segments", true)}<div class="graphe" id="g-carte" data-table="segments" style="height:460px"></div></section>
        <section class="tout">${tete("Classement", `${l.length} segments notés. Un segment a au moins 30 avis et 3 produits.`)}<div class="scroll"><table class="pliable"><thead><tr><th>Segment</th><th class="n">Score</th><th>Verdict</th><th class="n">Avis</th><th class="n">Produits</th><th class="n">Note</th><th class="n">Sur 12 mois</th><th>Confiance</th></tr></thead><tbody>${top.map((s) => `<tr><td><button type="button" class="lien" data-tester="${cle(s)}">${esc(M.nomSegment(s))}</button></td><td class="n"><b>${dec(s.score, 0)}</b></td><td><span class="pastille ${s.score >= 65 ? "top" : ""}">${M.verdict(s.score)}</span></td><td class="n">${nombre(s.n)}</td><td class="n">${s.nbProduits}</td><td class="n">${dec(s.note)}</td><td class="n">${signe(s.croissance, 0)}</td><td>${M.confiance(s)}</td></tr>`).join("")}</tbody></table></div>${l.length > 40 ? `<p class="note">Les ${l.length - 40} autres segments sont dans l'export.</p>` : ""}</section></div>` : '<div class="vide"><p>Élargis les filtres pour retrouver des segments.</p></div>'}`,
        apres: () => graphe("g-carte", { grid: { left: 60, right: 20, top: 20, bottom: 54 }, xAxis: { type: "value", name: "Demande", nameLocation: "middle", nameGap: 32, min: 0, max: 100 }, yAxis: { type: "value", name: "Insatisfaction", nameLocation: "middle", nameGap: 38, min: 0, max: 100 }, tooltip: { formatter: (p) => `${esc(M.nomSegment(l[p.dataIndex]))}<br><b>${dec(l[p.dataIndex].score, 0)}</b> sur 100, ${l[p.dataIndex].nbProduits} produits` }, series: [{ type: "scatter", data: l.map((s) => ({ value: [s.comp[0], s.comp[1]], symbolSize: 8 + s.comp[2] / 5, itemStyle: { color: couleur("s" + (s.score >= 72 ? 4 : s.score >= 62 ? 3 : s.score >= 50 ? 2 : 1)), opacity: 0.88, borderColor: couleur("fond"), borderWidth: 1 } })) }] }, (p) => ouvrirStudio(l[p.dataIndex])) };
    },
    studio() {
      const i = E.idee, s = M.simuler(i);
      return { html: `<h1>Teste ton idée avant de la fabriquer</h1><p class="chapo">Change un réglage : le résultat suit.</p><div class="studio"><form class="reglages" id="reglages"><label class="champ">Catégorie<select id="i-cat" name="cat">${options(listeCats(true), i.cat)}</select></label>${choix("peau", "Type de peau", listePeaux(), [i.peau])}<label class="champ">Prix de vente <span class="prix-valeur"><output id="prix-sortie">${dollars(i.prix)}</output></span><input type="range" id="i-prix" name="prix" min="5" max="150" step="1" value="${i.prix}"></label>${choix("actifs", "Actifs principaux (4 au plus)", d.actifs.map((n, k) => [k, n]).filter(([, n]) => !["Parfum ajouté", "Alcool dénaturé"].includes(n)), i.actifs, "checkbox")}</form><div class="resultat" id="resultat">${resultat(s)}</div></div>`, apres: () => compterJauge() };
    },
    reproches() {
      const l = M.plaintes(E.filtre), n = M.kpi(E.filtre).n, parPeau = E.filtre.cat == null;
      const colonnes = parPeau ? categoriesTriees().filter((c) => d.soin[c.cat]).slice(0, 7).map((c) => ({ nom: c.nom, f: { ...E.filtre, cat: c.cat } })) : listePeaux().map(([p, nom]) => ({ nom: "Peau " + nom.toLowerCase(), f: { ...E.filtre, peau: p } }));
      const parts = colonnes.map((c) => Object.fromEntries(M.plaintes(c.f).map((p) => [p.id, p.part]))), max = Math.max(...parts.flatMap((p) => Object.values(p)), 0.0001);
      return { html: `<h1>${n ? `« ${esc(l[0].nom)} » arrive en tête` : "Aucun avis avec ces filtres"}</h1><p class="chapo">Reproches trouvés dans les avis de 1 à 3 étoiles. Un avis peut en contenir plusieurs.</p>${filtres()}
        ${n ? `<div class="duo"><section>${tete("Ce que les clientes reprochent", "Part de tous les avis filtrés.", "reproches")}${barres(l.map((p) => ({ nom: p.nom, valeur: p.part * 100 })), { unite: " %", decimales: 2 })}</section><section>${tete("Comment les éviter")}<div class="conseils">${l.slice(0, 5).map((p) => `<div><span class="n">${pct(p.part)}</span><b>${esc(p.nom)}</b><p>${esc(p.conseil)}</p></div>`).join("")}</div></section>
        <section class="tout">${tete(parPeau ? "Où ces défauts sont les plus fréquents" : "Selon le type de peau", "Plus la teinte est forte, plus le reproche est fréquent.")}<div class="scroll"><div class="thermo" style="--c:${colonnes.length};min-width:${130 + colonnes.length * 92}px"><div class="r"><span></span>${colonnes.map((c) => `<span>${esc(c.nom)}</span>`).join("")}</div>${l.map((p) => `<div class="r"><span>${esc(p.nom)}</span>${parts.map((x) => { const v = x[p.id] || 0, r = v / max, k = r > 0.75 ? 4 : r > 0.5 ? 3 : r > 0.3 ? 2 : r > 0.13 ? 1 : 0; return `<span style="--t:var(--s${k});--tt:var(--e${k})">${pct(v)}</span>`; }).join("")}</div>`).join("")}</div></div></section>
        ${P.arbre()}
        ${api ? `<section class="tout">${tete("Dans leurs mots", "Extraits d'avis, en anglais.")}<label class="champ" style="max-width:320px;margin-bottom:14px">Reproche<select id="extrait-plainte">${options(l.map((p) => [p.id, p.nom]), l[0].id)}</select></label><ul class="extraits" id="extraits"><li>Chargement des extraits</li></ul></section>` : ""}</div>` : ""}`, apres: () => { if (!n) return; P.dessinerArbre(); if (causeVoulue != null) { P.brancher("0-" + causeVoulue); $("#arbre").scrollIntoView({ block: "center" }); causeVoulue = null; } if (api) extraits(l[0].id); } };
    },
    concurrents() {
      const l = produitsFiltres(), page = l.slice(0, 40), [c, s] = E.tri, th = (k, nom, n) => `<th class="${n ? "n" : ""}" ${c === k ? `aria-sort="${s > 0 ? "ascending" : "descending"}"` : ""}><button type="button" data-tri="${k}">${nom}${c === k ? (s > 0 ? " ↑" : " ↓") : ""}</button></th>`;
      const points = l.filter((p) => p.n >= 20 && p.prix <= 200).slice(0, 900);
      return { html: `<h1>${nombre(l.length)} produits en concurrence</h1><p class="chapo">Clique sur un produit pour voir sa fiche. Coche-en 2 ou 3 pour les comparer.</p>${filtres().replace("</form>", `<label class="champ">Nom ou marque<input type="search" id="cherche-produit" value="${esc(E.recherche)}" placeholder="The Ordinary, masque"></label></form>`)}
        <div class="duo"><section class="tout">${tete("Prix et note", "Produits à 200 $ ou moins, avec au moins 20 avis. La taille montre le nombre d'avis.", "produits", true)}<div class="graphe" id="g-prix" data-table="produits" style="height:380px"></div></section><section class="tout"><div class="scroll"><table class="pliable"><thead><tr>${th("nom", "Produit")}${th("prix", "Prix", 1)}${th("n", "Avis", 1)}${th("note", "Note", 1)}${th("reco", "Recommandent", 1)}<th>Premier reproche</th><th>Comparer</th></tr></thead><tbody id="table-produits">${lignesProduits(page)}</tbody></table></div>${l.length > 40 ? `<p class="note">40 produits affichés sur ${nombre(l.length)}. Précise la recherche, ou exporte la liste complète.</p>` : ""}</section></div><div class="comparateur" id="comparateur" hidden></div>`,
        apres: () => (P.majComparateur(), graphe("g-prix", { grid: { left: 52, right: 20, top: 16, bottom: 50 }, xAxis: { type: "value", name: "Prix en dollars", nameLocation: "middle", nameGap: 30 }, yAxis: { type: "value", name: "Note", scale: true, max: 5 }, tooltip: { formatter: (p) => `${esc(points[p.dataIndex].nom)}<br>${esc(d.marques[points[p.dataIndex].marque])}, ${dollars(points[p.dataIndex].prix)}, <b>${dec(points[p.dataIndex].note)}</b> sur 5` }, series: [{ type: "scatter", data: points.map((p) => ({ value: [p.prix, p.note], symbolSize: Math.min(34, 5 + Math.sqrt(p.n) / 4) })), itemStyle: { color: couleur("laque"), opacity: 0.5 } }] }, (p) => ficheProduit(points[p.dataIndex].id))) };
    },
    projets() {
      return { html: `<h1>${E.projets.length ? "Tes idées de produits" : "Aucun projet pour le moment"}</h1><p class="chapo">${E.compte ? "Tes projets sont enregistrés dans ton compte." : api ? "Tes projets sont gardés dans ce navigateur. Crée un compte pour les retrouver après une nouvelle connexion." : "Tes projets sont gardés dans ce navigateur."}</p>${E.projets.length ? `<div class="bloc-tete"><div></div>${menuExport("projets")}</div>${E.projets.length > 1 ? `<section style="margin-bottom:34px">${tete("Comparaison", "Score de chaque idée, avec les données actuelles.")}${barres(E.projets.map((p) => ({ nom: `${p.titre}, ${dollars(p.idee.prix)}`, valeur: M.simuler(p.idee).score ?? 0 })).sort((a, b) => b.valeur - a.valeur), { max: 100 })}</section>` : ""}<div class="projets">${E.projets.map((p) => { const s = M.simuler(p.idee); return `<article class="projet" data-projet="${p.id}"><header><div class="godet" style="${teinte(s.score)}"><b>${s.score == null ? "–" : dec(s.score, 0)}</b></div><div><h3>${esc(p.titre)}</h3><p class="note">${esc(s.verdict)}, ${dollars(p.idee.prix)}</p></div></header><label class="champ">Statut<select data-champ="statut" id="st-${p.id}">${["À étudier", "En formulation", "En test", "Lancé", "Abandonné"].map((x) => `<option ${x === p.statut ? "selected" : ""}>${x}</option>`).join("")}</select></label><label class="champ">Notes<textarea data-champ="note" id="no-${p.id}" maxlength="1000" placeholder="Contact labo, coût, prochaine étape">${esc(p.note)}</textarea></label><div class="actions"><button type="button" class="b" data-action="ouvrir-projet">Ouvrir</button><button type="button" class="b b-doux" data-action="fiche-projet">Fiche PDF</button><button type="button" class="b b-nu" data-action="supprimer-projet">Supprimer</button></div></article>`; }).join("")}</div>` : `<div class="vide"><p>Teste une idée dans le studio, puis enregistre-la ici pour la suivre et la comparer.</p><a class="b" href="#studio">Tester une idée</a></div>`}` };
    },
    exports() {
      const T = [["recommandations", "Recommandations", "Les pistes de ton profil actuel"], ["segments", "Opportunités", "Tous les segments notés"], ["produits", "Produits", "Prix, note, avis et actifs"], ["marques", "Marques", "Part des avis, note et prix"], ["reproches", "Reproches", "Fréquence et conseil"], ["actifs", "Actifs", "Lien avec la note, à prix comparable"], ["categories", "Catégories", "Chiffres clés par catégorie"], ["mois", "Avis par mois", "Évolution depuis 2008"], ["projets", "Projets", "Tes idées et leur statut"]];
      return { html: `<h1>Emporte tes résultats</h1><p class="chapo">Les fichiers utilisent les filtres choisis ci-dessous et les poids actuels du score.</p><div class="exports"><button type="button" class="gros" data-export="rapport">${icone("exports")}<b>Rapport PDF</b><span>Chiffres clés, 3 recommandations, reproches, marques et limites</span></button><button type="button" class="gros" data-export="classeur">${icone("tableau")}<b>Classeur Excel</b><span>Toutes les tables, une par feuille, avec filtres et formats</span></button></div>${filtres()}${tete("Table par table")}<div class="scroll"><table><thead><tr><th>Table</th><th>Formats</th></tr></thead><tbody>${T.map(([id, n, a]) => `<tr><td><b>${n}</b><small>${a}</small></td><td><div class="actions">${["PDF", "Excel", "CSV", "JSON"].map((f) => `<button type="button" class="b b-doux" data-export="${id}" data-format="${f}" aria-label="${n} en ${f}">${f}</button>`).join("")}</div></td></tr>`).join("")}</tbody></table></div><p class="note" style="margin-top:20px">Chaque graphique a aussi un export en image. Source à citer : ${X.SOURCE}.</p>` };
    },
    verification() {
      return { html: `<h1>Vérifie les reproches trouvés</h1><p class="chapo">Lis l'avis, corrige les reproches si besoin, puis valide. C'est ton jugement qui mesure la qualité de l'outil.</p><div id="zone-verif"><p class="note">Chargement des avis</p></div>`, apres: verification };
    },
  };

  /* ---------- Morceaux de pages ---------- */
  const COCHE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 12.5 9.5 17.5 19.5 7"/></svg>', ALERTE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4l9 16H3z"/><path d="M12 10v4.5M12 17.3v.1"/></svg>';
  function carteReco(r) {
    const c = r.concept;
    return `<article class="reco" style="--vt:r${cle(r)}"><div class="godet" style="${teinte(r.score)}"><b>${dec(r.score, 0)}</b><span>sur 100</span></div><div><h2>${esc(d.categories_fr[r.cat])} pour peau ${d.peaux[r.peau].toLowerCase()}</h2><p class="sous">${esc(d.tranches[r.tranche])}, confiance ${r.confiance.toLowerCase()}</p><ul>${r.points.map((p) => `<li>${COCHE}<span>${esc(p.texte.charAt(0).toUpperCase() + p.texte.slice(1))}</span></li>`).join("")}${r.reserve ? `<li class="reserve">${ALERTE}<span>${esc(r.reserve)}</span></li>` : ""}</ul><div class="actions"><button type="button" class="b" data-tester="${cle(r)}">Tester l'idée</button><button type="button" class="b b-doux" data-enregistrer="${cle(r)}">Enregistrer</button><button type="button" class="b b-nu" data-refuser="${cle(r)}">Pas pour moi</button></div></div>
      <div class="formule"><dl><div><dt>Prix conseillé</dt><dd>${c.prix} $</dd></div><div><dt>${c.actifsProuves ? "Actifs liés à de meilleures notes" : "Actifs fréquents dans les produits bien notés"}</dt><dd>${esc(c.actifs.map((a) => a.nom).join(", ") || "Aucun actif ne se détache")}</dd></div><div><dt>Défauts à éviter</dt><dd>${esc(c.eviter.map((a) => a.nom).join(", "))}</dd></div>${c.leader ? `<div><dt>Concurrent à battre</dt><dd>${esc(d.marques[c.leader.marque])}, ${esc(c.leader.nom)}</dd></div>` : ""}</dl></div></article>`;
  }
  function jauge(score) { const L = 251.3, v = (score || 0) / 100 * L; return `<div class="jauge"><svg viewBox="0 0 200 112" aria-hidden="true"><path d="M20 102a80 80 0 0 1 160 0" stroke="var(--plan2)" stroke-width="20" stroke-linecap="butt"/><path id="arc" d="M20 102a80 80 0 0 1 160 0" stroke="var(--laque)" stroke-width="20" stroke-linecap="butt" stroke-dasharray="${v} 400" style="transition:stroke-dasharray .5s cubic-bezier(.2,.8,.2,1)"/></svg><b>${score == null ? "–" : dec(score, 0)}</b></div>`; }
  function compterJauge() { const a = $("#arc"); if (!a || calme) return; const v = a.getAttribute("stroke-dasharray"); a.setAttribute("stroke-dasharray", "0 400"); requestAnimationFrame(() => requestAnimationFrame(() => a.setAttribute("stroke-dasharray", v))); }
  function resultat(s) {
    const nets = s.effets.filter((e) => e.conclusion !== "Non concluant");
    return `<section class="verdict">${jauge(s.score)}<div><h2>${s.verdict}</h2><p>${s.score == null ? "Ce segment a moins de 30 avis ou de 3 produits. Essaie un autre prix ou une autre peau." : `${nombre(s.kpi.n)} avis et ${s.segment.nbProduits} produits dans ce segment, notés ${dec(s.noteAttendue)} sur 5 en moyenne. Confiance ${s.confiance.toLowerCase()}.`}${s.meilleur ? ` Le prix le plus favorable est ${M.prixTexte(s.meilleur.tranche)}, avec ${dec(s.meilleur.score, 0)} sur 100.` : ""}</p><div class="actions" style="margin-top:16px"><button type="button" class="b" data-action="enregistrer-idee">Enregistrer le projet</button><button type="button" class="b b-doux" data-export="idee">Fiche PDF</button><button type="button" class="b b-nu" data-action="demander-idee">En parler à l'assistant</button></div></div></section>
      <div class="duo"><section>${tete("Score selon le prix")}${s.parPrix.some((x) => x.score != null) ? barres(s.parPrix.filter((x) => x.score != null).map((x) => ({ nom: x.nom, valeur: x.score, actif: x.tranche === s.tranche })), { max: 100 }) : '<p class="note">Aucun prix n\'a assez de données.</p>'}</section><section>${tete("Défauts à éviter")}<div class="conseils">${s.plaintes.slice(0, 3).map((p) => `<div><span class="n">${pct(p.part)}</span><b>${esc(p.nom)}</b><p>${esc(p.conseil)}</p></div>`).join("")}</div></section>
      <section class="tout">${tete("Produits les plus proches", "Même catégorie, actifs communs et prix voisin.")}<div class="scroll"><table class="pliable"><thead><tr><th>Produit</th><th class="n">Prix</th><th class="n">Avis</th><th class="n">Note</th><th class="n">Ressemblance</th></tr></thead><tbody>${s.similaires.map((p) => `<tr><td><button type="button" class="lien" data-produit="${p.id}">${esc(p.nom)}</button><small>${esc(d.marques[p.marque])}</small></td><td class="n">${dollars(p.prix)}</td><td class="n">${nombre(p.n)}</td><td class="n">${dec(p.note)}</td><td class="n">${pct(p.proximite, 0)}</td></tr>`).join("")}</tbody></table></div></section>
      <section class="tout">${tete("Actifs et note", "Produits avec et sans l'actif, à prix comparable. C'est un lien, pas une preuve d'efficacité.")}<p>${nets.length ? nets.map((e) => `<b>${esc(e.nom)}</b> : ${e.ecart >= 0 ? "+" : "−"}${dec(Math.abs(e.ecart))} point (${e.conclusion.toLowerCase()})`).join(", ") + "." : "Aucun actif n'a d'effet assez net dans cette catégorie."}</p></section></div>`;
  }
  const premierReproche = (p) => { if (!p.plaintes) return "–"; const m = Math.max(...p.plaintes); return m ? d.plaintes[p.plaintes.indexOf(m)] : "–"; };
  const lignesProduits = (l) => l.map((p) => `<tr><td><button type="button" class="lien" data-produit="${p.id}">${esc(p.nom)}</button><small>${esc(d.marques[p.marque])}</small></td><td class="n">${dollars(p.prix)}</td><td class="n">${nombre(p.n)}</td><td class="n">${dec(p.note)}</td><td class="n">${p.reco == null ? "–" : pct(p.reco, 0)}</td><td>${esc(premierReproche(p))}</td><td><label class="coche"><input type="checkbox" data-comparer="${p.id}" aria-label="Comparer ${esc(p.nom)}"></label></td></tr>`).join("") || '<tr><td colspan="7">Aucun produit. Vérifie le nom ou efface les filtres.</td></tr>';
  let causeVoulue = null;
  function fenetre(html, classe = "") { const f = $("#fenetre"); f.className = "fenetre " + classe; f.innerHTML = `<button type="button" class="ferme" data-action="fermer" aria-label="Fermer">×</button><div class="dedans">${typo(html)}</div>`; if (!f.open) f.showModal(); f.scrollTop = 0; }
  function ficheProduit(id) {
    const p = d.produits.find((x) => x.id === +id), pl = (p.plaintes || []).map((n, i) => ({ nom: d.plaintes[i], valeur: n / p.n * 100 })).filter((x) => x.valeur > 0).sort((a, b) => b.valeur - a.valeur).slice(0, 4);
    fenetre(`<div><h2>${esc(p.nom)}</h2><p class="note">${esc(d.marques[p.marque])}, ${esc(d.categories_fr[p.cat].toLowerCase())}</p></div>${chiffres([["Prix", dollars(p.prix)], ["Avis", nombre(p.n)], ["Note sur 5", dec(p.note)], ["Recommandent", p.reco == null ? "–" : pct(p.reco, 0)]])}${pl.length ? `<div><h3 style="margin-bottom:10px">Reproches</h3>${barres(pl, { unite: " %" })}</div>` : ""}<p><b>Actifs suivis :</b> ${esc(p.actifs.map((a) => d.actifs[a]).join(", ") || "aucun trouvé")}</p><div><h3 style="margin-bottom:6px">Produits qui lui ressemblent</h3><table><tbody>${M.similaires(p, 5).map((x) => `<tr><td><button type="button" class="lien" data-produit="${x.id}">${esc(x.nom)}</button><small>${esc(d.marques[x.marque])}, ${dollars(x.prix)}</small></td><td class="n">${pct(x.proximite, 0)}</td></tr>`).join("")}</tbody></table></div><button type="button" class="b" data-imiter="${p.id}">Partir de ce produit dans le studio</button>`);
  }
  function ouvrirStudio(s, prix) { const c = M.concept(s); E.idee = { cat: s.cat, peau: s.peau, prix: Math.min(150, Math.max(5, prix || c.prix)), actifs: c.actifs.map((a) => a.id) }; garder("idee"); aller("studio"); }
  async function extraits(plainte) {
    const z = $("#extraits"), q = new URLSearchParams({ plainte: d.plaintes[plainte] }); if (E.filtre.cat != null) q.set("categorie", d.categories[E.filtre.cat]); if (E.filtre.peau != null) q.set("peau", d.peaux[E.filtre.peau]);
    try { const l = await appel("api/extraits?" + q); if (!z.isConnected) return; z.innerHTML = l.length ? l.map((x) => `<li lang="en">${esc(/^[A-Z]/.test(x.extrait) ? x.extrait : "… " + x.extrait)}${/[.!?]$/.test(x.extrait) ? "" : " …"}<small lang="fr">${esc(x.nom)}, ${esc(x.marque)}, note ${x.note} sur 5</small></li>`).join("") : "<li>Aucun extrait avec ces filtres.</li>"; } catch { z.innerHTML = "<li>Les extraits ne sont pas disponibles.</li>"; }
  }

  /* ---------- Assistant ---------- */
  const chatActif = () => E.chats.liste.find((c) => c.id === E.chats.actif) || null;
  function bloc(b) {
    if (b.type === "texte") return `<p>${esc(b.texte)}</p>`; if (b.type === "note") return `<p class="note">${esc(b.texte)}</p>`; if (b.type === "liste") return `<ul>${b.points.map((p) => `<li>${esc(p)}</li>`).join("")}</ul>`;
    if (b.type === "chiffres") return chiffres(b.liste.map(([n, v]) => [esc(n), esc(v)])); if (b.type === "barres") return `<div><h3>${esc(b.titre)}</h3>${barres(b.lignes, b)}</div>`;
    if (b.type === "ecarts") return `<div><h3>${esc(b.titre)}</h3><table><tbody>${b.lignes.map((l) => `<tr><td>${esc(l.nom)}${l.conclusion && l.conclusion !== "Non concluant" ? ` <span class="pastille">${l.conclusion}</span>` : ""}</td><td class="n"><b>${l.ecart >= 0 ? "+" : "−"}${dec(Math.abs(l.ecart), b.unite ? 0 : 2)}${b.unite || ""}</b></td></tr>`).join("")}</tbody></table></div>`;
    if (b.type === "recommandations") return `<div class="mini-recos">${b.liste.map((r) => `<button type="button" data-tester="${cle(r)}" style="${teinte(r.score)}"><b>${dec(r.score, 0)}</b><span>${esc(r.nom)}</span><span>Prix conseillé : ${r.concept.prix} $</span><small>Confiance ${esc(r.confiance.toLowerCase())}</small></button>`).join("")}</div>`;
    if (b.type === "produits") return `<div>${b.titre ? `<h3>${esc(b.titre)}</h3>` : ""}<table><tbody>${b.liste.map((p) => `<tr><td><button type="button" class="lien" data-produit="${p.id}">${esc(p.nom)}</button><small>${esc(d.marques[p.marque])}, ${nombre(p.n)} avis</small></td><td class="n">${dollars(p.prix)}</td><td class="n">${b.proximite ? pct(p.proximite, 0) : dec(p.note)}</td></tr>`).join("")}</tbody></table></div>`;
    if (b.type === "comparaison") { const L = [["Avis", (c) => nombre(c.n)], ["Note sur 5", (c) => dec(c.note)], ["Prix médian", (c) => dollars(c.prix)], ["Produits", (c) => nombre(c.nbProduits)], ...(b.colonnes[0].score !== undefined ? [["Meilleur score", (c) => c.score == null ? "–" : dec(c.score, 0)]] : []), ...(b.extra ? [[b.extra, (c) => c.extra]] : [])]; return `<div class="scroll"><table><thead><tr><th></th>${b.colonnes.map((c) => `<th>${esc(c.nom)}</th>`).join("")}</tr></thead><tbody>${L.map(([n, f]) => `<tr><td>${esc(n)}</td>${b.colonnes.map((c) => `<td><b>${esc(f(c))}</b></td>`).join("")}</tr>`).join("")}</tbody></table></div>`; }
    if (b.type === "courbe") { const m = Math.max(...b.valeurs), n = b.valeurs.length; return `<div><h3>${esc(b.titre)}</h3><svg viewBox="0 0 600 150" style="width:100%" role="img" aria-label="${esc(b.titre)}"><polyline points="${b.valeurs.map((v, i) => `${(i / (n - 1) * 600).toFixed(1)},${(144 - v / m * 134).toFixed(1)}`).join(" ")}" stroke="var(--laque)" stroke-width="3" vector-effect="non-scaling-stroke"/></svg><p class="note">De ${b.mois[0]} à ${b.mois[n - 1]}, jusqu'à ${nombre(m)} avis par mois.</p></div>`; }
    return "";
  }
  const pied = (m, i) => `${m.actions?.length ? `<div class="actions">${m.actions.map((a, k) => `<button type="button" class="b ${k ? "b-doux" : ""}" data-msg="${i}" data-act="${k}">${esc(a.nom)}</button>`).join("")}</div>` : ""}${m.suites?.length ? `<div class="suites">${m.suites.map((s) => `<button type="button" data-demander="${esc(s)}">${esc(s)}</button>`).join("")}</div>` : ""}<div class="outils"><button type="button" data-copier="${i}">Copier</button><button type="button" data-avis="bien" data-i="${i}" aria-pressed="${m.avis === "bien"}">Utile</button><button type="button" data-avis="mal" data-i="${i}" aria-pressed="${m.avis === "mal"}">Pas utile</button></div>`;
  const message = (m, i) => m.role === "moi" ? `<div class="moi">${esc(m.texte)}</div>` : `<div class="lui"><i aria-hidden="true"></i><div class="corps">${m.blocs.map(bloc).join("")}${pied(m, i)}</div></div>`;
  const attendre = (ms) => new Promise((r) => setTimeout(r, calme ? 0 : ms));
  let occupe = false;
  const ecran = () => ({ page: page && page !== "assistant" ? page : "tableau", filtre: page && page !== "assistant" ? { ...E.filtre } : {}, idee: page === "studio" ? E.idee : null });
  async function demander(texte, pleine = false) {
    texte = texte.trim().slice(0, 300); if (!texte || occupe) return;
    let c = chatActif(); if (!c) { c = { id: Date.now().toString(36), titre: texte.slice(0, 60), messages: [], contexte: {} }; E.chats.liste.unshift(c); E.chats.liste = E.chats.liste.slice(0, 20); E.chats.actif = c.id; }
    occupe = true; const vue = ecran(); c.messages.push({ role: "moi", texte });
    if (pleine && page !== "assistant") { aller("assistant"); await attendre(60); } else if (page !== "assistant") ouvrirBulle(false);
    const entiere = page === "assistant", z = entiere ? $("#bulles") : $("#bulle-fil"), defiler = (el, bloc) => entiere ? el.scrollIntoView({ block: bloc, behavior: calme ? "auto" : "smooth" }) : z.scrollTo({ top: z.scrollHeight, behavior: calme ? "auto" : "smooth" });
    if (c.messages.length === 1) z.innerHTML = ""; if (!z.lastElementChild?.classList.contains("moi")) z.insertAdjacentHTML("beforeend", message(c.messages.at(-1)));
    z.insertAdjacentHTML("beforeend", '<div class="lui pense"><i aria-hidden="true"></i><div class="corps"><span class="pense-texte">Je cherche dans les avis</span></div></div>');
    const el = z.lastElementChild; defiler(el, "center");
    let r; try { r = A.repondre(texte, { ...c.contexte, ecran: vue }); } catch (e) { console.error(e); r = { blocs: [{ type: "texte", texte: "Je n'ai pas pu calculer cette réponse. Essaie avec une autre formulation." }], suites: ["Que sais-tu faire ?"], contexte: c.contexte }; }
    c.contexte = r.contexte; const m = { role: "lui", blocs: r.blocs, actions: r.actions, suites: r.suites, intention: r.intention }; c.messages.push(m); garder("chats");
    await attendre(420); el.classList.remove("pense"); const corps = $(".corps", el); corps.innerHTML = "";
    // L'assistant peut ouvrir une page ou poser un filtre
    if (r.executer) { E.filtre = r.executer.filtre || {}; if (r.executer.page === page) redessiner(); else aller(r.executer.page); if (entiere) { ouvrirBulle(false); occupe = false; return; } }
    for (const b of m.blocs) {
      if (!el.isConnected) break;
      if (b.type === "texte") { const p = document.createElement("p"); corps.append(p); const mots = b.texte.split(" "); for (let k = 0; k < mots.length; k += 2) { if (!el.isConnected) break; p.textContent = mots.slice(0, k + 2).join(" "); await attendre(20); } p.textContent = typo(b.texte); }
      else { corps.insertAdjacentHTML("beforeend", bloc(b)); corps.lastElementChild.classList.add("apparait"); await attendre(120); }
      if (!entiere) defiler(el);
    }
    if (el.isConnected) { corps.insertAdjacentHTML("beforeend", pied(m, c.messages.length - 1)); if (entiere && c.messages.length === 2) { const q = $("#question")?.value; afficher(false); if (q) $("#question").value = q; } else defiler(el, "end"); }
    occupe = false;
  }

  /* Fenêtre de l'assistant, en bas à droite de chaque page */
  const IDEES_PAGE = {
    "": ["Que sais-tu faire ?", "Recommande-moi un produit à lancer", "Que reprochent les clientes ?"], tableau: ["Que retenir de cette page ?", "Filtre sur peau grasse", "Quelles catégories progressent le plus ?"],
    opportunites: ["Explique cette page", "Comment est calculé le score ?", "Recommande-moi un produit à lancer"], reproches: ["Explique cette page", "Et pour peau sèche ?", "Quels ingrédients choisir ?"],
    ingredients: ["Explique cette page", "Compare le rétinol et la vitamine C", "Quels actifs sont liés à de bonnes notes ?"], concurrents: ["Quelles marques dominent ?", "Quel est le prix médian ?", "Quels sont les produits les mieux notés ?"],
    recommandations: ["Explique cette page", "Montre-moi plutôt une niche", "Montre-moi un produit tendance à lancer"], studio: ["Explique ce résultat", "Quels ingrédients choisir ?", "Quels sont les concurrents ?"],
    projets: ["Explique cette page", "Recommande-moi un produit à lancer"], exports: ["Exporte en PDF", "Explique cette page"], powerbi: ["Explique cette page", "D'où viennent les données ?"], demarche: ["Explique cette page", "Comment est calculé le score ?", "D'où viennent les données ?"], verification: ["Explique cette page", "Ces données sont-elles fiables ?"],
  };
  function remplirBulle() {
    const c = chatActif(), z = $("#bulle-fil"); if ($("#bulle-panneau").hidden) return;
    z.innerHTML = c?.messages.length ? c.messages.map((m, i) => message(m, i)).join("") : `<div class="lui"><i aria-hidden="true"></i><div class="corps"><p>${page ? "Bonjour ! Je vois la page que tu regardes et ses filtres. Que veux-tu savoir ?" : "Bonjour ! Dis-moi ce que tu veux lancer, ou demande-moi une idée."}</p></div></div>`; z.scrollTop = z.scrollHeight; majBulle();
  }
  function majBulle() {
    const b = $("#bulle"); b.hidden = page === "assistant"; if (b.hidden) return;
    const f = Object.values(E.filtre).some((v) => v != null) && page ? `, ${A.libelle(E.filtre).replace("tout le marché, ", "")}` : ""; $("#bulle-contexte").textContent = page ? `${PAGES[page]}${f}` : "Accueil";
    $("#bulle-idees").innerHTML = (IDEES_PAGE[page] || IDEES_PAGE[""]).map((s) => `<button type="button" data-demander="${esc(s)}">${esc(typo(s))}</button>`).join("");
  }
  function ouvrirBulle(focus = true) { const p = $("#bulle-panneau"), etait = p.hidden; p.hidden = false; $("#bulle").classList.add("ouverte"); $("#bulle-ouvrir").setAttribute("aria-expanded", "true"); if (etait) remplirBulle(); if (focus && innerWidth > 820) $("#bulle-question").focus(); }
  function fermerBulle() { $("#bulle-panneau").hidden = true; $("#bulle").classList.remove("ouverte"); const b = $("#bulle-ouvrir"); b.setAttribute("aria-expanded", "false"); b.focus({ preventScroll: true }); }
  const enTexte = (m) => m.blocs.map((b) => b.texte || (b.points || []).map((p) => "• " + p).join("\n") || (b.lignes || []).map((l) => `• ${l.nom} : ${dec(l.valeur ?? l.ecart)}${b.unite || ""}`).join("\n") || (b.liste || []).map((x) => "• " + (x.nom || x.join(" : "))).join("\n") || (b.colonnes || []).map((c) => `• ${c.nom} : ${nombre(c.n)} avis, ${dec(c.note)} sur 5`).join("\n")).filter(Boolean).join("\n\n");

  /* ---------- Compte, projets et serveur ---------- */
  async function appel(url, methode = "GET", corps) {
    const r = await fetch(url, { method: methode, headers: corps ? { "Content-Type": "application/json" } : {}, body: corps ? JSON.stringify(corps) : undefined, credentials: "same-origin" });
    const j = r.status === 204 ? null : await r.json().catch(() => null); if (!r.ok) throw new Error(typeof j?.detail === "string" ? j.detail : "La demande a échoué."); return j;
  }
  const nouveauProjet = (idee, titre) => ({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), titre: titre || `${d.categories_fr[idee.cat]}, peau ${d.peaux[idee.peau].toLowerCase()}`, idee: { cat: idee.cat, peau: idee.peau, prix: idee.prix, actifs: idee.actifs || [] }, statut: "À étudier", note: "" });
  // Dans le serveur, les catégories sont écrites en toutes lettres : leur position peut changer
  const versServeur = (p) => ({ id: p.id, titre: p.titre, statut: p.statut, note: p.note, idee: { categorie: d.categories[p.idee.cat], peau: d.peaux[p.idee.peau], prix: p.idee.prix, actifs: p.idee.actifs.map((a) => d.actifs[a]) } });
  const duServeur = (p) => ({ ...p, idee: { cat: d.categories.indexOf(p.idee.categorie), peau: d.peaux.indexOf(p.idee.peau), prix: p.idee.prix, actifs: p.idee.actifs.map((a) => d.actifs.indexOf(a)).filter((a) => a >= 0) } });
  const garderProjets = () => { if (!E.compte) ecrireLocal("projets", { liste: E.projets }); };
  async function sauver(p) { const i = E.projets.findIndex((x) => x.id === p.id); if (i < 0) E.projets.unshift(p); garderProjets(); if (E.compte) try { await appel("api/projets/" + p.id, "PUT", versServeur(p)); } catch (e) { dire(e.message); } }
  async function chargerProjets() { if (E.compte) E.projets = (await appel("api/projets")).map(duServeur).filter((p) => p.idee.cat >= 0 && p.idee.peau >= 0); else E.projets = lireLocal("projets", { liste: [] }).liste; }
  function majCompte() { const b = $("#compte"); b.hidden = !api; b.textContent = E.compte ? E.compte.nom : "Se connecter"; }
  function fenetreCompte(mode = "connexion") {
    if (E.compte) return fenetre(`<h2>${esc(E.compte.nom)}</h2><p>${esc(E.compte.email)}</p><p class="note">${E.projets.length} projet${E.projets.length > 1 ? "s" : ""} dans ce compte.</p><div class="actions"><button type="button" class="b" data-action="deconnexion">Se déconnecter</button><button type="button" class="b b-nu" data-action="supprimer-compte">Supprimer mon compte et mes projets</button></div>`);
    const n = mode === "inscription";
    fenetre(`<h2>${n ? "Créer un compte" : "Se connecter"}</h2><form class="formulaire" id="form-compte" data-mode="${mode}">${n ? '<label class="champ">Prénom ou marque<input name="nom" id="c-nom" required maxlength="60" autocomplete="name"></label>' : ""}<label class="champ">E-mail<input name="email" id="c-email" type="email" required maxlength="200" autocomplete="email"></label><label class="champ">Mot de passe<input name="mot_de_passe" id="c-mdp" type="password" required minlength="${n ? 10 : 1}" maxlength="200" autocomplete="${n ? "new-password" : "current-password"}">${n ? "<small>10 caractères au moins</small>" : ""}</label><p class="erreur" id="erreur-compte" role="alert"></p><button class="b" type="submit">${n ? "Créer mon compte" : "Se connecter"}</button></form><button type="button" class="b b-nu" data-action="${n ? "connexion" : "inscription"}">${n ? "J'ai déjà un compte" : "Créer un compte"}</button>`);
  }
  async function verification() {
    const z = $("#zone-verif"); let v; try { v = await appel("api/verification"); } catch (e) { z.innerHTML = `<div class="vide"><p>${esc(e.message)}</p></div>`; return; }
    if (!z.isConnected) return; const r = v.resultat;
    z.innerHTML = `<div class="barres" style="margin-bottom:24px;max-width:760px"><div class="l"><span>${v.faits} avis vérifiés sur ${v.total}</span><span class="p"><i style="--w:${v.faits / v.total * 100}%"></i></span><b>${pct(v.faits / v.total, 0)}</b></div></div>
      ${v.avis ? `<form id="form-verif" data-numero="${v.avis.numero}" class="formulaire" style="max-width:760px"><blockquote lang="en" style="margin:0;background:var(--plan);border-radius:18px;padding:20px;white-space:pre-line">${esc(v.avis.texte)}</blockquote>${choix("plaintes", "Reproches présents dans cet avis (aucun si rien n'est choisi)", v.themes.map((t) => [t, t]), v.avis.proposition, "checkbox")}<p class="note">Le choix affiché est une proposition automatique. Lis l'avis avant de valider.</p><div class="actions"><button class="b" type="submit">Valider et passer au suivant</button>${v.faits ? '<button type="button" class="b b-doux" data-action="verif-retour">Revenir au précédent</button>' : ""}</div></form>` : '<div class="vide"><h2>Tous les avis sont vérifiés</h2><p>Tu peux écrire les deux pourcentages ci-dessous dans ton rapport.</p></div>'}
      ${r ? `<section style="margin-top:38px;max-width:760px">${tete("Résultat", v.humain ? `Mesuré sur les ${v.faits} avis que tu as vérifiés.` : "Provisoire : comparaison avec une lecture automatique, pas encore avec la tienne.")}${chiffres([["Reproches signalés qui sont justes (précision)", dec(r.precision, 0) + " %"], ["Reproches réels trouvés (rappel)", dec(r.rappel, 0) + " %"]])}</section>` : ""}`;
  }

  /* ---------- Navigation ---------- */
  let page = "";
  const pagesVisibles = () => Object.keys(PAGES).filter((p) => p !== "verification" || api?.verification);
  const BAS = ["tableau", "recommandations", "studio", "assistant"], COURTS = { tableau: "Tableau", recommandations: "Pistes", studio: "Studio", assistant: "Assistant" };
  function menus() {
    const lien = (p, nom = PAGES[p]) => `<a href="#${p}" ${p === page ? 'aria-current="page"' : ""}>${icone(p)}<span>${nom}</span></a>`, visibles = pagesVisibles();
    const groupes = GROUPES.map(([g, l]) => `<div><h2>${g}</h2>${l.filter((p) => visibles.includes(p)).map((p) => lien(p)).join("")}</div>`).join("");
    $("#menu").innerHTML = groupes; $("#menu-tout").innerHTML = `<button type="button" class="ferme" data-action="fermer-menu" aria-label="Fermer le menu">×</button><nav aria-label="Toutes les pages">${groupes}</nav>`;
    $("#menu-bas").innerHTML = BAS.map((p) => lien(p, COURTS[p])).join("") + `<button type="button" data-action="ouvrir-menu" ${BAS.includes(page) ? "" : 'aria-current="page"'}>${icone("menu")}<span>Menu</span></button>`;
  }
  const aller = (p) => { if (location.hash === "#" + p) afficher(); else location.hash = p; };
  function afficher(anime = true) {
    const h = location.hash.slice(1).replace(/^marche$/, "tableau"), demandee = pagesVisibles().includes(h) ? h : "", change = demandee !== page, ordre = pagesVisibles();
    const faire = () => {
      const sens = ordre.indexOf(demandee) >= ordre.indexOf(page) ? 1 : -1; document.documentElement.style.setProperty("--sens", sens);
      nettoyer(); page = demandee; document.body.classList.toggle("dans-appli", !!page); $("#vitrine").hidden = !!page; $("#appli").hidden = !page; document.title = page ? `${PAGES[page]} | LaunchIQ` : "LaunchIQ"; majBulle(); if (!page) return;
      menus(); const c = $("#contenu"), v = VUES[page](); c.innerHTML = typo(v.html); if (change && anime) { scrollTo(0, 0); compter(c); } v.apres?.();
    };
    if (anime && document.startViewTransition && !calme && (change ? page && demandee : page === "recommandations")) {
      // Si le navigateur retarde l'animation (fenêtre cachée), la page change quand même
      let fait = false; const une = () => { if (!fait) { fait = true; faire(); } };
      document.startViewTransition(une).ready.catch(() => { /* animation sautée */ }); setTimeout(une, 180);
    } else faire();
  }
  addEventListener("hashchange", () => { for (const f of $$("dialog[open]")) f.close(); afficher(); });

  /* ---------- Recherche rapide (Ctrl K) ---------- */
  function suggestions(q) {
    const t = plat(q), l = [];
    for (const p of pagesVisibles()) if (!t || plat(PAGES[p]).includes(t)) l.push([PAGES[p], "Page", () => aller(p)]);
    if (!t || "presentation".startsWith(t)) l.push(["Lancer la présentation", "Action", () => R.presenter()]);
    if (t.length > 1) {
      d.categories_fr.forEach((n, c) => { if (plat(n).includes(t)) l.push([n, "Catégorie", () => { E.filtre = { cat: c }; aller("tableau"); }]); });
      d.marques.forEach((n, m) => { if (plat(n).includes(t)) l.push([n, "Marque", () => P.ficheMarque(m)]); });
      d.produits.filter((p) => plat(p.nom + " " + d.marques[p.marque]).includes(t)).slice(0, 6).forEach((p) => l.push([`${p.nom}, ${d.marques[p.marque]}`, "Produit", () => ficheProduit(p.id)]));
      l.push([`Demander : « ${q} »`, "Assistant", () => demander(q)]);
    }
    return l.slice(0, 16);
  }
  let trouves = [], rang = 0;
  function majCommande() { trouves = suggestions($("#commande-champ").value); rang = 0; $("#commande-liste").innerHTML = trouves.map(([n, g], i) => `<button type="button" data-trouve="${i}" class="${i ? "" : "actif"}">${esc(n)}<span>${g}</span></button>`).join(""); }
  function ouvrirCommande() { const c = $("#commande"); if (c.open) return; c.showModal(); $("#commande-champ").value = ""; majCommande(); $("#commande-champ").focus(); }
  const lancerCommande = (i) => { $("#commande").close(); trouves[i]?.[2](); };

  /* ---------- Événements ---------- */
  const segDe = (c) => { const [cat, peau, tranche] = c.split("-").map(Number); return M.segments({ cat, peau, tranche })[0]; };
  async function copier(texte, message) {
    let bon = true;
    try { await navigator.clipboard.writeText(texte); } catch {
      // Ancienne méthode, quand le navigateur bloque le presse-papiers
      const z = document.createElement("textarea"); z.value = texte; z.style.cssText = "position:fixed;opacity:0"; document.body.append(z); z.select(); bon = document.execCommand("copy"); z.remove();
    }
    dire(bon ? message : "La copie est bloquée par le navigateur.");
  }
  function agrandir(id) { const z = document.getElementById(id), plein = z.classList.toggle("plein"); document.body.classList.toggle("fige", plein); const b = $(".agrandir", z); b.setAttribute("aria-pressed", plein); graphes.forEach((g) => g.resize()); }
  const redessiner = () => { if (page === "tableau") { const a = document.activeElement?.id; P.majTableau(); a && document.getElementById(a)?.focus({ preventScroll: true }); majBulle(); return; } const a = document.activeElement?.id; afficher(false); a && document.getElementById(a)?.focus({ preventScroll: true }); };
  document.addEventListener("click", async (ev) => {
    const sql = ev.target.closest("[data-table-sql]"); if (sql && page === "demarche") P.montrerTable(sql.dataset.tableSql);
    const b = ev.target.closest("button,[data-ancre]"); for (const m of $$(".menu-export[open]")) if (!m.contains(ev.target)) m.removeAttribute("open"); if (!b) return; const x = b.dataset;
    if (x.ancre) document.getElementById(x.ancre).scrollIntoView();
    else if (x.export) { const pdf = ["rapport", "conversation", "idee"].includes(x.export) || x.format === "PDF"; b.disabled = true; try { if (pdf) await avecPdf(); await exporter(x.export, x.format, b); } catch (e) { dire(e.message); } b.disabled = false; }
    else if (x.demander) demander(x.demander);
    else if (x.filtrePeau) P.poser("peau", +x.filtrePeau); else if (x.filtreTranche) P.poser("tranche", +x.filtreTranche);
    else if (x.cause) { causeVoulue = +x.cause; aller("reproches"); }
    else if (x.marque) P.ficheMarque(+x.marque); else if (x.actif) P.ficheActif(+x.actif);
    else if (x.voirMarque) { E.recherche = d.marques[+x.voirMarque]; E.filtre = {}; $("#fenetre").close(); aller("concurrents"); }
    else if (x.ajouterActif) { const a = +x.ajouterActif; if (E.idee.actifs.length >= 4) return dire("Ton idée a déjà 4 actifs."); E.idee.actifs = [...E.idee.actifs, a]; garder("idee"); $("#fenetre").close(); dire(`${d.actifs[a]} ajouté à ton idée.`); }
    else if (x.vueCats) P.changerVueCats(x.vueCats); else if (x.branche) P.brancher(x.branche);
    else if (x.pageBi) P.montrerBi(+x.pageBi); else if (x.zoomBi) fenetre(`<h2>Rapport Power BI</h2><img src="powerbi/${x.zoomBi}.webp" alt="Page du rapport Power BI en grand">`, "image");
    else if (x.etape) P.montrerEtape(+x.etape); else if (x.scene) R.piloter(x.scene);
    else if (x.agrandir) agrandir(x.agrandir);
    else if (x.produit) ficheProduit(x.produit);
    else if (x.tester) ouvrirStudio(segDe(x.tester));
    else if (x.imiter) { const p = d.produits.find((q) => q.id === +x.imiter); $("#fenetre").close(); E.idee = { cat: p.cat, peau: E.idee.peau, prix: Math.min(150, Math.max(5, Math.round(p.prix))), actifs: p.actifs.filter((a) => !["Parfum ajouté", "Alcool dénaturé"].includes(d.actifs[a])).slice(0, 4) }; garder("idee"); aller("studio"); }
    else if (x.enregistrer) { const s = segDe(x.enregistrer), c = M.concept(s); sauver(nouveauProjet({ cat: s.cat, peau: s.peau, prix: c.prix, actifs: c.actifs.map((a) => a.id) })); b.textContent = "Enregistré"; b.disabled = true; dire("Projet enregistré."); }
    else if (x.refuser) { E.profil.refus.push(x.refuser); garder("profil"); afficher(); }
    else if (x.tri) { E.tri = [x.tri, E.tri[0] === x.tri ? -E.tri[1] : x.tri === "nom" ? 1 : -1]; afficher(false); }
    else if (x.chat) { E.chats.actif = x.chat; garder("chats"); afficher(false); }
    else if (x.act) { const a = chatActif().messages[+x.msg].actions[+x.act]; if (a.page) aller(a.page); if (a.exporter) { try { await avecPdf(); await exporter(a.exporter); } catch (e) { dire(e.message); } } if (a.studio) { E.idee = { ...a.studio, prix: Math.min(150, Math.max(5, a.studio.prix)), actifs: (a.studio.actifs || []).slice(0, 4) }; garder("idee"); aller("studio"); } }
    else if (x.copier) copier(enTexte(chatActif().messages[+x.copier]), "Réponse copiée.");
    else if (x.avis) { const m = chatActif().messages[+x.i]; m.avis = m.avis === x.avis ? null : x.avis; garder("chats"); $$(`[data-i="${x.i}"]`).forEach((o) => o.setAttribute("aria-pressed", o.dataset.avis === m.avis)); }
    else if (x.trouve) lancerCommande(+x.trouve);
    else if (b.id === "ouvrir-commande") ouvrirCommande(); else if (b.id === "compte") fenetreCompte();
    else if (x.action) ({
      fermer: () => $("#fenetre").close(), film: () => { fenetre('<h2>LaunchIQ en une minute</h2><video src="video.mp4" poster="video-affiche.webp" controls playsinline preload="metadata" aria-label="Vidéo de présentation de LaunchIQ, avec voix et sous-titres"></video>', "film"); const v = $("#fenetre video"); $("#fenetre").addEventListener("close", () => { v.pause(); v.removeAttribute("src"); v.load(); }, { once: true }); v.play().catch(() => { /* le navigateur attend un clic */ }); }, "effacer-filtres": () => { E.filtre = {}; redessiner(); }, presenter: () => R.presenter(), "copier-resume": () => copier(P.resume(), "Résumé copié."), "voir-comparaison": () => P.fenetreComparaison(), "vider-comparaison": () => P.viderComparaison(),
      "ouvrir-menu": () => { menus(); $("#menu-tout").showModal(); }, "fermer-menu": () => $("#menu-tout").close(), "bulle-ouvrir": () => ouvrirBulle(), "bulle-fermer": () => fermerBulle(), "bulle-page": () => { fermerBulle(); aller("assistant"); }, "oublier-refus": () => { E.profil.refus = []; garder("profil"); afficher(); },
      "remettre-profil": () => { E.profil = { strategie: "equilibre", peau: null, cat: null, tranches: [], prudent: true, refus: [] }; garder("profil"); afficher(); },
      "nouveau-chat": () => { E.chats.actif = null; garder("chats"); if (page === "assistant") afficher(false); remplirBulle(); }, "supprimer-chat": () => { E.chats.liste = E.chats.liste.filter((c) => c.id !== E.chats.actif); E.chats.actif = null; garder("chats"); afficher(false); },
      "enregistrer-idee": () => { sauver(nouveauProjet(E.idee)); dire("Projet enregistré."); }, "demander-idee": () => demander(`Je veux lancer ${d.categories_fr[E.idee.cat].toLowerCase()} à ${E.idee.prix} $ pour peau ${d.peaux[E.idee.peau].toLowerCase()}`),
      "ouvrir-projet": () => { E.idee = { ...projetDe(b).idee }; garder("idee"); aller("studio"); }, "fiche-projet": async () => { const p = projetDe(b); try { await avecPdf(); await X.enregistrer(`launchiq_fiche_${X.jour()}.pdf`, X.pdfConcept(M, M.simuler(p.idee), p.titre, p.note)); dire("Fichier prêt."); } catch (e) { dire("Le fichier n'a pas été enregistré. Réessaie."); } },
      "supprimer-projet": () => { const p = projetDe(b); if (b.dataset.sur) { E.projets = E.projets.filter((q) => q !== p); garderProjets(); if (E.compte) appel("api/projets/" + p.id, "DELETE").catch((e) => dire(e.message)); afficher(false); } else { b.dataset.sur = 1; b.textContent = "Confirmer la suppression"; } },
      connexion: () => fenetreCompte("connexion"), inscription: () => fenetreCompte("inscription"),
      deconnexion: async () => { await appel("api/deconnexion", "POST"); E.compte = null; await chargerProjets(); majCompte(); $("#fenetre").close(); afficher(false); dire("Tu es déconnectée."); },
      "supprimer-compte": async () => { if (!b.dataset.sur) { b.dataset.sur = 1; b.textContent = "Confirmer : tout sera effacé"; return; } await appel("api/compte", "DELETE"); E.compte = null; await chargerProjets(); majCompte(); $("#fenetre").close(); afficher(false); dire("Compte et projets supprimés."); },
      "verif-retour": async () => { await appel("api/verification/retour", "POST"); verification(); },
    })[x.action]?.();
  });
  const projetDe = (b) => E.projets.find((p) => p.id === b.closest("[data-projet]").dataset.projet);
  let minuteur;
  document.addEventListener("input", (ev) => {
    const t = ev.target;
    if (t.id === "i-prix") { E.idee.prix = +t.value; $("#prix-sortie").textContent = dollars(+t.value); majResultat(); }
    if (t.closest("#poids")) { E.poids[+t.name.slice(1)] = +t.value; t.previousElementSibling.textContent = t.value; clearTimeout(minuteur); minuteur = setTimeout(redessiner, 180); }
    if (t.id === "cherche-produit") { E.recherche = t.value; clearTimeout(minuteur); minuteur = setTimeout(() => { const p = t.selectionStart; afficher(false); const n = $("#cherche-produit"); n.focus({ preventScroll: true }); n.setSelectionRange(p, p); }, 300); }
    if (t.id === "commande-champ") majCommande();
    if (t.id === "question") { t.style.height = "auto"; t.style.height = t.scrollHeight + "px"; }
    if (t.dataset.champ === "note") { const p = projetDe(t); p.note = t.value; clearTimeout(minuteur); minuteur = setTimeout(() => sauver(p), 600); }
  });
  function majResultat() { garder("idee"); const avant = $("#arc")?.getAttribute("stroke-dasharray"); $("#resultat").classList.add("vif"); $("#resultat").innerHTML = resultat(M.simuler(E.idee)); const a = $("#arc"), v = a.getAttribute("stroke-dasharray"); if (avant && !calme) { a.setAttribute("stroke-dasharray", avant); void a.getBoundingClientRect(); requestAnimationFrame(() => a.setAttribute("stroke-dasharray", v)); } }
  const valeur = (v) => v === "" ? null : +v;
  document.addEventListener("change", (ev) => {
    const t = ev.target, f = t.form;
    if (f?.id === "filtres" && t.name) { E.filtre = { ...E.filtre, [t.name]: valeur(t.value) }; redessiner(); }
    if (f?.id === "profil") { const p = E.profil; if (t.name === "strategie") p.strategie = t.value; if (t.name === "prudent") p.prudent = t.checked; if (t.name === "tranches") p.tranches = $$("[name=tranches]:checked", f).map((x) => +x.value); if (["cat", "peau"].includes(t.name)) p[t.name] = valeur(t.value); garder("profil"); const n = t.name, v = t.value; afficher(); setTimeout(() => ($(`#profil [name="${n}"][value="${v}"]`) || $(`#profil select[name="${n}"]`))?.focus({ preventScroll: true }), 60); }
    if (f?.id === "reglages") { if (t.name === "cat") E.idee.cat = +t.value; if (t.name === "peau") E.idee.peau = +t.value; if (t.name === "actifs") { const c = $$("[name=actifs]:checked", f); if (c.length > 4) { t.checked = false; return dire("4 actifs au plus."); } E.idee.actifs = c.map((x) => +x.value); } majResultat(); }
    if (t.id === "extrait-plainte") extraits(+t.value); if (t.dataset.comparer) { P.comparer(+t.dataset.comparer); P.majComparateur(); }
    if (t.dataset.champ === "statut") { const p = projetDe(t); p.statut = t.value; sauver(p); }
  });
  document.addEventListener("submit", async (ev) => {
    const f = ev.target; if (f.method === "dialog") { ev.preventDefault(); lancerCommande(rang); return; } ev.preventDefault();
    if (f.id === "bulle-demande") { const q = $("#bulle-question"), t = q.value; if (occupe) return; q.value = ""; demander(t); }
    if (f.id === "form-powerbi") P.lierBi($("#lien-bi").value);
    if (f.id === "demande") { const q = $("#question"), t = q.value; if (occupe) return; q.value = ""; q.style.height = "auto"; demander(t); }
    if (f.id === "v-question") { const t = $("#v-champ").value || $("#v-champ").placeholder; E.chats.actif = null; demander(t, true); $("#v-champ").value = ""; }
    if (f.id === "form-compte") {
      const c = Object.fromEntries(new FormData(f)), b = $("[type=submit]", f); b.disabled = true;
      try { const locaux = lireLocal("projets", { liste: [] }).liste; E.compte = await appel(f.dataset.mode === "inscription" ? "api/inscription" : "api/connexion", "POST", c); await chargerProjets(); for (const p of locaux) if (!E.projets.some((q) => q.id === p.id)) await sauver(p); ecrireLocal("projets", { liste: [] }); majCompte(); $("#fenetre").close(); afficher(false); dire(`Bienvenue ${E.compte.nom}.`); }
      catch (e) { const z = $("#erreur-compte"); if (z) z.textContent = e.message; b.disabled = false; }
    }
    if (f.id === "form-verif") { await appel("api/verification", "POST", { numero: +f.dataset.numero, plaintes: $$("[name=plaintes]:checked", f).map((x) => x.value) }).catch((e) => dire(e.message)); verification(); }
  });
  document.addEventListener("keydown", (ev) => {
    if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === "k") { ev.preventDefault(); if (!page) location.hash = "tableau"; ouvrirCommande(); }
    if (ev.key === "Escape") { const z = $(".panneau.plein"); if (z) agrandir(z.id); else if (!$("dialog[open]") && !$("#bulle-panneau").hidden) fermerBulle(); }
    if (ev.target.dataset?.tableSql && ["Enter", " "].includes(ev.key)) { ev.preventDefault(); P.montrerTable(ev.target.dataset.tableSql); }
    if (ev.target.dataset?.pageBi && ev.target.role === "tab" && ["ArrowRight", "ArrowLeft"].includes(ev.key)) { ev.preventDefault(); P.prochainePageBi(ev.key === "ArrowRight" ? 1 : -1); $("[role=tab][aria-selected=true]").focus(); }
    if (ev.target.id === "question" && ev.key === "Enter" && !ev.shiftKey) { ev.preventDefault(); ev.target.form.requestSubmit(); }
    if (ev.target.id === "commande-champ" && ["ArrowDown", "ArrowUp"].includes(ev.key)) { ev.preventDefault(); rang = (rang + (ev.key === "ArrowDown" ? 1 : -1) + trouves.length) % trouves.length; $$("#commande-liste button").forEach((b, i) => { b.classList.toggle("actif", i === rang); if (i === rang) b.scrollIntoView({ block: "nearest" }); }); }
  });
  for (const f of $$("dialog")) f.addEventListener("click", (ev) => { if (ev.target === f) f.close(); });

  /* ---------- Page de présentation ---------- */
  function vitrine() {
    const l = M.segments(), n = $("#nuancier"), R = ["#74102d", "#861434", "#b72a4d", "#d3405e", "#e87586", "#f5aeb0", "#ffe9e7"], t = (s) => R[Math.max(0, Math.min(6, Math.floor((s - 22) / 8.5)))];
    // Ordre stable par catégorie : le nuancier montre où se trouvent les bonnes teintes
    const ordre = [...l].sort((a, b) => a.cat - b.cat || a.peau - b.peau || a.tranche - b.tranche), rangs = new Map(l.map((s, i) => [cle(s), i])), legende = $("#nuancier-legende"), texte = (s) => `<b>${esc(M.nomSegment(s))}</b> : ${dec(s.score, 0)} sur 100, ${nombre(s.n)} avis, ${s.nbProduits} produits.`;
    const colonnes = () => n.style.setProperty("--cols", innerWidth > 1100 ? 36 : innerWidth > 700 ? 26 : 16); colonnes(); addEventListener("resize", colonnes);
    n.innerHTML = ordre.map((s) => `<button type="button" tabindex="-1" data-s="${cle(s)}" style="--t:${t(s.score)};--d:${(calme ? 0 : (l.length - rangs.get(cle(s))) * 4)}ms" aria-hidden="true"></button>`).join("");
    const montrer = (b) => { $(".choisi", n)?.classList.remove("choisi"); b.classList.add("choisi"); legende.innerHTML = texte(segDe(b.dataset.s)); };
    n.addEventListener("pointerover", (ev) => ev.target.dataset.s && montrer(ev.target)); n.addEventListener("click", (ev) => { if (ev.target.dataset.s) ouvrirStudio(segDe(ev.target.dataset.s)); });
    setTimeout(() => { if (!$(".choisi", n)) montrer($(`[data-s="${cle(l[0])}"]`, n)); }, calme ? 0 : 1900);
    $("#v-grille").innerHTML = [["tableau", "Explorer le marché", "Clique sur un graphique, les autres suivent. Comme dans Power BI, sans rien installer."], ["recommandations", "Recevoir des recommandations", "Des pistes adaptées à ta stratégie, avec un prix, une formule et les raisons."], ["studio", "Tester une idée", "Change le prix ou la peau, le score suit aussitôt."], ["concurrents", "Comparer les concurrents", `${nombre(M.kpi().nbProduits)} produits, leurs équivalents et leurs reproches.`], ["exports", "Exporter partout", "PDF, Excel, CSV, JSON et images."]].map(([p, t, x]) => `<a href="#${p}">${icone(p)}<h3>${t}</h3><span>${x}</span></a>`).join("");
    const tout = M.kpi(); $("#v-source").textContent = `LaunchIQ utilise ${nombre(tout.n)} avis sur ${nombre(tout.nbProduits)} produits de soin vendus par Sephora, jusqu'en mars 2023. Un avis montre un intérêt, pas une vente, et ces clientes sont surtout américaines. Chaque réponse affiche ses chiffres et ses réserves.`;
  }

  /* ---------- Démarrage ---------- */
  (async () => {
    try {
      const r = await fetch("donnees.json"); if (!r.ok) throw new Error(); M = LaunchMoteur.creer(await r.json());
    } catch { document.body.innerHTML = '<main style="padding:40px"><h1>Les données ne sont pas prêtes</h1><p>Lance 1_installer.bat, puis recharge cette page.</p></main>'; return; }
    d = M.d; A = LaunchAssistant.creer(M);
    const outils = { M, d, A, E, $, $$, esc, nombre, dec, pct, signe, dollars, barres, options, tete, menuExport, filtres, chiffres, couleur, graphe, changer, cle, typo, calme, listePeaux, categoriesTriees, premierReproche, fenetre, ficheProduit, ouvrirStudio, dire, lireLocal, ecrireLocal, get api() { return api; } };
    P = LaunchPages(outils); Object.assign(VUES, P.vues); outils.etoile = P.etoile; R = LaunchRecit(outils);
    const c0 = d.categories.indexOf("Face Serums"), p0 = d.peaux.indexOf("Grasse");
    if (!(E.idee.cat != null && d.categories[E.idee.cat]) || !d.peaux[E.idee.peau]) E.idee = { cat: c0 >= 0 ? c0 : M.segments()[0].cat, peau: p0 >= 0 ? p0 : 0, prix: 25, actifs: [] };
    if (!M.POIDS[E.profil.strategie]) E.profil.strategie = "equilibre";
    $("#etat-demo").hidden = d.infos.origine !== "Simulée"; $("#rail-pied").textContent = d.infos.origine === "Simulée" ? "Données simulées : ne pas présenter comme réelles." : `Avis jusqu'au ${new Date(d.derniere_date + "T00:00:00").toLocaleDateString("fr-FR")}. Source : Nady Inky, Kaggle, CC BY 4.0.`;
    vitrine(); R.accueil(); $("#compte").hidden = true;
    try { if (!SANS_SERVEUR) { api = await appel("api/session"); E.compte = api.compte; await chargerProjets(); } } catch { api = null; }
    majCompte(); await document.fonts?.ready; afficher();
  })();
}
