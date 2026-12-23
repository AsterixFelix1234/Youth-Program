/**
 * Youth Program, Diving Ducks: Trainingsdaten in Google Sheets
 *
 * Holt die Daten mit deinem eigenen Google-Konto aus der Datenbank und schreibt sie in diese Tabelle.
 * Das Skript liest nur. In der Datenbank wird nichts geändert und nichts gelöscht.
 *
 * Einmal die Funktion "einrichten" ausführen. Danach aktualisiert sich die Tabelle alle zwei Stunden.
 * Im Blatt "Spieler ansehen" wählst du oben Spieler und Übung aus. Die Auswahl bleibt beim Aktualisieren erhalten.
 * Die Blätter Gewichte, Fortschritt, Erledigt und Pläne werden jedes Mal neu geschrieben.
 * Eigene Notizen und Diagramme deshalb bitte in ein eigenes Blatt.
 */
const PROJEKT = 'youth-program-ea907';
const FELDER = { stretching: 'Stretching', gym: 'Gym', baseball: 'Baseballtraining' };
const EIGENE = ', eigene';
const ANSICHT = 'Spieler ansehen';
const TAGE = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];
const WOCHE = { stretching: [1, 2, 4, 5, 6], gym: [1, 3, 5], baseball: [2, 4, 6] };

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
  const daten = zeilen(laden('plan'), laden('training'), laden('monate'), laden('eigen'));

  schreiben('Gewichte', ['Datum', 'Spieler', 'Plan', 'Übung', 'Satz', 'Gewicht (kg)', 'Wiederholungen', 'Sekunden'],
    daten.gewichte, { 1: 'dd.mm.yyyy', 5: '0', 6: '0.0', 7: '0', 8: '0' });
  schreiben('Fortschritt', ['Spieler', 'Plan', 'Übung', 'Erstes Mal', 'Höchstes Gewicht damals (kg)', 'Letztes Mal', 'Höchstes Gewicht zuletzt (kg)', 'Veränderung (kg)'],
    daten.fortschritt, { 4: 'dd.mm.yyyy', 5: '0.0', 6: 'dd.mm.yyyy', 7: '0.0', 8: '+0.0;-0.0;0' });
  schreiben('Erledigt', ['Datum', 'Spieler', 'Feld', 'Plan', 'Übung'],
    daten.erledigt, { 1: 'dd.mm.yyyy' });
  schreiben('Pläne', ['Spieler', 'Feld', 'Plan', 'Abschnitt', 'Übung', 'Sätze und Wiederholungen', 'Erklärung', 'Tage'],
    daten.plaene, {});
  ansicht();

  SpreadsheetApp.getActiveSpreadsheet().toast('Alle Daten sind aktuell.', 'Diving Ducks');
}

/** Läuft automatisch, sobald in der Tabelle etwas geändert wird */
function onEdit(e) {
  if (e.range.getSheet().getName() !== ANSICHT) return;
  if (['B3', 'B4'].indexOf(e.range.getA1Notation()) >= 0) ansicht();
}

/** Blatt "Spieler ansehen": Auswahl, Diagramm, Fortschritt je Übung und Verlauf der gewählten Übung */
function ansicht() {
  const datei = SpreadsheetApp.getActiveSpreadsheet();
  const lesen = name => {
    const b = datei.getSheetByName(name);
    return b && b.getLastRow() > 1 ? b.getRange(2, 1, b.getLastRow() - 1, 8).getValues() : [];
  };
  const einmalig = l => l.filter((x, i) => x !== '' && l.indexOf(x) === i);
  const plaene = lesen('Pläne'), alle = lesen('Gewichte'), erledigt = lesen('Erledigt');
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
  const liste = l => SpreadsheetApp.newDataValidation().requireValueInList(l, true).setAllowInvalid(false).build();

  // Auswahl übernehmen, sonst den ersten Spieler mit Gewichten nehmen
  let wer = String(blatt.getRange('B3').getValue());
  if (spieler.indexOf(wer) < 0) wer = spieler.filter(n => alle.some(z => z[1] === n))[0] || spieler[0];
  blatt.getRange('B3').setDataValidation(liste(spieler)).setValue(text(wer));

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
  if (namen.length) feld.setDataValidation(liste(namen));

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

function diagramm(blatt, bereich, titel) {
  const da = blatt.getCharts()[0];
  const bau = (da ? da.modify().clearRanges() : blatt.newChart())
    .asLineChart().addRange(bereich).setNumHeaders(1).setPosition(7, 1, 0, 0)
    .setOption('title', titel).setOption('width', 860).setOption('height', 320)
    .setOption('pointSize', 7).setOption('colors', ['#be1622']).setOption('legend', { position: 'none' });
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
        gewichte.push([datum(e.tag), wer(e.spieler), text(planName), text(u.name), i + 1, kg, sek ? '' : w, sek ? w : '']);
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
        (u.tage || WOCHE[art]).map(t => TAGE[t - 1]).join(', ')]))));
  plan.forEach(p => (eigenes[p.id] || []).forEach(q =>
    (q.uebungen || []).filter(u => !u.bis || u.bis >= heute).forEach(u =>
      plaene.push([wer(p.id), (FELDER[q.art] || '') + EIGENE, text(q.name), '', text(u.name), text(u.menge), text(u.info),
        (q.tage || []).map(t => TAGE[t - 1]).join(', ')]))));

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
