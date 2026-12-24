/* Assistant de LaunchIQ : comprend une question en français, choisit un calcul et rédige la réponse.
   Chaque chiffre vient du moteur : rien n'est inventé. */
(function (racine) {
  "use strict";
  const SYNONYMES = {
    "Face Serums": ["serum", "serums", "serum visage"], "Moisturizers": ["creme hydratante", "cremes hydratantes", "hydratant", "hydratants", "hydratante", "creme visage", "creme de jour", "moisturizer", "creme", "cremes"],
    "Face Wash & Cleansers": ["nettoyant", "nettoyants", "nettoyant visage", "gel nettoyant", "mousse nettoyante", "cleanser", "savon"], "Face Masks": ["masque visage", "masques visage", "masque", "masques"],
    "Face Sunscreen": ["solaire", "solaires", "solaire visage", "creme solaire", "cremes solaires", "protection solaire", "ecran solaire", "spf", "sunscreen"], "Toners": ["tonique", "toniques", "lotion tonique", "toner", "toners"],
    "Eye Creams & Treatments": ["contour des yeux", "contour yeux", "soin des yeux", "creme yeux", "creme contour des yeux", "anti cernes", "anti-cernes", "cernes"], "Face Oils": ["huile", "huiles", "huile visage", "huiles visage"],
    "BB & CC Creams": ["bb creme", "bb cremes", "cc creme", "cc cremes", "creme teintee", "bb et cc cremes", "bb", "cc"], "Lip Balms & Treatments": ["baume a levres", "baumes a levres", "baume levres", "levres", "soin des levres", "soins des levres"],
    "Exfoliators": ["exfoliant", "exfoliants", "gommage", "gommages", "scrub"], "Facial Peels": ["peeling", "peelings"], "Mists & Essences": ["brume", "brumes", "essence", "essences", "brume visage"],
    "Blemish & Acne Treatments": ["anti imperfections", "anti-imperfections", "imperfections", "acne", "anti acne", "anti-acne", "soin anti boutons"], "Night Creams": ["creme de nuit", "cremes de nuit", "soin de nuit"],
    "Makeup Removers": ["demaquillant", "demaquillants", "eau micellaire"], "Sheet Masks": ["masque en tissu", "masques en tissu", "sheet mask"], "Eye Masks": ["masque yeux", "masques yeux", "patch yeux", "patchs yeux"],
    "Face Wipes": ["lingette", "lingettes"], "Beauty Supplements": ["complement", "complements", "complement beaute", "complement alimentaire", "vitamines a avaler"], "Mini Size": ["mini format", "mini formats", "miniature", "miniatures"],
    "Value & Gift Sets": ["coffret", "coffrets"], "For Body": ["autobronzant corps", "autobronzants corps"], "For Face": ["autobronzant visage", "autobronzant", "autobronzants"], "Body Sunscreen": ["solaire corps", "solaires corps", "creme solaire corps"],
    "Decollete & Neck Creams": ["creme cou", "cou", "decollete"],
  };
  const PEAUX = { Grasse: ["grasse", "grasses", "huileuse", "oily"], "Sèche": ["seche", "seches", "deshydratee", "dry"], Mixte: ["mixte", "mixtes", "combination"], Normale: ["peau normale", "peaux normales", "normale", "normales"] };
  const ACTIFS = {
    Niacinamide: ["niacinamide", "vitamine b3"], "Rétinoïdes": ["retinol", "retinal", "retinoide", "retinoides"], "Vitamine C": ["vitamine c", "vit c", "acide ascorbique"], "Vitamine E": ["vitamine e", "tocopherol"],
    "Acide hyaluronique": ["acide hyaluronique", "hyaluronique"], "Acide salicylique": ["acide salicylique", "salicylique", "bha"], "Acide glycolique": ["acide glycolique", "glycolique", "aha"], "Acide lactique": ["acide lactique", "lactique"],
    "Acide azélaïque": ["acide azelaique", "azelaique"], "Céramides": ["ceramide", "ceramides"], Peptides: ["peptide", "peptides", "collagene"], Squalane: ["squalane"], "Centella asiatica": ["centella", "cica"], "Panthénol": ["panthenol", "provitamine b5"],
    "Glycérine": ["glycerine"], "Beurre de karité": ["karite", "beurre de karite"], Bakuchiol: ["bakuchiol"], "Caféine": ["cafeine"], Zinc: ["zinc"], "Parfum ajouté": ["avec parfum", "parfum", "parfume"], "Alcool dénaturé": ["alcool", "alcool denature"],
  };
  const PLAINTES = {
    "Texture grasse": ["texture grasse", "gras", "trop gras", "film gras", "brillance", "luisant"], "Texture collante": ["collant", "collante", "colle", "poisseux"], "Peluche sous le maquillage": ["peluche", "peluches", "boulotte", "boulettes"],
    Irritation: ["irritation", "irritations", "irrite", "brule", "rougeur", "rougeurs", "pique", "allergie"], Boutons: ["bouton", "boutons", "comedogene"], "Dessèchement": ["desseche", "dessechement", "tiraille", "tiraillement"],
    Odeur: ["odeur", "odeurs", "sent mauvais", "senteur"], "Prix trop élevé": ["trop cher", "trop chers", "trop chere", "prix trop eleve"], "Pas d'effet visible": ["pas d'effet", "aucun effet", "inefficace", "inefficaces", "efficacite", "ne marche pas"],
    Emballage: ["emballage", "packaging", "flacon", "pompe", "tube"],
  };
  const DEFINITIONS = {
    score: "Le score d'opportunité va de 0 à 100. Il combine quatre rangs : la demande (35 %), l'insatisfaction (30 %), la faible concurrence (20 %) et la dynamique (15 %). À partir de 65, un segment est prioritaire.",
    stabilite: "La stabilité est la part des essais où un segment reste dans les 10 premiers quand les poids changent de plus ou moins 30 %. Une stabilité basse demande de la prudence.",
    segment: "Un segment réunit une catégorie, un type de peau et une tranche de prix. Exemple : sérums visage, peau grasse, de 15 à 30 $.",
    confiance: "La confiance dépend du nombre d'avis et de produits. Elle est élevée à partir de 500 avis et 8 produits, moyenne à partir de 150 avis et 4 produits, faible en dessous.",
    insatisfaction: "L'insatisfaction est un rang de 0 à 100. Plus la note ajustée du segment est basse, plus l'insatisfaction est haute.",
    demande: "La demande est mesurée par le nombre d'avis. C'est un indice d'intérêt, pas un volume de ventes.",
    dynamique: "La dynamique compare les avis des 12 derniers mois à ceux des 12 mois précédents.",
    recommandation: "Les recommandations partent du score d'opportunité, avec des poids adaptés à ta stratégie. Les segments peu fiables perdent des points, et une catégorie déjà proposée aussi, pour varier les idées.",
  };
  const VIDES = new Set("le la les un une des de du d l et ou a au aux en pour par sur dans avec sans que qui quoi quel quelle quels quelles est sont je tu il elle on nous mon ma mes ton ta tes ce cette ces se sa son plus moins tres trop".split(" "));

  const plat = (t) => t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/œ/g, "oe").replace(/[’`]/g, "'").replace(/[^a-z0-9$€%.,'& -]/g, " ").replace(/\s+/g, " ").trim();
  const nombre = (n) => Math.round(n).toLocaleString("fr-FR").replace(/\u202f/g, " ");
  const dec = (n, k = 2) => n.toFixed(k).replace(".", ",");
  const pct = (n, k = 1) => dec(n * 100, k) + " %";

  function distance(a, b, max) {
    if (Math.abs(a.length - b.length) > max) return max + 1;
    let av = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
      const l = [i];
      for (let j = 1; j <= b.length; j++) l[j] = Math.min(av[j] + 1, l[j - 1] + 1, av[j - 1] + (a[i - 1] !== b[j - 1]));
      av = l;
    }
    return av[b.length];
  }

  function creer(M) {
    const d = M.d, idCat = (n) => d.categories.indexOf(n);
    const lexique = [];
    const ajouter = (type, id, mots) => { if (id >= 0) for (const m of mots) lexique.push({ type, id, mot: plat(m) }); };
    d.categories.forEach((c, i) => ajouter("cat", i, [c, d.categories_fr[i], ...(SYNONYMES[c] || [])]));
    d.peaux.forEach((p, i) => ajouter("peau", i, PEAUX[p] || []));
    d.actifs.forEach((a, i) => ajouter("actif", i, ACTIFS[a] || [a]));
    d.plaintes.forEach((p, i) => ajouter("plainte", i, [p, ...(PLAINTES[p] || [])]));
    // Marques dont le nom est aussi un mot courant : reconnues seulement avec la bonne majuscule
    const AMBIGUES = ["Nécessaire", "Origins", "Prima", "tarte", "HABIT", "Slip", "MERIT", "Topicals", "fresh", "CANOPY", "Hanni", "Saie", "PMD", "MARA", "WASO"];
    const marquesSures = d.marques.map((m, i) => ({ type: "marque", id: i, mot: plat(m), brut: m })).filter((m) => m.mot.length > 2);
    for (const m of marquesSures) if (!AMBIGUES.includes(m.brut)) lexique.push(m);
    for (const [court, long] of [["la roche", null], ["ordinary", "The Ordinary"], ["inkey list", "The INKEY List"], ["kiehls", "Kiehl's Since 1851"], ["kiehl's", "Kiehl's Since 1851"], ["sephora", "SEPHORA COLLECTION"], ["estee lauder", "Estée Lauder"], ["paula's choice", "Paula's Choice"], ["supergoop", "Supergoop!"], ["dr jart", "Dr. Jart+"], ["dennis gross", "Dr. Dennis Gross Skincare"], ["mac", null]])
      if (long) ajouter("marque", d.marques.indexOf(long), [court]);
    lexique.sort((a, b) => b.mot.length - a.mot.length);
    const vocabulaire = [...new Set(lexique.filter((l) => l.type !== "marque").flatMap((l) => l.mot.split(" ")).concat("recommandation recommande opportunite opportunites concurrents concurrence tendance meilleur meilleure plaintes problemes ingredients ingredient marques produits comparer similaires exporter".split(" ")))].filter((m) => m.length >= 6);

    function corriger(texte) {
      return texte.split(" ").map((m) => {
        if (m.length < 6 || vocabulaire.includes(m) || /[^a-z]/.test(m)) return m;
        const proche = vocabulaire.find((v) => v[0] === m[0] && distance(m, v, 1) <= 1) || (m.length >= 8 && vocabulaire.find((v) => v[0] === m[0] && distance(m, v, 2) <= 2));
        return proche || m;
      }).join(" ");
    }
    function entites(question) {
      let t = " " + corriger(plat(question)).replace(/[?!;:]/g, " ") + " ";
      const e = { cat: [], peau: [], actif: [], plainte: [], marque: [] };
      for (const nom of AMBIGUES) if (new RegExp(`(^|[^\\p{L}])${nom}($|[^\\p{L}])`, "u").test(question)) { const i = d.marques.indexOf(nom); if (i >= 0 && !(nom === "tarte" || nom === "fresh") || /marque/.test(t)) i >= 0 && e.marque.push(i); }
      for (const l of lexique) {
        const motif = new RegExp(`(^|[ ',.])${l.mot.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?=$|[ ',.])`);
        if (motif.test(t)) { if (!e[l.type].includes(l.id)) e[l.type].push(l.id); t = t.replace(new RegExp(motif, "g"), "$1 § "); }
      }
      let m;
      if ((m = t.match(/entre (\d+(?:[.,]\d+)?) ?[$€]? et (\d+(?:[.,]\d+)?)/))) e.prix = [parseFloat(m[1].replace(",", ".")), parseFloat(m[2].replace(",", "."))];
      else if ((m = t.match(/(?:moins de|sous|max(?:imum)?|jusqu'a|en dessous de) (\d+(?:[.,]\d+)?)/))) e.prix = [0, parseFloat(m[1].replace(",", "."))];
      else if ((m = t.match(/(?:plus de|au dessus de|minimum|a partir de) (\d+(?:[.,]\d+)?)/))) e.prix = [parseFloat(m[1].replace(",", ".")), 2000];
      else if ((m = t.match(/(\d+(?:[.,]\d+)?) ?(?:[$€]|dollars?|euros?|usd|dt|dinars?)/) || t.match(/(?:a|prix de|budget(?: de)?|vendre a) (\d+(?:[.,]\d+)?)(?= |$)/))) e.prixExact = parseFloat(m[1].replace(",", "."));
      if (/pas cher|petit prix|abordable|entree de gamme/.test(t)) e.prix = e.prix || [0, 30];
      if (/luxe|haut de gamme|premium/.test(t)) e.prix = e.prix || [60, 2000];
      e.monnaie = /€|euro/.test(t) ? "euros" : /\bdt\b|dinar/.test(t) ? "dinars" : null;
      e.texte = t;
      return e;
    }
    const tranches = (p) => p ? d.tranches.map((_, i) => i).filter((i) => { const [a, b] = [[0, 15], [15, 30], [30, 60], [60, Infinity]][i]; return p[0] < b && p[1] > a && !(p[1] <= a); }) : null;
    const basse = (c) => d.categories_fr[c].toLowerCase().replace(/^bb et cc/, "BB et CC");
    const libelle = (f) => [f.cat != null ? basse(f.cat) : "tout le marché", f.peau != null ? `peau ${d.peaux[f.peau].toLowerCase()}` : null, f.tranche != null ? M.prixTexte(f.tranche) : null].filter(Boolean).join(", ");
    const maj = (t) => t.charAt(0).toUpperCase() + t.slice(1);

    // Pages du site que l'assistant sait ouvrir et expliquer
    const PAGES = {
      tableau: /tableau de bord|dashboard/, opportunites: /opportunit|carte des segments/, reproches: /reproche|plainte/, ingredients: /ingredient|actifs?\b/,
      concurrents: /concurrent|produits\b/, recommandations: /recommandation|pistes/, studio: /studio|simulateur/, projets: /projets?\b/, exports: /exports?\b/,
      powerbi: /power ?bi/, demarche: /demarche|methode|pipeline|entrepot/, verification: /verification/,
    };
    const NOMS = { tableau: "le tableau de bord", opportunites: "la page Opportunités", reproches: "la page Reproches", ingredients: "la page Ingrédients", concurrents: "la page Concurrents",
      recommandations: "la page Recommandations", studio: "le Studio", projets: "tes projets", exports: "les exports", powerbi: "la page Power BI", demarche: "la page Démarche", verification: "la page Vérification" };
    const AVEC_FILTRES = ["tableau", "opportunites", "reproches", "concurrents", "ingredients", "exports"];

    // Ce qu'il faut retenir d'un marché filtré : utilisé par le tableau de bord et par l'assistant
    function constats(f = {}) {
      const k = M.kpi(f), tout = M.kpi(), l = [], filtre = f.cat != null || f.peau != null || f.tranche != null;
      if (!k.n) return [{ texte: "Aucun avis avec ces filtres. Retire un filtre pour retrouver des données.", page: "tableau" }];
      const signe = (x) => `${x >= 0 ? "augmentent" : "baissent"} de ${pct(Math.abs(x))}`;
      if (k.croissance != null) l.push({ theme: "Tendance", texte: f.cat != null ? `Les avis sur les ${basse(f.cat)} ${signe(k.croissance)} en un an. Le marché entier : ${tout.croissance >= 0 ? "+" : "−"}${pct(Math.abs(tout.croissance))}.` : `Les avis ${signe(k.croissance)} en un an sur tout le marché.`, page: "tableau" });
      if (filtre) { const e = k.note - tout.note; l.push({ theme: "Satisfaction", texte: `La note est de ${dec(k.note)} sur 5, ${Math.abs(e) < 0.02 ? "comme le marché" : `${dec(Math.abs(e))} point ${e < 0 ? "sous" : "au-dessus de"} la moyenne du marché`}.${e < -0.02 ? " Il y a de la place pour mieux faire." : ""}`, page: "concurrents" }); }
      const base = Object.fromEntries(M.plaintes().map((p) => [p.id, p.part])), pl = M.plaintes(f).filter((p) => p.n);
      const fort = filtre && k.n >= 200 ? pl.filter((p) => p.n >= 20 && p.part > base[p.id] * 1.3).sort((a, b) => b.part / base[b.id] - a.part / base[a.id])[0] : null;
      if (fort) l.push({ theme: "Reproche", texte: `« ${fort.nom} » revient ${dec(fort.part / base[fort.id], 1)} fois plus souvent ici que sur le marché : ${pct(fort.part)} des avis.`, page: "reproches" });
      else if (pl[0]) l.push({ theme: "Reproche", texte: `Premier reproche : « ${pl[0].nom.toLowerCase()} », dans ${pct(pl[0].part)} des avis. ${pl[0].conseil}`, page: "reproches" });
      const s = M.segments(f)[0];
      if (s) l.push({ theme: "Piste", texte: `Meilleure piste : ${M.nomSegment(s)}, ${dec(s.score, 0)} sur 100${s.nbProduits < 5 ? `, mais avec seulement ${s.nbProduits} produits` : ""}.`, page: "opportunites", segment: s });
      const m = M.marques(f), part = m.slice(0, 3).reduce((x, y) => x + y.part, 0);
      if (m.length > 3) l.push({ theme: "Concurrence", texte: `${m.slice(0, 3).map((x) => x.nom).join(", ")} : ces 3 marques font ${pct(part, 0)} des avis. ${part > 0.5 ? "Le marché est concentré." : "Aucune ne domine le marché."}`, page: "concurrents" });
      return l;
    }

    // Ordre important : la première règle qui correspond gagne
    const REGLES = [
      ["expliquer", (q, e) => /(explique|resume|decris|commente|analyse)[a-z' -]*(page|graphique|ecran|tableau|carte|\bca\b)|que vois[ -]je|que retenir|c'est quoi cette page/.test(e.texte)],
      ["naviguer", (q, e) => /^ ?(ouvre|ouvrir|va sur|aller sur|emmene|affiche|filtre|retire|enleve|efface)/.test(e.texte) && (/filtre/.test(e.texte) || Object.values(PAGES).some((r) => r.test(e.texte)))],
      ["arabe", (q, e) => /[\u0600-\u06ff]/.test(q)],
      ["definition", (q, e) => /(c'est quoi|qu'est ce que|qu'est-ce que|que veut dire|que signifie|definition|explique|comment (?:est |sont |tu |on )?(?:calcul|marche|fonctionne|obten))/.test(e.texte) && !e.cat.length && !e.marque.length],
      ["methode", (q, e) => /(methode|source|d'ou vien|donnees|fiable|fiabilite|limite|kaggle|mis a jour|a jour)/.test(e.texte) && !/plaint|opportunit/.test(e.texte)],
      ["exporter", (q, e) => /(export|telecharg|excel|pdf|csv|imprim|rapport complet)/.test(e.texte)],
      ["aide", (q, e) => /(que (?:sais|peux)[ -]tu|quoi demander|comment (?:t'utiliser|ca marche)|^ ?aide ?$|tes capacites|qui es[ -]tu)/.test(e.texte)],
      ["similaires", (q, e) => /(similaire|ressemble|equivalent|alternative|dupe|proche de)/.test(e.texte)],
      ["comparer", (q, e) => /(compar| vs | versus |difference entre|lequel|laquelle| ou )/.test(e.texte) && (e.cat.length > 1 || e.peau.length > 1 || e.marque.length > 1 || e.actif.length > 1)],
      ["tester", (q, e) => /(tester|simul|mon idee|j'ai une idee|je veux (?:lancer|vendre|creer|faire)|est ce une bonne idee|bonne idee|vendre)/.test(e.texte) && e.cat.length && (e.prixExact || e.peau.length)],
      ["recommander", (q, e) => /((?:montre|trouve|donne)[ -]moi (?:plutot )?(?:une?|des) (?:autre )?(?:niche|produit|idee)|recommand|conseill|propose|idee|suggere|que lancer|quoi lancer|lancer|par ou commencer|quel produit (?:creer|lancer|choisir|faire)|inspire)/.test(e.texte)],
      ["ingredients", (q, e) => /(ingredient|actif|formule|composition|compos)/.test(e.texte) || e.actif.length],
      ["plaintes", (q, e) => /(plaint|reproch|probleme|defaut|decu|decoi|insatisf|critiqu|n'aiment pas|deteste|a eviter|eviter|se plaign)/.test(e.texte) || e.plainte.length],
      ["tendance", (q, e) => /(tendance|evolu|augment|hausse|baisse|croiss|monte|en vogue|explose|progress)/.test(e.texte)],
      ["prix", (q, e) => /(prix|cher|cout|tarif|combien (?:vendre|coute))/.test(e.texte)],
      ["marques", (q, e) => /(marque|leader|domine|part de marche|numero un)/.test(e.texte) || e.marque.length],
      ["produits", (q, e) => /(produit|concurren|best seller|bestseller|plus vendu|plus commente|mieux note|meilleur)/.test(e.texte) && !/opportunit/.test(e.texte)],
      ["opportunites", (q, e) => /(opportunit|segment|niche|creneau|marche|potentiel|interessant|rentable|chance)/.test(e.texte)],
      ["salut", (q, e) => /^ ?(bonjour|salut|hello|hi|coucou|bonsoir|hey|aslema|salam)/.test(e.texte)],
      ["merci", (q, e) => /(merci|parfait|super|genial|top|bravo)/.test(e.texte)],
    ];

    function repondre(question, contexte = {}) {
      const e = entites(question), avant = contexte.filtre || {};
      let intention = (REGLES.find(([, f]) => f(question, e)) || [null])[0];
      const suite = /^ ?(et |sinon|pareil|meme chose|aussi|pour (?:la |les )?(?:peau|§)|avec (?:une )?peau)/.test(e.texte) || (!intention && (e.cat.length || e.peau.length || e.prix || e.prixExact));
      if (suite && contexte.intention && (!intention || intention === "tester" || /^ ?et /.test(e.texte) && ["marques", "prix"].includes(intention) === false && !/(plaint|ingredient|tendance|produit|recommand|compar)/.test(e.texte))) intention = contexte.intention;
      if (!intention && e.cat.length) intention = "categorie";
      const f = { cat: e.cat[0], peau: e.peau[0] };
      if (suite || /(ce segment|cette categorie|ce marche|la dedans|celui la|ces produits)/.test(e.texte)) { f.cat = f.cat ?? avant.cat; f.peau = f.peau ?? avant.peau; }
      // Sans précision dans la question, l'assistant garde les filtres de la page ouverte
      const ecran = (contexte.ecran || {}).filtre || {}, neutre = !e.cat.length && !e.marque.length && !e.peau.length && !e.prix && !e.prixExact && !suite && !(contexte.demande && /(plutot|autre|encore)/.test(e.texte));
      const herite = neutre && ["plaintes", "produits", "ingredients", "prix", "tendance", "recommander", "opportunites", "marques"].includes(intention) && !/(tout le marche|en general|toutes les categories|quelles? (?:categorie|type))/.test(e.texte)
        && Object.values(ecran).some((v) => v != null);
      if (herite) { f.cat = f.cat ?? ecran.cat ?? undefined; f.peau = f.peau ?? ecran.peau ?? undefined; }
      const tr = tranches(e.prix); if (e.prixExact) f.tranche = M.trancheDe(e.prixExact); else if (tr && tr.length === 1) f.tranche = tr[0]; else if (suite && !e.prix) f.tranche = avant.tranche; else if (herite) f.tranche = ecran.tranche ?? undefined;
      const r = (ACTIONS[intention] || ACTIONS.inconnu)({ question, e, f, tranches: tr, contexte });
      if (herite) r.blocs.push({ type: "note", texte: `J'ai gardé les filtres de ta page : ${libelle(f)}.` });
      if (e.monnaie) r.blocs.push({ type: "note", texte: `Les prix de la base sont en dollars. J'ai lu ton montant comme des dollars, sans convertir les ${e.monnaie}.` });
      return { intention: intention || "inconnu", ...r, contexte: { intention: ["salut", "merci", "aide", "inconnu", "arabe", "definition", "methode", "exporter", "expliquer", "naviguer"].includes(intention) || !intention ? contexte.intention : intention, filtre: r.filtre || (r.garder ? avant : f), demande: r.demande || contexte.demande, vus: r.vus || contexte.vus } };
    }
    const t = (texte) => ({ type: "texte", texte }), vide = (f) => ({ blocs: [t(`Je n'ai pas assez de données pour ${libelle(f)}. Il faut au moins 30 avis et 3 produits pour noter un segment.`)], suites: ["Quelles sont les meilleures opportunités ?", f.cat != null ? `Quels sont les reproches sur les ${basse(f.cat)} ?` : "Que recommandes-tu ?"] });

    const ACTIONS = {
      naviguer: ({ e, contexte }) => {
        const ici = contexte.ecran || {}, trouvee = Object.keys(PAGES).find((p) => PAGES[p].test(e.texte.replace(/filtres?/g, " ")));
        const vider = /(retire|enleve|efface)/.test(e.texte), tr = tranches(e.prix), demande = { cat: e.cat[0], peau: e.peau[0], tranche: e.prixExact ? M.trancheDe(e.prixExact) : tr && tr.length === 1 ? tr[0] : undefined };
        const filtre = vider ? {} : { ...(ici.filtre || {}), ...Object.fromEntries(Object.entries(demande).filter(([, v]) => v != null)) }, actif = Object.values(filtre).some((v) => v != null);
        let page = trouvee || ici.page || "tableau"; if ((actif || vider) && !trouvee && !AVEC_FILTRES.includes(page)) page = "tableau";
        const avecFiltre = AVEC_FILTRES.includes(page);
        return { garder: true, executer: { page, filtre: avecFiltre ? filtre : ici.filtre || {} }, blocs: [t(vider ? "C'est fait : j'ai retiré les filtres." : `C'est fait : ${page === ici.page && avecFiltre && actif ? "la page est filtrée" : `j'ai ouvert ${NOMS[page]}`}${avecFiltre && actif ? `, ${libelle(filtre).replace("tout le marché, ", "")}` : ""}.`)],
          suites: ["Explique cette page", ...(avecFiltre && actif ? ["Retire les filtres"] : []), "Recommande-moi un produit à lancer"] };
      },
      expliquer: ({ contexte }) => {
        const { page = "tableau", filtre: g = {}, idee } = contexte.ecran || {}, ou = libelle(g), liste = (points) => ({ type: "liste", points });
        if (page === "opportunites") {
          const l = M.segments(g).slice(0, 5);
          return { garder: true, blocs: [t("Chaque point est un segment : une catégorie, un type de peau et une tranche de prix. Plus il est à droite, plus il a d'avis. Plus il est haut, plus les clientes sont déçues. En haut à droite se trouvent les meilleures pistes."),
            ...(l.length ? [{ type: "barres", titre: `Les 5 premiers scores, ${ou}`, max: 100, lignes: l.map((s) => ({ nom: M.nomSegment(s), valeur: s.score })) }] : [])], suites: ["Comment est calculé le score ?", "Recommande-moi un produit à lancer"] };
        }
        if (page === "reproches") return { ...ACTIONS.plaintes({ f: g, e: entites("") }), garder: true };
        if (page === "ingredients") return { ...ACTIONS.ingredients({ f: g, e: entites("") }), garder: true };
        if (page === "studio" && idee) {
          const s = M.simuler(idee), mieux = s.meilleur;
          return { garder: true, blocs: [t(s.score == null ? "Ce segment a trop peu d'avis ou de produits pour recevoir un score. Essaie un autre prix." : `Ton idée obtient ${dec(s.score, 0)} sur 100 : ${s.verdict.toLowerCase()}. Elle vise ${s.kpi.n.toLocaleString("fr-FR")} avis et ${s.segment.nbProduits} produits en place.`),
            liste([...(mieux ? [`Pour un meilleur score, vise un prix ${/^(moins|de)/.test(M.prixTexte(mieux.tranche)) ? "" : "de "}${M.prixTexte(mieux.tranche)} : ${dec(mieux.score, 0)} sur 100.`] : ["Ce prix a déjà le meilleur score pour cette peau."]), ...(s.plaintes[0] ? [`Évite d'abord « ${s.plaintes[0].nom.toLowerCase()} » : ${s.plaintes[0].conseil.charAt(0).toLowerCase()}${s.plaintes[0].conseil.slice(1)}`] : [])])],
            suites: ["Quels ingrédients choisir ?", "Quels sont les concurrents sur ce segment ?"] };
        }
        const textes = {
          recommandations: "Ces pistes sont les segments les mieux notés selon ta stratégie. Une piste peu fiable perd des points, et une catégorie déjà proposée aussi, pour varier. « Pas pour moi » affiche la piste suivante.",
          projets: "Cette page garde les idées testées dans le studio. Tu peux les comparer, changer leur statut et ajouter des notes.",
          exports: "Choisis une table et un format. Les fichiers suivent les filtres de la page. Le rapport PDF réunit l'essentiel en quelques pages.",
          powerbi: "Cette page montre les 7 pages du rapport Power BI et compare ses chiffres avec ceux du site. Les deux lisent le même entrepôt de données.",
          demarche: "Cette page suit le chemin des données : extraction, nettoyage, analyse des avis, entrepôt, score, puis décision. Clique sur une étape pour voir ses contrôles.",
          verification: "Lis chaque avis et corrige les reproches trouvés. Tes réponses servent à mesurer la précision et le rappel de l'outil.",
        };
        if (textes[page]) return { garder: true, blocs: [t(textes[page])], suites: ["Recommande-moi un produit à lancer", "Que sais-tu faire ?"] };
        return { garder: true, blocs: [t(`Voici ce qu'il faut retenir pour ${ou} :`), liste(constats(g).map((c) => c.texte))], suites: ["Que reprochent les clientes ?", "Quelles sont les meilleures opportunités ?", "Quelles catégories progressent le plus ?"] };
      },
      arabe: () => ({ garder: true, blocs: [t("Je réponds en français pour le moment. Pose-moi ta question avec des mots simples, par exemple : « Quel produit lancer pour peau grasse ? »")], suites: ["Quel produit lancer pour peau grasse ?", "Que reprochent les clientes ?"] }),
      salut: () => ({ garder: true, blocs: [t(`Bonjour ! J'ai lu ${nombre(M.kpi().n)} avis de clientes. Dis-moi ce que tu veux lancer, ou demande-moi une idée.`)], suites: ["Recommande-moi un produit à lancer", "Que reprochent les clientes aux sérums ?", "Compare les sérums et les crèmes hydratantes"] }),
      merci: () => ({ garder: true, blocs: [t("Avec plaisir. On continue ?")], suites: ["Recommande-moi un autre produit", "Exporte cette conversation"] }),
      aide: () => ({ garder: true, blocs: [t("Je réponds à des questions sur le marché du soin, à partir des avis. Voici ce que je sais faire :"),
        { type: "liste", points: ["recommander un produit à lancer, selon ta stratégie", "tester une idée : catégorie, peau et prix", "trouver les reproches des clientes et comment les éviter", "comparer des catégories, des marques ou des actifs", "trouver des produits similaires", "suivre les prix, les marques et les tendances", "ouvrir une page ou poser un filtre : « filtre sur peau grasse »"] }], suites: ["Recommande-moi un produit à lancer", "Je veux lancer un sérum à 25 $ pour peau grasse", "Quels actifs sont liés à de bonnes notes ?"] }),
      methode: () => ({ garder: true, blocs: [t(`Mes réponses viennent de ${nombre(M.kpi().n)} avis et ${nombre(M.kpi().nbProduits)} produits. Dernier avis : ${new Date(d.derniere_date + "T00:00:00").toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })}. Source : « Sephora Products and Skincare Reviews », Nady Inky, Kaggle, licence CC BY 4.0.`),
        { type: "liste", points: ["Un seul vendeur, surtout américain : ce n'est pas le marché tunisien.", "Un avis montre un intérêt, pas une vente.", "Les reproches sont trouvés par mots-clés dans les avis de 1 à 3 étoiles.", "Un actif lié à une bonne note n'en est pas forcément la cause."] }], suites: ["Comment est calculé le score ?", "C'est quoi la stabilité ?"] }),
      definition: ({ e }) => {
        const cle = Object.keys(DEFINITIONS).find((k) => e.texte.includes(k.slice(0, 8))) || (/calcul|not/.test(e.texte) ? "score" : null);
        if (!cle) return ACTIONS.aide();
        return { garder: true, blocs: [t(DEFINITIONS[cle])], suites: ["C'est quoi un segment ?", "C'est quoi la confiance ?", "D'où viennent les données ?"].filter((s) => !s.includes(cle)) };
      },
      exporter: () => ({ garder: true, blocs: [t("Choisis ton format. Le rapport PDF réunit les chiffres du marché, les recommandations et les reproches. Le classeur Excel contient toutes les tables.")], actions: [{ nom: "Rapport PDF", exporter: "rapport" }, { nom: "Classeur Excel", exporter: "classeur" }, { nom: "Cette conversation", exporter: "conversation" }, { nom: "Tous les exports", page: "exports" }], suites: ["Recommande-moi un produit à lancer"] }),
      recommander: ({ e, f, tranches: tr, contexte }) => {
        // « plutôt » ou « autre » : on garde la demande d'avant, et on ne montre pas deux fois la même piste
        const encore = /(plutot|autre|encore)/.test(e.texte) && contexte.demande, vus = encore && /(autre|encore)/.test(e.texte) ? contexte.vus || [] : [], id = (s) => [s.cat, s.peau, s.tranche].join("-");
        if (encore) { f = { cat: f.cat ?? encore.cat, peau: f.peau ?? encore.peau, tranche: f.tranche ?? encore.tranche }; if (!e.prix && f.tranche == null) tr = encore.tranches; }
        const strategie = /niche|peu de concurren|original/.test(e.texte) ? "niche" : /tendance|mode|monte|croissance/.test(e.texte) ? "tendance" : /volume|grand public|populaire|beaucoup de client/.test(e.texte) ? "volume" : encore ? encore.strategie : "equilibre";
        const liste = M.recommander({ strategie, prudent: true, cat: f.cat, peau: f.peau, tranches: f.tranche != null ? [f.tranche] : tr }, 3 + vus.length).filter((s) => !vus.includes(id(s))).slice(0, 3);
        if (!liste.length) return vus.length ? { garder: true, blocs: [t("Je t'ai montré toutes les pistes solides pour cette demande. Change la peau, le prix ou la catégorie.")], suites: ["Recommande-moi un produit à lancer", "Quelles sont les meilleures opportunités ?"] } : { ...vide(f), filtre: f };
        const a = liste[0];
        return { filtre: { cat: a.cat, peau: a.peau, tranche: a.tranche }, demande: { ...f, tranches: tr, strategie }, vus: [...vus, ...liste.map(id)], blocs: [
          t(`Je te conseille d'étudier d'abord les ${basse(a.cat)} pour peau ${d.peaux[a.peau].toLowerCase()}, vers ${a.concept.prix} $. Le segment obtient ${dec(a.score, 0)} sur 100 avec la stratégie « ${M.POIDS[strategie].nom.toLowerCase()} ».`),
          { type: "recommandations", liste }, ...(a.concept.eviter[0] ? [t(`Le premier défaut à éviter : ${a.concept.eviter[0].nom.toLowerCase()}. ${a.concept.eviter[0].conseil}`)] : []), ...(a.reserve ? [{ type: "note", texte: a.reserve }] : [])],
          actions: [{ nom: "Tester cette idée", studio: { cat: a.cat, peau: a.peau, prix: a.concept.prix, actifs: a.concept.actifs.map((x) => x.id) } }],
          suites: [strategie === "niche" ? "Montre-moi une autre idée" : "Montre-moi plutôt une niche", "Quels sont les concurrents sur ce segment ?", "Quels ingrédients mettre dans ce segment ?"] };
      },
      tester: ({ e, f }) => {
        const peau = f.peau ?? d.peaux.indexOf("Mixte"), tous = M.segments({ cat: f.cat, peau });
        const prix = e.prixExact || (tous[0] ? M.concept(tous[0]).prix : 25), s = M.simuler({ cat: f.cat, peau, prix, actifs: e.actif });
        const texte = s.score == null ? `Il y a trop peu de données pour juger cette idée à ${dec(prix, 0)} $.` : `Ton idée obtient ${dec(s.score, 0)} sur 100 : ${s.verdict.toLowerCase()}. Les clientes de ce segment donnent ${dec(s.noteAttendue)} sur 5 aux ${s.segment.nbProduits} produits en place.`;
        return { filtre: { cat: f.cat, peau, tranche: s.tranche }, blocs: [t(texte), { type: "barres", titre: "Score selon le prix", lignes: s.parPrix.filter((x) => x.score != null).map((x) => ({ nom: x.nom, valeur: x.score, actif: x.tranche === s.tranche })), max: 100 },
          ...(s.meilleur ? [t(`Un prix ${M.prixTexte(s.meilleur.tranche)} serait plus favorable, avec ${dec(s.meilleur.score, 0)} sur 100.`)] : []),
          ...(s.plaintes[0] ? [t(`À éviter en premier : ${s.plaintes[0].nom.toLowerCase()} (${pct(s.plaintes[0].part)} des avis). ${s.plaintes[0].conseil}`)] : []),
          ...(f.peau == null ? [{ type: "note", texte: "Tu n'as pas donné de type de peau : j'ai pris la peau mixte." }] : [])],
          actions: [{ nom: "Ouvrir dans le studio", studio: { cat: f.cat, peau, prix, actifs: e.actif } }], suites: ["Quels sont les concurrents ?", "Quels ingrédients choisir ?", "Et pour peau sèche ?"] };
      },
      opportunites: ({ f, e, tranches: tr }) => {
        const l = M.segments({ cat: f.cat, peau: f.peau, tranche: f.tranche }).filter((s) => (f.cat != null || d.soin[s.cat]) && (!tr || tr.includes(s.tranche))).slice(0, 5);
        if (!l.length) return vide(f);
        return { filtre: { cat: l[0].cat, peau: l[0].peau, tranche: l[0].tranche }, blocs: [t(`Le segment le plus favorable est « ${M.nomSegment(l[0])} », avec ${dec(l[0].score, 0)} sur 100. Il compte ${nombre(l[0].n)} avis et ${l[0].nbProduits} produits.`),
          { type: "barres", titre: "Score sur 100", lignes: l.map((s) => ({ nom: M.nomSegment(s), valeur: s.score })), max: 100 }, ...(l[0].nbProduits < 5 ? [{ type: "note", texte: `Attention : seulement ${l[0].nbProduits} produits dans le premier segment.` }] : [])],
          actions: [{ nom: "Voir la carte", page: "opportunites" }], suites: ["Que reprochent les clientes sur ce segment ?", "Quels sont les concurrents sur ce segment ?", "Comment est calculé le score ?"] };
      },
      plaintes: ({ e, f }) => {
        const l = M.plaintes(f), n = M.kpi(f).n; if (n < 30) return vide(f);
        if (e.plainte.length) {
          const p = l.find((x) => x.id === e.plainte[0]);
          const par = d.categories.map((_, c) => ({ c, k: M.kpi({ cat: c, peau: f.peau }).n, p: M.plaintes({ cat: c, peau: f.peau }).find((x) => x.id === p.id) })).filter((x) => x.k >= 1000 && d.soin[x.c]).sort((a, b) => b.p.part - a.p.part).slice(0, 5);
          return { blocs: [t(`« ${p.nom} » apparaît dans ${pct(p.part, 2)} des avis (${libelle(f)}). C'est le reproche n° ${l.indexOf(p) + 1} sur 10.`), ...(f.cat == null ? [{ type: "barres", titre: "Catégories les plus touchées", unite: " %", lignes: par.map((x) => ({ nom: d.categories_fr[x.c], valeur: x.p.part * 100 })) }] : []), t(p.conseil)], suites: ["Quels sont les autres reproches ?", "Recommande-moi un produit à lancer"] };
        }
        return { blocs: [t(`Sur ${libelle(f)}, le premier reproche est « ${l[0].nom.toLowerCase()} » : ${pct(l[0].part)} des avis. Viennent ensuite « ${l[1].nom.toLowerCase()} » et « ${l[2].nom.toLowerCase()} ».`), { type: "barres", titre: "Part des avis avec ce reproche", unite: " %", lignes: l.slice(0, 6).map((x) => ({ nom: x.nom, valeur: x.part * 100 })) }, t(`Mon conseil : ${l[0].conseil.charAt(0).toLowerCase() + l[0].conseil.slice(1)}`)],
          actions: [{ nom: "Voir les reproches", page: "reproches" }], suites: [f.peau === d.peaux.indexOf("Grasse") ? "Et pour peau sèche ?" : "Et pour peau grasse ?", "Quels ingrédients choisir ?", "Recommande-moi un produit à lancer"] };
      },
      ingredients: ({ e, f }) => {
        const l = M.effetActifs(f.cat);
        if (e.actif.length) {
          const x = l.find((a) => a.id === e.actif[0]), nom = d.actifs[e.actif[0]], nb = M.produits({ cat: f.cat, actif: e.actif[0] });
          if (!x) return { blocs: [t(`Trop peu de produits contiennent « ${nom.toLowerCase()} » dans ${libelle({ cat: f.cat })} pour conclure (${nb.length} trouvés, il en faut 8).`)], suites: ["Quels actifs sont liés à de bonnes notes ?"] };
          const avis = x.conclusion === "Favorable" ? "C'est un écart favorable et assez net pour être retenu." : x.conclusion === "Défavorable" ? "L'écart est défavorable et assez net pour être retenu." : "L'écart est trop incertain pour conclure.";
          return { blocs: [t(`Dans ${libelle({ cat: f.cat })}, ${x.nbProduits} produits contiennent « ${nom.toLowerCase()} ». À prix comparable, leur note diffère de ${x.ecart >= 0 ? "+" : "−"}${dec(Math.abs(x.ecart))} point. ${avis}`), { type: "produits", titre: "Exemples les plus commentés", liste: nb.slice(0, 4) }, { type: "note", texte: "C'est un lien statistique, pas une preuve d'efficacité sur la peau." }], suites: ["Quels actifs sont liés à de bonnes notes ?", "Compare le rétinol et la vitamine C"] };
        }
        if (!l.length) return { blocs: [t(`Trop peu de produits dans ${libelle({ cat: f.cat })} pour comparer les actifs.`)], suites: ["Quels actifs sont liés à de bonnes notes ?"] };
        const bons = l.filter((a) => a.conclusion === "Favorable"), mauvais = l.filter((a) => a.conclusion === "Défavorable"), noms = (z) => z.map((a) => a.nom.toLowerCase()).join(", ");
        return { blocs: [t(bons.length ? `Dans ${libelle({ cat: f.cat })}, les produits avec ${noms(bons)} sont mieux notés à prix comparable.` : `Dans ${libelle({ cat: f.cat })}, aucun actif n'est lié de façon nette à une meilleure note.`), ...(mauvais.length ? [t(`À l'inverse, l'écart est défavorable avec ${noms(mauvais)}.`)] : []), { type: "ecarts", titre: "Écart de note avec et sans l'actif", lignes: l.length > 8 ? [...l.slice(0, 5), ...l.slice(-3)] : l }, { type: "note", texte: "C'est un lien statistique, pas une preuve d'efficacité sur la peau." }], suites: ["Que penses-tu de la niacinamide ?", "Quels ingrédients dans les crèmes hydratantes ?"] };
      },
      marques: ({ e, f }) => {
        if (e.marque.length) {
          const id = e.marque[0], p = M.d.produits.filter((x) => x.marque === id && (f.cat == null || x.cat === f.cat)), tout = M.marques({ cat: f.cat }), m = tout.find((x) => x.id === id);
          if (!m) return { blocs: [t(`${d.marques[id]} n'a pas de produit noté dans ${libelle(f)}.`)], suites: ["Quelles marques dominent ?"] };
          return { blocs: [t(`${m.nom} est n° ${tout.indexOf(m) + 1} sur ${tout.length} marques, avec ${pct(m.part)} des avis (${libelle({ cat: f.cat })}). Sa note moyenne est de ${dec(m.note)} sur 5 et son prix médian de ${dec(m.prix, 0)} $.`), { type: "produits", titre: "Ses produits les plus commentés", liste: p.slice(0, 5) }], suites: [`Compare ${m.nom} et ${tout[tout[0].id === id ? 1 : 0].nom}`, "Quelles marques dominent ?"] };
        }
        const l = M.marques(f); if (!l.length) return vide(f);
        return { blocs: [t(`${l[0].nom} arrive en tête sur ${libelle({ cat: f.cat, tranche: f.tranche })}, avec ${pct(l[0].part)} des avis. Les 5 premières marques réunissent ${pct(l.slice(0, 5).reduce((s, m) => s + m.part, 0), 0)} des avis.`), { type: "barres", titre: "Part des avis", unite: " %", lignes: l.slice(0, 7).map((m) => ({ nom: m.nom, valeur: m.part * 100 })) }], actions: [{ nom: "Voir les concurrents", page: "concurrents" }], suites: ["Quels sont les produits les plus commentés ?", `Parle-moi de ${l[0].nom}`] };
      },
      produits: ({ e, f }) => {
        const mieux = /mieux not|meilleur|preferes/.test(e.texte);
        let l = M.produits(f); if (mieux) l = l.filter((p) => p.n >= 50).sort((a, b) => b.note - a.note);
        if (!l.length) return vide(f);
        return { blocs: [t(mieux ? `Voici les produits les mieux notés sur ${libelle(f)}, avec au moins 50 avis. Le premier est ${l[0].nom} (${d.marques[l[0].marque]}), noté ${dec(l[0].note)} sur 5.` : `Sur ${libelle(f)}, le produit le plus commenté est ${l[0].nom} (${d.marques[l[0].marque]}), avec ${nombre(l[0].n)} avis.`), { type: "produits", liste: l.slice(0, 6) }], actions: [{ nom: "Voir les concurrents", page: "concurrents" }], suites: [`Produits similaires à ${l[0].nom}`, "Que reprochent les clientes ?", "Quels sont les mieux notés ?"] };
      },
      similaires: ({ question, e, f }) => {
        const q = " " + plat(question).replace(/.*?(similaires?|ressemblent?|equivalents?|alternatives?|dupes?|proches?) (?:a|au|aux|de|du|pour)? ?/, "") + " ";
        const mots = q.split(/[ ',.]+/).filter((m) => m.length > 2 && !VIDES.has(m));
        let meilleur = null, max = 0;
        for (const p of M.d.produits) {
          const nom = plat(p.nom + " " + d.marques[p.marque]).split(/[ ',.]+/), communs = mots.filter((m) => nom.includes(m)).length;
          const v = communs / Math.max(1, mots.length) + (communs ? 0.3 * communs / nom.length : 0) + Math.log10(p.n + 1) * 0.02;
          if (communs && v > max) { max = v; meilleur = p; }
        }
        if (!meilleur || max < 0.55) return { garder: true, blocs: [t("Donne-moi le nom d'un produit, par exemple : « Produits similaires à Soy Hydrating Gentle Face Cleanser ».")], suites: ["Produits similaires à Soy Hydrating Gentle Face Cleanser", "Quels sont les produits les plus commentés ?"] };
        return { filtre: { cat: meilleur.cat }, blocs: [t(`Je pars de ${meilleur.nom} (${d.marques[meilleur.marque]}, ${dec(meilleur.prix, 0)} $). Voici les plus proches par catégorie, actifs et prix :`), { type: "produits", liste: M.similaires(meilleur, 5), proximite: true }], suites: ["Quels ingrédients dans cette catégorie ?", "Que reprochent les clientes ?"] };
      },
      prix: ({ f }) => {
        const l = M.produits({ cat: f.cat }), prix = l.map((p) => p.prix).sort((a, b) => a - b); if (l.length < 3) return vide(f);
        const q = (k) => prix[Math.min(prix.length - 1, Math.floor(k * prix.length))], notes = d.tranches.map((nom, i) => ({ nom, k: M.kpi({ cat: f.cat, peau: f.peau, tranche: i }) })).filter((x) => x.k.n >= 30);
        const m = [...notes].sort((a, b) => b.k.note - a.k.note)[0];
        return { blocs: [t(`Sur ${libelle({ cat: f.cat })}, le prix médian est de ${dec(M.mediane(prix), 0)} $. La moitié des produits coûte entre ${dec(q(0.25), 0)} et ${dec(q(0.75), 0)} $.`), { type: "barres", titre: "Note moyenne selon le prix", decimales: 2, lignes: notes.map((x) => ({ nom: x.nom, valeur: x.k.note, actif: x === m })), max: 5 }, t(`La meilleure note est pour la tranche « ${m.nom.toLowerCase()} » : ${dec(m.k.note)} sur 5.`)], suites: ["Quelles sont les opportunités sur ce marché ?", "Trop cher : quelles catégories sont touchées ?"] };
      },
      tendance: ({ f }) => {
        if (f.cat != null) {
          const s = M.tendance(f.cat); if (s.croissance == null) return vide(f);
          return { blocs: [t(`Les avis sur les ${basse(f.cat)} ${s.croissance >= 0 ? "augmentent" : "baissent"} de ${pct(Math.abs(s.croissance))} sur 12 mois.`), { type: "courbe", titre: "Avis par mois", mois: s.mois.slice(-48), valeurs: s.valeurs.slice(-48) }], suites: ["Quelles catégories progressent le plus ?", "Quelles sont les opportunités sur ce marché ?"] };
        }
        const l = d.categories.map((_, c) => ({ c, g: M.tendance(c).croissance, n: M.kpi({ cat: c }).n })).filter((x) => x.n >= 5000 && x.g != null && d.soin[x.c]).sort((a, b) => b.g - a.g), g = M.tendance().croissance;
        return { blocs: [t(`Tout le marché ${g >= 0 ? "progresse" : "recule"} de ${pct(Math.abs(g))} sur 12 mois. ${l[0].g > 0 ? "La plus forte hausse" : "La baisse la plus faible"} concerne les ${d.categories_fr[l[0].c].toLowerCase()} (${l[0].g >= 0 ? "+" : "−"}${pct(Math.abs(l[0].g), 0)}).`), { type: "ecarts", titre: "Évolution des avis sur 12 mois", unite: " %", lignes: l.slice(0, 6).map((x) => ({ nom: d.categories_fr[x.c], ecart: x.g * 100 })) }, { type: "note", texte: "Le nombre d'avis dépend aussi du site de vente : ce n'est pas une mesure des ventes." }], suites: [`Recommande-moi un produit dans les ${d.categories_fr[l[0].c].toLowerCase()}`, "Montre-moi un produit tendance à lancer"] };
      },
      comparer: ({ e, f }) => {
        let cols, titre;
        if (e.marque.length > 1) {
          const tout = M.marques({ cat: e.cat[0] }); cols = e.marque.slice(0, 3).map((id) => tout.find((m) => m.id === id)).filter(Boolean).map((m) => ({ nom: m.nom, n: m.n, note: m.note, prix: m.prix, nbProduits: m.nbProduits })); titre = "marques";
        } else if (e.actif.length > 1) {
          const l = M.effetActifs(e.cat[0]); cols = e.actif.slice(0, 3).map((id) => ({ x: l.find((a) => a.id === id), p: M.produits({ cat: e.cat[0], actif: id }), nom: d.actifs[id] })).map(({ x, p, nom }) => ({ nom, n: p.reduce((s, z) => s + z.n, 0), note: p.reduce((s, z) => s + z.n * z.note, 0) / Math.max(1, p.reduce((s, z) => s + z.n, 0)), prix: M.mediane(p.map((z) => z.prix)), nbProduits: p.length, extra: x ? x.conclusion : "Trop peu de produits" })); titre = "actifs";
        } else {
          const filtres = e.cat.length > 1 ? e.cat.slice(0, 3).map((cat) => ({ cat, peau: f.peau })) : e.peau.slice(0, 4).map((peau) => ({ cat: f.cat, peau }));
          cols = filtres.map((x) => { const k = M.kpi(x), s = M.segments(x)[0], p = M.plaintes(x)[0]; return { nom: e.cat.length > 1 ? d.categories_fr[x.cat] : "Peau " + d.peaux[x.peau].toLowerCase(), n: k.n, note: k.note, prix: k.prixMedian, nbProduits: k.nbProduits, score: s ? s.score : null, extra: p.nom }; }); titre = "segments";
        }
        if (cols.length < 2) return ACTIONS.inconnu({ e, f });
        const v = [...cols].sort((a, b) => (b.score ?? b.note) - (a.score ?? a.note))[0], parScore = v.score != null;
        return { garder: true, blocs: [t(parScore ? `${v.nom} : c'est le meilleur potentiel, avec un segment à ${dec(v.score, 0)} sur 100.` : `Meilleure note moyenne : ${v.nom}, avec ${dec(v.note)} sur 5.`), { type: "comparaison", colonnes: cols, extra: titre === "actifs" ? "Lien avec la note" : titre === "segments" ? "Premier reproche" : null }], suites: ["Recommande-moi un produit à lancer", "Que reprochent les clientes ?"] };
      },
      categorie: ({ f }) => {
        const k = M.kpi(f), s = M.segments(f)[0], p = M.plaintes(f)[0]; if (k.n < 30) return vide(f);
        return { blocs: [t(`${maj(libelle(f))} : ${nombre(k.n)} avis, ${k.nbProduits} produits et une note de ${dec(k.note)} sur 5.${s ? ` Le meilleur segment est « ${M.nomSegment(s)} » (${dec(s.score, 0)} sur 100).` : ""} Premier reproche : ${p.nom.toLowerCase()}.`), { type: "chiffres", liste: [["Avis", nombre(k.n)], ["Note", dec(k.note)], ["Prix médian", dec(k.prixMedian, 0) + " $"], ["Sur 12 mois", k.croissance == null ? "–" : (k.croissance >= 0 ? "+" : "−") + pct(Math.abs(k.croissance))]] }], suites: ["Quelles sont les opportunités sur ce marché ?", "Que reprochent les clientes ?", "Quels ingrédients choisir ?"] };
      },
      inconnu: () => ({ garder: true, blocs: [t("Je n'ai pas compris cette question. Je parle du marché du soin : produits, prix, marques, ingrédients et reproches des clientes. Essaie avec une de ces questions.")], suites: ["Recommande-moi un produit à lancer", "Que reprochent les clientes aux solaires ?", "Quelles marques dominent les sérums ?"] }),
    };
    return { repondre, entites, constats, libelle };
  }
  racine.LaunchAssistant = { creer, nombre, dec, pct, plat };
  if (typeof module !== "undefined") module.exports = racine.LaunchAssistant;
})(typeof window !== "undefined" ? window : globalThis);
