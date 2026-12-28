const TESTSEITE = 'index.html';
const TK = {
  de: { locale: 'de-CH', titel: 'Kurscode erstellen', modul: 'Unterrichten und Technik 2, Vorbereitungsaufgabe', text: 'Der Code öffnet den Test nur für diesen Kurs und nur in der gewählten Zeit. Danach schliesst er von selbst.',
    passwort: 'Passwort der Kursleitung', kurs: 'Kursnummer', beispiel: '- Beispiel UR 201.27', variante: 'Modul', von: 'Offen ab', dauer: 'Dauer', stunden: n => `${n} ${n === 1 ? 'Stunde' : 'Stunden'}`, tage: n => `${n} ${n === 1 ? 'Tag' : 'Tage'}`, los: 'Code erstellen',
    pflicht: 'Bitte alle Felder ausfüllen.', reihenfolge: 'Der Test wäre in dieser Zeit bereits geschlossen.', spaet: 'Der Beginn darf höchstens fünf Monate in der Zukunft liegen.', falsch: 'Das Passwort ist falsch.',
    fertig: 'Code für den Kurs', offen: (a, b) => `Offen vom ${a} bis ${b}`, beides: 'Die Teilnehmenden geben die Kursnummer und den Code ein.', oder: 'Oder sie öffnen den Test direkt mit dem Link oder dem QR-Code.', codeKopieren: 'Code kopieren', kopieren: 'Link kopieren', kopiert: 'Kopiert', teilen: 'Link senden' },
  fr: { locale: 'fr-CH', titel: 'Créer le code du cours', modul: 'Enseignement et Technique 2, tâche préparatoire', text: 'Le code ouvre le test uniquement pour ce cours et pendant la période choisie. Ensuite, le test se ferme de lui-même.',
    passwort: 'Mot de passe des chef·fe·s de cours', kurs: 'Numéro du cours', beispiel: '- exemple UR 201.27', variante: 'Module', von: 'Ouvert dès', dauer: 'Durée', stunden: n => `${n} ${n === 1 ? 'heure' : 'heures'}`, tage: n => `${n} ${n === 1 ? 'jour' : 'jours'}`, los: 'Créer le code',
    pflicht: 'Remplis tous les champs.', reihenfolge: 'Avec ces indications, le test serait déjà fermé.', spaet: 'L’ouverture peut être fixée au maximum cinq mois à l’avance.', falsch: 'Le mot de passe est faux.',
    fertig: 'Code pour le cours', offen: (a, b) => `Ouvert du ${a} au ${b}`, beides: 'Les participant·e·s saisissent le numéro du cours et le code.', oder: 'Le lien ou le code QR ouvrent aussi directement le test.', codeKopieren: 'Copier le code', kopieren: 'Copier le lien', kopiert: 'Copié', teilen: 'Envoyer le lien' },
  it: { locale: 'it-CH', titel: 'Creare il codice del corso', modul: 'Insegnamento e tecnica 2, compito preparatorio', text: 'Il codice apre il test solo per questo corso e nel periodo scelto. In seguito il test si chiude da solo.',
    passwort: 'Password della direzione del corso', kurs: 'Numero del corso', beispiel: '- esempio UR 201.27', variante: 'Modulo', von: 'Aperto dal', dauer: 'Durata', stunden: n => `${n} ${n === 1 ? 'ora' : 'ore'}`, tage: n => `${n} ${n === 1 ? 'giorno' : 'giorni'}`, los: 'Creare il codice',
    pflicht: 'Compila tutti i campi.', reihenfolge: 'Con queste indicazioni il test sarebbe già chiuso.', spaet: 'L’apertura può essere fissata al massimo cinque mesi prima.', falsch: 'La password è sbagliata.',
    fertig: 'Codice per il corso', offen: (a, b) => `Aperto dal ${a} al ${b}`, beides: 'I partecipanti inseriscono il numero del corso e il codice.', oder: 'Anche il link o il codice QR aprono direttamente il test.', codeKopieren: 'Copiare il codice', kopieren: 'Copiare il link', kopiert: 'Copiato', teilen: 'Inviare il link' },
};
const app = document.getElementById('app');
const wunsch = new URLSearchParams(location.search).get('lang') || (navigator.language || '').slice(0, 2);
let sprache = TK[wunsch] ? wunsch : 'de';
const lokal = d => new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 16);
const stunde = n => { const d = new Date(); d.setMinutes(0, 0, 0); d.setHours(d.getHours() + n); return lokal(d); };
const werte = { kurs: '', variante: '0', von: stunde(0), dauer: '3' };

async function pruefePasswort(passwort) {
  const basis = await crypto.subtle.importKey('raw', new TextEncoder().encode(passwort.trim()), 'PBKDF2', false, ['deriveKey']);
  const k = await crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: zuBytes(TRESOR.salz), iterations: TRESOR.runden }, basis, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
  await crypto.subtle.decrypt({ name: 'AES-GCM', iv: zuBytes(TRESOR.iv) }, k, zuBytes(TRESOR.inhalt)); // misslingt mit falschem Passwort
}

function zeige() {
  const t = TK[sprache];
  document.documentElement.lang = sprache; document.title = t.titel;
  document.getElementById('sprachen').innerHTML = Object.keys(TK).map(s => `<button type="button" data-s="${s}" aria-pressed="${s === sprache}">${s.toUpperCase()}</button>`).join('');
  app.innerHTML = `<h1>${t.titel}</h1><p class="modul zeile">${t.modul}</p><p>${t.text}</p><form novalidate><div class="felder">
    <label class="feld">${t.kurs} <span class="beispiel">${t.beispiel}</span><input type="text" name="kurs" maxlength="40" autocomplete="off"></label>
    <label class="feld">${t.variante}<select name="variante">${VARIANTEN.map((v, i) => `<option value="${i}">${v}</option>`).join('')}</select></label>
    <label class="feld">${t.von}<input type="datetime-local" name="von" step="1800"></label>
    <label class="feld">${t.dauer}<select name="dauer">${DAUER.map((h, i) => `<option value="${i}">${h < 24 ? t.stunden(h) : t.tage(h / 24)}</option>`).join('')}</select></label>
    <label class="feld">${t.passwort}<input type="password" name="passwort" autocomplete="off"></label></div>
    <p class="fehler" role="alert"></p><button class="knopf">${t.los}</button></form><section id="ausgabe" aria-live="polite"></section>`;
  const form = app.querySelector('form'), fehler = s => { app.querySelector('.fehler').textContent = s; };
  for (const n in werte) form[n].value = werte[n];
  form.oninput = () => { for (const n in werte) werte[n] = form[n].value; document.getElementById('ausgabe').innerHTML = ''; };
  form.onsubmit = async e => {
    e.preventDefault(); fehler('');
    const kurs = werte.kurs.trim(), von = Math.floor(new Date(werte.von) / SCHRITT) * SCHRITT, bis = von + DAUER[werte.dauer] * 36e5;
    if (!nurZeichen(kurs) || !von || !form.passwort.value) return fehler(t.pflicht);
    if (bis <= Date.now()) return fehler(t.reihenfolge);
    if (von - Date.now() > VORLAUF) return fehler(t.spaet);
    try { await pruefePasswort(form.passwort.value); } catch (x) { return fehler(t.falsch); }
    zeigeCode(kurs, await erstelleCode(kurs, +werte.variante, von, +werte.dauer), von, bis);
  };
}

// In einer Vorschau ohne eigene Adresse gibt es keinen Link, nur den Code.
function adresse() {
  try { return new URL(TESTSEITE, location.href.split(/[?#]/)[0]).href; } catch (e) { return null; }
}

function zeigeCode(kurs, code, von, bis) {
  const seite = adresse(), link = seite && `${seite}#${new URLSearchParams({ kurs, code })}`;
  const t = TK[sprache], aus = document.getElementById('ausgabe');
  const zeit = ms => new Date(ms).toLocaleString(t.locale, { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  const qr = qrcode(0, 'M');
  if (link) { qr.addData(link); qr.make(); }
  aus.innerHTML = `<h2></h2><p class="code">${code.slice(0, 3)} ${code.slice(3)}</p><p>${t.offen(zeit(von), zeit(bis))}<br>${t.beides}</p>
    <div class="knoepfe"><button type="button" class="knopf" id="code">${t.codeKopieren}</button></div>
    ${link ? `<p>${t.oder}</p><div class="qr">${qr.createSvgTag({ cellSize: 4, margin: 16, scalable: true })}</div><p class="link"></p>
    <div class="knoepfe"><button type="button" class="knopf zweit" id="kopieren">${t.kopieren}</button>${navigator.share ? `<button type="button" class="knopf zweit" id="teilen">${t.teilen}</button>` : ''}</div>` : ''}`;
  aus.querySelector('h2').textContent = `${t.fertig} ${kurs}`;
  const kopiere = (knopf, text, feld) => {
    document.getElementById(knopf).onclick = async e => {
      try { await navigator.clipboard.writeText(text); }
      catch (x) { getSelection().selectAllChildren(aus.querySelector(feld)); if (!document.execCommand('copy')) return; }
      e.target.textContent = t.kopiert;
    };
  };
  kopiere('code', code, '.code');
  if (link) {
    aus.querySelector('.link').textContent = link;
    kopiere('kopieren', link, '.link');
    if (navigator.share) document.getElementById('teilen').onclick = () => navigator.share({ url: link }).catch(() => {});
  }
  aus.scrollIntoView({ behavior: 'smooth' });
}

document.getElementById('sprachen').onclick = e => { if (e.target.dataset.s) { sprache = e.target.dataset.s; zeige(); } };
zeige();
