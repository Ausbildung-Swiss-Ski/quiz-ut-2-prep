const TESTSEITE = 'index.html';
const TK = {
  de: { titel: 'Kurslink erstellen', modul: 'Unterrichten und Technik 2, Vorbereitungsaufgabe', text: 'Der Link öffnet den Test nur für diesen Kurs und nur in der gewählten Zeit. Danach schliesst er von selbst.',
    passwort: 'Passwort der Kursleitung', kurs: 'Kursnummer', variante: 'Modul', von: 'Offen ab', bis: 'Offen bis', los: 'Link erstellen',
    pflicht: 'Bitte alle Felder ausfüllen.', reihenfolge: 'Das Ende muss nach dem Beginn und in der Zukunft liegen.', falsch: 'Das Passwort ist falsch.',
    fertig: 'Link für den Kurs', fertigCode: 'Zugangscode für den Kurs', codeKopieren: 'Code kopieren', nurCode: 'Diese Seite ist eine Vorschau. Kopiere den Code und füge ihn im Test unter «Link des Kurses» ein. Link und QR-Code erscheinen erst in der veröffentlichten Fassung.', kopieren: 'Link kopieren', kopiert: 'Kopiert', teilen: 'Link senden' },
  fr: { titel: 'Créer le lien du cours', modul: 'Enseignement et Technique 2, tâche préparatoire', text: 'Le lien ouvre le test uniquement pour ce cours et pendant la période choisie. Ensuite, il se ferme de lui-même.',
    passwort: 'Mot de passe des chef·fe·s de cours', kurs: 'Numéro du cours', variante: 'Module', von: 'Ouvert dès', bis: 'Ouvert jusqu’à', los: 'Créer le lien',
    pflicht: 'Remplis tous les champs.', reihenfolge: 'La fin doit être après le début et dans le futur.', falsch: 'Le mot de passe est faux.',
    fertig: 'Lien pour le cours', fertigCode: 'Code d’accès pour le cours', codeKopieren: 'Copier le code', nurCode: 'Cette page est un aperçu. Copie le code et colle-le dans le test, sous « Lien du cours ». Le lien et le code QR n’apparaissent que dans la version publiée.', kopieren: 'Copier le lien', kopiert: 'Copié', teilen: 'Envoyer le lien' },
  it: { titel: 'Creare il link del corso', modul: 'Insegnamento e tecnica 2, compito preparatorio', text: 'Il link apre il test solo per questo corso e nel periodo scelto. In seguito si chiude da solo.',
    passwort: 'Password della direzione del corso', kurs: 'Numero del corso', variante: 'Modulo', von: 'Aperto dal', bis: 'Aperto fino al', los: 'Creare il link',
    pflicht: 'Compila tutti i campi.', reihenfolge: 'La fine deve essere dopo l’inizio e nel futuro.', falsch: 'La password è sbagliata.',
    fertig: 'Link per il corso', fertigCode: 'Codice d’accesso per il corso', codeKopieren: 'Copiare il codice', nurCode: 'Questa pagina è un’anteprima. Copia il codice e incollalo nel test, sotto «Link del corso». Il link e il codice QR appaiono solo nella versione pubblicata.', kopieren: 'Copiare il link', kopiert: 'Copiato', teilen: 'Inviare il link' },
};
const app = document.getElementById('app');
const wunsch = new URLSearchParams(location.search).get('lang') || (navigator.language || '').slice(0, 2);
let sprache = TK[wunsch] ? wunsch : 'de';
const lokal = d => new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 16);
const stunde = n => { const d = new Date(); d.setMinutes(0, 0, 0); d.setHours(d.getHours() + n); return lokal(d); };
const werte = { kurs: '', variante: '0', von: stunde(0), bis: stunde(4) };

async function oeffneTresor(passwort) {
  const basis = await crypto.subtle.importKey('raw', new TextEncoder().encode(passwort.trim()), 'PBKDF2', false, ['deriveKey']);
  const k = await crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: zuBytes(TRESOR.salz), iterations: TRESOR.runden }, basis, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
  const klar = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: zuBytes(TRESOR.iv) }, k, zuBytes(TRESOR.inhalt));
  return JSON.parse(new TextDecoder().decode(klar));
}

function zeige() {
  const t = TK[sprache];
  document.documentElement.lang = sprache; document.title = t.titel;
  document.getElementById('sprachen').innerHTML = Object.keys(TK).map(s => `<button type="button" data-s="${s}" aria-pressed="${s === sprache}">${s.toUpperCase()}</button>`).join('');
  app.innerHTML = `<h1>${t.titel}</h1><p class="modul zeile">${t.modul}</p><p>${t.text}</p><form novalidate><div class="felder">
    <label class="feld">${t.kurs}<input type="text" name="kurs" maxlength="40" autocomplete="off"></label>
    <label class="feld">${t.variante}<select name="variante">${VARIANTEN.map((v, i) => `<option value="${i}">${v}</option>`).join('')}</select></label>
    <label class="feld">${t.von}<input type="datetime-local" name="von"></label>
    <label class="feld">${t.bis}<input type="datetime-local" name="bis"></label>
    <label class="feld">${t.passwort}<input type="password" name="passwort" autocomplete="off"></label></div>
    <p class="fehler" role="alert"></p><button class="knopf">${t.los}</button></form><section id="ausgabe" aria-live="polite"></section>`;
  const form = app.querySelector('form'), fehler = s => { app.querySelector('.fehler').textContent = s; };
  for (const n in werte) form[n].value = werte[n];
  form.oninput = () => { for (const n in werte) werte[n] = form[n].value; document.getElementById('ausgabe').innerHTML = ''; };
  form.onsubmit = async e => {
    e.preventDefault(); fehler('');
    const kurs = werte.kurs.trim(), von = Math.floor(new Date(werte.von) / 6e4), bis = Math.floor(new Date(werte.bis) / 6e4);
    if (!kurs || !von || !bis || !form.passwort.value) return fehler(t.pflicht);
    if (bis <= von || bis * 6e4 <= Date.now()) return fehler(t.reihenfolge);
    let tresor;
    try { tresor = await oeffneTresor(form.passwort.value); } catch (x) { return fehler(t.falsch); }
    const angaben = new TextEncoder().encode(JSON.stringify([kurs, +werte.variante, von, bis]));
    const k = await crypto.subtle.importKey('jwk', tresor.privat, ECDSA, false, ['sign']);
    const signatur = await crypto.subtle.sign(SIGNATUR, k, angaben);
    zeigeLink(kurs, `${ausBytes(angaben)}.${ausBytes(signatur)}.${tresor.daten}`);
  };
}

// In einer Vorschau ohne eigene Adresse gibt es keinen Link: dann erscheint nur der Code zum Einfügen.
function adresse() {
  try { return new URL(TESTSEITE, location.href.split(/[?#]/)[0]).href; } catch (e) { return null; }
}

function zeigeLink(kurs, code) {
  const seite = adresse(), link = seite ? `${seite}#${code}` : code;
  const t = TK[sprache], aus = document.getElementById('ausgabe');
  const qr = qrcode(0, 'L');
  if (seite) { qr.addData(link); qr.make(); }
  aus.innerHTML = `<h2></h2>${seite ? `<div class="qr">${qr.createSvgTag({ cellSize: 4, margin: 16, scalable: true })}</div>` : `<p>${t.nurCode}</p>`}<p class="link"></p>
    <div class="knoepfe"><button type="button" class="knopf" id="kopieren">${seite ? t.kopieren : t.codeKopieren}</button>${navigator.share ? `<button type="button" class="knopf zweit" id="teilen">${t.teilen}</button>` : ''}</div>`;
  aus.querySelector('h2').textContent = `${seite ? t.fertig : t.fertigCode} ${kurs}`;
  aus.querySelector('.link').textContent = link;
  document.getElementById('kopieren').onclick = async e => {
    try { await navigator.clipboard.writeText(link); }
    catch (x) { getSelection().selectAllChildren(aus.querySelector('.link')); if (!document.execCommand('copy')) return; }
    e.target.textContent = t.kopiert;
  };
  if (navigator.share) document.getElementById('teilen').onclick = () => navigator.share({ url: link }).catch(() => {});
  aus.scrollIntoView({ behavior: 'smooth' });
}

document.getElementById('sprachen').onclick = e => { if (e.target.dataset.s) { sprache = e.target.dataset.s; zeige(); } };
zeige();
