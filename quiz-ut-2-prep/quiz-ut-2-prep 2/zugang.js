// Kurscode: 6 Ziffern. Sie enthalten Beginn, Dauer und Modul, verschlüsselt mit der Kursnummer.
// Der Code gilt deshalb nur zusammen mit der Kursnummer, für die er erstellt wurde.
const VARIANTEN = ['Foundation', 'Race', 'Freestyle'];
const DAUER = [1, 2, 3, 4, 6, 8, 12, 24, 48, 72, 96, 120, 144, 168, 240, 336, 504, 672]; // Stunden
const SCHRITT = 18e5, SCHRITTE = 366 * 48; // Beginn in halben Stunden, wiederholt sich nach 366 Tagen
const TAG = 864e5, VORLAUF = 150 * TAG;
const zuBytes = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), z => z.charCodeAt(0));
const nurZeichen = kurs => kurs.normalize('NFD').toUpperCase().replace(/[^A-Z0-9]/g, '');

// Zeit des Webservers, damit eine verstellte Geräteuhr den Test nicht öffnet. Lokal gilt die Geräteuhr.
async function jetzt() {
  try {
    const d = Date.parse((await fetch(location.pathname, { method: 'HEAD', cache: 'no-store' })).headers.get('date'));
    if (d) return d;
  } catch (e) { /* lokal geöffnet oder offline */ }
  return Date.now();
}

// Umkehrbare Mischung einer sechsstelligen Zahl in acht Runden, abhängig von der Kursnummer.
async function mische(zahl, kurs, zurueck) {
  let a = Math.floor(zahl / 1000), b = zahl % 1000;
  for (let i = 0; i < 8; i++) {
    const runde = zurueck ? 7 - i : i;
    if (zurueck) [a, b] = [b, a];
    const h = new DataView(await crypto.subtle.digest('SHA-256', new TextEncoder().encode([SCHLUESSEL, nurZeichen(kurs), runde, b].join('|'))));
    a = (a + (zurueck ? 1000 - h.getUint32(0) % 1000 : h.getUint32(0) % 1000)) % 1000;
    if (!zurueck) [a, b] = [b, a];
  }
  return a * 1000 + b;
}

async function erstelleCode(kurs, variante, von, dauer) {
  const beginn = Math.floor(von / SCHRITT) % SCHRITTE;
  return String(await mische((beginn * DAUER.length + dauer) * VARIANTEN.length + variante, kurs)).padStart(6, '0');
}

async function pruefeCode(kurs, eingabe) {
  const code = eingabe.replace(/\s/g, ''), falsch = { fehler: 'ungueltig' };
  if (!nurZeichen(kurs) || !/^\d{6}$/.test(code)) return falsch;
  let z = await mische(+code, kurs, true);
  const variante = z % VARIANTEN.length; z = Math.floor(z / VARIANTEN.length);
  const dauer = DAUER[z % DAUER.length] * 36e5, beginn = Math.floor(z / DAUER.length);
  if (beginn >= SCHRITTE) return falsch;
  const zeit = await jetzt(), runde = SCHRITT * SCHRITTE;
  let von = beginn * SCHRITT + Math.floor(zeit / runde) * runde;
  if (von - zeit > VORLAUF) von -= runde; else if (zeit - von > runde - VORLAUF) von += runde;
  const bis = von + dauer;
  // Ein Tippfehler ergibt eine zufällige Zeit. Eine Zeitangabe erscheint darum nur, wenn sie nahe liegt.
  if (zeit < von) return von - zeit < 14 * TAG ? { fehler: 'frueh', zeit: von } : falsch;
  if (zeit >= bis) return zeit - bis < 14 * TAG ? { fehler: 'zu', zeit: bis } : falsch;
  const roh = zuBytes(DATEN);
  const k = await crypto.subtle.importKey('raw', zuBytes(SCHLUESSEL), 'AES-GCM', false, ['decrypt']);
  const klar = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: roh.slice(0, 12) }, k, roh.slice(12));
  return { code, nummer: kurs.trim().replace(/\s+/g, ' ').toUpperCase(), variante: VARIANTEN[variante], bis, daten: JSON.parse(new TextDecoder().decode(klar)) };
}
