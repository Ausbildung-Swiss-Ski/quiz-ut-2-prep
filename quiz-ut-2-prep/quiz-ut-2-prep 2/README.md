# Test zur Vorbereitungsaufgabe, Unterrichten und Technik 2 (Ski)

Statische Webseite in Deutsch, Französisch und Italienisch, ohne Server und ohne Datenübermittlung.

- `index.html`: Test. Öffnet nur mit Kursnummer und passendem Kurscode und nur in der darin festgelegten Zeit.
- `kursleitung.html`: Die Kursleitung erstellt hier mit dem Passwort den Code (6 Ziffern), den Link und den QR-Code für ihren Kurs.
- `daten.js`: Fragen und Bilder, verschlüsselt. Die lesbare Fassung, die Lösungen und das Passwort gehören nicht in dieses Repository.
- Sprache direkt aufrufen: `?lang=de`, `?lang=fr`, `?lang=it`

Grenzen: Der Schlüssel zu den Fragen liegt in `daten.js`. Das schützt vor zufälligem Mitlesen, nicht vor einer Person, die den Programmcode auswertet. Der Zugang schliesst zur festgelegten Zeit, ein vorzeitiges Schliessen von Hand ist ohne Server nicht möglich.

`qrcode.js`: QR Code Generator for JavaScript, Kazuhiko Arase, MIT-Lizenz.
