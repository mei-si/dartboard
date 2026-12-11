# Dartboard

Dart-Zähler fürs iPhone als Web-App (PWA): 301, 501, Cricket, Hunter und Bob's 27.
Läuft im Vollbild vom Home-Bildschirm und offline. Ohne Konto, die Daten bleiben auf dem Handy.

## Veröffentlichen mit GitHub Pages

1. Auf github.com ein neues **öffentliches** Repository anlegen, z. B. `dartboard`.
2. Alle Dateien aus diesem Ordner hochladen („Add file → Upload files“ oder per `git push`).
   Die Ordner `tests/` und `tools/` sowie `package.json` sind optional, schaden aber nicht.
3. Im Repository: **Settings → Pages → Source: „Deploy from a branch“ → Branch `main`, Ordner `/ (root)`** → Save.
4. Nach ca. 1 Minute ist die App unter `https://<dein-github-name>.github.io/dartboard/` erreichbar.

## Auf dem iPhone installieren

1. Link **in Safari** öffnen (aus WhatsApp heraus ggf. „In Safari öffnen“).
2. **Teilen → „Zum Home-Bildschirm“**.
3. Ab jetzt über das Icon starten: Vollbild, ohne Adresszeile, auch offline.

## Updates

Nach jeder Änderung in `sw.js` die Versionsnummer in `const VERSION = 'v1.11'` hochzählen (`v1.12`, `v1.13`, …).
Sonst bleibt auf den Handys die alte Version im Offline-Cache.
Die Handys holen sich die neue Version beim Öffnen mit Internet und laden sich dann von selbst neu
(mitten im Spiel erst beim nächsten Startbildschirm). Welche Version läuft, steht unten auf der Startseite.
Gespeicherte Namen und ein laufendes Spiel bleiben dabei erhalten.

## Entwicklung

- Lokal starten: `python -m http.server 5173` und `http://localhost:5173` öffnen
  (lokal ist der Offline-Cache absichtlich aus).
- Logik-Tests: `node --test tests/logic.test.js`
- Icons neu erzeugen: `node tools/make-icons.mjs`
