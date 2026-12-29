# Youth Program

Übungsplan mit Scoreboard, Kalender und Tagesübungen. Die Seite läuft über GitHub Pages.

- `index.html`: die ganze Seite. Feste Wochentage gibt es nicht, jeder Spieler trägt selbst ein, was er an einem Tag macht. Spieler und Übungen liegen in der Datenbank und werden als Admin oder Trainer auf der Seite bearbeitet.
- Für Admin und Trainer zeigt sie zusätzlich die Gym-Woche, den Fortschritt pro Spieler und gespeicherte Trainingspläne. Eine Änderung am gespeicherten Plan gilt gleich bei allen Spielern, die ihn haben.
- Spieler wählen jeden Monat ein Wochenziel fürs Gym. Es steht in `training` beim Ersten des Monats als `ziel`.
- Testing: Admin und Trainer starten einen Testing-Tag, wählen die Anwesenden und tragen die Ergebnisse ein. Zu den zehn festen Tests können sie eigene ergänzen. Alle Spieler sehen alle Ergebnisse, ändern können sie nichts. Ein Dokument pro Testing in `testing`.
- `config.js`: Verbindung zu Firebase
- `firestore.rules`: Schutzregeln, in der Firebase-Konsole unter Firestore, Rules einfügen
- `fonts/`: Schrift Barlow, frei nutzbar (SIL Open Font License)
- `google-sheets/`: Apps Script, das die Trainingsdaten und Testings in eine Google-Tabelle überträgt (liest nur)
