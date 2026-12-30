/**
 * Youth Program, Diving Ducks: Trainingsdaten in Google Sheets
 *
 * Holt die Daten mit deinem eigenen Google-Konto aus der Datenbank und schreibt sie in diese Tabelle.
 * Das Skript liest nur. In der Datenbank wird nichts geändert und nichts gelöscht.
 *
 * Einmal die Funktion "einrichten" ausführen. Danach aktualisiert sich die Tabelle alle zwei Stunden.
 * Im Blatt "Spieler ansehen" wählst du oben Spieler und Übung aus. Die Auswahl bleibt beim Aktualisieren erhalten.
 * Im Blatt "Spieler vergleichen" stellst du bis zu vier Spieler nebeneinander, mit Zeitraum und Übung.
 * Für jedes Testing gibt es ein eigenes Blatt, zum Beispiel "Testing 30.10.2026". Eingetragen wird nur auf der Website.
 * Im Blatt "Testing ansehen" siehst du die Entwicklung eines Spielers von Testing zu Testing.
 * Im Blatt "Testing vergleichen" vergleichst du bis zu vier Spieler und siehst die Rangliste zu einem Test.
 * Im Blatt "Metrics ansehen" siehst du einen Spieler und eine Art von Session: Bullpen, Flat Ground, Throw-Downs, Infield Throws, Outfield Throws oder Pulldowns.
 * Im Blatt "Metrics vergleichen" stellst du bis zu vier Spieler nebeneinander. Jeder einzelne Wurf steht im Blatt "Throwing Metrics".
 * Mental Work: "Meditation" zählt die Abende pro Spieler. "Journal Training", "Journal Spiele" und "Routinen" zeigen nur,
 * was ein Spieler mit dem Trainer geteilt hat. Private Einträge lädt das Skript nicht. Nimmt er das Teilen zurück, ist der Eintrag beim nächsten Aktualisieren weg.
 * Die Blätter Gewichte, Fortschritt, Erledigt, Pläne, Meditation, Journal, Routinen, Throwing Metrics, Alle Testings und die Blätter der einzelnen Testings werden jedes Mal neu geschrieben.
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
const T_ANSICHT = 'Testing ansehen', T_VERGLEICH = 'Testing vergleichen', T_ALLE = 'Alle Testings';
// Die festen Tests: [Feld in der Datenbank, Überschrift, Einheit, Bereich, besser]. Eigene Tests des Trainers kommen aus der Datenbank dazu.
const TESTS = [
  ['broad', 'Broad jump', 'cm', 'Power'], ['triple', 'Triple Jump', 'cm', 'Power'],
  ['mbfront', 'Medball front', 'cm', 'Power'], ['mbback', 'Medball back', 'cm', 'Power'],
  ['rechts', '5 - 10 - 5 Rechts', 'sec', 'Speed', 'weniger'], ['links', '5 - 10 - 5 Links', 'sec', 'Speed', 'weniger'],
  ['batavg', 'Bat speed avg', 'mph', 'Hitting'], ['batmax', 'Bat speed max', 'mph', 'Hitting'],
  ['exitavg', 'Exit Velo avg', 'mph', 'Speed'], ['exitmax', 'Exit Velo max', 'mph', 'Speed']
];
// Throwing Metrics Log: Kürzel in der Datenbank und Namen
const M_ANSICHT = 'Metrics ansehen', M_VERGLEICH = 'Metrics vergleichen', M_ALLE = 'Throwing Metrics';
const M_ARTEN = { pen: 'Bullpen', flat: 'Flat Ground', catch: 'Throw-Downs', inf: 'Infield Throws', of: 'Outfield Throws', pull: 'Pulldowns' };
// Würfe von Catchern, Infieldern und Outfieldern: Name der Zeit, Ziele, Lage des Balls und Bewertung
const M_ZEIT = { 'Throw-Downs': 'Pop Time', 'Infield Throws': 'Transfertime', 'Outfield Throws': 'Transfertime' };
const M_WOHIN = { 2: 'to 2nd', 3: 'to 3rd', h: 'to Home' }, M_BALL = { l: 'Ball links', v: 'Ball vorne', r: 'Ball rechts' }, M_GUETE = { p: 'Perfekt', g: 'Gut', s: 'Schlecht' };
const PITCHES = { ff: 'Fastball', si: 'Two-Seam', ct: 'Cutter', ch: 'Changeup', cu: 'Curveball', sl: 'Slider', sp: 'Splitter', kn: 'Knuckleball' };
// Mental Work: Blätter und Fragen. [Feld in der Datenbank, Überschrift, Art: n = Zahl, j = Ja oder Nein, t = Text]
const J_MEDITATION = 'Meditation', J_TRAINING = 'Journal Training', J_SPIELE = 'Journal Spiele', J_ROUTINEN = 'Routinen';
const J_WAS = { gym: 'Gym', baseball: 'Baseball', throwing: 'Throwing' };
const J_FRAGEN = [
  ['pitch', 'Pitching', [['inn', 'Innings', 'n'], ['zuf', 'zufrieden', 'j'], ['walks', 'viele Walks', 'j'], ['so', 'viele Strikeouts', 'j'], ['go', 'viele Ground Outs', 'j'],
    ['app', 'Approach', 't'], ['fok', 'konzentriert auf', 't'], ['gut', 'hat funktioniert', 't'], ['nicht', 'hat nicht funktioniert', 't']]],
  ['hit', 'Am Schlag', [['ab', 'wie oft', 'n'], ['qab', 'Quality At-Bats', 'n'], ['zuf', 'zufrieden', 'j'], ['zone', 'auf gute Pitches geschwungen', 'j'], ['so', 'viele Strikeouts', 'j'],
    ['app', 'Approach', 't'], ['gut', 'hat funktioniert', 't'], ['nicht', 'hat nicht funktioniert', 't']]],
  ['def', 'Defense', [['zuf', 'zufrieden', 'j'], ['bereit', 'vor jedem Pitch bereit', 'j'], ['block', 'gut geblockt', 'j'], ['gb', 'Ground Balls sauber', 'j'], ['weg', 'erster Schritt richtig', 'j'],
    ['err', 'Fehler gemacht', 'j'], ['weiter', 'Fehler schnell abgehakt', 'j'], ['gut', 'gelungener Spielzug', 't'], ['nicht', 'besser machen', 't']]]
];
const WENIGER = ', weniger ist besser';
const T_FORMAT = { sec: '0.0#', mph: '0.0#' };
const tFormat = x => T_FORMAT[x[2]] || 'General';
// Tests im Blatt "Alle Testings", wird von testDaten gefüllt
let tListe = TESTS;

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
  const plan = laden('plan').filter(p => !/^vorlage-/.test(p.id));
  const daten = zeilen(plan, laden('training'), laden('monate'), laden('eigen'));
  const mental = mentalZeilen(plan, laden('mental'), geteilteEintraege());
  const testings = laden('testing'), metrics = metricsZeilen(plan, laden('metrics'));

  schreiben('Gewichte', ['Datum', 'Spieler', 'Plan', 'Übung', 'Satz', 'Gewicht (kg)', 'Wiederholungen', 'Sekunden', 'Abgehakt'],
    daten.gewichte, { 1: 'dd.mm.yyyy', 5: '0', 6: '0.0', 7: '0', 8: '0' });
  schreiben('Fortschritt', ['Spieler', 'Plan', 'Übung', 'Erstes Mal', 'Höchstes Gewicht damals (kg)', 'Letztes Mal', 'Höchstes Gewicht zuletzt (kg)', 'Veränderung (kg)'],
    daten.fortschritt, { 4: 'dd.mm.yyyy', 5: '0.0', 6: 'dd.mm.yyyy', 7: '0.0', 8: '+0.0;-0.0;0' });
  schreiben('Erledigt', ['Datum', 'Spieler', 'Feld', 'Plan', 'Übung'],
    daten.erledigt, { 1: 'dd.mm.yyyy' });
  schreiben('Pläne', ['Spieler', 'Feld', 'Plan', 'Abschnitt', 'Übung', 'Sätze und Wiederholungen', 'Erklärung', 'Tage'],
    daten.plaene, {});
  mentalSchreiben(mental);
  if (metrics.length || SpreadsheetApp.getActiveSpreadsheet().getSheetByName(M_ALLE)) {
    schreiben(M_ALLE, ['Datum', 'Spieler', 'Art', 'Session', 'Nr.', 'Pitch, Ball oder Wurf', 'Ergebnis', 'Stelle (Blick vom Catcher)', 'Speed (mph)', 'Ziel (Blick vom Catcher)', 'Ziel getroffen', 'Abstand zum Ziel (cm, ungefähr)', 'Wo war der Ball', 'Pop Time oder Transfertime (Sek.)'],
      metrics, { 1: 'dd.mm.yyyy', 4: '0', 5: '0', 9: '0', 12: '0', 14: '0.00' });
  }
  ansicht();
  vergleich();
  metricsAnsicht();
  metricsVergleich();
  testing(plan, testings);

  SpreadsheetApp.getActiveSpreadsheet().toast('Alle Daten sind aktuell.', 'Diving Ducks');
}

/** Läuft automatisch, sobald in der Tabelle etwas geändert wird */
function onEdit(e) {
  const name = e.range.getSheet().getName(), feld = e.range.getA1Notation();
  if (name === ANSICHT && ['B3', 'B4'].indexOf(feld) >= 0) ansicht();
  if (name === VERGLEICH && ['B3', 'C3', 'D3', 'E3', 'B4', 'B5'].indexOf(feld) >= 0) vergleich();
  if (name === M_ANSICHT && ['B3', 'B4', 'B5', 'B6'].indexOf(feld) >= 0) metricsAnsicht();
  if (name === M_VERGLEICH && ['B3', 'C3', 'D3', 'E3', 'B4', 'B5', 'B6'].indexOf(feld) >= 0) metricsVergleich();
  if (name === T_ANSICHT && ['B3', 'B4'].indexOf(feld) >= 0) testAnsicht();
  if (name === T_VERGLEICH && ['B3', 'C3', 'D3', 'E3', 'B4', 'B5'].indexOf(feld) >= 0) testVergleich();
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

/* ===== Mental Work: Meditation und geteilte Einträge aus dem Journal ===== */

/** Fragt nur geteilte Einträge ab. Private Einträge kommen gar nicht erst aus der Datenbank. */
function geteilteEintraege() {
  const antwort = abrufen('https://firestore.googleapis.com/v1/projects/' + PROJEKT + '/databases/(default)/documents:runQuery',
    { structuredQuery: { from: [{ collectionId: 'journal' }], where: { fieldFilter: { field: { fieldPath: 'teilen' }, op: 'EQUAL', value: { booleanValue: true } } } } });
  return antwort.filter(x => x.document)
    .map(x => Object.assign({ id: x.document.name.split('/').pop() }, wert({ mapValue: { fields: x.document.fields } })))
    .filter(x => x.teilen === true);
}

function mentalZeilen(plan, mental, eintraege) {
  const name = {}, reihe = {};
  plan.slice().sort((a, b) => (a.reihe || 999) - (b.reihe || 999)).forEach((p, i) => { name[p.id] = p.name || p.id; reihe[p.id] = i; });
  const wer = id => text(name[id] || id), rang = id => id in reihe ? reihe[id] : 999;
  const istTag = t => /^\d{4}-\d\d-\d\d$/.test(t);
  const zelle = (v, art) => art === 't' ? text(v) : typeof v !== 'number' ? '' : art === 'n' ? v : v ? 'ja' : 'nein';

  const woche = zeitraumAb('Diese Woche'), monat = zeitraumAb('Letzte 30 Tage');
  const meditation = mental.filter(m => m.id in name).sort((a, b) => rang(a.id) - rang(b.id)).map(m => {
    const tage = Object.keys(m.ruhe || {}).filter(t => istTag(t) && m.ruhe[t]).sort(), ab = t => tage.filter(x => x >= t).length;
    return [wer(m.id), ab(woche), Array.isArray(m.abende) ? m.abende.length : 0, ab(monat), tage.length, tage.length ? datum(tage[tage.length - 1]) : ''];
  });

  const liste = art => eintraege.filter(e => e.art === art && istTag(e.datum))
    .sort((a, b) => a.datum < b.datum ? 1 : a.datum > b.datum ? -1 : rang(a.spieler) - rang(b.spieler));
  const schritte = l => text((Array.isArray(l) ? l : []).filter(x => x).map((x, i) => (i + 1) + '. ' + x).join('\n'));
  return {
    meditation,
    training: liste('training').map(e => [datum(e.datum), wer(e.spieler), (Array.isArray(e.was) ? e.was : []).map(x => J_WAS[x]).filter(x => x).join(', '), text(e.gut), text(e.nicht), text(e.next)]),
    spiele: liste('spiel').map(e => [datum(e.datum), wer(e.spieler)]
      .concat(J_FRAGEN.reduce((a, f) => a.concat(f[2].map(q => zelle((e[f[0]] || {})[q[0]], q[2]))), []), text(e.next))),
    routinen: liste('routine').sort((a, b) => rang(a.spieler) - rang(b.spieler)).map(e => [wer(e.spieler), schritte(e.pitch), schritte(e.hit), text(e.wort)])
  };
}

function mentalSchreiben(m) {
  mentalBlatt(J_MEDITATION, ['Spieler', 'Abende diese Woche', 'Geplant pro Woche', 'Abende in 30 Tagen', 'Abende gesamt', 'Zuletzt'],
    m.meditation, { 2: '0', 3: '0', 4: '0', 5: '0', 6: 'dd.mm.yyyy' }, [150, 150, 150, 150, 130, 110]);
  mentalBlatt(J_TRAINING, ['Datum', 'Spieler', 'Was trainiert', 'Was war gut?', 'Was war schlecht?', 'Was machst du beim nächsten Mal?'],
    m.training, { 1: 'dd.mm.yyyy' }, [90, 130, 150, 320, 320, 320]);
  const fragen = J_FRAGEN.reduce((a, f) => a.concat(f[2].map(q => [f[1] + ': ' + q[1], q[2]])), []), formate = { 1: 'dd.mm.yyyy' };
  fragen.forEach((q, i) => { if (q[1] === 'n') formate[i + 3] = '0'; });
  mentalBlatt(J_SPIELE, ['Datum', 'Spieler'].concat(fragen.map(q => q[0]), 'Fürs nächste Spiel'),
    m.spiele, formate, [90, 130].concat(fragen.map(q => q[1] === 't' ? 260 : 110), 260));
  mentalBlatt(J_ROUTINEN, ['Spieler', 'Vor jedem Pitch', 'Vor jedem Pitch am Schlag', 'Stichwort nach einem Fehler'],
    m.routinen, {}, [130, 300, 300, 220]);
}

/** Legt ein Blatt erst an, wenn es etwas zu zeigen gibt. Danach wird es jedes Mal ganz neu geschrieben, auch wenn nichts mehr geteilt ist. */
function mentalBlatt(name, titel, werte, formate, breiten) {
  const datei = SpreadsheetApp.getActiveSpreadsheet(), neu = !datei.getSheetByName(name);
  if (neu && !werte.length) return;
  schreiben(name, titel, werte, formate);
  const blatt = datei.getSheetByName(name);
  if (neu) breiten.forEach((b, i) => blatt.setColumnWidth(i + 1, b));
  blatt.getRange(1, 1, werte.length + 1, titel.length).setWrap(true).setVerticalAlignment('top');
}

/* ===== Throwing Metrics Log: Bullpen, Flat Ground, Würfe der anderen Positionen und Pulldowns ===== */

/** Eine Zeile pro Wurf, neueste Session zuerst. Ist ein Spieler an einem Tag zweimal dran, zählt "Session" weiter. */
function metricsZeilen(plan, liste) {
  const name = {}, amTag = {};
  plan.forEach(p => { name[p.id] = p.name || p.id; });
  // Wie auf der Website: Berührt der Ball den Rand der Zone, ist es ein Strike.
  const strike = w => w.x >= -0.085 && w.x <= 1.085 && w.y >= -0.063 && w.y <= 1.063;
  const stelle = w => {
    const drin = strike(w), h = drin ? [1 / 3, 2 / 3] : [-0.063, 1.063], q = drin ? [1 / 3, 2 / 3] : [-0.085, 1.085];
    const l = [w.y < h[0] ? 'oben' : w.y > h[1] ? 'unten' : '', w.x < q[0] ? 'links' : w.x > q[1] ? 'rechts' : ''].filter(x => x);
    return l.join(' ') || 'Mitte';
  };
  // Ziel wie auf der Website: 0 bis 8 sind die Felder der Zone, 9 bis 16 die Bereiche rundherum
  const ZIELE = [[0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [2, 1], [0, 2], [1, 2], [2, 2], [-1, -1], [1, -1], [3, -1], [-1, 1], [3, 1], [-1, 3], [1, 3], [3, 3]];
  const lage = z => [z[1] < 1 ? 'oben' : z[1] > 1 ? 'unten' : '', z[0] < 1 ? 'links' : z[0] > 1 ? 'rechts' : ''].filter(x => x).join(' ') || 'Mitte';
  const mitte = n => n === -1 ? -0.25 : n === 3 ? 1.25 : (n + 0.5) / 3;
  const ziel = w => {
    const z = ZIELE[w.z];
    if (!z) return ['', '', ''];
    const treffer = strike(w) === w.z < 9 && stelle(w) === lage(z);
    return [(w.z < 9 ? '' : 'Ballzone ') + lage(z), treffer ? 'ja' : 'nein', Math.round(Math.sqrt(Math.pow((w.x - mitte(z[0])) * 43, 2) + Math.pow((w.y - mitte(z[1])) * 58, 2)))];
  };
  const zahl = x => typeof x === 'number' ? x : '';
  const feld = a => a === 'catch' || a === 'inf' || a === 'of';
  // Bei Infield Throws gibt es kein Ziel, dort steht die Lage des Balls auch als Name des Wurfs
  const wurf = (a, w) => a === 'inf' ? M_BALL[w.r] : M_WOHIN[w.b];
  const da = (s, w) => w && (feld(s.art) ? M_GUETE[w.q] && wurf(s.art, w) : s.art === 'pull' ? typeof w.g === 'number' && typeof w.v === 'number' : pitchName(w.a) && typeof w.x === 'number' && typeof w.y === 'number');
  return liste.filter(s => /^\d{4}-\d\d-\d\d$/.test(s.datum) && M_ARTEN[s.art] && Array.isArray(s.wuerfe) && s.wuerfe.length)
    .sort((a, b) => a.datum < b.datum ? -1 : a.datum > b.datum ? 1 : a.id < b.id ? -1 : 1)
    .map(s => {
      const k = [s.spieler, s.datum, s.art].join(' ');
      amTag[k] = (amTag[k] || 0) + 1;
      const kopf = [datum(s.datum), text(name[s.spieler] || s.spieler), M_ARTEN[s.art], amTag[k]];
      return s.wuerfe.filter(w => da(s, w)).map((w, i) => kopf.concat(s.art === 'pull'
        ? [i + 1, ballName(w.g), '', '', w.v, '', '', '', '', '']
        : feld(s.art) ? [i + 1, wurf(s.art, w), M_GUETE[w.q], '', zahl(w.v), '', '', '', M_BALL[w.r] || '', zahl(w.t)]
        : [i + 1, alsText(pitchName(w.a)), strike(w) ? 'Strike' : 'Ball', stelle(w), zahl(w.v)].concat(ziel(w), '', '')));
    }).reverse().reduce((a, l) => a.concat(l), []);
}

/** Eigene Pitches stehen als "e:Name" beim Wurf */
function pitchName(a) {
  return PITCHES[a] || (typeof a === 'string' && /^e:.{1,16}$/.test(a) ? a.slice(2) : '');
}

/** Namen wie "12-6" sollen kein Datum werden */
function alsText(x) {
  return /^[^A-Za-z]/.test(x) ? "'" + x : x;
}

function ballName(g) {
  return g === 5 ? 'Baseball (5 oz)' : String(g).replace('.', ',') + ' oz';
}

function metricsDaten() {
  return lesen(M_ALLE, 14).map(z => ({ tag: tagText(z[0]), datum: z[0], wer: String(z[1]), art: String(z[2]), session: tagText(z[0]) + ' ' + z[3], was: String(z[5]), strike: z[6] === 'Strike', stelle: String(z[7]), v: z[8], ziel: String(z[9]), treffer: z[10] === 'ja', cm: z[11], ergebnis: String(z[6]), ball: String(z[12]), zeit: z[13] }));
}

/** Kennzahlen einer Liste von Würfen, leer wenn es dafür zu wenig gibt */
function metricsWerte(l) {
  const v = l.map(x => x.v).filter(x => typeof x === 'number'), s = l.filter(x => x.strike).length, z = l.filter(x => x.ziel), m = v.length ? v.reduce((a, b) => a + b, 0) / v.length : '';
  return {
    n: l.length, strikes: s, balls: l.length - s, quote: l.length ? s / l.length : '',
    ziel: z.length ? z.filter(x => x.treffer).length / z.length : '', cm: z.length ? z.reduce((a, x) => a + x.cm, 0) / z.length : '', schnitt: m, max: v.length ? Math.max.apply(null, v) : '',
    streut: v.length > 2 ? Math.sqrt(v.reduce((a, b) => a + (b - m) * (b - m), 0) / (v.length - 1)) : ''
  };
}

/** Pitches in fester Reihenfolge, bei Pulldowns der Baseball zuerst und dann nach Gewicht */
function metricsArten(l) {
  const reihe = [PITCHES, M_WOHIN, M_BALL].reduce((a, o) => a.concat(Object.keys(o).map(k => o[k])), []), rang = x => reihe.indexOf(x) >= 0 ? reihe.indexOf(x) : x === ballName(5) ? 0 : / oz$/.test(x) ? parseFloat(x.replace(',', '.')) : 1000;
  return einmalig(l.map(x => x.was)).sort((a, b) => rang(a) - rang(b));
}

/** Kennzahlen für Throw-Downs, Infield und Outfield Throws. Bei den Zeiten ist die kleinste die beste. */
function feldWerte(l) {
  const n = g => l.filter(x => x.ergebnis === g).length, m = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : '';
  const t = l.map(x => x.zeit).filter(x => typeof x === 'number'), v = l.map(x => x.v).filter(x => typeof x === 'number'), p = n(M_GUETE.p), g = n(M_GUETE.g);
  return { n: l.length, p: p, g: g, s: n(M_GUETE.s), quote: l.length ? (p + g) / l.length : '', perfekt: l.length ? p / l.length : '', zeit: m(t), beste: t.length ? Math.min.apply(null, t) : '', v: m(v), max: v.length ? Math.max.apply(null, v) : '' };
}

/** Pop Times to 2nd und to 3rd nicht mischen, die Strecke ist verschieden lang. Bei den anderen Würfen gibt es auch "Alle". */
function feldAuswahl(art, l) {
  return (art === M_ARTEN.catch ? [] : ['Alle']).concat(metricsArten(l));
}

/** "Metrics ansehen" für Throw-Downs, Infield und Outfield Throws */
function feldAnsicht(blatt, wer, art, von, ab) {
  const zeit = M_ZEIT[art], liste = feldAuswahl(art, von), was = feldSetzen(blatt, 'B6', liste, liste[0]), roh = von.filter(x => x.tag >= ab), l = roh.filter(x => was === 'Alle' || x.was === was);
  const sessions = einmalig(l.map(x => x.session)), start = 9;
  const zeilen = metricsArten(roh).map(n => [n, roh.filter(x => x.was === n)]).concat(art === M_ARTEN.of ? Object.keys(M_BALL).map(k => [M_BALL[k], l.filter(x => x.ball === M_BALL[k])]).filter(x => x[1].length) : []);
  metricsPlatz(blatt, 7, Math.max(start + zeilen.length + 20, 60, start + sessions.length) + 1, 17);
  blatt.getCharts().forEach(c => blatt.removeChart(c));
  testKopf(blatt, start - 1, 1, ['Wurf', 'Anzahl', 'Perfekt', 'Gut', 'Schlecht', 'Perfekt oder gut', zeit + ' im Schnitt', 'Beste ' + zeit, 'Speed im Schnitt', 'Bester Speed']);
  if (!zeilen.length) { blatt.getRange(start, 1).setNumberFormat('@').setValue('In diesem Zeitraum gibt es keine Einträge.'); return; }
  const n = zeilen.length;
  blatt.getRange(start, 1, n, 1).setNumberFormat('@');
  blatt.getRange(start, 2, n, 4).setNumberFormat('0');
  blatt.getRange(start, 6, n, 1).setNumberFormat('0%');
  blatt.getRange(start, 7, n, 2).setNumberFormat('0.00');
  blatt.getRange(start, 9, n, 2).setNumberFormat('0.0');
  blatt.getRange(start, 1, n, 10).setValues(zeilen.map(z => { const w = feldWerte(z[1]); return [text(z[0]), w.n, w.p, w.g, w.s, w.quote, w.zeit, w.beste, w.v, w.max]; }));
  blatt.getRange(start + n, 1).setNumberFormat('@').setFontColor('#6b6e73').setValue(zeit + ' in Sekunden, je kleiner, desto schneller. Speed in mph.');
  metricsBild(blatt, 'balken', blatt.getRange(start - 1, 1, n + 1, 1), 'Wie gut die Würfe waren, ' + wer, start + n + 2, 1, 700, ['#1a1b1d', '#92979d', '#be1622'], { isStacked: true, legend: { position: 'top' } }, blatt.getRange(start - 1, 3, n + 1, 3));

  testKopf(blatt, start - 1, 12, ['Datum', 'Würfe', 'Perfekt oder gut', zeit + ' im Schnitt', 'Speed im Schnitt', 'Bester Speed']);
  if (!sessions.length) return;
  const m = sessions.length, verlauf = sessions.slice().reverse().map(s => { const x = l.filter(y => y.session === s); return { datum: x[0].datum, w: feldWerte(x) }; });
  blatt.getRange(start, 12, m, 1).setNumberFormat('dd.mm.yyyy');
  blatt.getRange(start, 13, m, 1).setNumberFormat('0');
  blatt.getRange(start, 14, m, 1).setNumberFormat('0%');
  blatt.getRange(start, 15, m, 1).setNumberFormat('0.00');
  blatt.getRange(start, 16, m, 2).setNumberFormat('0.0');
  blatt.getRange(start, 12, m, 6).setValues(verlauf.map(x => [x.datum, x.w.n, x.w.quote, x.w.zeit, x.w.v, x.w.max]));
  const titel = wer + ', ' + (was === 'Alle' ? art : art + ' ' + was), bild = (name, spalte, breite, zeile, farben, legende) => metricsBild(blatt, 'linie', blatt.getRange(start - 1, 12, m + 1, 1), name + ', ' + titel, zeile, 19, 620, farben, { legend: { position: legende }, pointSize: 7 }, blatt.getRange(start - 1, spalte, m + 1, breite));
  bild(zeit + ' in Sekunden', 15, 1, start - 1, ['#be1622'], 'none');
  bild('Speed in mph', 16, 2, start + 16, ['#be1622', '#1a1b1d'], 'top');
  bild('Perfekt oder gut', 14, 1, start + 33, ['#be1622'], 'none');
}

/** "Metrics vergleichen" für Throw-Downs, Infield und Outfield Throws. Catcher werden nach der Pop Time gereiht, die anderen nach guten Würfen. */
function feldVergleich(blatt, art, von, ab, spielerFelder) {
  const zeit = M_ZEIT[art], liste = feldAuswahl(art, von), was = feldSetzen(blatt, 'B6', liste, liste[0]), l = von.filter(x => x.tag >= ab && (was === 'Alle' || x.was === was));
  const wer = spielerFelder(l), start = 9, je = n => l.filter(x => x.wer === n), nachZeit = art === M_ARTEN.catch, was_ = was === 'Alle' ? '' : ', ' + was;
  const punkt = x => nachZeit ? -x.w.zeit : x.w.quote;
  const team = einmalig(l.map(x => x.wer)).map(n => ({ n, w: feldWerte(je(n)) })).filter(x => !nachZeit || x.w.zeit !== '').sort((a, b) => punkt(b) - punkt(a));
  metricsPlatz(blatt, 7, Math.max(38, start + team.length) + 1, 12);
  blatt.getCharts().forEach(c => blatt.removeChart(c));
  metricsTafel(blatt, start, wer, [
    ['Sessions', '0', n => einmalig(je(n).map(x => x.session)).length || ''],
    ['Würfe' + was_, '0', n => je(n).length || ''],
    ['Perfekt oder gut' + was_, '0%', n => feldWerte(je(n)).quote, 1],
    ['Perfekt' + was_, '0%', n => feldWerte(je(n)).perfekt, 1],
    [zeit + ' im Schnitt' + was_, '0.00', n => feldWerte(je(n)).zeit, -1],
    ['Beste ' + zeit + was_, '0.00', n => feldWerte(je(n)).beste, -1],
    ['Speed im Schnitt' + was_, '0.0', n => feldWerte(je(n)).v, 1],
    ['Bester Speed' + was_, '0', n => feldWerte(je(n)).max, 1]
  ], 'Grün ist der beste Wert. Bei der ' + zeit + ' ist weniger besser, das heißt schneller.');
  testKopf(blatt, start - 1, 7, ['Rang', 'Spieler', 'Perfekt oder gut', zeit + ' im Schnitt', 'Beste ' + zeit, 'Bester Speed']);
  if (!team.length) { blatt.getRange(start, 8).setNumberFormat('@').setValue('In diesem Zeitraum gibt es keine Einträge.'); return; }
  blatt.getRange(start, 7, team.length, 1).setNumberFormat('0');
  blatt.getRange(start, 8, team.length, 1).setNumberFormat('@');
  blatt.getRange(start, 9, team.length, 1).setNumberFormat('0%');
  blatt.getRange(start, 10, team.length, 2).setNumberFormat('0.00');
  blatt.getRange(start, 12, team.length, 1).setNumberFormat('0');
  blatt.getRange(start, 7, team.length, 6).setValues(team.map(x => [1 + team.filter(y => punkt(y) > punkt(x)).length, text(x.n), x.w.quote, x.w.zeit, x.w.beste, x.w.max]));
  metricsBild(blatt, 'balken', blatt.getRange(start - 1, 8, team.length + 1, 1), (nachZeit ? zeit + ' im Schnitt in Sekunden, kürzer ist besser' : 'Perfekt oder gut, ' + art) + was_, 20, 1, 760, ['#be1622'], { legend: { position: 'none' }, hAxis: { minValue: 0 } }, blatt.getRange(start - 1, nachZeit ? 10 : 9, team.length + 1, 1));
}

/** Tabelle links im Vergleich, der beste Wert jeder Zeile in Grün. Zeile: [Name, Format, Wert je Spieler, 1 mehr oder -1 weniger ist besser] */
function metricsTafel(blatt, start, wer, zeilen, hinweis) {
  testKopf(blatt, start - 1, 1, ['Vergleich'].concat(wer));
  zeilen.forEach((z, i) => {
    const werte = wer.map(z[2]), da_ = werte.filter(x => x !== ''), top = z[3] > 0 ? Math.max.apply(null, da_) : Math.min.apply(null, da_);
    blatt.getRange(start + i, 1).setNumberFormat('@').setValue(z[0]);
    if (wer.length) blatt.getRange(start + i, 2, 1, wer.length).setNumberFormat(z[1]).setValues([werte]);
    if (z[3] && da_.length > 1) werte.forEach((x, j) => { if (x === top) blatt.getRange(start + i, 2 + j).setFontWeight('bold').setFontColor('#1e7b34'); });
  });
  blatt.getRange(start + zeilen.length, 1).setNumberFormat('@').setFontColor('#6b6e73').setValue(hinweis);
}

function metricsPlatz(blatt, ab, zeilen, spalten) {
  if (blatt.getMaxRows() < zeilen) blatt.insertRowsAfter(blatt.getMaxRows(), zeilen - blatt.getMaxRows());
  if (blatt.getMaxColumns() < spalten) blatt.insertColumnsAfter(blatt.getMaxColumns(), spalten - blatt.getMaxColumns());
  blatt.getRange(ab, 1, blatt.getMaxRows() - ab + 1, spalten).clearContent().setBackground(null).setFontColor(null).setFontWeight('normal');
}

/** Diagramme jedes Mal neu anlegen, weil Pulldowns andere brauchen als Bullpen */
function metricsBild(blatt, art, bereich, titel, zeile, spalte, breite, farben, extra, werte) {
  let b = art === 'linie' ? blatt.newChart().asLineChart() : blatt.newChart().asBarChart();
  b = b.addRange(bereich).addRange(werte).setNumHeaders(1).setPosition(zeile, spalte, 0, 0).setOption('title', titel).setOption('width', breite).setOption('height', 300).setOption('colors', farben);
  Object.keys(extra || {}).forEach(k => { b = b.setOption(k, extra[k]); });
  blatt.insertChart(b.build());
}

/** Blatt "Metrics ansehen": ein Spieler, eine Art, mit Strikes und Balls, Strikezone, Speed und Verlauf */
function metricsAnsicht() {
  const alle = metricsDaten(), da = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(M_ANSICHT);
  if (!alle.length) { if (da) SpreadsheetApp.getActiveSpreadsheet().deleteSheet(da); return; }
  const blatt = testAuswahlBlatt(M_ANSICHT, 'Metrics ansehen', ['Spieler', 'Art', 'Zeitraum', 'Pitch, Ball oder Wurf'], [170, 170, 90, 90, 90, 120, 120, 120, 110, 120, 30, 100, 90, 90, 110, 110, 110], 2);
  const wer = feldSetzen(blatt, 'B3', einmalig(alle.map(x => x.wer)).sort(), alle[0].wer), von = alle.filter(x => x.wer === wer);
  const arten = Object.keys(M_ARTEN).map(k => M_ARTEN[k]).filter(a => von.some(x => x.art === a)), art = feldSetzen(blatt, 'B4', arten, arten[0]), pull = art === M_ARTEN.pull;
  const zeit = feldSetzen(blatt, 'B5', ZEITRAEUME, 'Gesamt'), ab = zeitraumAb(zeit), roh = von.filter(x => x.art === art && x.tag >= ab);
  if (M_ZEIT[art]) { feldAnsicht(blatt, wer, art, von.filter(x => x.art === art), ab); return; }
  const alleText = 'Alle', was = feldSetzen(blatt, 'B6', [alleText].concat(metricsArten(von.filter(x => x.art === art))), alleText);
  const l = roh.filter(x => was === alleText || x.was === was), namen = metricsArten(roh), sessions = einmalig(l.map(x => x.session)), start = 9, zone = start + Math.max(namen.length, 1) + 3;

  metricsPlatz(blatt, 7, Math.max(zone + 28, start + sessions.length) + 1, 17);
  blatt.getCharts().forEach(c => blatt.removeChart(c));

  testKopf(blatt, start - 1, 1, [pull ? 'Ball' : 'Pitch', 'Anzahl', 'Strikes', 'Balls', 'Strikes in %', 'Speed im Schnitt', 'Bester Speed', 'Speed streut um', 'Ziel getroffen', 'Neben dem Ziel (cm)']);
  if (namen.length) {
    const w = namen.map(n => metricsWerte(roh.filter(x => x.was === n)));
    blatt.getRange(start, 1, namen.length, 1).setNumberFormat('@');
    blatt.getRange(start, 2, namen.length, 3).setNumberFormat('0');
    blatt.getRange(start, 5, namen.length, 1).setNumberFormat('0%');
    blatt.getRange(start, 6, namen.length, 3).setNumberFormat('0.0');
    blatt.getRange(start, 9, namen.length, 1).setNumberFormat('0%');
    blatt.getRange(start, 10, namen.length, 1).setNumberFormat('0');
    blatt.getRange(start, 1, namen.length, 10).setValues(namen.map((n, i) => [text(n), w[i].n].concat(pull ? ['', '', ''] : [w[i].strikes, w[i].balls, w[i].quote], [w[i].schnitt, w[i].max, w[i].streut, w[i].ziel, w[i].cm])));
  } else blatt.getRange(start, 1).setNumberFormat('@').setValue('In diesem Zeitraum gibt es keine Einträge.');

  // Verlauf rechts, älteste Session zuerst, damit das Diagramm von links nach rechts läuft
  // Speed verschiedener Pitches oder Bälle nicht mischen: Bei "Alle" gilt der erste, also Fastball oder Baseball
  const v = was === alleText ? namen[0] : was;
  testKopf(blatt, start - 1, 12, ['Datum', pull ? 'Würfe' : 'Pitches', 'Strikes in %', 'Speed im Schnitt, ' + (v || ''), 'Bester Speed, ' + (v || ''), 'Ziel getroffen']);
  const verlauf = sessions.slice().reverse().map(s => { const x = l.filter(y => y.session === s); return { datum: x[0].datum, w: metricsWerte(x), v: metricsWerte(x.filter(y => y.was === v)) }; });
  if (verlauf.length) {
    blatt.getRange(start, 12, verlauf.length, 1).setNumberFormat('dd.mm.yyyy');
    blatt.getRange(start, 13, verlauf.length, 1).setNumberFormat('0');
    blatt.getRange(start, 14, verlauf.length, 1).setNumberFormat('0%');
    blatt.getRange(start, 17, verlauf.length, 1).setNumberFormat('0%');
    blatt.getRange(start, 15, verlauf.length, 2).setNumberFormat('0.0');
    blatt.getRange(start, 12, verlauf.length, 6).setValues(verlauf.map(x => [x.datum, x.w.n, pull ? '' : x.w.quote, x.v.schnitt, x.v.max, x.w.ziel]));
  }

  const titel = wer + ', ' + art + (was === alleText ? '' : ', ' + was);
  if (!pull && l.length) metricsZone(blatt, zone, l);
  if (!l.length) return;
  if (!pull) metricsBild(blatt, 'balken', blatt.getRange(start - 1, 1, namen.length + 1, 1), 'Strikes und Balls, ' + wer, zone + 10, 1, 560, ['#1a1b1d', '#be1622'], { isStacked: true, legend: { position: 'top' } }, blatt.getRange(start - 1, 3, namen.length + 1, 2));
  if (!pull) metricsBild(blatt, 'linie', blatt.getRange(start - 1, 12, verlauf.length + 1, 1), 'Strikes in %, ' + titel, start + 16, 19, 620, ['#be1622'], { legend: { position: 'none' }, pointSize: 7 }, blatt.getRange(start - 1, 14, verlauf.length + 1, 1));
  metricsBild(blatt, 'linie', blatt.getRange(start - 1, 12, verlauf.length + 1, 1), 'Speed in mph, ' + wer + ', ' + v, start - 1, 19, 620, ['#be1622', '#1a1b1d'], { legend: { position: 'top' }, pointSize: 7 }, blatt.getRange(start - 1, 15, verlauf.length + 1, 2));
}

/** Strikezone aus Zellen: innen die neun Felder, außen die Bereiche daneben. Rot heißt, dass dort viel daneben geht. */
function metricsZone(blatt, zeile, l) {
  const reihen = ['oben', '', 'unten'], spalten = ['links', '', 'rechts'], ort = (a, b) => [a, b].filter(x => x).join(' ') || 'Mitte';
  const anteil = (strike, o) => l.filter(x => x.strike === strike && x.stelle === o).length / l.length;
  blatt.getRange(zeile, 1).setNumberFormat('@').setValue('Strikezone, Blick vom Catcher: Anteil aller Pitches').setFontWeight('bold');
  const werte = [], farben = [];
  for (let i = 0; i < 5; i++) {
    werte.push([]); farben.push([]);
    for (let j = 0; j < 5; j++) {
      const innen = i > 0 && i < 4 && j > 0 && j < 4;
      // Ein Bereich außerhalb steht in der mittleren Zelle seiner Seite, die Zellen daneben bleiben leer
      const rand = !innen && (i === 0 || i === 4 || i === 2) && (j === 0 || j === 4 || j === 2);
      const w = innen ? anteil(true, ort(reihen[i - 1], spalten[j - 1])) : rand ? anteil(false, ort(i === 0 ? 'oben' : i === 4 ? 'unten' : '', j === 0 ? 'links' : j === 4 ? 'rechts' : '')) : '';
      werte[i].push(w);
      farben[i].push(innen ? grau(w) : w ? rot(w) : '#ffffff');
    }
  }
  blatt.getRange(zeile + 1, 1, 5, 5).setNumberFormat('0%').setValues(werte).setBackgrounds(farben).setHorizontalAlignment('center').setFontWeight('bold');
  const daneben = l.filter(x => !x.strike), orte = einmalig(daneben.map(x => x.stelle)).map(o => ({ o, n: daneben.filter(x => x.stelle === o) })).sort((a, b) => b.n.length - a.n.length)[0];
  if (!orte) return;
  const meist = metricsArten(orte.n).map(n => ({ n, z: orte.n.filter(x => x.was === n).length })).sort((a, b) => b.z - a.z)[0];
  blatt.getRange(zeile + 7, 1).setNumberFormat('@').setValue('Am meisten daneben: ' + orte.o + ', ' + orte.n.length + ' von ' + daneben.length + ' Balls, davon ' + meist.z + ' ' + meist.n + '. Grau ist in der Zone, rot daneben.').setFontColor('#6b6e73');
}

function mischen(von, bis, t) {
  return '#' + von.map((x, i) => Math.round(x + (bis[i] - x) * Math.min(1, t)).toString(16).padStart(2, '0')).join('');
}

const grau = x => mischen([245, 245, 245], [150, 152, 156], x * 5);
const rot = x => mischen([253, 232, 233], [215, 75, 85], x * 4);

/** Blatt "Metrics vergleichen": bis zu vier Spieler nebeneinander und die Rangliste des ganzen Teams */
function metricsVergleich() {
  const alle = metricsDaten(), datei = SpreadsheetApp.getActiveSpreadsheet(), da = datei.getSheetByName(M_VERGLEICH);
  if (!alle.length) { if (da) datei.deleteSheet(da); return; }
  const blatt = testAuswahlBlatt(M_VERGLEICH, 'Metrics vergleichen', ['Spieler (bis zu vier)', 'Art', 'Zeitraum', 'Pitch, Ball oder Wurf'], [210, 170, 130, 130, 130, 30, 60, 170, 110, 110, 110, 110], 3);
  const arten = Object.keys(M_ARTEN).map(k => M_ARTEN[k]).filter(a => alle.some(x => x.art === a)), art = feldSetzen(blatt, 'B4', arten, arten[0]), pull = art === M_ARTEN.pull;
  const zeit = feldSetzen(blatt, 'B5', ZEITRAEUME, 'Letzte 30 Tage'), ab = zeitraumAb(zeit), von = alle.filter(x => x.art === art);
  const spielerFelder = l => {
    const spieler = einmalig(alle.map(x => x.wer)).sort(), mit = einmalig(l.map(x => x.wer));
    let wahl = blatt.getRange('B3:E3').getValues()[0].map(String).map((n, i, x) => spieler.indexOf(n) >= 0 && x.indexOf(n) === i ? n : '');
    if (!wahl.some(n => n)) wahl = [0, 1, 2, 3].map(i => i < 2 ? mit[i] || '' : '');
    wahl.forEach((n, i) => {
      const feld = blatt.getRange(3, 2 + i).setNumberFormat('@').setBackground('#fde8e9').setFontWeight('bold').setDataValidation(auswahl(spieler));
      if (n) feld.setValue(text(n)); else feld.clearContent();
    });
    return wahl.filter(n => n);
  };
  if (M_ZEIT[art]) { feldVergleich(blatt, art, von, ab, spielerFelder); return; }
  // Speed lässt sich nur beim selben Pitch oder beim selben Ball vergleichen
  const namen = metricsArten(von), was = feldSetzen(blatt, 'B6', namen, namen[0]), l = von.filter(x => x.tag >= ab);
  const wer = spielerFelder(l), start = 9, je = n => l.filter(x => x.wer === n), jeWas = n => metricsWerte(je(n).filter(x => x.was === was));
  const team = einmalig(l.map(x => x.wer)).map(n => ({ n, a: metricsWerte(je(n)), w: jeWas(n) })).filter(x => !pull || x.w.max !== '')
    .sort((a, b) => pull ? b.w.max - a.w.max : b.a.quote - a.a.quote);

  metricsPlatz(blatt, 7, Math.max(38, start + team.length) + 1, 12);
  blatt.getCharts().forEach(c => blatt.removeChart(c));

  const zeilen = [
    ['Sessions', '0', n => einmalig(je(n).map(x => x.session)).length || ''],
    [pull ? 'Würfe' : 'Pitches', '0', n => je(n).length || '']
  ].concat(pull ? [] : [['Strikes in %, alle Pitches', '0%', n => metricsWerte(je(n)).quote, 1], ['Strikes in %, ' + was, '0%', n => jeWas(n).quote, 1], ['Ziel getroffen, alle Pitches', '0%', n => metricsWerte(je(n)).ziel, 1], ['Neben dem Ziel im Schnitt (cm)', '0', n => metricsWerte(je(n)).cm, -1]], [
    ['Speed im Schnitt, ' + was, '0.0', n => jeWas(n).schnitt, 1],
    ['Bester Speed, ' + was, '0', n => jeWas(n).max, 1],
    ['Speed streut um, ' + was, '0.0', n => jeWas(n).streut, -1]
  ]);
  metricsTafel(blatt, start, wer, zeilen, 'Grün ist der beste Wert. Beim Streuen ist weniger besser, das heißt konstanter.');

  testKopf(blatt, start - 1, 7, ['Rang', 'Spieler', pull ? 'Würfe' : 'Strikes in %', 'Schnitt, ' + was, 'Bester, ' + was, 'Streut um']);
  if (!team.length) { blatt.getRange(start, 8).setNumberFormat('@').setValue('In diesem Zeitraum gibt es keine Einträge.'); return; }
  const punkt = x => pull ? x.w.max : x.a.quote;
  blatt.getRange(start, 7, team.length, 1).setNumberFormat('0');
  blatt.getRange(start, 8, team.length, 1).setNumberFormat('@');
  blatt.getRange(start, 9, team.length, 1).setNumberFormat(pull ? '0' : '0%');
  blatt.getRange(start, 10, team.length, 3).setNumberFormat('0.0');
  blatt.getRange(start, 7, team.length, 6).setValues(team.map(x => [1 + team.filter(y => punkt(y) > punkt(x)).length, text(x.n), pull ? x.a.n : x.a.quote, x.w.schnitt, x.w.max, x.w.streut]));
  metricsBild(blatt, 'balken', blatt.getRange(start - 1, 8, team.length + 1, 1), pull ? 'Bester Speed in mph, ' + was : 'Strikes in %, ' + art, 20, 1, 760, ['#be1622'], { legend: { position: 'none' } }, blatt.getRange(start - 1, pull ? 11 : 9, team.length + 1, 1));
}

/* ===== Testing ===== */

/** Schreibt die Liste aller Ergebnisse, ein Blatt pro Testing und die beiden Auswertungen */
function testing(plan, testings) {
  const datei = SpreadsheetApp.getActiveSpreadsheet();
  const l = testings.filter(t => /^\d{4}-\d\d-\d\d$/.test(t.datum || '')).sort((a, b) => a.datum < b.datum ? -1 : a.datum > b.datum ? 1 : a.id < b.id ? -1 : 1);
  // Blätter gelöschter Testings entfernen, erkannt an der Kennung. Eigene Blätter bleiben immer stehen.
  datei.getSheets().filter(b => b.getDeveloperMetadata().some(m => m.getKey() === 'testing' && !l.some(t => t.id === m.getValue())))
    .forEach(b => datei.deleteSheet(b));
  const zahl = x => typeof x === 'number' && x >= 0 ? x : '';
  // Eigene Tests aller Testings, jeder einmal. Der neueste Name gilt.
  const eigene = {};
  const extra = t => (Array.isArray(t.tests) ? t.tests : []).filter(x => x && x.id && x.name && x.einheit)
    .map(x => [x.id, String(x.name), String(x.einheit), 'Weitere Tests', x.besser === 'weniger' ? 'weniger' : 'mehr']);
  l.forEach(t => extra(t).forEach(x => { eigene[x[0]] = x; }));
  const alleTests = TESTS.concat(Object.keys(eigene).map(k => eigene[k]));
  // Alle, die dabei waren, auch wenn noch Ergebnisse fehlen
  const reihe = (t, tests) => plan.filter(p => (t.dabei || []).indexOf(p.id) >= 0 || (t.werte || {})[p.id])
    .map(p => { const w = (t.werte || {})[p.id] || {}; return [text(p.name || p.id), text(w.position)].concat(tests.map(x => zahl(w[x[0]])), text(w.notiz)); });

  const alle = [], formate = { 1: 'dd.mm.yyyy' };
  alleTests.forEach((x, i) => { formate[5 + i] = tFormat(x); });
  l.forEach(t => reihe(t, alleTests).filter(z => z.slice(2, -1).some(x => x !== ''))
    .forEach(z => alle.push([datum(t.datum), text(testName(t.name, t.datum))].concat(z))));
  l.forEach(t => { const tests = TESTS.concat(extra(t)); testBlatt(t, reihe(t, tests), tests); });
  if (!alle.length) {
    // Noch keine Ergebnisse oder alles gelöscht: keine veralteten Auswertungen stehen lassen
    if (datei.getSheetByName(T_ALLE)) [T_ALLE, T_ANSICHT, T_VERGLEICH].map(n => datei.getSheetByName(n)).filter(b => b).forEach(b => datei.deleteSheet(b));
    return;
  }
  // Bei eigenen Tests steht die Richtung in der Überschrift, die Auswertungen lesen sie dort wieder heraus
  schreiben(T_ALLE, ['Datum', 'Testing', 'Spieler', 'Position'].concat(alleTests.map((x, i) => x[1] + ' (' + x[2] + (i >= TESTS.length && x[4] === 'weniger' ? WENIGER : '') + ')'), 'Notizen'), alle, formate);
  const blatt = datei.getSheetByName(T_ALLE), breite = alleTests.length + 5;
  if (blatt.getMaxColumns() > breite) blatt.getRange(1, breite + 1, blatt.getMaxRows(), blatt.getMaxColumns() - breite).clearContent().setBackground(null);
  testAnsicht();
  testVergleich();
}

function testName(name, tag) {
  return (name ? name + ', ' : '') + tag.split('-').reverse().join('.');
}

/** Ein Blatt pro Testing, aufgebaut wie die Vorlage "Testing Data". Erkannt wird es an einer Kennung, nicht am Namen. */
function testBlatt(t, werte, tests) {
  const datei = SpreadsheetApp.getActiveSpreadsheet(), name = 'Testing ' + t.datum.split('-').reverse().join('.');
  let blatt = datei.getSheets().filter(b => b.getDeveloperMetadata().some(m => m.getKey() === 'testing' && m.getValue() === t.id))[0];
  const neu = !blatt;
  if (neu) {
    // Fremde Blätter mit demselben Namen bleiben unberührt
    blatt = datei.insertSheet(freierName(name));
    blatt.addDeveloperMetadata('testing', t.id);
    blatt.setColumnWidth(1, 170).setColumnWidth(2, 80);
  } else if (blatt.getName().replace(/ \(\d+\)$/, '') !== name) blatt.setName(freierName(name));

  const start = 6, n = werte.length, k = tests.length, b = k + 3;
  if (blatt.getMaxColumns() < b) blatt.insertColumnsAfter(blatt.getMaxColumns(), b - blatt.getMaxColumns());
  blatt.setColumnWidths(3, k, 95).setColumnWidth(b, 320);
  if (blatt.getMaxRows() < start + n) blatt.insertRowsAfter(blatt.getMaxRows(), start + n - blatt.getMaxRows());
  blatt.getRange(1, 1, blatt.getMaxRows(), blatt.getMaxColumns()).clearContent().setBackground(null).setFontColor(null).setFontWeight('normal');
  blatt.getRange('A1:A3').setNumberFormat('@').setValues([['Testing Data'], [text(testName(t.name, t.datum))],
    ['Eingetragen wird auf der Website, Änderungen hier werden überschrieben. Rot: avg ist höher als max, bitte den Eintrag prüfen.']]);
  blatt.getRange('A1').setFontSize(16).setFontWeight('bold').setFontColor('#1f3864');
  blatt.getRange('A2').setFontWeight('bold').setFontColor('#1e7b34');
  blatt.getRange('A3').setFontStyle('italic').setFontColor('#6b6e73');
  blatt.getRange(4, 3, 1, k).setValues([tests.map(x => x[3])]).setFontStyle('italic').setFontColor('#6b6e73').setHorizontalAlignment('center');
  blatt.getRange(5, 1, 1, b).setNumberFormat('@').setValues([['Player', 'Position'].concat(tests.map(x => x[1] + ' (' + x[2] + ')'), 'Notes')])
    .setFontWeight('bold').setBackground('#1f3864').setFontColor('#ffffff').setWrap(true).setVerticalAlignment('middle');
  blatt.getRange(5, 2, 1, k + 1).setHorizontalAlignment('center');
  blatt.setFrozenRows(5);
  blatt.setFrozenColumns(2);
  if (!n) return;
  blatt.getRange(start, 1, n, 2).setNumberFormat('@');
  tests.forEach((x, i) => blatt.getRange(start, 3 + i, n, 1).setNumberFormat(tFormat(x)));
  blatt.getRange(start, b, n, 1).setNumberFormat('@').setWrap(true).setHorizontalAlignment('left');
  blatt.getRange(start, 1, n, b).setValues(werte).setBackground('#fffae5').setFontColor('#1a1b1d');
  blatt.getRange(start, 2, n, k + 1).setHorizontalAlignment('center');
  werte.forEach((z, i) => [8, 10].forEach(s => {
    if (z[s] !== '' && z[s + 1] !== '' && z[s] > z[s + 1]) blatt.getRange(start + i, s + 1).setBackground('#f8c7cb').setFontColor('#be1622');
  }));
}

function freierName(name) {
  const datei = SpreadsheetApp.getActiveSpreadsheet();
  let x = name;
  for (let i = 2; datei.getSheetByName(x); i++) x = name + ' (' + i + ')';
  return x;
}

/** Alle Ergebnisse aus dem Blatt "Alle Testings", ältestes Testing zuerst */
function testDaten() {
  const blatt = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(T_ALLE);
  if (!blatt || blatt.getLastRow() < 2) return [];
  const kopf = blatt.getRange(1, 1, 1, blatt.getLastColumn()).getValues()[0].map(String), n = kopf.indexOf('Notizen') - 4;
  tListe = TESTS.concat(kopf.slice(4 + TESTS.length, 4 + n).map(t => {
    const w = t.slice(-WENIGER.length - 1) === WENIGER + ')', x = (w ? t.slice(0, -WENIGER.length - 1) + ')' : t).match(/^(.*) \(([^()]*)\)$/) || [t, t, ''];
    return ['', x[1], x[2], 'Weitere Tests', w ? 'weniger' : 'mehr'];
  }));
  return lesen(T_ALLE, 4 + n).map(z => ({ datum: z[0], tag: tagText(z[0]), testing: String(z[1]), wer: String(z[2]), werte: z.slice(4, 4 + n) }));
}

const besser = (i, a, b) => tListe[i][4] === 'weniger' ? a < b : a > b;
const runde = x => Math.round(x * 100) / 100;
const testTitel = i => tListe[i][1] + ' (' + tListe[i][2] + ')';

/** Rangliste eines Tests: [{wer, wert, rang}], der beste zuerst. Gleiche Werte teilen sich den Rang. */
function rangliste(daten, testing, i) {
  const l = daten.filter(x => x.testing === testing && typeof x.werte[i] === 'number').map(x => ({ wer: x.wer, wert: x.werte[i] }))
    .sort((a, b) => besser(i, a.wert, b.wert) ? -1 : besser(i, b.wert, a.wert) ? 1 : a.wer.localeCompare(b.wer));
  l.forEach(x => { x.rang = 1 + l.filter(y => besser(i, y.wert, x.wert)).length; });
  return l;
}

/** Wert des Spielers im letzten Testing vor dem genannten, sonst leer */
function vorherWert(daten, wer, testing, i) {
  const l = daten.filter(x => x.wer === wer && (x.testing === testing || typeof x.werte[i] === 'number')), k = l.findIndex(x => x.testing === testing);
  return k > 0 ? l[k - 1].werte[i] : '';
}

/** Kopf mit Auswahlfeldern beim ersten Mal anlegen */
function testAuswahlBlatt(name, titel, felder, breiten, stelle) {
  const datei = SpreadsheetApp.getActiveSpreadsheet();
  let blatt = datei.getSheetByName(name);
  if (blatt) return blatt;
  blatt = datei.insertSheet(name, Math.min(stelle, datei.getSheets().length));
  breiten.forEach((b, i) => blatt.setColumnWidth(i + 1, b));
  blatt.getRange('A1').setValue(titel).setFontSize(18).setFontWeight('bold');
  blatt.getRange(3, 1, felder.length, 1).setValues(felder.map(x => [x])).setFontWeight('bold');
  return blatt;
}

function feldSetzen(blatt, zelle, liste, standard) {
  const feld = blatt.getRange(zelle), alt = String(feld.getValue()), wert = liste.indexOf(alt) >= 0 ? alt : standard;
  feld.clearDataValidations().setNumberFormat('@').setBackground('#fde8e9').setFontWeight('bold').setValue(text(wert)).setDataValidation(auswahl(liste));
  return wert;
}

function testKopf(blatt, zeile, spalte, titel) {
  blatt.getRange(zeile, spalte, 1, titel.length).setNumberFormat('@').setValues([titel.map(text)]).setFontWeight('bold').setBackground('#be1622').setFontColor('#ffffff').setWrap(true);
}

/** Unterschied in Grün, wenn es besser wurde, sonst in Rot */
function unterschied(blatt, zeile, spalte, i, x) {
  if (x) blatt.getRange(zeile, spalte).setFontColor(besser(i, x, 0) ? '#1e7b34' : '#be1622').setFontWeight('bold');
}

/** Blatt "Testing ansehen": Entwicklung eines Spielers über alle Testings */
function testAnsicht() {
  const daten = testDaten(), spieler = einmalig(daten.map(x => x.wer));
  if (!spieler.length) return;
  const blatt = testAuswahlBlatt(T_ANSICHT, 'Testing ansehen', ['Spieler', 'Test im Diagramm'], [190, 170, 110, 110, 110, 120, 120, 110, 110, 30, 100, 220, 110], 2);
  const wer = feldSetzen(blatt, 'B3', spieler, spieler[0]);
  const da = tListe.map((x, i) => i).filter(i => daten.some(x => x.wer === wer && typeof x.werte[i] === 'number'));
  const was = feldSetzen(blatt, 'B4', da.map(testTitel), testTitel(da[0])), k = da.filter(i => testTitel(i) === was)[0];
  const eigene = i => daten.filter(x => x.wer === wer && typeof x.werte[i] === 'number');

  const verlauf = eigene(k), start = 7, unten = start + tListe.length + 3;
  const hoehe = Math.max(start + tListe.length, unten + 18, start + verlauf.length) + 1;
  if (blatt.getMaxRows() < hoehe) blatt.insertRowsAfter(blatt.getMaxRows(), hoehe - blatt.getMaxRows());
  if (blatt.getMaxColumns() < 13) blatt.insertColumnsAfter(blatt.getMaxColumns(), 13 - blatt.getMaxColumns());
  blatt.getRange(5, 1, blatt.getMaxRows() - 4, 13).clearContent().setBackground(null).setFontColor(null).setFontWeight('normal');

  testKopf(blatt, start - 1, 1, ['Test', 'Bereich', 'Erstes Testing', 'Voriges Testing', 'Letztes Testing', 'Veränderung zum vorigen', 'Veränderung seit dem ersten', 'Rang im Team', 'Schnitt im Team']);
  tListe.forEach((x, i) => {
    const l = eigene(i), z = start + i, n = l.length;
    blatt.getRange(z, 1, 1, 2).setNumberFormat('@').setValues([[testTitel(i), x[3]]]);
    if (!n) return;
    const letzter = l[n - 1], voriger = n > 1 ? l[n - 2].werte[i] : '', erster = l[0].werte[i], wert = letzter.werte[i];
    const rang = rangliste(daten, letzter.testing, i), dv = n > 1 ? runde(wert - voriger) : '', de = n > 1 ? runde(wert - erster) : '';
    blatt.getRange(z, 3, 1, 3).setNumberFormat(tFormat(x));
    blatt.getRange(z, 6, 1, 2).setNumberFormat('+0.0#;-0.0#;0');
    blatt.getRange(z, 8).setNumberFormat('@');
    blatt.getRange(z, 9).setNumberFormat('0.0#');
    blatt.getRange(z, 3, 1, 7).setValues([[erster, voriger, wert, dv, de, rang.filter(y => y.wer === wer)[0].rang + ' von ' + rang.length, runde(rang.reduce((a, y) => a + y.wert, 0) / rang.length)]]);
    blatt.getRange(z, 5).setFontWeight('bold');
    unterschied(blatt, z, 6, i, dv);
    unterschied(blatt, z, 7, i, de);
  });
  blatt.getRange(start + tListe.length, 1).setNumberFormat('@').setFontColor('#6b6e73')
    .setValue('Grün heißt verbessert. Bei Zeiten ist weniger besser. Veränderungen erscheinen ab dem zweiten Testing.');

  testKopf(blatt, start - 1, 11, ['Datum', 'Testing', was]);
  blatt.getRange(start, 11, verlauf.length, 1).setNumberFormat('dd.mm.yyyy');
  blatt.getRange(start, 12, verlauf.length, 1).setNumberFormat('@');
  blatt.getRange(start, 13, verlauf.length, 1).setNumberFormat(tFormat(tListe[k]));
  blatt.getRange(start, 11, verlauf.length, 3).setValues(verlauf.map(x => [x.datum, text(x.testing), x.werte[k]]));
  testDiagramm(blatt, blatt.getRange(start - 1, 12, verlauf.length + 1, 2), wer + ', ' + was, unten);
}

/** Blatt "Testing vergleichen": bis zu vier Spieler nebeneinander, dazu die Rangliste zu einem Test */
function testVergleich() {
  const daten = testDaten(), testings = einmalig(daten.map(x => x.testing)).reverse();
  if (!testings.length) return;
  const blatt = testAuswahlBlatt(T_VERGLEICH, 'Testing vergleichen', ['Spieler (bis zu vier)', 'Testing', 'Test für die Rangliste'], [190, 170, 130, 130, 130, 120, 110, 170, 30, 60, 170, 110, 130], 3);
  const t = feldSetzen(blatt, 'B4', testings, testings[0]);
  const was = feldSetzen(blatt, 'B5', tListe.map((x, i) => testTitel(i)), testTitel(0)), k = tListe.map((x, i) => testTitel(i)).indexOf(was);

  // Auswahl übernehmen. Leere Felder bleiben leer, doppelte Namen zählen einmal.
  const spieler = einmalig(daten.map(x => x.wer));
  let wahl = blatt.getRange('B3:E3').getValues()[0].map(String).map((n, i, l) => spieler.indexOf(n) >= 0 && l.indexOf(n) === i ? n : '');
  if (!wahl.some(n => n)) wahl = [0, 1, 2, 3].map(i => i < 2 ? spieler[i] || '' : '');
  wahl.forEach((n, i) => {
    const feld = blatt.getRange(3, 2 + i).setNumberFormat('@').setBackground('#fde8e9').setFontWeight('bold').setDataValidation(auswahl(spieler));
    if (n) feld.setValue(text(n)); else feld.clearContent();
  });
  const wer = wahl.filter(n => n), rang = rangliste(daten, t, k), start = 8, unten = start + tListe.length + 3;

  const hoehe = Math.max(start + tListe.length, unten + 18, start + rang.length) + 1;
  if (blatt.getMaxRows() < hoehe) blatt.insertRowsAfter(blatt.getMaxRows(), hoehe - blatt.getMaxRows());
  if (blatt.getMaxColumns() < 13) blatt.insertColumnsAfter(blatt.getMaxColumns(), 13 - blatt.getMaxColumns());
  blatt.getRange(6, 1, blatt.getMaxRows() - 5, 13).clearContent().setBackground(null).setFontColor(null).setFontWeight('normal');

  testKopf(blatt, start - 1, 1, ['Test'].concat(wer));
  testKopf(blatt, start - 1, 6, ['Schnitt im Team', 'Bestwert', 'Bester Spieler']);
  tListe.forEach((x, i) => {
    const l = rangliste(daten, t, i), z = start + i, werte = wer.map(n => (l.filter(y => y.wer === n)[0] || { wert: '' }).wert);
    blatt.getRange(z, 1).setNumberFormat('@').setValue(testTitel(i));
    blatt.getRange(z, 2, 1, wer.length).setNumberFormat(tFormat(x)).setValues([werte]);
    const da = werte.filter(y => y !== '');
    if (da.length > 1) werte.forEach((y, j) => { if (y !== '' && !da.some(q => besser(i, q, y))) blatt.getRange(z, 2 + j).setFontWeight('bold').setFontColor('#1e7b34'); });
    if (!l.length) return;
    blatt.getRange(z, 6, 1, 2).setNumberFormat('0.0#').setValues([[runde(l.reduce((a, y) => a + y.wert, 0) / l.length), l[0].wert]]);
    blatt.getRange(z, 8).setNumberFormat('@').setValue(text(l.filter(y => y.rang === 1).map(y => y.wer).join(', ')));
  });
  blatt.getRange(start + tListe.length, 1).setNumberFormat('@').setFontColor('#6b6e73').setValue('Grün ist der beste Wert der gewählten Spieler. Bei Zeiten ist weniger besser.');

  testKopf(blatt, start - 1, 10, ['Rang', 'Spieler', was, 'Veränderung zum vorigen']);
  if (rang.length) {
    const df = rang.map(x => { const v = vorherWert(daten, x.wer, t, k); return v === '' ? '' : runde(x.wert - v); });
    blatt.getRange(start, 10, rang.length, 1).setNumberFormat('0');
    blatt.getRange(start, 11, rang.length, 1).setNumberFormat('@');
    blatt.getRange(start, 12, rang.length, 1).setNumberFormat(tFormat(tListe[k]));
    blatt.getRange(start, 13, rang.length, 1).setNumberFormat('+0.0#;-0.0#;0');
    blatt.getRange(start, 10, rang.length, 4).setValues(rang.map((x, i) => [x.rang, text(x.wer), x.wert, df[i]]));
    df.forEach((x, i) => unterschied(blatt, start + i, 13, k, x));
  }
  testDiagramm(blatt, blatt.getRange(start - 1, 11, Math.max(rang.length, 1) + 1, 2), was + ', ' + t, unten);
}

/** Säulen, weil es anfangs nur ein Testing gibt und eine Linie dann leer aussieht */
function testDiagramm(blatt, bereich, titel, zeile) {
  const da = blatt.getCharts()[0];
  const bau = (da ? da.modify().clearRanges() : blatt.newChart())
    .asColumnChart().addRange(bereich).setNumHeaders(1).setPosition(zeile, 1, 0, 0)
    .setOption('title', titel).setOption('width', 860).setOption('height', 340)
    .setOption('colors', ['#be1622']).setOption('legend', { position: 'none' });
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

/** Mit abfrage wird eine Suche geschickt, sonst nur gelesen */
function abrufen(url, abfrage) {
  const dazu = abfrage ? { method: 'post', contentType: 'application/json', payload: JSON.stringify(abfrage) } : {};
  const kopf = { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() };
  let r = UrlFetchApp.fetch(url, Object.assign({ headers: Object.assign({ 'X-Goog-User-Project': PROJEKT }, kopf), muteHttpExceptions: true }, dazu));
  if (r.getResponseCode() === 403) r = UrlFetchApp.fetch(url, Object.assign({ headers: kopf, muteHttpExceptions: true }, dazu));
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
  if (blatt.getMaxColumns() < n) blatt.insertColumnsAfter(blatt.getMaxColumns(), n - blatt.getMaxColumns());
  if (blatt.getMaxRows() < werte.length + 1) blatt.insertRowsAfter(blatt.getMaxRows(), werte.length + 1 - blatt.getMaxRows());
  blatt.getRange(1, 1, blatt.getMaxRows(), n).clearContent();
  blatt.getRange(1, 1, 1, n).setValues([titel]).setFontWeight('bold').setBackground('#be1622').setFontColor('#ffffff');
  blatt.setFrozenRows(1);
  if (!werte.length) return;
  for (let s = 1; s <= n; s++) blatt.getRange(2, s, werte.length, 1).setNumberFormat(formate[s] || '@');
  blatt.getRange(2, 1, werte.length, n).setValues(werte);
}
