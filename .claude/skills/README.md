# Übernommene Skills

Unveränderte Kopien, geprüft am 23.12.2026. Weggelassen sind nur Testdateien (`ui-ux-pro-max/scripts/tests`, `security-audit/**/*.test.*`). Lizenztexte liegen im jeweiligen Ordner.

| Skill | Quelle | Commit | Lizenz |
|---|---|---|---|
| impeccable | https://github.com/pbakaus/impeccable | 3c761b60f7ef4c27c8254692b7138b63ff9a90df | Apache 2.0 |
| unslop | https://github.com/heydamir/unslop (Damir Sokolovsky) | 7b01aa91a3f0074dadc00d6d4b3d098ab12dcbfd | CC BY 4.0 |
| ui-ux-pro-max | https://github.com/nextlevelbuilder/ui-ux-pro-max-skill | 8b5fb8cac306bca82d2842e99231f3ff561955ef | MIT |
| hallmark | https://github.com/Nutlope/hallmark | 04977e15f3dfd6ee4b74c887dac3eb52665d6c92 | MIT |
| security-audit | https://github.com/cloudflare/security-audit-skill | ff8913ca900023b4b50b7d0db54fb9c321d7d29f | MIT |

- Die automatischen Hooks von Impeccable sind nicht eingerichtet. Sein Startprogramm lädt beim ersten Aufruf ein Programm von GitHub und prüft es gegen `engine-checksums.txt`. Ohne dieses Programm funktionieren die Anleitungen trotzdem.
- Hallmark kann Bilder über Together AI erzeugen, aber nur mit einem eigenen Schlüssel (`TOGETHER_API_KEY`). Hier ist keiner hinterlegt.
