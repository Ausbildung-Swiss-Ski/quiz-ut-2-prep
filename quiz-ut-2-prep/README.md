# Test zur Vorbereitungsaufgabe, Unterrichten und Technik 2 (Ski)

Statische Webseite in Deutsch, Französisch und Italienisch, ohne Server und ohne Datenübermittlung.

- `index.html`: Test. Öffnet nur mit einem gültigen Kurslink und nur in der darin festgelegten Zeit.
- `kursleitung.html`: Die Kursleitung erstellt hier mit dem Passwort den Link und den QR-Code für ihren Kurs.
- `daten.js`: Fragen und Bilder, verschlüsselt. Die lesbare Fassung, die Lösungen und das Passwort gehören nicht in dieses Repository.
- Sprache direkt aufrufen: `?lang=de`, `?lang=fr`, `?lang=it`

Grenze: Der Zugang schliesst zur festgelegten Zeit, ein vorzeitiges Schliessen von Hand ist ohne Server nicht möglich.

`qrcode.js`: QR Code Generator for JavaScript, Kazuhiko Arase, MIT-Lizenz.
