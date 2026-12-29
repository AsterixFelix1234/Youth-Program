# Youth Program

Übungsplan mit Scoreboard, Kalender und Tagesübungen. Die Seite läuft über GitHub Pages.

- `index.html`: die ganze Seite. Feste Wochentage gibt es nicht, jeder Spieler trägt selbst ein, was er an einem Tag macht. Spieler und Übungen liegen in der Datenbank und werden als Admin oder Trainer auf der Seite bearbeitet.
- Für Admin und Trainer zeigt sie zusätzlich die Gym-Woche, den Fortschritt pro Spieler und gespeicherte Trainingspläne. Eine Änderung am gespeicherten Plan gilt gleich bei allen Spielern, die ihn haben.
- Spieler wählen jeden Monat ein Wochenziel fürs Gym. Es steht in `training` beim Ersten des Monats als `ziel`.
- „Felix Übungen“: die 12 Stretching-Übungen aus `paket.json`. Der Plan wird einmal automatisch als gespeicherter Plan angelegt, danach gilt nur noch die Fassung in der Datenbank. Der Name eines Stretching-Plans steht bei jeder Übung im Feld `plan`.
- Kalender für Admin und Trainer: Gym-Woche, Stretching-Woche (wer hat sein Stretching gemacht?) und Monat.
- Testing: Admin und Trainer starten einen Testing-Tag, wählen die Anwesenden und tragen die Ergebnisse ein. Zu den zehn festen Tests können sie eigene ergänzen. Alle Spieler sehen alle Ergebnisse, ändern können sie nichts. Ein Dokument pro Testing in `testing`.
- Throwing und Befinden: Der Spieler trägt ein, ob und wie viel er geworfen hat (Bereich, Intensität, Arm davor und danach), und über den Knopf oben rechts einmal am Tag, wie es Körper, Arm und Kopf geht. Beides steht als `wurf` und `fuehl` beim Tag in `training`. Lesen können das nur der Spieler selbst, Admin und Trainer. Ins Google Sheet kommt es nicht.
- Throwing Metrics Log (`#_metrics`, Knopf oben links): Sessions mit jedem einzelnen Wurf. Bullpen und Flat Ground nur bei Position Pitcher, mit Pitch, Ziel, tatsächlicher Stelle und auf Wunsch Speed, gespeichert wird jeder Pitch mit dem Hakerl. Pulldowns für alle, mit Ballgewicht und Speed. Dazu Auswertung mit Strikes und Balls, Strikezone, Speed und Verlauf. Eine Session ist ein Dokument in `metrics`, die Pitches eines Spielers stehen in `pitches`. Lesen und schreiben können nur der Spieler selbst, Admin und Trainer. Beim Throwing des Tages zählen die Würfe von selbst mit. Der Bereich braucht die Rules aus `firestore.rules`, ohne sie sehen Spieler ihn nicht. Im Code beginnt alles dazu mit `pen`.
- Befinden für Admin und Trainer: Ein Spieler ist rot, wenn sein letzter Eintrag Schmerzen meldet oder sein Arm beim letzten Werfen bei 4 oder 5 lag (Regel in `armStand`). Beim Spieler zeigt „Befinden“ den Verlauf des Arms über je 4 Wochen.
- Mental Work: eigenes Feld, vorerst leer.
- Scoreboard: bewegtes Gewicht und Verbesserung in Prozent gegenüber den eigenen 8 Wochen davor. In `punkte` stehen nur diese Summen.
- Aufbau: Es ist immer nur ein Bereich sichtbar, gewählt über die Leiste (Handy: unten, Computer: links). Spieler: Dashboard, Kalender, Fortschritt, Scoreboard, Mehr. Admin und Trainer: Dashboard, Spieler, Kalender, Fortschritt, Mehr. Was nicht in die Handy-Leiste passt, steht dort unter „Mehr“, am Computer in der Leiste. Unter „Fortschritt“ sehen Spieler nur die eigenen Diagramme, Admin und Trainer jeden Spieler und den Vergleich von bis zu vier Spielern. Dunkel ist Standard, umstellbar unter „Mehr“ (gilt pro Gerät). Zuständig ist `bereichMalen` in `index.html`. Ab 1000 px Breite stehen die Teile eines Bereichs nebeneinander (Blöcke „Computer und Laptop“ und danach am Ende der Styles), darunter gilt die Handy-Ansicht.
- `sw.js`: speichert Bibliotheken, Schriften und Bilder auf dem Gerät, damit die App schneller startet. Änderungen an der Seite selbst kommen sofort an.
- Anleitung zum Speichern als App: erscheint am Handy gleich nach der Anmeldung, bis sie abgehakt ist. Der Haken gilt pro Gerät (`youth-app-anleitung` im Browserspeicher).
- `config.js`: Verbindung zu Firebase
- `firestore.rules`: Schutzregeln, in der Firebase-Konsole unter Firestore, Rules einfügen
- `fonts/`: Schrift Barlow, frei nutzbar (SIL Open Font License)
- `google-sheets/`: Apps Script, das die Trainingsdaten, Testings und den Throwing Metrics Log in eine Google-Tabelle überträgt (liest nur)
