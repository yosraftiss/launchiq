/* Exports de LaunchIQ : PDF, Excel, CSV, JSON et PNG, créés dans le navigateur. */
(function () {
  "use strict";
  const { dec, pct, nombre } = LaunchAssistant;
  async function enregistrer(nom, contenu, type) {
    const fichier = contenu instanceof Blob ? contenu : new Blob([contenu], { type });
    const lien = document.createElement("a");
    lien.href = URL.createObjectURL(fichier); lien.download = nom; document.body.append(lien); lien.click(); lien.remove();
    setTimeout(() => URL.revokeObjectURL(lien.href), 10000);
  }
  const jour = () => { const x = new Date(); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`; };

  /* ---------- Tables : { titre, colonnes: [{ nom, cle, format }], lignes } ---------- */
  // Un texte qui commence par = + - @ serait lu comme une formule par Excel
  const neutre = (t) => /^[=+\-@\t\r]/.test(t) ? "'" + t : t;
  function csv(table) {
    const cellule = (v) => v == null ? "" : typeof v === "number" ? String(Math.round(v * 1e6) / 1e6).replace(".", ",") : `"${neutre(String(v)).replace(/"/g, '""')}"`;
    return "\ufeff" + [table.colonnes.map((c) => cellule(c.nom)), ...table.lignes.map((l) => table.colonnes.map((c) => cellule(l[c.cle])))].map((l) => l.join(";")).join("\r\n");
  }
  const json = (table) => JSON.stringify({ titre: table.titre, source: SOURCE, lignes: table.lignes.map((l) => Object.fromEntries(table.colonnes.map((c) => [c.nom, l[c.cle] ?? null]))) }, null, 2);
  const SOURCE = "Sephora Products and Skincare Reviews, Nady Inky, Kaggle, CC BY 4.0";

  /* ---------- Excel : un .xlsx est un zip de fichiers XML ---------- */
  const CRC = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
  function zip(fichiers) {
    const enc = new TextEncoder(), morceaux = [], index = []; let position = 0;
    const entier = (...v) => { const b = new Uint8Array(v.reduce((s, [, n]) => s + n, 0)), dv = new DataView(b.buffer); let p = 0; for (const [x, n] of v) { n === 2 ? dv.setUint16(p, x, true) : dv.setUint32(p, x, true); p += n; } return b; };
    for (const [nom, texte] of fichiers) {
      const n = enc.encode(nom), donnees = enc.encode(texte); let crc = 0xffffffff;
      for (const o of donnees) crc = CRC[(crc ^ o) & 255] ^ (crc >>> 8);
      crc = (crc ^ 0xffffffff) >>> 0;
      const commun = [[20, 2], [0x800, 2], [0, 2], [0, 2], [0x21, 2], [crc, 4], [donnees.length, 4], [donnees.length, 4], [n.length, 2], [0, 2]];
      const tete = entier([0x04034b50, 4], ...commun);
      index.push(entier([0x02014b50, 4], [20, 2], ...commun, [0, 2], [0, 2], [0, 2], [0, 4], [position, 4]), n);
      morceaux.push(tete, n, donnees); position += tete.length + n.length + donnees.length;
    }
    const taille = index.reduce((s, x) => s + x.length, 0);
    return new Blob([...morceaux, ...index, entier([0x06054b50, 4], [0, 2], [0, 2], [fichiers.length, 2], [fichiers.length, 2], [taille, 4], [position, 4], [0, 2])], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
  }
  const xml = (t) => String(t).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const lettre = (i) => i < 26 ? String.fromCharCode(65 + i) : lettre(Math.floor(i / 26) - 1) + lettre(i % 26);
  const STYLES = { texte: 0, nombre: 2, dec: 3, pct: 4, prix: 5 };
  function excel(tables) {
    const noms = tables.map((t, i) => (t.titre.replace(/[\\/?*[\]:]/g, " ").slice(0, 28) || "Feuille " + (i + 1)));
    const feuille = (t) => {
      const larg = t.colonnes.map((c) => Math.min(60, Math.max(c.nom.length + 4, ...t.lignes.slice(0, 200).map((l) => String(l[c.cle] ?? "").length > 40 ? 44 : c.format && c.format !== "texte" ? 12 : String(l[c.cle] ?? "").length + 2))));
      const cel = (v, r, c, s) => v == null || (typeof v === "number" && !isFinite(v)) ? "" : typeof v === "number" ? `<c r="${lettre(c)}${r}" s="${s}"><v>${v}</v></c>` : `<c r="${lettre(c)}${r}" s="${s}" t="inlineStr"><is><t xml:space="preserve">${xml(v)}</t></is></c>`;
      const fin = `${lettre(t.colonnes.length - 1)}${t.lignes.length + 1}`;
      return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${larg.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join("")}</cols><sheetData><row r="1">${t.colonnes.map((c, i) => cel(c.nom, 1, i, 1)).join("")}</row>${t.lignes.map((l, r) => `<row r="${r + 2}">${t.colonnes.map((c, i) => cel(l[c.cle], r + 2, i, STYLES[c.format] || 0)).join("")}</row>`).join("")}</sheetData>${t.lignes.length ? `<autoFilter ref="A1:${fin}"/>` : ""}</worksheet>`;
    };
    const rel = "http://schemas.openxmlformats.org/officeDocument/2006/relationships", ns = "http://schemas.openxmlformats.org/spreadsheetml/2006/main", tete = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
    return zip([
      ["[Content_Types].xml", `${tete}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${tables.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join("")}</Types>`],
      ["_rels/.rels", `${tete}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${rel}/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
      ["xl/workbook.xml", `${tete}<workbook xmlns="${ns}" xmlns:r="${rel}"><sheets>${noms.map((n, i) => `<sheet name="${xml(n)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join("")}</sheets></workbook>`],
      ["xl/_rels/workbook.xml.rels", `${tete}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${tables.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${rel}/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join("")}<Relationship Id="rId${tables.length + 1}" Type="${rel}/styles" Target="styles.xml"/></Relationships>`],
      ["xl/styles.xml", `${tete}<styleSheet xmlns="${ns}"><numFmts count="1"><numFmt numFmtId="164" formatCode="#,##0.00\\ &quot;$&quot;"/></numFmts><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF9E1238"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="6"><xf/><xf fontId="1" fillId="2" applyFont="1" applyFill="1"/><xf numFmtId="3" applyNumberFormat="1"/><xf numFmtId="4" applyNumberFormat="1"/><xf numFmtId="10" applyNumberFormat="1"/><xf numFmtId="164" applyNumberFormat="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`],
      ...tables.map((t, i) => [`xl/worksheets/sheet${i + 1}.xml`, feuille(t)]),
    ]);
  }

  /* ---------- PDF ---------- */
  const propre = (t) => String(t ?? "").replace(/[\u202f\u00a0]/g, " ").replace(/−/g, "-").replace(/œ/g, "oe").replace(/[^\u0000-\u00ff–’€•]/g, "");
  const affiche = (v, f) => v == null ? "–" : f === "pct" ? pct(v) : f === "prix" ? dec(v, v % 1 ? 2 : 0) + " $" : f === "dec" ? dec(v) : f === "nombre" ? nombre(v) : typeof v === "number" ? nombre(v) : v;
  const ROUGE = [158, 18, 56], ENCRE = [42, 7, 19], GRIS = [110, 82, 90];
  function nouveauPdf(titre, sousTitre, paysage) {
    const doc = new window.jspdf.jsPDF({ unit: "mm", format: "a4", orientation: paysage ? "landscape" : "portrait" });
    doc.setProperties({ title: propre(titre), creator: "LaunchIQ" });
    const L = doc.internal.pageSize.getWidth(), H = doc.internal.pageSize.getHeight(), o = { doc, L, H, y: 50 };
    doc.setFillColor(...ROUGE); doc.rect(0, 0, L, 38, "F"); doc.setTextColor(255); doc.setFont("helvetica", "bold");
    doc.setFontSize(11); doc.text("LaunchIQ", 16, 13); doc.setFontSize(20); doc.text(doc.splitTextToSize(propre(titre), L - 32)[0], 16, 25);
    doc.setFont("helvetica", "normal"); doc.setFontSize(10); doc.text(propre(sousTitre), 16, 32);
    o.place = (h) => { if (o.y + h > H - 18) { doc.addPage(); o.y = 20; } };
    o.titre = (t) => { if (o.y > 50) o.y += 3; o.place(18); doc.setFont("helvetica", "bold"); doc.setFontSize(14); doc.setTextColor(...ROUGE); doc.text(propre(t), 16, o.y); o.y += 7; };
    o.texte = (t, taille = 10.5, couleur = ENCRE) => { doc.setFont("helvetica", "normal"); doc.setFontSize(taille); doc.setTextColor(...couleur); for (const l of doc.splitTextToSize(propre(t).replace(/ (?=[:$%!?])/g, "\u00a0"), L - 32)) { o.place(6); doc.setFont("helvetica", "normal"); doc.setFontSize(taille); doc.setTextColor(...couleur); doc.text(l, 16, o.y); o.y += taille * 0.5; } o.y += 2; };
    o.puces = (t) => t.forEach((x) => o.texte("• " + x));
    o.chiffres = (l) => { o.place(24); const w = (L - 32) / l.length; l.forEach(([n, v], i) => { doc.setFont("helvetica", "bold"); doc.setFontSize(17); doc.setTextColor(...ENCRE); doc.text(propre(v), 16 + i * w, o.y + 6); doc.setFont("helvetica", "normal"); doc.setFontSize(9); doc.setTextColor(...GRIS); doc.text(propre(n), 16 + i * w, o.y + 12); }); o.y += 21; };
    o.barres = (lignes, max, unite = "") => { const m = max || Math.max(...lignes.map((l) => l.valeur)); lignes.forEach((l) => { o.place(8); doc.setFont("helvetica", "normal"); doc.setFontSize(9.5); doc.setTextColor(...ENCRE); doc.text(doc.splitTextToSize(propre(l.nom), 78)[0], 16, o.y + 3.6); doc.setFillColor(248, 226, 228); doc.rect(98, o.y, L - 134, 4.6, "F"); doc.setFillColor(...ROUGE); doc.rect(98, o.y, (L - 134) * Math.max(0, l.valeur / m), 4.6, "F"); doc.text(propre(dec(l.valeur, 1) + unite), L - 32, o.y + 3.6); o.y += 7; }); o.y += 4; };
    o.table = (t, max) => { o.place(26); doc.autoTable({ startY: o.y, margin: { left: 16, right: 16, bottom: 18 }, head: [t.colonnes.map((c) => propre(c.nom))], body: t.lignes.slice(0, max || 400).map((l) => t.colonnes.map((c) => propre(affiche(l[c.cle], c.format)))), styles: { fontSize: paysage ? 8.5 : 8, cellPadding: 1.8, textColor: ENCRE, lineColor: [238, 215, 219], lineWidth: { bottom: 0.1 } }, headStyles: { fillColor: ROUGE, textColor: 255 }, columnStyles: Object.fromEntries(t.colonnes.map((c, i) => [i, { halign: c.format && c.format !== "texte" ? "right" : "left" }])), didParseCell: (h) => { if (h.section === "head" && t.colonnes[h.column.index].format) h.cell.styles.halign = "right"; }, theme: "plain" }); o.y = doc.lastAutoTable.finalY + 9; if (max && t.lignes.length > max) o.texte(`${t.lignes.length - max} autres lignes sont dans l'export Excel.`, 9, GRIS); };
    o.fin = () => { const n = doc.getNumberOfPages(); for (let i = 1; i <= n; i++) { doc.setPage(i); doc.setFont("helvetica", "normal"); doc.setFontSize(8); doc.setTextColor(...GRIS); doc.text(propre("Source : " + SOURCE), 16, H - 9); doc.text(`${i} / ${n}`, L - 16, H - 9, { align: "right" }); } return doc.output("blob"); };
    return o;
  }
  const dateLongue = () => new Date().toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });
  function pdfTable(table) { const o = nouveauPdf(table.titre, `Export du ${dateLongue()}`, table.colonnes.length > 6); o.table(table, 400); return o.fin(); }

  function pdfRecommandation(o, r, M, rang) {
    const c = r.concept; o.titre(`${rang ? rang + ". " : ""}${r.nom}`);
    o.chiffres([["Score sur 100", dec(r.score, 0)], ["Avis", nombre(r.n)], ["Produits", String(r.nbProduits)], ["Prix conseillé", c.prix + " $"], ["Confiance", r.confiance]]);
    r.points.forEach((p) => o.texte(`• ${p.critere} : ${p.texte}`));
    if (c.actifs.length) o.texte(`Actifs ${c.actifsProuves ? "liés à de meilleures notes" : "fréquents dans les produits bien notés"} : ${c.actifs.map((a) => a.nom).join(", ")}.`);
    c.eviter.forEach((p) => o.texte(`À éviter : ${p.nom.toLowerCase()} (${pct(p.part)} des avis). ${p.conseil}`));
    if (c.leader) o.texte(`Concurrent le plus commenté : ${c.leader.nom}, ${M.d.marques[c.leader.marque]}, ${dec(c.leader.prix, 0)} $.`);
    if (r.reserve) o.texte("Réserve : " + r.reserve, 10, ROUGE); o.y += 3;
  }
  function pdfRapport(M, profil) {
    const k = M.kpi(), o = nouveauPdf("Rapport de marché : soins de la peau", `Créé le ${dateLongue()}`), recos = M.recommander(profil, 3);
    o.titre("L'essentiel"); o.chiffres([["Avis analysés", nombre(k.n)], ["Produits", nombre(k.nbProduits)], ["Note moyenne", dec(k.note)], ["Recommandent", pct(k.reco, 0)], ["Sur 12 mois", (k.croissance >= 0 ? "+" : "-") + pct(Math.abs(k.croissance))]]);
    const p = M.plaintes(); if (recos[0]) o.texte(`Première piste : ${recos[0].nom}, avec ${dec(recos[0].score, 0)} sur 100. Premier reproche des clientes : ${p[0].nom.toLowerCase()} (${pct(p[0].part)} des avis).`);
    o.titre("Produits à étudier"); recos.forEach((r, i) => pdfRecommandation(o, r, M, i + 1));
    o.titre("Les 10 meilleurs segments"); o.barres(M.segments({}, M.POIDS[profil.strategie].p).filter((s) => M.d.soin[s.cat]).slice(0, 10).map((s) => ({ nom: M.nomSegment(s), valeur: s.score })), 100);
    o.titre("Ce que les clientes reprochent"); o.barres(p.map((x) => ({ nom: x.nom, valeur: x.part * 100 })), null, " %");
    o.titre("Marques les plus commentées"); o.table({ colonnes: [{ nom: "Marque", cle: "nom" }, { nom: "Avis", cle: "n", format: "nombre" }, { nom: "Part", cle: "part", format: "pct" }, { nom: "Produits", cle: "nbProduits", format: "nombre" }, { nom: "Note", cle: "note", format: "dec" }, { nom: "Prix médian", cle: "prix", format: "prix" }], lignes: M.marques().slice(0, 12) });
    o.titre("Méthode et limites"); o.puces(["Un segment réunit une catégorie, un type de peau et une tranche de prix.", "Le score combine la demande, l'insatisfaction, la faible concurrence et la dynamique.", "Un avis montre un intérêt, pas une vente. Les données viennent d'un seul vendeur, surtout américain, jusqu'en mars 2023.", "Un actif lié à une bonne note n'en est pas forcément la cause.", "Les reproches sont reconnus par mots-clés dans les avis de 1 à 3 étoiles."]);
    return o.fin();
  }
  function pdfConcept(M, s, titre, note) {
    const o = nouveauPdf(titre || "Fiche de lancement", `Créée le ${dateLongue()}`);
    o.titre("L'idée"); o.texte(`${s.nom}. Prix de vente : ${dec(s.prix, s.prix % 1 ? 2 : 0)} $.${(s.actifs || []).length ? " Actifs : " + s.actifs.map((i) => M.d.actifs[i]).join(", ") + "." : ""}`); if (note) o.texte("Note : " + note);
    o.chiffres([["Avis de l'outil", s.verdict], ["Score sur 100", s.score == null ? "–" : dec(s.score, 0)], ["Note du " + s.noteBase, dec(s.noteAttendue)], ["Confiance", s.confiance]]);
    o.titre("Score selon le prix"); o.barres(s.parPrix.filter((x) => x.score != null).map((x) => ({ nom: x.nom, valeur: x.score })), 100);
    o.titre("Défauts à éviter"); s.plaintes.slice(0, 4).forEach((p) => o.texte(`• ${p.nom} (${pct(p.part)} des avis). ${p.conseil}`));
    o.titre("Produits proches"); o.table({ colonnes: [{ nom: "Produit", cle: "nom" }, { nom: "Marque", cle: "m" }, { nom: "Prix", cle: "prix", format: "prix" }, { nom: "Avis", cle: "n", format: "nombre" }, { nom: "Note", cle: "note", format: "dec" }], lignes: s.similaires.map((p) => ({ ...p, m: M.d.marques[p.marque] })) });
    o.texte("Cette fiche aide à choisir une piste. Elle ne remplace ni une étude de marché, ni des tests de formule.", 9, GRIS); return o.fin();
  }
  function pdfConversation(messages) {
    const o = nouveauPdf("Conversation avec l'assistant", `Export du ${dateLongue()}`);
    for (const m of messages) {
      if (m.role === "moi") { o.place(14); o.titre(m.texte); continue; }
      for (const b of m.blocs) {
        if (b.type === "texte" || b.type === "note") o.texte(b.texte); else if (b.type === "liste") o.puces(b.points);
        else if (b.type === "barres") o.barres(b.lignes, b.max, b.unite || ""); else if (b.type === "ecarts") b.lignes.forEach((l) => o.texte(`• ${l.nom} : ${l.ecart >= 0 ? "+" : "-"}${dec(Math.abs(l.ecart))}${b.unite || ""}`));
        else if (b.type === "recommandations") b.liste.forEach((r) => o.texte(`• ${r.nom} : ${dec(r.score, 0)} sur 100, prix conseillé ${r.concept.prix} $`));
        else if (b.type === "produits") b.liste.forEach((p) => o.texte(`• ${p.nom} : ${dec(p.prix, 0)} $, ${dec(p.note)} sur 5`));
        else if (b.type === "chiffres") o.chiffres(b.liste); else if (b.type === "comparaison") b.colonnes.forEach((c) => o.texte(`• ${c.nom} : ${nombre(c.n)} avis, ${dec(c.note)} sur 5, prix médian ${dec(c.prix, 0)} $`));
      }
    }
    return o.fin();
  }
  window.LaunchExports = { enregistrer, csv, json, excel, pdfTable, pdfRapport, pdfConcept, pdfConversation, jour, affiche, SOURCE };
})();
