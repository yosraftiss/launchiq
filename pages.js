/* Pages d'analyse : tableau de bord, ingrédients, arbre des reproches, Power BI, démarche.
   Chaque page reçoit les outils communs de app.js (objet o). */
window.LaunchPages = function (o) {
  "use strict";
  const { M, d, E, $, $$, esc, nombre, dec, pct, signe, dollars, options, tete, filtres, couleur, calme } = o;
  const filtre = () => Object.values(E.filtre).some((v) => v != null);
  const sans = (cle) => ({ ...E.filtre, [cle]: null });
  const nuance = (score) => (score == null ? 0 : score >= 72 ? 4 : score >= 62 ? 3 : score >= 50 ? 2 : 1);

  /* ---------- Outils animés ---------- */
  // Fait défiler un nombre de son ancienne valeur vers la nouvelle
  function glisser(el, fin, format) {
    const debut = el.valeur ?? 0, t0 = performance.now(); el.valeur = fin;
    if (fin == null || calme || debut === fin) { el.textContent = fin == null ? "–" : format(fin); return; }
    const pas = (t) => {
      if (!el.isConnected || el.valeur !== fin) return;
      const k = Math.min(1, (t - t0) / 600); el.textContent = format(debut + (fin - debut) * (1 - (1 - k) ** 3));
      if (k < 1) requestAnimationFrame(pas);
    };
    requestAnimationFrame(pas);
  }
  // Barres qui gardent leurs lignes : la largeur et l'ordre changent en glissant
  function barresVives(zone, lignes, { cle, max, format = (v) => dec(v, 1) + " %" }) {
    const m = max || Math.max(...lignes.map((l) => l.valeur), 0.0001), places = new Map([...zone.children].map((x) => [x.dataset.k, x.getBoundingClientRect().top])), choisi = lignes.some((l) => l.actif);
    const presents = new Set(lignes.map((l) => String(l.id)));
    for (const x of [...zone.children]) if (!presents.has(x.dataset.k)) x.remove();
    lignes.forEach((l, i) => {
      let r = zone.querySelector(`[data-k="${l.id}"]`);
      if (!r) {
        r = document.createElement("button"); r.type = "button"; r.className = "vive"; r.dataset.k = l.id; r.dataset[cle] = l.id;
        r.innerHTML = '<span></span><span class="p"><i style="width:0"></i></span><b></b>'; zone.append(r); void r.offsetWidth;
      }
      const [nom, piste, val] = r.children; nom.textContent = l.nom; piste.firstElementChild.style.width = Math.max(1, l.valeur / m * 100) + "%"; glisser(val, l.valeur, format);
      r.classList.toggle("pale", choisi && !l.actif); r.setAttribute("aria-pressed", !!l.actif); r.title = l.aide || "";
      if (zone.children[i] !== r) zone.insertBefore(r, zone.children[i]);
    });
    if (!calme) for (const x of zone.children) { const avant = places.get(x.dataset.k); if (avant == null) continue; const ecart = avant - x.getBoundingClientRect().top; if (Math.abs(ecart) > 1) x.animate([{ transform: `translateY(${ecart}px)` }, { transform: "none" }], { duration: 420, easing: "cubic-bezier(.2,.8,.2,1)" }); }
  }
  const panneau = (id, titre, texte, corps, { classe = "", exp, png, agrandir = true } = {}) => `<section class="panneau ${classe}" id="${id}"><div class="bloc-tete"><div><h2>${titre}</h2>${texte ? `<p>${texte}</p>` : ""}</div>${exp ? o.menuExport(exp, png) : ""}${agrandir ? `<button type="button" class="agrandir" data-agrandir="${id}" aria-label="Agrandir : ${titre}" aria-pressed="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4H4v5M15 4h5v5M9 20H4v-5M15 20h5v-5"/></svg></button>` : ""}</div>${corps}</section>`;

  /* ---------- Tableau de bord ---------- */
  let gCats = null, gMois = null, vueCats = "carte";
  const VUES_CATS = { carte: "Poids", rang: "Classement", points: "Note et tendance" };

  function tableau() {
    return {
      html: `<div class="entete-page"><div><h1 id="t-titre"></h1><p class="chapo" id="t-chapo"></p></div><div class="actions"><button type="button" class="b b-doux" data-action="copier-resume">Copier le résumé</button><button type="button" class="b" data-action="presenter">Présentation</button></div></div>
        <div id="t-filtres"></div>
        <div class="kpis" id="t-kpis">${KPIS.map((k) => `<div><span>${k.nom}</span><b data-kpi="${k.id}"></b><small data-ecart="${k.id}"></small></div>`).join("")}</div>
        <section class="retenir" aria-labelledby="t-retenir"><h2 id="t-retenir">À retenir</h2><ul id="t-constats"></ul></section>
        <div class="grille-bi">
          ${panneau("p-cats", "Catégories", '<span id="t-aide-cats"></span>', `<div class="bascule" role="group" aria-label="Affichage des catégories">${Object.entries(VUES_CATS).map(([k, n]) => `<button type="button" data-vue-cats="${k}" aria-pressed="${k === vueCats}">${n}</button>`).join("")}</div><div class="graphe" id="g-cats" data-table="categories" style="height:400px"></div>`, { classe: "c8", exp: "categories", png: true })}
          <div class="c4 pile">
            ${panneau("p-peaux", "Type de peau", "Avis et note. Clique pour filtrer.", '<div class="vives" id="t-peaux"></div>', { agrandir: false })}
            ${panneau("p-prix", "Prix", "Avis par tranche. Clique pour filtrer.", '<div class="vives" id="t-prix"></div>', { agrandir: false })}
          </div>
          ${panneau("p-mois", "Avis par mois", '<span id="t-aide-mois"></span>', '<div class="graphe" id="g-mois" data-table="mois" style="height:410px"></div>', { classe: "c8", exp: "mois", png: true })}
          ${panneau("p-plaintes", "Reproches", "Part des avis. Clique pour chercher la cause.", '<div class="vives" id="t-plaintes"></div>', { classe: "c4", exp: "reproches", agrandir: false })}
          ${panneau("p-scores", "Meilleur score", '<span id="t-aide-scores"></span>', '<div class="scroll" id="t-scores"></div>', { classe: "c7", exp: "segments" })}
          ${panneau("p-marques", "Marques", "Part des avis. Clique pour ouvrir la fiche.", '<div class="vives" id="t-marques"></div>', { classe: "c5", exp: "marques", agrandir: false })}
        </div>
        <p class="note" style="margin-top:28px">${nombre(d.qualite.avis_gardes)} avis gardés sur ${nombre(d.qualite.avis_lus)} lus. <a href="#demarche">Voir le chemin des données</a>, ou <a href="#powerbi">comparer avec Power BI</a>.</p>`,
      apres() { gCats = gMois = null; majTableau(); },
    };
  }
  const KPIS = [
    { id: "n", nom: "Avis", format: nombre, part: true }, { id: "nbProduits", nom: "Produits", format: nombre, part: true },
    { id: "note", nom: "Note sur 5", format: (v) => dec(v), ecart: (v, t) => `${v - t >= 0 ? "+" : "−"}${dec(Math.abs(v - t))} point` },
    { id: "reco", nom: "Recommandent", format: (v) => pct(v), ecart: (v, t) => `${v - t >= 0 ? "+" : "−"}${dec(Math.abs(v - t) * 100, 1)} point` },
    { id: "tauxPlainte", nom: "Avec un reproche", format: (v) => pct(v), ecart: (v, t) => `${v - t >= 0 ? "+" : "−"}${dec(Math.abs(v - t) * 100, 1)} point` },
    { id: "prixMedian", nom: "Prix médian", format: (v) => dollars(Math.round(v)), ecart: (v, t) => `${v - t >= 0 ? "+" : "−"}${dec(Math.abs(v - t), 0)} $` },
    { id: "croissance", nom: "Avis sur 12 mois", format: (v) => signe(v), note: () => (E.filtre.peau != null || E.filtre.tranche != null ? "Par catégorie seulement" : "") },
  ];

  function majTableau() {
    const f = E.filtre, k = M.kpi(f), tout = M.kpi(), s = M.segments(f)[0];
    $("#t-filtres").innerHTML = filtres();
    $("#t-titre").textContent = !k.n ? "Aucun avis avec ces filtres" : k.croissance == null ? "Trop peu d'avis récents pour une tendance" : `Les avis ${k.croissance < 0 ? "reculent" : "progressent"} de ${pct(Math.abs(k.croissance))} en un an`;
    $("#t-chapo").textContent = o.typo(filtre() ? `Marché affiché : ${o.A.libelle(f)}.` : "Tout le marché du soin. Clique sur un graphique : les autres suivent.");
    for (const x of KPIS) {
      const v = k[x.id], t = tout[x.id]; glisser($(`[data-kpi="${x.id}"]`), v, x.format);
      $(`[data-ecart="${x.id}"]`).textContent = x.note?.() || (!filtre() || v == null || x.id === "croissance" ? "" : x.part ? `${pct(v / t)} du marché` : `${x.ecart(v, t)} par rapport au marché`);
    }
    $("#t-constats").innerHTML = o.A.constats(f).map((c, i) => `<li style="--i:${i}"><b>${esc(c.theme || "Filtres")}</b><span>${esc(o.typo(c.texte))}</span>${c.segment ? `<button type="button" class="b b-nu" data-tester="${o.cle(c.segment)}">Tester</button>` : c.page !== "tableau" ? `<a class="b b-nu" href="#${c.page}">Ouvrir</a>` : ""}</li>`).join("");
    dessinerCats(); dessinerMois();
    barresVives($("#t-peaux"), o.listePeaux().map(([id, nom]) => { const x = M.kpi({ ...sans("peau"), peau: id }); return { id, nom: `${nom}, ${x.note ? dec(x.note) : "–"} sur 5`, valeur: x.n, actif: f.peau === id }; }), { cle: "filtrePeau", format: nombre });
    barresVives($("#t-prix"), d.tranches.map((nom, id) => { const x = M.kpi({ ...sans("tranche"), tranche: id }); return { id, nom: `${nom}, ${x.note ? dec(x.note) : "–"} sur 5`, valeur: x.n, actif: f.tranche === id }; }), { cle: "filtreTranche", format: nombre });
    barresVives($("#t-plaintes"), M.plaintes(f).slice(0, 8).map((p) => ({ id: p.id, nom: p.nom, valeur: p.part * 100, aide: p.conseil })), { cle: "cause" });
    barresVives($("#t-marques"), M.marques(f).slice(0, 8).map((m) => ({ id: m.id, nom: m.nom, valeur: m.part * 100 })), { cle: "marque" });
    dessinerScores(); void s;
  }

  // Une seule liste de catégories, trois façons de la voir : ECharts anime le passage
  function dessinerCats() {
    const cats = o.categoriesTriees(sans("cat")).slice(0, 24), encre = couleur("encre"), choisi = E.filtre.cat;
    const infos = cats.map((c) => ({ ...c, score: M.segments({ ...sans("cat"), cat: c.cat })[0]?.score ?? null }));
    const style = (c) => ({ color: couleur("s" + nuance(c.score)), opacity: choisi == null || choisi === c.cat ? 1 : 0.35, borderColor: couleur("fond"), borderWidth: 2, borderRadius: 4 });
    const bulle = (p) => { const c = infos[p.dataIndex] || infos.find((x) => x.nom === p.name); return c ? `<b>${esc(c.nom)}</b><br>${nombre(c.n)} avis, note ${dec(c.note)}<br>Sur 12 mois : ${signe(c.croissance, 0)}<br>Meilleur score : ${c.score == null ? "–" : dec(c.score, 0)}` : ""; };
    const id = (c) => ({ id: String(c.cat), groupId: String(c.cat), name: c.nom }), commun = { id: "cats", universalTransition: { enabled: !calme, divideShape: "clone" }, animationDurationUpdate: 800 };
    const texte = (c) => couleur("e" + nuance(c.score));
    const total = infos.reduce((s, c) => s + c.n, 0), vues = {
      carte: { xAxis: { show: false }, yAxis: { show: false }, grid: { show: false }, series: { ...commun, type: "treemap", left: 0, right: 0, top: 0, bottom: 0, roam: false, nodeClick: false, breadcrumb: { show: false }, itemStyle: { borderColor: couleur("fond"), gapWidth: 2, borderWidth: 0 },
        data: infos.map((c) => ({ ...id(c), value: c.n, itemStyle: style(c), label: { color: texte(c), fontSize: 14, lineHeight: 19, overflow: "truncate", formatter: c.n > total * (innerWidth < 820 ? 0.05 : 0.024) ? `${c.nom}\n${nombre(c.n)}` : "" } })) } },
      rang: { grid: { left: 190, right: 60, top: 6, bottom: 24 }, xAxis: { type: "value", show: true, splitNumber: 4 }, yAxis: { type: "category", show: true, inverse: true, data: infos.slice(0, 14).map((c) => c.nom), axisLabel: { color: encre, fontSize: 14 } },
        series: { ...commun, type: "bar", barMaxWidth: 20, data: infos.slice(0, 14).map((c) => ({ ...id(c), value: c.n, itemStyle: { ...style(c), borderWidth: 0 } })), label: { show: true, position: "right", color: encre, fontSize: 13, formatter: (p) => nombre(p.value) } } },
      points: { grid: { left: 54, right: 24, top: 26, bottom: 48 }, xAxis: { type: "value", show: true, scale: true, name: "Avis sur 12 mois (%)", nameLocation: "middle", nameGap: 30 }, yAxis: { type: "value", show: true, scale: true, name: "Note sur 5" },
        series: { ...commun, type: "scatter", data: infos.filter((c) => c.croissance != null).map((c) => ({ ...id(c), value: [Math.round(c.croissance * 100), +c.note.toFixed(2)], symbolSize: 10 + Math.sqrt(c.n) / 11, itemStyle: { ...style(c), opacity: choisi == null || choisi === c.cat ? 0.9 : 0.25 } })),
          label: { show: true, position: "top", color: encre, fontSize: 12, formatter: (p) => p.name }, labelLayout: { hideOverlap: true }, markLine: { silent: true, symbol: "none", lineStyle: { color: couleur("doux"), type: "dashed" }, label: { show: false }, data: [{ xAxis: 0 }] } } },
    };
    const opt = { ...vues[vueCats], tooltip: { formatter: bulle } };
    $("#t-aide-cats").textContent = { carte: "La surface montre les avis, la teinte le meilleur score.", rang: "Les plus commentées. Une teinte forte signale un bon score.", points: "À droite, les avis augmentent. En bas, les clientes sont déçues." }[vueCats] + " Clique pour filtrer.";
    if (!gCats) gCats = o.graphe("g-cats", opt, (p) => { const c = infosCats.find((x) => x.nom === p.name); if (c) poser("cat", c.cat); });
    else o.changer(gCats, opt);
    infosCats = infos;
  }
  let infosCats = [];

  function dessinerMois() {
    const s = M.tendance(E.filtre.cat), moyenne = s.valeurs.map((_, i) => (i < 2 ? null : Math.round((s.valeurs[i] + s.valeurs[i - 1] + s.valeurs[i - 2]) / 3)));
    $("#t-aide-mois").textContent = E.filtre.peau != null || E.filtre.tranche != null ? "La courbe suit la catégorie, pas la peau ni le prix." : "Trait fin : chaque mois. Trait épais : moyenne sur 3 mois.";
    const zoom = { type: "slider", height: 20, bottom: 6, start: 45, borderColor: couleur("trait"), fillerColor: "#d3405e33", showDetail: false, brushSelect: false, moveHandleSize: 0, handleStyle: { color: couleur("fond"), borderColor: couleur("laque") }, dataBackground: { lineStyle: { color: couleur("laque"), opacity: 0.4 }, areaStyle: { color: couleur("plan2") } }, selectedDataBackground: { lineStyle: { color: couleur("laque") }, areaStyle: { color: couleur("plan2") } } };
    const opt = {
      grid: { left: 58, right: 14, top: 12, bottom: 56 }, xAxis: { type: "category", data: s.mois, boundaryGap: false }, yAxis: { type: "value" }, ...(gMois ? {} : { dataZoom: [{ type: "inside", start: 45, zoomOnMouseWheel: false }, zoom] }),
      tooltip: { trigger: "axis", formatter: (a) => `${a[0].axisValue}<br>${a.filter((x) => x.value != null).map((x) => `${x.seriesName} : <b>${nombre(x.value)}</b>`).join("<br>")}` },
      series: [{ id: "mois", name: "Avis du mois", type: "line", data: s.valeurs, showSymbol: false, lineStyle: { width: 1.2, color: couleur("s2") }, itemStyle: { color: couleur("s2") }, animationDurationUpdate: 700 },
        { id: "moyenne", name: "Moyenne sur 3 mois", type: "line", data: moyenne, showSymbol: false, lineStyle: { width: 2.6, color: couleur("laque") }, itemStyle: { color: couleur("laque") }, areaStyle: { color: couleur("plan2"), opacity: 0.6 }, animationDurationUpdate: 700 }],
    };
    if (!gMois) gMois = o.graphe("g-mois", opt); else o.changer(gMois, opt, true);
  }

  function dessinerScores() {
    const parPrix = E.filtre.cat != null, peaux = o.listePeaux(), meilleur = new Map();
    for (const s of M.segments(E.filtre)) { const k = (parPrix ? s.tranche : s.cat) + "-" + s.peau; if (!meilleur.has(k)) meilleur.set(k, s); }
    const lignes = parPrix ? d.tranches.map((nom, id) => ({ id, nom })) : [...new Set(M.segments(E.filtre).filter((s) => d.soin[s.cat]).map((s) => s.cat))].slice(0, 9).map((id) => ({ id, nom: d.categories_fr[id] }));
    $("#t-aide-scores").textContent = `${parPrix ? "Par prix" : "Par catégorie"} et type de peau. Clique sur une case pour tester l'idée.`;
    $("#t-scores").innerHTML = lignes.length ? `<div class="thermo" style="--c:${peaux.length};min-width:470px"><div class="r"><span></span>${peaux.map(([, n]) => `<span>${n}</span>`).join("")}</div>${lignes.map((l) => `<div class="r"><span>${esc(l.nom)}</span>${peaux.map(([p]) => { const s = meilleur.get(l.id + "-" + p); return s ? `<button type="button" data-tester="${o.cle(s)}" style="--t:var(--s${nuance(s.score)});--tt:var(--e${nuance(s.score)})" title="${esc(M.nomSegment(s))}">${dec(s.score, 0)}</button>` : '<span title="Moins de 30 avis ou de 3 produits">–</span>'; }).join("")}</div>`).join("")}</div>` : '<p class="note">Aucun segment noté avec ces filtres.</p>';
  }
  const poser = (cle, v) => { E.filtre = { ...E.filtre, [cle]: E.filtre[cle] === v ? null : v }; majTableau(); };

  /* ---------- Ingrédients ---------- */
  function ingredients() {
    const cat = E.filtre.cat, l = M.effetActifs(cat), nets = l.filter((a) => a.conclusion !== "Non concluant"), bon = nets.find((a) => a.ecart > 0), borne = Math.max(0.05, ...l.map((a) => Math.max(Math.abs(a.bas), Math.abs(a.haut)))), x = (v) => 50 + v / borne * 48;
    return {
      html: `<h1>${bon ? `${esc(bon.nom)} : l'actif le plus lié à de bonnes notes` : l.length ? "Aucun actif ne fait nettement monter la note" : "Trop peu de produits pour comparer les actifs"}</h1><p class="chapo">Produits avec et sans l'actif, à prix comparable. C'est un lien, pas une preuve d'efficacité sur la peau.</p>${filtres("cat")}
        ${l.length ? `<section>${tete("Écart de note avec les produits sans l'actif", "Le point montre l'écart mesuré, le trait la marge d'erreur. Si le trait touche le centre, on ne peut pas conclure.", "actifs")}
        <div class="foret">${l.map((a, i) => { const t = a.conclusion === "Favorable" ? "bon" : a.conclusion === "Défavorable" ? "mal" : ""; return `<button type="button" class="${t}" data-actif="${a.id}" style="--i:${i}"><span>${esc(a.nom)}</span><span class="axe"><i class="marge" style="left:${x(a.bas)}%;width:${x(a.haut) - x(a.bas)}%"></i><i class="point" style="left:${x(a.ecart)}%"></i></span><b>${a.ecart >= 0 ? "+" : "−"}${dec(Math.abs(a.ecart))}</b><small>${a.conclusion}, ${nombre(a.nbProduits)} produits</small></button>`; }).join("")}</div></section>` : '<div class="vide"><p>Il faut au moins 8 produits avec l\'actif et 8 sans. Choisis une catégorie plus large.</p></div>'}`,
    };
  }
  function ficheActif(id) {
    const cat = E.filtre.cat, l = M.produits({ cat, actif: id }).filter((p) => p.n >= 20).sort((a, b) => b.note - a.note || b.n - a.n), a = M.effetActifs(cat).find((x) => x.id === id);
    o.fenetre(`<div><h2>${esc(d.actifs[id])}</h2><p class="note">${cat == null ? "Tout le marché" : esc(d.categories_fr[cat])}, ${nombre(l.length)} produits avec au moins 20 avis.</p></div>${a ? `<p>Écart de note à prix comparable : <b>${a.ecart >= 0 ? "+" : "−"}${dec(Math.abs(a.ecart))}</b> point. ${a.conclusion === "Non concluant" ? "L'écart est trop petit pour conclure." : `Résultat ${a.conclusion.toLowerCase()}.`}</p>` : ""}<div><h3 style="margin-bottom:6px">Les mieux notés</h3><table><tbody>${l.slice(0, 6).map((p) => `<tr><td><button type="button" class="lien" data-produit="${p.id}">${esc(p.nom)}</button><small>${esc(d.marques[p.marque])}, ${dollars(p.prix)}</small></td><td class="n">${dec(p.note)}</td></tr>`).join("")}</tbody></table></div>${E.idee.actifs.includes(id) || ["Parfum ajouté", "Alcool dénaturé"].includes(d.actifs[id]) ? "" : `<button type="button" class="b" data-ajouter-actif="${id}">Ajouter à mon idée</button>`}`);
  }

  /* ---------- Fiche d'une marque ---------- */
  function ficheMarque(id) {
    const l = M.produits({ marque: id }).sort((a, b) => b.n - a.n), n = l.reduce((s, p) => s + p.n, 0), m = M.marques().find((x) => x.id === id), t = d.plaintes.map(() => 0); let avec = 0;
    for (const p of l) if (p.plaintes) { avec += p.n; p.plaintes.forEach((v, i) => { t[i] += v; }); }
    const pl = t.map((v, i) => ({ nom: d.plaintes[i], valeur: v / (avec || 1) * 100 })).sort((a, b) => b.valeur - a.valeur).slice(0, 4);
    o.fenetre(`<div><h2>${esc(d.marques[id])}</h2><p class="note">${pct(m.part)} des avis du marché.</p></div>${o.chiffres([["Avis", nombre(n)], ["Produits", nombre(l.length)], ["Note sur 5", dec(m.note)], ["Prix médian", dollars(m.prix)]])}<div><h3 style="margin-bottom:10px">Ses reproches</h3>${o.barres(pl, { unite: " %" })}</div><div><h3 style="margin-bottom:6px">Ses produits les plus commentés</h3><table><tbody>${l.slice(0, 5).map((p) => `<tr><td><button type="button" class="lien" data-produit="${p.id}">${esc(p.nom)}</button><small>${esc(d.categories_fr[p.cat])}, ${dollars(p.prix)}</small></td><td class="n">${nombre(p.n)} avis</td><td class="n">${dec(p.note)}</td></tr>`).join("")}</tbody></table></div><button type="button" class="b b-doux" data-voir-marque="${id}">Voir tous ses produits</button>`);
  }

  /* ---------- Comparer des produits ---------- */
  const compares = [];
  function comparer(id) {
    const i = compares.indexOf(id); if (i >= 0) compares.splice(i, 1); else if (compares.length >= 3) return o.dire("3 produits au plus."); else compares.push(id);
    majComparateur();
  }
  function majComparateur() {
    const z = $("#comparateur"); if (!z) return; z.hidden = !compares.length;
    z.innerHTML = `<span>${compares.length === 1 ? "1 produit choisi" : `${compares.length} produits choisis`}</span><button type="button" class="b" data-action="voir-comparaison" ${compares.length < 2 ? "disabled" : ""}>${compares.length < 2 ? "Choisis-en un autre" : "Comparer"}</button><button type="button" class="b b-nu" data-action="vider-comparaison">Vider</button>`;
    for (const c of $$("[data-comparer]")) c.checked = compares.includes(+c.dataset.comparer);
  }
  function fenetreComparaison() {
    const l = compares.map((id) => d.produits[id]), tous = d.produits.filter((p) => p.n >= 20), rang = (v, f) => Math.round(tous.filter((p) => f(p) <= v).length / tous.length * 100);
    const reproche = (p) => (p.plaintes ? p.plaintes.reduce((a, b) => a + b, 0) / p.n : 0), AXES = [["Note", (p) => p.note], ["Recommandé", (p) => p.reco ?? 0], ["Avis", (p) => p.n], ["Prix bas", (p) => -p.prix], ["Peu de reproches", (p) => -reproche(p)]];
    const teintes = [couleur("laque"), couleur("bien"), couleur("ocre")], L = [["Prix", (p) => dollars(p.prix)], ["Avis", (p) => nombre(p.n)], ["Note", (p) => dec(p.note)], ["Recommandent", (p) => (p.reco == null ? "–" : pct(p.reco, 0))], ["Premier reproche", o.premierReproche], ["Actifs suivis", (p) => p.actifs.map((a) => d.actifs[a]).join(", ") || "–"]];
    o.fenetre(`<div><h2>Comparaison</h2><p class="note">Plus la pointe est loin du centre, mieux le produit se place parmi les ${nombre(tous.length)} produits d'au moins 20 avis.</p></div><div class="graphe" id="g-radar" style="height:330px"></div><div class="scroll"><table><thead><tr><th></th>${l.map((p, i) => `<th style="white-space:normal"><i class="pion" style="background:${teintes[i]}"></i> ${esc(p.nom)}<small>${esc(d.marques[p.marque])}</small></th>`).join("")}</tr></thead><tbody>${L.map(([n, f]) => `<tr><td>${n}</td>${l.map((p) => `<td><b>${esc(f(p))}</b></td>`).join("")}</tr>`).join("")}</tbody></table></div>`, "large");
    o.graphe("g-radar", { radar: { indicator: AXES.map(([name]) => ({ name, max: 100 })), radius: "76%", axisName: { color: couleur("encre"), fontSize: 13 }, splitArea: { show: false }, splitLine: { lineStyle: { color: couleur("trait") } }, axisLine: { lineStyle: { color: couleur("trait") } } }, tooltip: {},
      series: [{ type: "radar", data: l.map((p, i) => ({ name: p.nom, value: AXES.map(([, f]) => rang(f(p), f)), lineStyle: { width: 2.5, color: teintes[i], type: ["solid", "dashed", "dotted"][i] }, itemStyle: { color: teintes[i] } })) }] });
  }

  /* ---------- Arbre des reproches ---------- */
  const NIVEAUX = [["plainte", "Reproche"], ["cat", "Catégorie"], ["peau", "Type de peau"], ["tranche", "Prix"]];
  let chemin = [];
  const arbre = () => `<section class="tout">${tete("D'où vient chaque reproche", "Clique sur une ligne : la colonne suivante montre où il se trouve.")}<div class="scroll"><div class="arbre" id="arbre"></div></div></section>`;
  function dessinerArbre(nouveau) {
    const z = $("#arbre"); if (!z) return;
    const colonnes = NIVEAUX.slice(0, chemin.length + 1).filter(([k]) => k === "plainte" || E.filtre[k] == null), f = { ...E.filtre }; let plainte = null, html = "", titre = [];
    colonnes.slice(0, chemin.length + 1).forEach(([dim, nom], i) => {
      const l = M.decomposer(f, plainte, dim).slice(0, 8), m = Math.max(...l.map((x) => x.n), 1), choisi = chemin[i];
      html += `<div class="branche ${i === nouveau ? "nouvelle" : ""}"><h3>${nom}</h3>${l.map((x, j) => `<button type="button" data-branche="${i}-${x.id}" aria-pressed="${x.id === choisi}" style="--i:${j}"><span>${esc(x.nom)}</span><b>${nombre(x.n)}</b><i style="width:${Math.max(2, x.n / m * 100)}%"></i></button>`).join("")}</div>`;
      if (choisi != null) { if (dim === "plainte") plainte = choisi; else f[dim] = choisi; titre.push(l.find((x) => x.id === choisi)?.nom); }
    });
    z.innerHTML = `<svg aria-hidden="true"></svg>${html}`;
    // Les liens partent de la ligne choisie vers toute la colonne suivante
    const cols = $$(".branche", z), svg = $("svg", z); svg.setAttribute("width", z.scrollWidth); svg.setAttribute("height", z.scrollHeight);
    svg.innerHTML = cols.slice(0, -1).map((c, i) => { const a = $("[aria-pressed=true]", c); if (!a) return ""; const milieu = (col, x) => col.offsetTop + x.offsetTop + x.offsetHeight / 2, x1 = c.offsetLeft + c.offsetWidth, y1 = milieu(c, a); return $$("button", cols[i + 1]).map((b) => { const x2 = cols[i + 1].offsetLeft, y2 = milieu(cols[i + 1], b), m = (x1 + x2) / 2; return `<path pathLength="1" class="${i + 1 === nouveau ? "trace" : ""}" d="M${x1} ${y1}C${m} ${y1} ${m} ${y2} ${x2} ${y2}"/>`; }).join(""); }).join("");
    const der = cols.at(-1); if (nouveau > 0) der.scrollIntoView({ block: "nearest", inline: "end", behavior: calme ? "auto" : "smooth" });
  }
  function brancher(code) { const [i, id] = code.split("-").map(Number), meme = chemin[i] === id; chemin = chemin.slice(0, i); if (!meme) chemin.push(id); dessinerArbre(meme ? -1 : i + 1); }

  /* ---------- Power BI ---------- */
  const RAPPORT = [
    ["marche", "Vue du marché", "Combien d'avis, quelles marques, quelle tendance ?", "tableau", "Tableau de bord"], ["opportunites", "Opportunités", "Quels segments étudier d'abord ?", "opportunites", "Opportunités"],
    ["simulateur", "Simulateur", "Une idée de produit tient-elle la route ?", "studio", "Studio"], ["plaintes", "Plaintes clientes", "Qu'est-ce qui déçoit, et comment l'éviter ?", "reproches", "Reproches"],
    ["prix", "Prix et concurrents", "Payer plus cher donne-t-il une meilleure note ?", "concurrents", "Concurrents"], ["ingredients", "Ingrédients", "Quels actifs vont avec de bonnes notes ?", "ingredients", "Ingrédients"],
    ["exploration", "Exploration", "D'où vient chaque reproche ?", "reproches", "Reproches"],
  ];
  // Valeurs lues dans le rapport Power BI enregistré le 23 décembre 2026
  const RELEVE = [
    ["Avis", "1 093 888", () => nombre(M.kpi().n)], ["Produits", "2 351", () => nombre(M.kpi().nbProduits)], ["Note moyenne", "4,30", () => dec(M.kpi().note)], ["Recommandent", "84,0 %", () => pct(M.kpi().reco)], ["Avis négatifs", "10,4 %", () => pct(M.kpi().negatifs)],
    ["Croissance sur 12 mois", "-7,2 %", () => signe(M.kpi().croissance)], ["Avis avec un reproche", "130 348", () => nombre(M.d.cube.reduce((s, x) => s + x.avecPlainte, 0))], ["Segments prioritaires", "33", () => String(M.segments().filter((s) => s.score >= 65).length)], ["Premier score", "85", () => dec(M.segments()[0].score, 0)],
  ];
  const egal = (a, b) => { const p = (t) => t.replace(/[\s\u202f\u00a0]/g, "").replace("−", "-"); return p(a) === p(b); };
  let pageBi = 0;
  function powerbi() {
    const l = RELEVE.map(([n, bi, f]) => [n, bi, f()]), bons = l.filter(([, a, b]) => egal(a, b)).length, lien = o.lireLocal("powerbi", { lien: "" }).lien;
    return {
      html: `<h1>${bons === l.length ? "Power BI et le site donnent les mêmes chiffres" : `${bons} chiffres sur ${l.length} sont identiques`}</h1><p class="chapo">Le rapport Power BI et ce site sont deux outils séparés. Ils lisent le même entrepôt de données. Voici les vraies pages du rapport.</p>
        <section class="visionneuse"><div class="onglets" role="tablist" aria-label="Pages du rapport">${RAPPORT.map(([, n], i) => `<button type="button" role="tab" id="bi-${i}" aria-controls="bi-image" aria-selected="${i === pageBi}" tabindex="${i === pageBi ? 0 : -1}" data-page-bi="${i}">${n}</button>`).join("")}</div>
          <div class="figure-bi" id="bi-image" role="tabpanel"></div></section>
        <div class="duo" style="margin-top:38px"><section>${tete("Contrôle croisé", "Valeurs du rapport enregistré le 23 décembre 2026, et valeurs calculées ici à l'instant.")}<div class="scroll"><table><thead><tr><th>Mesure</th><th class="n">Power BI</th><th class="n">Site</th><th class="n">Résultat</th></tr></thead><tbody>${l.map(([n, a, b]) => `<tr><td>${n}</td><td class="n">${a}</td><td class="n">${b}</td><td class="n">${egal(a, b) ? '<span class="ok">Identique</span>' : '<span class="pastille">Différent</span>'}</td></tr>`).join("")}</tbody></table></div></section>
        <section>${tete("Pourquoi deux outils ?")}<div class="conseils outils-bi"><div><b>Power BI</b><p>Pour l'analyste : il explore librement, crée une mesure DAX et partage un rapport dans l'entreprise.</p></div><div><b>Le site</b><p>Pour la marque : il conseille, teste une idée, répond en français et garde des projets. Aucune licence n'est nécessaire.</p></div></div>
          ${o.api?.powerbi ? '<a class="b b-doux" href="api/powerbi" download="LaunchIQ.pbix" style="margin-top:18px">Télécharger le rapport .pbix</a>' : ""}</section>
        ${o.api ? `<section class="tout">${tete("Afficher le rapport interactif dans le site", "Il faut d'abord le publier avec ton compte Power BI.")}<ol class="etapes"><li>Dans Power BI Desktop, clique sur <b>Publier</b> et connecte-toi avec ton compte de l'université.</li><li>Sur app.powerbi.com, ouvre le rapport, puis <b>Fichier</b>, <b>Incorporer le rapport</b>, <b>Site web ou portail</b>.</li><li>Copie le lien, puis colle-le ici. Seules les personnes connectées à Power BI verront le rapport.</li></ol>
          <form id="form-powerbi" class="ligne-lien"><label class="champ">Lien du rapport<input type="url" id="lien-bi" value="${esc(lien)}" placeholder="https://app.powerbi.com/reportEmbed?reportId="></label><button class="b" type="submit">Afficher</button></form><p class="erreur" id="erreur-bi" role="alert"></p><div id="cadre-bi">${lien ? cadre(lien) : ""}</div></section>` : ""}</div>`,
      apres: () => montrerBi(pageBi, true),
    };
  }
  const cadre = (lien) => `<iframe class="cadre-bi" title="Rapport Power BI LaunchIQ" src="${esc(lien)}" allowfullscreen></iframe>`;
  function lierBi(lien) {
    lien = lien.trim(); let bon = false; try { const u = new URL(lien); bon = u.protocol === "https:" && u.hostname === "app.powerbi.com"; } catch { /* lien incomplet */ }
    if (lien && !bon) { $("#erreur-bi").textContent = "Le lien doit commencer par https://app.powerbi.com/"; return; }
    $("#erreur-bi").textContent = ""; o.ecrireLocal("powerbi", { lien }); $("#cadre-bi").innerHTML = lien ? cadre(lien) : "";
  }
  function montrerBi(i, direct) {
    pageBi = (i + RAPPORT.length) % RAPPORT.length; const [f, nom, question, page, nomPage] = RAPPORT[pageBi], z = $("#bi-image"); if (!z) return;
    $$("[data-page-bi]").forEach((b, k) => { b.setAttribute("aria-selected", k === pageBi); b.tabIndex = k === pageBi ? 0 : -1; if (k === pageBi && !direct) b.scrollIntoView({ block: "nearest", inline: "center", behavior: calme ? "auto" : "smooth" }); });
    z.setAttribute("aria-labelledby", "bi-" + pageBi);
    z.innerHTML = `<button type="button" class="image-bi" data-zoom-bi="${f}" aria-label="Agrandir la page ${nom}"><img src="powerbi/${f}.webp" width="1163" height="${f === "plaintes" ? 445 : 650}" alt="Page ${nom} du rapport Power BI"></button><div class="legende-bi"><div><b>${question}</b><span>Page ${pageBi + 1} sur ${RAPPORT.length} du rapport</span></div><div class="actions"><button type="button" class="b b-doux" data-page-bi="${pageBi - 1}" aria-label="Page précédente">Précédente</button><button type="button" class="b b-doux" data-page-bi="${pageBi + 1}" aria-label="Page suivante">Suivante</button><a class="b" href="#${page}">Version du site : ${nomPage}</a></div></div>`;
    if (!direct && !calme) z.firstElementChild.animate([{ opacity: 0, transform: "translateX(26px)" }, { opacity: 1, transform: "none" }], { duration: 300, easing: "cubic-bezier(.2,.8,.2,1)" });
  }

  /* ---------- Démarche ---------- */
  const q = d.qualite, prioritaires = M.segments().filter((s) => s.score >= 65).length, avecReproche = d.cube.reduce((s, x) => s + x.avecPlainte, 0);
  const ETAPES = [
    ["Extraire", nombre(q.avis_lus), "avis lus", "Les fichiers CSV de Kaggle sont lus. Une colonne absente arrête tout avec un message clair.", [["Avis lus", nombre(q.avis_lus)], ["Produits lus", nombre(q.produits_lus)]], "launchiq/extraction.py"],
    ["Nettoyer", nombre(q.avis_gardes), "avis gardés", "Les doublons, les notes et les dates impossibles sont écartés. Chaque ligne écartée est comptée.", [["Doublons écartés", nombre(q.avis_doublons)], ["Produits hors soin", nombre(q.produits_hors_skincare)], ["Notes ou dates invalides", nombre(q.avis_note_invalide + q.avis_date_invalide)]], "launchiq/nettoyage.py"],
    ["Lire les avis", nombre(avecReproche), "avis avec un reproche", "Des règles cherchent 10 reproches dans les avis de 1 à 3 étoiles. « not greasy » n'est pas compté comme un reproche.", [["Reproches trouvés", nombre(q.plaintes_trouvees)], ["Précision (provisoire)", "93 %"], ["Rappel (provisoire)", "71 %"]], "launchiq/plaintes.py"],
    ["Ranger", nombre(d.tables?.fait_avis || q.avis_gardes), "lignes de faits", "Les données entrent dans un entrepôt en étoile. Si une erreur arrive, l'ancienne base reste en place.", [["Tables", "10"], ["Liens avis et reproche", nombre(d.tables?.pont_avis_plainte || 0)], ["Liens produit et ingrédient", nombre(d.tables?.pont_produit_ingredient || 0)]], "launchiq/entrepot.py"],
    ["Noter", String(d.segments.length), "segments notés", "Quatre critères donnent un score sur 100. Les poids sont testés 300 fois pour vérifier que le classement tient.", [["Critères", "4"], ["Avis minimum", "30"], ["Produits minimum", "3"]], "launchiq/score.py"],
    ["Décider", String(prioritaires), "segments prioritaires", "Power BI, le site et l'assistant montrent les mêmes résultats. La marque choisit, puis teste son idée.", [["Pages Power BI", "7"], ["Stratégies de recommandation", "4"]], "web/ et powerbi/"],
  ];
  const TABLES = {
    fait_avis: [380, 200, "Une ligne par avis", ["avis_key", "produit_key", "date_key", "type_peau_key", "note", "recommande", "negatif"]], dim_date: [120, 60, "Une ligne par jour", ["date_key", "annee", "trimestre", "mois"]],
    dim_type_peau: [120, 340, "Une ligne par type de peau", ["type_peau_key", "type_peau"]], dim_produit: [640, 200, "Une ligne par produit", ["produit_key", "nom", "marque", "categorie", "tranche_prix"]],
    pont_avis_plainte: [380, 60, "Un avis, plusieurs reproches", ["avis_key", "plainte_key", "extrait"]], dim_plainte: [640, 60, "Une ligne par reproche", ["plainte_key", "plainte", "conseil"]],
    pont_produit_ingredient: [640, 340, "Un produit, plusieurs ingrédients", ["produit_key", "ingredient_key"]], dim_ingredient: [380, 340, "Une ligne par ingrédient", ["ingredient_key", "ingredient", "actif"]],
  };
  const LIENS = [["fait_avis", "dim_date"], ["fait_avis", "dim_type_peau"], ["fait_avis", "dim_produit"], ["pont_avis_plainte", "fait_avis"], ["pont_avis_plainte", "dim_plainte"], ["pont_produit_ingredient", "dim_produit"], ["pont_produit_ingredient", "dim_ingredient"]];
  const etoile = () => `<svg class="etoile" viewBox="0 0 760 400" role="group" aria-label="Schéma en étoile de l'entrepôt">${LIENS.map(([a, b], i) => `<path pathLength="1" style="--i:${i}" d="M${TABLES[a][0]} ${TABLES[a][1]}L${TABLES[b][0]} ${TABLES[b][1]}"/>`).join("")}${Object.entries(TABLES).map(([n, [x, y]], i) => `<g class="${n.split("_")[0]}" data-table-sql="${n}" tabindex="0" role="button" aria-label="Table ${n}" style="--i:${i}"><rect x="${x - 105}" y="${y - 32}" width="210" height="64" rx="12"/><text x="${x}" y="${y - 4}">${n}</text><text class="nb" x="${x}" y="${y + 17}">${d.tables ? nombre(d.tables[n]) + " lignes" : ""}</text></g>`).join("")}</svg>`;
  const GIMSI = [["Identification", "Marché du soin, utilisateurs, solutions existantes"], ["Conception", "Objectifs, indicateurs, score, modèle en étoile"], ["Mise en œuvre", "Pipeline Python, Power BI, site et assistant"], ["Suivi", "Contrôles de qualité, vérification des 150 avis, améliorations"]];
  let etape = 0;
  function demarche() {
    return {
      html: `<h1>Du fichier brut à la décision, en six étapes</h1><p class="chapo">Chaque chiffre du site suit ce chemin. Clique sur une étape pour voir ce qu'elle contrôle.</p>
        <ol class="chaine">${ETAPES.map(([n, v, u], i) => `<li><button type="button" data-etape="${i}" aria-pressed="${i === etape}" style="--i:${i}"><span>${i + 1}. ${n}</span><b>${v}</b><small>${u}</small></button></li>`).join("")}</ol><div class="detail-etape" id="detail-etape" aria-live="polite"></div>
        <div class="duo"><section class="large">${tete("L'entrepôt en étoile", "Clique sur une table pour voir ses colonnes.")}<div class="scroll">${etoile()}</div></section><section class="etroit" id="detail-table"></section>
        <section class="tout">${tete("La méthode GIMSI dans ce projet")}<table><thead><tr><th>Phase</th><th>Ce qui a été fait</th></tr></thead><tbody>${GIMSI.map(([a, b]) => `<tr><td><b>${a}</b></td><td>${b}</td></tr>`).join("")}</tbody></table></section></div>`,
      apres() { montrerEtape(etape); montrerTable("fait_avis"); },
    };
  }
  function montrerEtape(i) {
    etape = i; const [n, , , texte, controles, fichier] = ETAPES[i]; $$("[data-etape]").forEach((b, k) => b.setAttribute("aria-pressed", k === i));
    const z = $("#detail-etape"); z.innerHTML = `<div><h2>${n}</h2><p>${o.typo(texte)}</p><p class="note">Fichier : ${fichier}</p></div>${o.chiffres(controles.map(([a, b]) => [a, b]))}`;
    if (!calme) z.animate([{ opacity: 0, transform: "translateY(8px)" }, { opacity: 1, transform: "none" }], { duration: 260 });
  }
  function montrerTable(n) {
    const t = TABLES[n]; $$("[data-table-sql]").forEach((g) => g.classList.toggle("choisie", g.dataset.tableSql === n)); $$(".etoile path").forEach((p, i) => p.classList.toggle("choisi", LIENS[i].includes(n)));
    $("#detail-table").innerHTML = `<h2>${n}</h2><p class="note" style="margin:6px 0 14px">${t[2]}. ${d.tables ? nombre(d.tables[n]) + " lignes." : ""}</p><ul class="colonnes">${t[3].map((c) => `<li>${c}${c.endsWith("_key") ? ` <span>${c === t[3][0] && !n.startsWith("pont") ? "clé primaire" : "clé de liaison"}</span>` : ""}</li>`).join("")}</ul>`;
  }

  return {
    vues: { tableau, ingredients, powerbi, demarche }, majTableau, poser, ficheActif, ficheMarque, comparer, majComparateur, fenetreComparaison, viderComparaison: () => { compares.length = 0; majComparateur(); },
    arbre, dessinerArbre: () => { chemin = [M.decomposer(E.filtre, null, "plainte")[0]?.id].filter((x) => x != null); dessinerArbre(-1); }, brancher, montrerBi, lierBi, montrerEtape, montrerTable, etoile,
    changerVueCats(v) { vueCats = v; $$("[data-vue-cats]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.vueCats === v)); dessinerCats(); },
    prochainePageBi: (pas) => montrerBi(pageBi + pas),
    resume: () => `LaunchIQ, ${o.A.libelle(E.filtre)}\n${o.A.constats(E.filtre).map((c) => "• " + c.texte).join("\n")}\nSource : ${window.LaunchExports.SOURCE}.`,
  };
};
