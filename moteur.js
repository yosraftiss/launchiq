/* Moteur de LaunchIQ : tous les calculs du site, sans interface.
   Utilisé par le navigateur et par les tests (node). */
(function (racine) {
  "use strict";
  const POIDS = {
    equilibre: { nom: "Équilibrée", aide: "Le score de base du projet", p: [35, 30, 20, 15] },
    volume: { nom: "Gros volume", aide: "Beaucoup de clientes, même avec des concurrents", p: [55, 25, 5, 15] },
    niche: { nom: "Niche", aide: "Peu de produits, des clientes déçues", p: [15, 35, 40, 10] },
    tendance: { nom: "Tendance", aide: "Les segments où les avis augmentent", p: [25, 20, 15, 40] },
  };
  const CRITERES = ["Demande", "Insatisfaction", "Faible concurrence", "Dynamique"];
  const BORNES = [[0, 15], [15, 30], [30, 60], [60, Infinity]];
  // Formats de vente, appareils et compléments : pas des soins à formuler
  const NON_SOINS = ["Mini Size", "Value & Gift Sets", "Anti-Aging", "Beauty Supplements", "Holistic Wellness", "High Tech Tools",
    "Facial Rollers", "Facial Cleansing Brushes", "Teeth Whitening", "Hair Removal", "Blotting Papers"];
  const MIN_ACTIF = 8;

  const moyenne = (t) => t.reduce((s, x) => s + x, 0) / t.length;
  const variance = (t) => { const m = moyenne(t); return t.reduce((s, x) => s + (x - m) ** 2, 0) / (t.length - 1); };
  function mediane(t) {
    if (!t.length) return null;
    const s = [...t].sort((a, b) => a - b), k = s.length >> 1;
    return s.length % 2 ? s[k] : (s[k - 1] + s[k]) / 2;
  }
  // Inverse de la loi normale (Acklam), pour la correction de Bonferroni
  function quantileNormal(p) {
    const a = [-39.69683028665376, 220.9460984245205, -275.9285104469687, 138.357751867269, -30.66479806614716, 2.506628277459239],
      b = [-54.47609879822406, 161.5858368580409, -155.6989798598866, 66.80131188771972, -13.28068155288572],
      c = [-0.007784894002430293, -0.3223964580411365, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783],
      d = [0.007784695709041462, 0.3224671290700398, 2.445134137142996, 3.754408661907416];
    if (p > 0.97575) {
      const q = Math.sqrt(-2 * Math.log(1 - p));
      return -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
    }
    const q = p - 0.5, r = q * q;
    return (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
  }

  const trancheDe = (prix) => BORNES.findIndex(([bas, haut]) => prix >= bas && prix < haut);
  const verdict = (s) => s == null ? "Données insuffisantes" : s >= 65 ? "Prioritaire" : s >= 45 ? "À étudier" : "Peu favorable";

  function creer(d) {
    const D = {
      ...d,
      produits: d.produits.map((x, id) => ({
        id, nom: x[0], marque: x[1], cat: x[2], prix: x[3], quantite: x[4], n: x[5], note: x[6], reco: x[7],
        favoris: x[8], actifs: d.actifs.map((_, i) => i).filter((i) => x[9] >> i & 1), nbIngredients: x[10],
        plaintes: x[11] || null, peaux: x[12], tranche: trancheDe(x[3]),
      })),
      segments: d.segments.map((x) => ({
        cat: x[0], peau: x[1], tranche: x[2], n: x[3], nbProduits: x[4], note: x[5], croissance: x[6],
        comp: x.slice(7, 11), stabilite: x[11],
      })),
      cube: d.cube.map((x) => ({ cat: x[0], peau: x[1], tranche: x[2], n: x[3], somme: x[4], neg: x[5], oui: x[6], rep: x[7], avecPlainte: x[8], plaintes: x.slice(9) })),
    };
    D.soin = d.categories.map((c) => !NON_SOINS.includes(c));
    const PEAU_INCONNUE = d.peaux.indexOf("Non précisé");
    const nomSegment = (s) => `${d.categories_fr[s.cat]}, peau ${d.peaux[s.peau].toLowerCase()}, ${prixTexte(s.tranche)}`;
    const prixTexte = (t) => d.tranches[t].charAt(0).toLowerCase() + d.tranches[t].slice(1);

    const correspond = (x, f) => (f.cat == null || x.cat === f.cat) && (f.peau == null || x.peau === f.peau) && (f.tranche == null || x.tranche === f.tranche);

    function score(s, poids) {
      const p = poids || POIDS.equilibre.p, total = p.reduce((a, b) => a + b, 0);
      return total ? Math.round(p.reduce((t, w, i) => t + w * s.comp[i], 0) / total * 10) / 10 : 0;
    }
    function segments(f = {}, poids) {
      return D.segments.filter((s) => correspond(s, f)).map((s) => ({ ...s, score: score(s, poids) }))
        .sort((a, b) => b.score - a.score || b.n - a.n);
    }
    function kpi(f = {}) {
      const r = { n: 0, somme: 0, neg: 0, oui: 0, rep: 0, avecPlainte: 0 };
      for (const x of D.cube) if (correspond(x, f)) for (const k in r) r[k] += x[k];
      const liste = produits(f);
      const serie = tendance(f.cat);
      return {
        n: r.n, note: r.n ? r.somme / r.n : null, negatifs: r.n ? r.neg / r.n : null, reco: r.rep ? r.oui / r.rep : null,
        tauxPlainte: r.n ? r.avecPlainte / r.n : null, nbProduits: liste.length,
        nbMarques: new Set(liste.map((p) => p.marque)).size, prixMedian: mediane(liste.map((p) => p.prix)), croissance: serie.croissance,
      };
    }
    // Compare les 12 derniers mois aux 12 mois précédents, au jour près
    function tendance(cat) {
      const valeurs = d.mois.map((_, m) => cat == null ? d.avis_par_mois.reduce((s, l) => s + l[m], 0) : d.avis_par_mois[cat][m]);
      const fin = new Date(d.derniere_date + "T00:00:00"), dernierJour = new Date(fin.getFullYear(), fin.getMonth() + 1, 0).getDate();
      const n = fin.getDate() === dernierJour ? valeurs.length : valeurs.length - 1;
      const [apres, avant] = cat == null ? [0, 1].map((k) => d.evolution.reduce((s, l) => s + l[k], 0)) : d.evolution[cat];
      return { mois: d.mois.slice(0, n), valeurs: valeurs.slice(0, n), croissance: avant >= 30 ? apres / avant - 1 : null };
    }
    function plaintes(f = {}) {
      const t = d.plaintes.map(() => 0); let n = 0;
      for (const x of D.cube) if (correspond(x, f)) { n += x.n; x.plaintes.forEach((v, i) => { t[i] += v; }); }
      return t.map((v, i) => ({ id: i, nom: d.plaintes[i], conseil: d.conseils[i], n: v, part: n ? v / n : 0 })).sort((a, b) => b.n - a.n);
    }
    // Arbre des reproches : répartit les avis avec un reproche selon une dimension
    function decomposer(f, plainte, dimension) {
      const t = new Map();
      for (const x of D.cube) if (correspond(x, f)) {
        if (dimension === "plainte") x.plaintes.forEach((v, i) => t.set(i, (t.get(i) || 0) + v));
        else t.set(x[dimension], (t.get(x[dimension]) || 0) + (plainte == null ? x.avecPlainte : x.plaintes[plainte]));
      }
      const noms = { plainte: d.plaintes, cat: d.categories_fr, peau: d.peaux, tranche: d.tranches }[dimension];
      return [...t].filter(([, n]) => n).map(([id, n]) => ({ id, nom: noms[id], n })).sort((a, b) => b.n - a.n);
    }
    function marques(f = {}) {
      const t = new Map(); let total = 0;
      for (const p of D.produits) if (correspond(p, { cat: f.cat, tranche: f.tranche })) {
        const m = t.get(p.marque) || { id: p.marque, nom: d.marques[p.marque], n: 0, somme: 0, nbProduits: 0, prix: [] };
        m.n += p.n; m.somme += p.note * p.n; m.nbProduits++; m.prix.push(p.prix); total += p.n; t.set(p.marque, m);
      }
      return [...t.values()].map((m) => ({ ...m, note: m.somme / m.n, part: m.n / total, prix: mediane(m.prix) })).sort((a, b) => b.n - a.n);
    }
    // Actifs : note des produits avec et sans, à tranche de prix comparable
    function effetActifs(cat) {
      const base = D.produits.filter((p) => (cat == null || p.cat === cat) && p.n >= 5 && p.nbIngredients > 0);
      const parPrix = new Map();
      for (const p of base) { const k = p.cat + "-" + p.tranche; parPrix.set(k, [...(parPrix.get(k) || []), p.note]); }
      const ecart = new Map(base.map((p) => [p.id, p.note - moyenne(parPrix.get(p.cat + "-" + p.tranche))]));
      const groupes = d.actifs.map((nom, i) => {
        const avec = [], sans = [];
        for (const p of base) (p.actifs.includes(i) ? avec : sans).push(ecart.get(p.id));
        return { id: i, nom, avec, sans };
      }).filter((g) => Math.min(g.avec.length, g.sans.length) >= MIN_ACTIF);
      const seuil = quantileNormal(1 - 0.05 / (2 * Math.max(1, groupes.length)));
      return groupes.map((g) => {
        const e = moyenne(g.avec) - moyenne(g.sans), m = seuil * Math.sqrt(variance(g.avec) / g.avec.length + variance(g.sans) / g.sans.length);
        return { id: g.id, nom: g.nom, ecart: e, bas: e - m, haut: e + m, nbProduits: g.avec.length,
          conclusion: e - m > 0 ? "Favorable" : e + m < 0 ? "Défavorable" : "Non concluant" };
      }).sort((a, b) => b.ecart - a.ecart);
    }
    function produits(f = {}, limite = Infinity) {
      return D.produits.filter((p) => correspond(p, { cat: f.cat, tranche: f.tranche }) && (f.peau == null || p.peaux >> f.peau & 1) && (f.marque == null || p.marque === f.marque)
        && (f.actif == null || p.actifs.includes(f.actif))).slice(0, limite);
    }
    // Ressemblance entre deux produits : catégorie, actifs communs, prix
    function ressemblance(a, b) {
      const commun = a.actifs.filter((x) => b.actifs.includes(x)).length, union = new Set([...a.actifs, ...b.actifs]).size;
      const actifs = union ? commun / union : 0;
      const prix = Math.exp(-Math.abs(Math.log(a.prix / b.prix)) / 0.7);
      return (a.cat === b.cat ? 0.4 : 0) + 0.35 * actifs + 0.25 * prix;
    }
    function similaires(modele, limite = 5) {
      return D.produits.filter((p) => p.id !== modele.id && p.n >= 20).map((p) => ({ ...p, proximite: ressemblance(modele, p) }))
        .sort((a, b) => b.proximite - a.proximite || b.n - a.n).slice(0, limite);
    }
    const confiance = (s) => s.n >= 500 && s.nbProduits >= 8 ? "Élevée" : s.n >= 150 && s.nbProduits >= 4 ? "Moyenne" : "Faible";

    // Une idée de produit prête à tester, construite à partir du segment
    function concept(s) {
      const f = { cat: s.cat, peau: s.peau, tranche: s.tranche };
      const rivaux = produits(f).filter((p) => p.n >= 20), med = mediane(rivaux.map((p) => p.note));
      const bons = rivaux.filter((p) => p.note >= med);
      const prix = Math.round(mediane((bons.length ? bons : rivaux).map((p) => p.prix)) ?? [12, 24, 45, 80][s.tranche]);
      const effets = effetActifs(s.cat), utiles = (nom) => !["Parfum ajouté", "Alcool dénaturé"].includes(nom);
      const surs = effets.filter((e) => e.conclusion === "Favorable" && utiles(e.nom)).slice(0, 3);
      const frequence = d.actifs.map((nom, i) => ({ id: i, nom, part: bons.length ? bons.filter((p) => p.actifs.includes(i)).length / bons.length : 0 }))
        .filter((a) => utiles(a.nom) && a.part >= 0.3).sort((a, b) => b.part - a.part).slice(0, 3);
      return { prix, actifs: surs.length ? surs : frequence, actifsProuves: surs.length > 0, eviter: plaintes(f).filter((p) => p.n).slice(0, 2),
        leader: rivaux[0] || produits(f)[0] || null, nbRivaux: rivaux.length };
    }
    function raisons(s) {
      const c = concept(s), textes = [
        `${s.n.toLocaleString("fr-FR")} avis de clientes à peau ${d.peaux[s.peau].toLowerCase()}`,
        `une note de ${s.note.toFixed(2).replace(".", ",")} sur 5, plus basse que ${Math.round(s.comp[1])} % des segments`,
        `seulement ${s.nbProduits} produits en concurrence`,
        s.croissance > 0 ? `des avis en hausse de ${Math.round(s.croissance * 100)} % sur un an` : `une demande qui résiste mieux que ${Math.round(s.comp[3])} % des segments`,
      ];
      const ordre = [0, 1, 2, 3].filter((i) => s.comp[i] >= 50).sort((a, b) => s.comp[b] - s.comp[a]);
      return { points: ordre.slice(0, 3).map((i) => ({ critere: CRITERES[i], valeur: s.comp[i], texte: textes[i] })),
        reserve: s.nbProduits < 5 ? `Seulement ${s.nbProduits} produits : c'est une piste à confirmer.` : s.stabilite < 40 ? "Le rang change si on modifie les poids." : c.nbRivaux && s.croissance < -0.2 ? "Les avis baissent sur ce segment." : null };
    }
    function recommander(profil = {}, limite = 6) {
      const poids = POIDS[profil.strategie || "equilibre"].p;
      const possibles = segments({ cat: profil.cat, peau: profil.peau }, poids)
        .filter((s) => (profil.toutes || D.soin[s.cat]) && (!profil.tranches || !profil.tranches.length || profil.tranches.includes(s.tranche)))
        .map((s) => ({ ...s, rang: s.score - (profil.prudent ? { "Élevée": 0, Moyenne: 5, Faible: 14 }[confiance(s)] : 0) }))
        .sort((a, b) => b.rang - a.rang);
      // Variété : une catégorie déjà choisie perd des points
      const choix = [], vues = {};
      while (choix.length < limite && possibles.length) {
        let k = 0, max = -Infinity;
        possibles.forEach((s, i) => { const v = s.rang - (profil.cat == null ? 12 : 0) * (vues[s.cat] || 0); if (v > max) { max = v; k = i; } });
        const s = possibles.splice(k, 1)[0]; vues[s.cat] = (vues[s.cat] || 0) + 1;
        choix.push({ ...s, nom: nomSegment(s), confiance: confiance(s), verdict: verdict(s.score), concept: concept(s), ...raisons(s) });
      }
      return choix;
    }
    function simuler(idee) {
      const tranche = trancheDe(idee.prix), f = { cat: idee.cat, peau: idee.peau, tranche };
      const tous = segments({ cat: idee.cat, peau: idee.peau }, idee.poids), seg = tous.find((s) => s.tranche === tranche) || null;
      const k = kpi(f), kCat = kpi({ cat: idee.cat });
      const modele = { id: -1, cat: idee.cat, prix: idee.prix, actifs: idee.actifs || [] };
      const effets = effetActifs(idee.cat), choisis = effets.filter((e) => (idee.actifs || []).includes(e.id));
      const meilleur = tous[0] && tous[0].tranche !== tranche ? tous[0] : null;
      return { ...idee, tranche, segment: seg, score: seg ? seg.score : null, verdict: verdict(seg ? seg.score : null), kpi: k,
        noteAttendue: k.n >= 30 ? k.note : kCat.note, noteBase: k.n >= 30 ? "segment" : "catégorie", parPrix: d.tranches.map((nom, t) => ({ nom, tranche: t, score: (tous.find((s) => s.tranche === t) || {}).score ?? null })),
        plaintes: plaintes(k.n >= 30 ? f : { cat: idee.cat }).filter((p) => p.n).slice(0, 5), similaires: similaires(modele, 6), effets, choisis, meilleur,
        confiance: seg ? confiance(seg) : "Faible", nom: nomSegment(f) };
    }
    return { d: D, PEAU_INCONNUE, POIDS, CRITERES, NON_SOINS, segments, score, kpi, tendance, plaintes, decomposer, marques, effetActifs, produits, similaires, ressemblance,
      recommander, simuler, concept, raisons, confiance, verdict, trancheDe, nomSegment, prixTexte, mediane };
  }
  racine.LaunchMoteur = { creer, POIDS, CRITERES, verdict, trancheDe };
  if (typeof module !== "undefined") module.exports = racine.LaunchMoteur;
})(typeof window !== "undefined" ? window : globalThis);
