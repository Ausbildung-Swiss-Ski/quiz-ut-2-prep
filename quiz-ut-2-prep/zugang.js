// Kurslink: <Angaben>.<Signatur>.<Datenschlüssel>. Nur die Kursleitungsseite kann gültige Links unterschreiben.
const VARIANTEN = ['Foundation', 'Race', 'Freestyle'];
const zuBytes = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), z => z.charCodeAt(0));
const ausBytes = b => btoa(Array.from(new Uint8Array(b), x => String.fromCharCode(x)).join('')).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const ECDSA = { name: 'ECDSA', namedCurve: 'P-256' }, SIGNATUR = { name: 'ECDSA', hash: 'SHA-256' };

// Zeit des Webservers, damit eine verstellte Geräteuhr den Test nicht öffnet. Lokal gilt die Geräteuhr.
async function jetzt() {
  try {
    const d = Date.parse((await fetch(location.pathname, { method: 'HEAD', cache: 'no-store' })).headers.get('date'));
    if (d) return d;
  } catch (e) { /* lokal geöffnet oder offline */ }
  return Date.now();
}

async function liesTicket(eingabe) {
  const token = eingabe.trim().replace(/^.*#/, '');
  if (!token) return { fehler: 'ungueltig' };
  try {
    const [angaben, signatur, schluessel] = token.split('.').map(zuBytes);
    const pruef = await crypto.subtle.importKey('jwk', PRUEFSCHLUESSEL, ECDSA, false, ['verify']);
    if (!await crypto.subtle.verify(SIGNATUR, pruef, signatur, angaben)) return { fehler: 'ungueltig' };
    const [nummer, variante, von, bis] = JSON.parse(new TextDecoder().decode(angaben));
    const zeit = await jetzt();
    if (zeit < von * 6e4) return { fehler: 'frueh', zeit: von * 6e4 };
    if (zeit >= bis * 6e4) return { fehler: 'zu', zeit: bis * 6e4 };
    const roh = zuBytes(DATEN);
    const k = await crypto.subtle.importKey('raw', schluessel, 'AES-GCM', false, ['decrypt']);
    const klar = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: roh.slice(0, 12) }, k, roh.slice(12));
    return { token, nummer, variante: VARIANTEN[variante], bis: bis * 6e4, daten: JSON.parse(new TextDecoder().decode(klar)) };
  } catch (e) { return { fehler: 'ungueltig' }; }
}
