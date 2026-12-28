/**
 * Youth Program, Diving Ducks: Trainingsdaten in Google Sheets
 *
 * Holt die Daten mit deinem eigenen Google-Konto aus der Datenbank und schreibt sie in diese Tabelle.
 * Das Skript liest nur. In der Datenbank wird nichts geändert und nichts gelöscht.
 *
 * Einmal die Funktion "einrichten" ausführen. Danach aktualisiert sich die Tabelle alle zwei Stunden.
 * Im Blatt "Spieler ansehen" wählst du oben Spieler und Übung aus. Die Auswahl bleibt beim Aktualisieren erhalten.
 * Im Blatt "Spieler vergleichen" stellst du bis zu vier Spieler nebeneinander, mit Zeitraum und Übung.
 * Die Blätter Gewichte, Fortschritt, Erledigt und Pläne werden jedes Mal neu geschrieben.
 * Eigene Notizen und Diagramme deshalb bitte in ein eigenes Blatt.
 */
const PROJEKT = 'youth-program-ea907';
const FELDER = { stretching: 'Stretching', gym: 'Gym', baseball: 'Baseballtraining' };
const EIGENE = ', eigene';
const ANSICHT = 'Spieler ansehen';
const VERGLEICH = 'Spieler vergleichen';
const ZEITRAEUME = ['Diese Woche', 'Dieser Monat', 'Letzte 30 Tage', 'Letzte 90 Tage', 'Gesamt'];
// Wie auf der Website: Darüber ist es ein Tippfehler und zählt im Vergleich nicht.
const MAX_KG = 500, MAX_WDH = 100;

function onOpen() {
  SpreadsheetApp.getUi().createMenu('Diving Ducks')
    .addItem('Jetzt aktualisieren', 'aktualisieren')
    .addToUi();
}

function einrichten() {
  aktualisieren();
  ScriptApp.getProjectTriggers()
    .filter(t => t.getHandlerFunction() === 'aktualisieren')
    .forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('aktualisieren').timeBased().everyHours(2).create();
}

function aktualisieren() {
  // Erst alles laden, dann schreiben: Bei einem Fehler bleibt der alte Stand in der Tabelle stehen.
  // Vorlagen für Trainingspläne sind keine Spieler.
  const daten = zeilen(laden('plan').filter(p => !/^vorlage-/.test(p.id) && p.reihe !== 9998), laden('training'), laden('monate'), laden('eigen'));

  schreiben('Gewichte', ['Datum', 'Spieler', 'Plan', 'Übung', 'Satz', 'Gewicht (kg)', 'Wiederholungen', 'Sekunden', 'Abgehakt'],
    daten.gewichte, { 1: 'dd.mm.yyyy', 5: '0', 6: '0.0', 7: '0', 8: '0' });
  schreiben('Fortschritt', ['Spieler', 'Plan', 'Übung', 'Erstes Mal', 'Höchstes Gewicht damals (kg)', 'Letztes Mal', 'Höchstes Gewicht zuletzt (kg)', 'Veränderung (kg)'],
    daten.fortschritt, { 4: 'dd.mm.yyyy', 5: '0.0', 6: 'dd.mm.yyyy', 7: '0.0', 8: '+0.0;-0.0;0' });
  schreiben('Erledigt', ['Datum', 'Spieler', 'Feld', 'Plan', 'Übung'],
    daten.erledigt, { 1: 'dd.mm.yyyy' });
  schreiben('Pläne', ['Spieler', 'Feld', 'Plan', 'Abschnitt', 'Übung', 'Sätze und Wiederholungen', 'Erklärung', 'Tage'],
    daten.plaene, {});
  ansicht();
  vergleich();

  SpreadsheetApp.getActiveSpreadsheet().toast('Alle Daten sind aktuell.', 'Diving Ducks');
}

/** Läuft automatisch, sobald in der Tabelle etwas geändert wird */
function onEdit(e) {
  const name = e.range.getSheet().getName(), feld = e.range.getA1Notation();
  if (name === ANSICHT && ['B3', 'B4'].indexOf(feld) >= 0) ansicht();
  if (name === VERGLEICH && ['B3', 'C3', 'D3', 'E3', 'B4', 'B5'].indexOf(feld) >= 0) vergleich();
}

function lesen(name, spalten) {
  const b = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(name);
  return b && b.getLastRow() > 1 ? b.getRange(2, 1, b.getLastRow() - 1, spalten).getValues() : [];
}

function einmalig(l) {
  return l.filter((x, i) => x !== '' && l.indexOf(x) === i);
}

function auswahl(l) {
  return SpreadsheetApp.newDataValidation().requireValueInList(l, true).setAllowInvalid(false).build();
}

/** Blatt "Spieler ansehen": Auswahl, Diagramm, Fortschritt je Übung und Verlauf der gewählten Übung */
function ansicht() {
  const datei = SpreadsheetApp.getActiveSpreadsheet();
  const plaene = lesen('Pläne', 8), alle = lesen('Gewichte', 8), erledigt = lesen('Erledigt', 5);
  const spieler = einmalig(plaene.map(z => String(z[0])));
  if (!spieler.length) return;

  let blatt = datei.getSheetByName(ANSICHT);
  if (!blatt) {
    blatt = datei.insertSheet(ANSICHT, 0);
    [190, 260, 100, 100, 100, 110, 30, 100, 110, 420].forEach((b, i) => blatt.setColumnWidth(i + 1, b));
    blatt.getRange('A1').setValue('Spieler ansehen').setFontSize(18).setFontWeight('bold');
    blatt.getRange('A3:A4').setValues([['Spieler'], ['Übung']]).setFontWeight('bold');
    blatt.getRange('B3:B4').setBackground('#fde8e9').setFontWeight('bold').setNumberFormat('@');
  }

  // Auswahl übernehmen, sonst den ersten Spieler mit Gewichten nehmen
  let wer = String(blatt.getRange('B3').getValue());
  if (spieler.indexOf(wer) < 0) wer = spieler.filter(n => alle.some(z => z[1] === n))[0] || spieler[0];
  blatt.getRange('B3').setDataValidation(auswahl(spieler)).setValue(text(wer));

  // Übungen des Spielers. Ohne Gewicht zählen Wiederholungen oder Sekunden.
  const uebungen = {};
  alle.filter(z => z[1] === wer).forEach(z => {
    const k = z[2] ? z[2] + ': ' + z[3] : z[3];
    (uebungen[k] = uebungen[k] || { plan: z[2], name: z[3], saetze: [] }).saetze.push(z);
  });
  const namen = Object.keys(uebungen);
  namen.forEach(k => {
    const u = uebungen[k], art = [5, 6, 7].filter(i => u.saetze.some(z => typeof z[i] === 'number'))[0], tage = {};
    u.einheit = { 5: 'kg', 6: 'Wdh.', 7: 'Sek.' }[art];
    u.saetze.forEach(z => {
      const t = tagText(z[0]), d = tage[t] = tage[t] || { datum: z[0], max: '', saetze: [] };
      if (typeof z[art] === 'number') d.max = d.max === '' ? z[art] : Math.max(d.max, z[art]);
      d.saetze.push(satzText(z));
    });
    u.tage = Object.keys(tage).sort().map(t => tage[t]);
    u.werte = u.tage.filter(d => d.max !== '');
  });

  const feld = blatt.getRange('B4');
  let was = String(feld.getValue());
  if (namen.indexOf(was) < 0) was = namen[0] || '';
  feld.clearDataValidations().setValue(text(was));
  if (namen.length) feld.setDataValidation(auswahl(namen));

  // Alles unter der Auswahl neu schreiben
  const start = 24, u = uebungen[was];
  const verlauf = u ? u.tage.slice().reverse() : [];
  const zeilen = Math.max(namen.length, verlauf.length, 1);
  if (blatt.getMaxRows() < start + zeilen) blatt.insertRowsAfter(blatt.getMaxRows(), start + zeilen - blatt.getMaxRows());
  blatt.getRange(5, 1, blatt.getMaxRows() - 4, 10).clearContent().setBackground(null).setFontColor(null).setFontWeight('normal');

  const seit = n => { const d = new Date(); return tagText(new Date(d.getFullYear(), d.getMonth(), d.getDate() - n + 1, 12)); };
  const istEigen = z => String(z[2]).slice(-EIGENE.length) === EIGENE;
  const zahl = (n, eigene) => erledigt.filter(z => z[1] === wer && istEigen(z) === !!eigene && tagText(z[0]) >= seit(n)).length;
  const dazu = zahl(30, true);
  blatt.getRange('A5:B5').setNumberFormat('@').setValues([['Erledigte Übungen', zahl(7) + ' in 7 Tagen, ' + zahl(30) + ' in 30 Tagen' + (dazu ? ', dazu ' + dazu + ' eigene' : '')]]);
  blatt.getRange('A6').setValue(namen.length ? '' : wer + ' hat noch keine Gewichte eingetragen.');

  const kopf = (s, t) => blatt.getRange(start - 1, s, 1, t.length).setValues([t]).setFontWeight('bold').setBackground('#be1622').setFontColor('#ffffff');
  kopf(1, ['Plan', 'Übung', 'Am Anfang', 'Zuletzt', 'Einheit', 'Veränderung']);
  if (namen.length) {
    const l = namen.map(k => uebungen[k]);
    blatt.getRange(start, 1, l.length, 2).setNumberFormat('@');
    blatt.getRange(start, 3, l.length, 2).setNumberFormat('0.0');
    blatt.getRange(start, 6, l.length, 1).setNumberFormat('+0.0;-0.0;0');
    blatt.getRange(start, 1, l.length, 6).setValues(l.map(x => {
      const a = x.werte[0].max, z = x.werte[x.werte.length - 1].max;
      return [text(x.plan), text(x.name), a, z, x.einheit, Math.round((z - a) * 100) / 100];
    }));
    l.forEach((x, i) => {
      const df = x.werte[x.werte.length - 1].max - x.werte[0].max;
      if (df) blatt.getRange(start + i, 6).setFontColor(df > 0 ? '#1e7b34' : '#be1622').setFontWeight('bold');
    });
  }
  kopf(8, ['Datum', u ? 'Bestwert (' + u.einheit + ')' : 'Bestwert', 'Alle Sätze']);
  if (verlauf.length) {
    blatt.getRange(start, 8, verlauf.length, 1).setNumberFormat('dd.mm.yyyy');
    blatt.getRange(start, 9, verlauf.length, 1).setNumberFormat('0.0');
    blatt.getRange(start, 10, verlauf.length, 1).setNumberFormat('@');
    blatt.getRange(start, 8, verlauf.length, 3).setValues(verlauf.map(d => [d.datum, d.max, d.saetze.join('  ·  ')]));
  }
  diagramm(blatt, blatt.getRange(start - 1, 8, Math.max(verlauf.length, 1) + 1, 2), was ? wer + ', ' + was : 'Noch keine Gewichte');
}

/**
 * Blatt "Spieler vergleichen": bis zu vier Spieler nebeneinander.
 * Übungen werden über ihren Namen verglichen, auch wenn sie in verschiedenen Plänen stehen.
 */
function vergleich() {
  const datei = SpreadsheetApp.getActiveSpreadsheet();
  const spieler = einmalig(lesen('Pläne', 1).map(z => String(z[0])));
  if (!spieler.length) return;
  const alle = lesen('Gewichte', 9), erledigt = lesen('Erledigt', 5);

  let blatt = datei.getSheetByName(VERGLEICH);
  if (!blatt) {
    blatt = datei.insertSheet(VERGLEICH, 1);
    [250, 130, 130, 130, 130, 30, 100, 110, 110, 110, 110].forEach((b, i) => blatt.setColumnWidth(i + 1, b));
    blatt.getRange('A1').setValue('Spieler vergleichen').setFontSize(18).setFontWeight('bold');
    blatt.getRange('A3:A5').setValues([['Spieler (bis zu vier)'], ['Zeitraum'], ['Übung im Diagramm']]).setFontWeight('bold');
    blatt.getRange('B3:E3').setBackground('#fde8e9').setFontWeight('bold').setNumberFormat('@');
    blatt.getRange('B4:B5').setBackground('#fde8e9').setFontWeight('bold').setNumberFormat('@');
  }

  // Auswahl übernehmen. Leere Felder bleiben leer, doppelte Namen zählen einmal.
  let wahl = blatt.getRange('B3:E3').getValues()[0].map(String).map((n, i, l) => spieler.indexOf(n) >= 0 && l.indexOf(n) === i ? n : '');
  if (!wahl.some(n => n)) {
    const mit = spieler.filter(n => alle.some(z => z[1] === n));
    wahl = mit.concat(spieler.filter(n => mit.indexOf(n) < 0)).slice(0, 2);
    while (wahl.length < 4) wahl.push('');
  }
  wahl.forEach((n, i) => {
    const feld = blatt.getRange(3, 2 + i);
    feld.setDataValidation(auswahl(spieler));
    if (n) feld.setValue(text(n)); else feld.clearContent();
  });
  const wer = wahl.filter(n => n);

  let zeitraum = String(blatt.getRange('B4').getValue());
  if (ZEITRAEUME.indexOf(zeitraum) < 0) zeitraum = 'Letzte 30 Tage';
  blatt.getRange('B4').setDataValidation(auswahl(ZEITRAEUME)).setValue(zeitraum);
  const ab = zeitraumAb(zeitraum);

  const saetze = alle.map(z => ({ wer: z[1], tag: tagText(z[0]), datum: z[0], plan: z[2], name: String(z[3]), kg: z[5], wdh: z[6], ok: z[8] === 'ja' }))
    .filter(x => x.tag >= ab && wer.indexOf(x.wer) >= 0 && !(x.kg > MAX_KG));
  const haken = erledigt.map(z => ({ wer: z[1], tag: tagText(z[0]), feld: String(z[2]) }))
    .filter(x => x.tag >= ab && wer.indexOf(x.wer) >= 0);

  // Bestwert je Übung und Spieler. Gleicher Name in anderer Schreibweise ist dieselbe Übung.
  const uebungen = {};
  saetze.filter(x => typeof x.kg === 'number' && x.kg > 0).forEach(x => {
    const k = x.name.trim().toLowerCase(), u = uebungen[k] = uebungen[k] || { name: x.name, max: {}, tage: {} };
    u.max[x.wer] = Math.max(u.max[x.wer] || 0, x.kg);
    const d = u.tage[x.tag] = u.tage[x.tag] || { datum: x.datum, max: {} };
    d.max[x.wer] = Math.max(d.max[x.wer] || 0, x.kg);
  });
  // Übungen, die mehrere der gewählten Spieler machen, stehen oben
  const anzahl = u => Object.keys(u.max).length;
  const liste = Object.keys(uebungen).map(k => uebungen[k]).sort((a, b) => anzahl(b) - anzahl(a) || a.name.localeCompare(b.name));

  const feld = blatt.getRange('B5');
  let was = String(feld.getValue());
  if (!liste.some(u => u.name === was)) was = liste.length ? liste[0].name : '';
  feld.clearDataValidations().setValue(text(was));
  if (liste.length) feld.setDataValidation(auswahl(liste.map(u => u.name)));
  const u = liste.filter(x => x.name === was)[0];
  const tage = u ? Object.keys(u.tage).sort().map(t => u.tage[t]) : [];

  // Alles unter der Auswahl neu schreiben
  const start = 34, n = wer.length, laenge = Math.max(liste.length, tage.length, 1);
  if (blatt.getMaxRows() < start + laenge) blatt.insertRowsAfter(blatt.getMaxRows(), start + laenge - blatt.getMaxRows());
  blatt.getRange(6, 1, blatt.getMaxRows() - 5, 11).clearContent().setBackground(null).setFontColor(null).setFontWeight('normal');
  const kopf = (z, s, t) => blatt.getRange(z, s, 1, t.length).setNumberFormat('@').setValues([t.map(text)]).setFontWeight('bold').setBackground('#be1622').setFontColor('#ffffff');
  // Höchster Wert der Zeile fett, wenn es etwas zu vergleichen gibt
  const fett = (z, werte) => {
    const da = werte.filter(x => typeof x === 'number' && x > 0), max = Math.max.apply(null, da);
    if (da.length > 1) werte.forEach((x, i) => { if (x === max) blatt.getRange(z, 2 + i).setFontWeight('bold').setFontColor('#1e7b34'); });
  };

  kopf(7, 1, ['Überblick'].concat(wer));
  const zaehle = (l, name) => einmalig(l.filter(x => x.wer === name).map(x => x.tag)).length;
  const zeilen = [
    ['Bewegtes Gewicht (kg)', '#,##0', name => Math.round(saetze.filter(x => x.wer === name && x.ok && x.kg > 0 && x.wdh > 0 && x.kg <= MAX_KG && x.wdh <= MAX_WDH).reduce((a, x) => a + x.kg * x.wdh, 0))],
    ['Trainingstage', '0', name => zaehle(haken.concat(saetze), name)],
    ['Tage im Gym', '0', name => zaehle(haken.filter(x => x.feld === FELDER.gym).concat(saetze), name)],
    ['Erledigte Übungen', '0', name => haken.filter(x => x.wer === name && x.feld.slice(-EIGENE.length) !== EIGENE).length],
    ['Steigerung im Schnitt (%)', '+0.0;-0.0;0', name => steigerung(saetze.filter(x => x.wer === name))]
  ];
  zeilen.forEach((z, i) => {
    const werte = wer.map(z[2]);
    blatt.getRange(8 + i, 1).setNumberFormat('@').setValue(z[0]);
    blatt.getRange(8 + i, 2, 1, n).setNumberFormat(z[1]).setValues([werte]);
    fett(8 + i, werte);
  });
  blatt.getRange('A13').setNumberFormat('@').setValue('Steigerung: erstes gegen letztes Höchstgewicht je Übung und Plan im Zeitraum. Leer, solange es keine Übung mit zwei Trainingstagen gibt.').setFontColor('#6b6e73');

  kopf(start - 1, 1, ['Höchstes Gewicht (kg)'].concat(wer));
  if (liste.length) {
    blatt.getRange(start, 1, liste.length, 1).setNumberFormat('@');
    blatt.getRange(start, 2, liste.length, n).setNumberFormat('0.0');
    const werte = liste.map(x => wer.map(name => x.max[name] || ''));
    blatt.getRange(start, 1, liste.length, n + 1).setValues(liste.map((x, i) => [text(x.name)].concat(werte[i])));
    werte.forEach((w, i) => fett(start + i, w));
  } else {
    blatt.getRange(start, 1).setNumberFormat('@').setValue('Im Zeitraum sind noch keine Gewichte eingetragen.');
  }

  kopf(start - 1, 7, ['Datum'].concat(wer));
  if (tage.length) {
    blatt.getRange(start, 7, tage.length, 1).setNumberFormat('dd.mm.yyyy');
    blatt.getRange(start, 8, tage.length, n).setNumberFormat('0.0');
    blatt.getRange(start, 7, tage.length, n + 1).setValues(tage.map(d => [d.datum].concat(wer.map(name => d.max[name] || ''))));
  }
  diagramm(blatt, blatt.getRange(start - 1, 7, Math.max(tage.length, 1) + 1, n + 1), was ? was + ', höchstes Gewicht in kg' : 'Noch keine Gewichte', 15,
    ['#be1622', '#1a1b1d', '#8a8d91', '#e8858c'], 'top');
}

/** Erster Tag des Zeitraums als Text. Woche und Monat wie im Scoreboard der Website. */
function zeitraumAb(name) {
  const d = new Date(), tag = n => tagText(new Date(d.getFullYear(), d.getMonth(), n, 12));
  if (name === 'Diese Woche') return tag(d.getDate() - (d.getDay() + 6) % 7);
  if (name === 'Dieser Monat') return tag(1);
  if (name === 'Letzte 30 Tage') return tag(d.getDate() - 29);
  if (name === 'Letzte 90 Tage') return tag(d.getDate() - 89);
  return '';
}

/** Durchschnittliche Veränderung in Prozent, leer ohne Übung mit mindestens zwei Trainingstagen */
function steigerung(saetze) {
  const g = {};
  saetze.filter(x => typeof x.kg === 'number' && x.kg > 0).forEach(x => {
    const k = JSON.stringify([x.plan, x.name]), t = g[k] = g[k] || {};
    t[x.tag] = Math.max(t[x.tag] || 0, x.kg);
  });
  const l = Object.keys(g).map(k => g[k]).filter(t => Object.keys(t).length > 1).map(t => {
    const tage = Object.keys(t).sort();
    return (t[tage[tage.length - 1]] / t[tage[0]] - 1) * 100;
  });
  return l.length ? Math.round(l.reduce((a, x) => a + x, 0) / l.length * 10) / 10 : '';
}

function diagramm(blatt, bereich, titel, zeile, farben, legende) {
  const da = blatt.getCharts()[0];
  const bau = (da ? da.modify().clearRanges() : blatt.newChart())
    .asLineChart().addRange(bereich).setNumHeaders(1).setPosition(zeile || 7, 1, 0, 0)
    .setOption('title', titel).setOption('width', 860).setOption('height', 320).setOption('interpolateNulls', true)
    .setOption('pointSize', 7).setOption('colors', farben || ['#be1622']).setOption('legend', { position: legende || 'none' });
  if (da) blatt.updateChart(bau.build()); else blatt.insertChart(bau.build());
}

function tagText(d) {
  return Object.prototype.toString.call(d) === '[object Date]' ? Utilities.formatDate(d, SpreadsheetApp.getActiveSpreadsheet().getSpreadsheetTimeZone(), 'yyyy-MM-dd') : String(d);
}

/** Zeile aus dem Blatt Gewichte als kurzer Text, zum Beispiel "62,5 kg × 8" */
function satzText(z) {
  const teile = [];
  if (typeof z[5] === 'number') teile.push(String(z[5]).replace('.', ',') + ' kg');
  if (typeof z[6] === 'number') teile.push(z[6] + (teile.length ? '' : ' Wdh.'));
  if (typeof z[7] === 'number') teile.push(z[7] + ' Sek.');
  return teile.join(' × ');
}

/** Lädt alle Einträge einer Sammlung: [{id, ...Felder}] */
function laden(sammlung) {
  const liste = [];
  let seite = '';
  do {
    const url = 'https://firestore.googleapis.com/v1/projects/' + PROJEKT + '/databases/(default)/documents/' +
      sammlung + '?pageSize=300' + (seite ? '&pageToken=' + encodeURIComponent(seite) : '');
    const antwort = abrufen(url);
    (antwort.documents || []).forEach(d =>
      liste.push(Object.assign({ id: d.name.split('/').pop() }, wert({ mapValue: { fields: d.fields } }))));
    seite = antwort.nextPageToken || '';
  } while (seite);
  return liste;
}

function abrufen(url) {
  const kopf = { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() };
  let r = UrlFetchApp.fetch(url, { headers: Object.assign({ 'X-Goog-User-Project': PROJEKT }, kopf), muteHttpExceptions: true });
  if (r.getResponseCode() === 403) r = UrlFetchApp.fetch(url, { headers: kopf, muteHttpExceptions: true });
  if (r.getResponseCode() !== 200) {
    throw new Error('Die Datenbank hat nicht geantwortet (' + r.getResponseCode() + '): ' + r.getContentText().slice(0, 400));
  }
  return JSON.parse(r.getContentText());
}

/** Wandelt einen Firestore-Wert in einen normalen Wert um */
function wert(v) {
  if ('mapValue' in v) {
    const o = {}, f = v.mapValue.fields || {};
    Object.keys(f).forEach(k => { o[k] = wert(f[k]); });
    return o;
  }
  if ('arrayValue' in v) return (v.arrayValue.values || []).map(wert);
  if ('integerValue' in v) return Number(v.integerValue);
  if ('doubleValue' in v) return Number(v.doubleValue);
  if ('stringValue' in v) return v.stringValue;
  if ('booleanValue' in v) return v.booleanValue;
  return null;
}

/** Baut aus den Einträgen die Zeilen für die vier Blätter */
function zeilen(plan, training, monate, eigen) {
  const spieler = {}, eigenes = {};
  (eigen || []).forEach(e => { eigenes[e.id] = Array.isArray(e.plaene) ? e.plaene : []; });
  plan.sort((a, b) => (a.reihe || 999) - (b.reihe || 999)).forEach(p => {
    const u = {};
    (p.uebungen || []).forEach(x => { u[x.id] = x; });
    // Eigene Übungen der Spieler, im Blatt mit dem Zusatz "eigene"
    (eigenes[p.id] || []).forEach(q => (q.uebungen || []).forEach(x => {
      if (!u[x.id]) u[x.id] = { art: q.art, name: x.name, menge: x.menge, einheit: q.name, eigene: true };
    }));
    spieler[p.id] = { name: p.name || p.id, uebungen: u };
  });
  const wer = id => (spieler[id] || {}).name || id;
  const uebung = (id, u) => ((spieler[id] || {}).uebungen || {})[u] || { name: 'Gelöschte Übung' };
  const istTag = t => /^\d{4}-\d\d-\d\d$/.test(t);
  const zahl = x => typeof x === 'number' ? x : '';

  const gewichte = [], verlauf = {};
  tageVon(training).filter(e => istTag(e.tag)).forEach(e => {
    const saetze = e.wert.saetze || {};
    const reihe = Object.keys((spieler[e.spieler] || {}).uebungen || {});
    Object.keys(saetze).sort((a, b) => reihe.indexOf(a) - reihe.indexOf(b)).forEach(id => {
      const u = uebung(e.spieler, id), sek = /sek|min/i.test(u.menge || ''), planName = u.einheit || e.wert.plan || '';
      const l = Array.isArray(saetze[id]) ? saetze[id] : [];
      l.forEach((s, i) => {
        const kg = zahl((s || {}).kg), w = zahl((s || {}).wdh);
        if (kg === '' && w === '') return;
        gewichte.push([datum(e.tag), wer(e.spieler), text(planName), text(u.name), i + 1, kg, sek ? '' : w, sek ? w : '', (s || {}).ok ? 'ja' : '']);
      });
      const kgs = l.map(s => zahl((s || {}).kg)).filter(x => x !== '');
      if (!kgs.length) return;
      const k = JSON.stringify([e.spieler, planName, u.name]), max = Math.max.apply(null, kgs);
      if (!verlauf[k]) verlauf[k] = { spieler: e.spieler, plan: planName, name: u.name, start: e.tag, startKg: max };
      verlauf[k].ende = e.tag;
      verlauf[k].endeKg = max;
    });
  });

  const folge = Object.keys(spieler);
  const fortschritt = Object.keys(verlauf).map(k => verlauf[k])
    .sort((a, b) => folge.indexOf(a.spieler) - folge.indexOf(b.spieler) || a.plan.localeCompare(b.plan))
    .map(v => [wer(v.spieler), text(v.plan), text(v.name), datum(v.start), v.startKg, datum(v.ende), v.endeKg, Math.round((v.endeKg - v.startKg) * 100) / 100]);

  const erledigt = [];
  tageVon(monate).filter(e => istTag(e.tag) && Array.isArray(e.wert)).forEach(e =>
    e.wert.filter((id, i, l) => l.indexOf(id) === i).forEach(id => {
      const u = uebung(e.spieler, id);
      erledigt.push([datum(e.tag), wer(e.spieler), (FELDER[u.art] || '') + (u.eigene ? EIGENE : ''), text(u.einheit), text(u.name)]);
    }));

  const heute = Utilities.formatDate(new Date(), 'Europe/Vienna', 'yyyy-MM-dd'), plaene = [];
  plan.forEach(p => Object.keys(FELDER).forEach(art =>
    (p.uebungen || []).filter(u => u.art === art && (!u.bis || u.bis >= heute)).forEach(u =>
      plaene.push([wer(p.id), FELDER[art], text(u.einheit), text(u.gruppe), text(u.name), text(u.menge), text(u.info),
        'frei wählbar']))));
  plan.forEach(p => (eigenes[p.id] || []).forEach(q =>
    (q.uebungen || []).filter(u => !u.bis || u.bis >= heute).forEach(u =>
      plaene.push([wer(p.id), (FELDER[q.art] || '') + EIGENE, text(q.name), '', text(u.name), text(u.menge), text(u.info),
        'frei wählbar']))));

  return { gewichte, fortschritt, erledigt, plaene };
}

/** Monatseinträge in einzelne Tage zerlegen, älteste zuerst */
function tageVon(liste) {
  const l = [];
  liste.forEach(m => Object.keys(m.tage || {}).forEach(tag => l.push({ spieler: m.spieler, tag, wert: m.tage[tag] || {} })));
  return l.sort((a, b) => a.tag < b.tag ? -1 : a.tag > b.tag ? 1 : a.spieler < b.spieler ? -1 : 1);
}

function datum(t) {
  const d = t.split('-').map(Number);
  return new Date(d[0], d[1] - 1, d[2], 12);
}

/** Text darf in der Tabelle nie als Formel gelten */
function text(x) {
  const t = typeof x === 'string' ? x : '';
  return /^[=+\-@]/.test(t) ? "'" + t : t;
}

/** Schreibt ein Blatt komplett neu. formate: {Spaltennummer: Zahlenformat}, alle anderen Spalten sind Text. */
function schreiben(name, titel, werte, formate) {
  const datei = SpreadsheetApp.getActiveSpreadsheet();
  const blatt = datei.getSheetByName(name) || datei.insertSheet(name);
  const n = titel.length;
  if (blatt.getMaxRows() < werte.length + 1) blatt.insertRowsAfter(blatt.getMaxRows(), werte.length + 1 - blatt.getMaxRows());
  blatt.getRange(1, 1, blatt.getMaxRows(), n).clearContent();
  blatt.getRange(1, 1, 1, n).setValues([titel]).setFontWeight('bold').setBackground('#be1622').setFontColor('#ffffff');
  blatt.setFrozenRows(1);
  if (!werte.length) return;
  for (let s = 1; s <= n; s++) blatt.getRange(2, s, werte.length, 1).setNumberFormat(formate[s] || '@');
  blatt.getRange(2, 1, werte.length, n).setValues(werte);
}
