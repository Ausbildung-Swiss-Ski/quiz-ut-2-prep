const SPRACHEN = ['de', 'fr', 'it'];
let FRAGEN = [], BILDER = {}, MINDESTPUNKTE = 0, TOTAL = 0; // aus daten.js, erst mit gültigem Kurscode lesbar
const app = document.getElementById('app');
const logo = document.getElementById('logo');

const wunsch = new URLSearchParams(location.search).get('lang') || (navigator.language || '').slice(0, 2);
let sprache = SPRACHEN.includes(wunsch) ? wunsch : 'de';
let ansicht = 'zugang', vorname = '', nachname = '';
let test = [], nr = 0, punkte = 0, datum = null;
let urls = [], versuch = 1, sportart = 'ski';
let kurs = null, zugangFehler = null;
const eingabe = { kurs: '', code: '' };
const VERFUEGBAR = ['ski']; // 'snowboard' ergänzen, sobald die Fragen vorliegen

const T = () => TEXTE[sprache];
const esc = s => s.replace(/[&<>"']/g, z => `&#${z.charCodeAt(0)};`);
const mischen = liste => {
  const a = [...liste];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};

// Abgeschlossene Versuche pro Name, nur auf diesem Gerät gespeichert.
const SPEICHER = 'wissenstest-ski-versuche';
let versuche = {};
try { versuche = JSON.parse(localStorage.getItem(SPEICHER)) || {}; } catch (e) { /* Speicher gesperrt: Zählung gilt bis zum Schliessen der Seite */ }
const person = () => `${kurs.nummer} ${vorname} ${nachname}`.toLowerCase().replace(/\s+/g, ' ');
function zaehleVersuch() {
  versuche[person()] = versuch;
  try { localStorage.setItem(SPEICHER, JSON.stringify(versuche)); } catch (e) { /* siehe oben */ }
}

async function pruefeZugang() {
  const r = await pruefeCode(eingabe.kurs, eingabe.code);
  zugangFehler = r.fehler ? r : null;
  if (r.fehler) { ansicht = 'zugang'; return false; }
  kurs = r;
  ({ FRAGEN, BILDER, MINDESTPUNKTE } = r.daten);
  TOTAL = FRAGEN.reduce((s, f) => s + f.punkte, 0);
  return true;
}

// Jeder Versuch prüft neu, ob der Kurs noch offen ist.
async function neuerTest() {
  if (!await pruefeZugang()) return;
  versuch = (versuche[person()] || 0) + 1;
  // Gemischt wird innerhalb der Blöcke: zuerst Technik, dann Biomechanik.
  test = ['technik', 'biomechanik'].flatMap(b => mischen(FRAGEN.filter(f => f.block === b)))
    .map(f => ({ f, reihe: f.fix ? f.antworten : mischen(f.antworten), wahl: new Set() }));
  nr = 0; ansicht = 'frage';
}
const richtig = q => q.f.antworten.every(a => !!a.ok === q.wahl.has(a));

function zeige(fokus = true) {
  document.documentElement.lang = sprache;
  document.title = T().titel;
  document.getElementById('sprachen').setAttribute('aria-label', T().sprache);
  document.getElementById('sprachen').innerHTML = SPRACHEN.map(s => `<button type="button" data-s="${s}" aria-pressed="${s === sprache}">${s.toUpperCase()}</button>`).join('');
  ({ zugang: zeigeZugang, start: zeigeStart, frage: zeigeFrage, resultat: zeigeResultat })[ansicht]();
  if (fokus) { app.focus({ preventScroll: true }); scrollTo(0, 0); }
}

const zeit = ms => new Date(ms).toLocaleString(T().locale, { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' });

function zeigeZugang() {
  const t = T(), f = zugangFehler && t.zugangFehler[zugangFehler.fehler];
  app.innerHTML = `<h1>${t.titel}</h1><p class="modul zeile">${t.modul}</p><h2>${t.zugang}</h2><p>${t.zugangText}</p>
    <form novalidate><div class="felder">
      <label class="feld">${t.kursnummer} <span class="beispiel">${t.beispiel}</span><input type="text" name="kurs" maxlength="40" autocomplete="off" autocapitalize="characters" spellcheck="false" value="${esc(eingabe.kurs)}"></label>
      <label class="feld">${t.zugangFeld}<input type="text" name="code" maxlength="8" inputmode="numeric" autocomplete="off" value="${esc(eingabe.code)}"></label></div>
    <p class="fehler" role="alert">${f ? (typeof f === 'function' ? f(zeit(zugangFehler.zeit)) : f) : ''}</p><button class="knopf">${t.oeffnen}</button></form>`;
  const form = app.querySelector('form');
  form.oninput = () => { eingabe.kurs = form.kurs.value; eingabe.code = form.code.value; };
  form.onsubmit = async e => { e.preventDefault(); await oeffne(); };
}
async function oeffne() {
  if (await pruefeZugang()) ansicht = 'start';
  zeige();
}

function zeigeStart() {
  const t = T();
  app.innerHTML = `<h1>${t.titel}</h1><div class="modulzeile"><p class="modul">${t.modul}</p>
    <div class="schalter" role="radiogroup" aria-label="${t.sportartWahl}">${['ski', 'snowboard'].map(s => `<label><input type="radio" name="sportart" value="${s}" ${s === sportart ? 'checked' : ''}><span>${t.sportart[s]}</span></label>`).join('')}</div></div>
    <p class="kurs">${t.kursnummer} <strong>${esc(kurs.nummer)}</strong>, ${kurs.variante} · ${t.offenBis(zeit(kurs.bis))}</p>
    <p>${t.intro}</p>
    <ul class="regeln">${t.regeln(FRAGEN.length, MINDESTPUNKTE, TOTAL).map(r => `<li>${r}</li>`).join('')}</ul>
    <form novalidate><div class="felder">
      <label class="feld">${t.vorname}<input type="text" name="vorname" autocomplete="given-name" maxlength="60" value="${esc(vorname)}"></label>
      <label class="feld">${t.nachname}<input type="text" name="nachname" autocomplete="family-name" maxlength="60" value="${esc(nachname)}"></label>
    </div><p class="klein">${t.datenschutz}</p><p class="fehler" role="alert"></p>
    <button class="knopf">${t.start}</button></form>`;
  const form = app.querySelector('form');
  const pruefeSportart = () => {
    const da = VERFUEGBAR.includes(sportart);
    form.querySelector('button').disabled = !da;
    app.querySelector('.fehler').textContent = da ? '' : t.inArbeit;
  };
  app.querySelector('.schalter').onchange = e => { sportart = e.target.value; pruefeSportart(); };
  pruefeSportart();
  form.oninput = () => { vorname = form.vorname.value; nachname = form.nachname.value; };
  form.onsubmit = async e => {
    e.preventDefault();
    vorname = form.vorname.value.trim(); nachname = form.nachname.value.trim();
    if (!vorname || !nachname) {
      app.querySelector('.fehler').textContent = t.pflicht;
      (vorname ? form.nachname : form.vorname).focus();
      return;
    }
    await neuerTest(); zeige();
  };
}

function zeigeFrage() {
  const t = T(), q = test[nr], letzte = nr === test.length - 1;
  app.innerHTML = `<div class="stand"><strong>${t.block[q.f.block]}</strong><span>${t.versuch(versuch)} · ${t.frageVon(nr + 1, test.length)}</span></div>
    <progress max="${test.length}" value="${nr + 1}" aria-label="${t.frageVon(nr + 1, test.length)}"></progress>
    <form><fieldset><legend>${q.f.frage[sprache]}</legend>
    <div class="klein">${q.f.einzel ? t.einzel : t.mehrere} · ${t.punkte(q.f.punkte)}</div>
    ${q.f.bild ? `<img class="bild" src="${BILDER[q.f.bild[sprache]]}" alt="${q.f.alt[sprache]}">` : ''}
    ${q.reihe.map((a, i) => `<label class="antwort"><input type="${q.f.einzel ? 'radio' : 'checkbox'}" name="a" value="${i}" ${q.wahl.has(a) ? 'checked' : ''}><span>${a[sprache]}</span></label>`).join('')}
    </fieldset><p class="fehler" role="alert"></p>
    <div class="knoepfe frage"><button type="button" class="knopf zweit" id="zurueck" ${nr ? '' : 'hidden'}>${t.zurueck}</button><span ${nr ? 'hidden' : ''}></span>
    <button class="knopf">${letzte ? t.auswerten : t.weiter}</button></div></form>`;
  const form = app.querySelector('form');
  form.onchange = () => {
    q.wahl = new Set([...form.querySelectorAll('input:checked')].map(i => q.reihe[i.value]));
    app.querySelector('.fehler').textContent = '';
  };
  document.getElementById('zurueck').onclick = () => { nr--; zeige(); };
  form.onsubmit = e => {
    e.preventDefault();
    if (!q.wahl.size) { app.querySelector('.fehler').textContent = t.waehlen; return; }
    if (letzte) {
      punkte = test.reduce((s, x) => s + (richtig(x) ? x.f.punkte : 0), 0);
      datum = new Date(); zaehleVersuch(); ansicht = 'resultat';
    } else nr++;
    zeige();
  };
}

function zeigeResultat() {
  const t = T(), ok = punkte >= MINDESTPUNKTE;
  const kopf = `<span class="urteil ${ok ? '' : 'nein'}">${ok ? t.bestanden : t.nichtBestanden}</span><h1>${t.ergebnis(punkte, TOTAL)}</h1><p class="klein">${t.versuch(versuch)}</p>`;
  if (!ok) {
    app.innerHTML = `${kopf}<p>${t.noetig(MINDESTPUNKTE)} ${t.nochmals}</p>
      <ul class="themen">${test.filter(q => !richtig(q)).map(q => { const [name, url] = q.f.quelle[sprache]; return `<li>${q.f.frage[sprache]}<br><a href="${url}" target="_blank" rel="noopener">${name}</a></li>`; }).join('')}</ul>
      <div class="knoepfe"><button class="knopf" id="wieder">${t.neu}</button></div>`;
    document.getElementById('wieder').onclick = async () => { await neuerTest(); zeige(); };
    return;
  }
  const name = `${vorname} ${nachname}`;
  const bild = zeichneBestaetigung(t, { name, punkte, total: TOTAL, versuch, sportart: t.sportart[sportart], variante: kurs.variante, kurs: kurs.nummer, datum: datum.toLocaleDateString(t.locale, { day: 'numeric', month: 'long', year: 'numeric' }) }, logo);
  const dateiname = `${t.datei}_${nachname}_${vorname}`.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9-]+/g, '_');
  const foto = canvasZuBild(bild, dateiname + '.jpg');
  urls.forEach(u => URL.revokeObjectURL(u));
  urls = [canvasZuPdf(bild, `${t.bestaetigung}, ${name}`), foto].map(b => URL.createObjectURL(b));

  app.innerHTML = `${kopf}<p>${t.senden}</p>
    <div class="knoepfe">
      <button class="knopf" id="senden">${t.teilen}</button>
      <a class="knopf zweit" id="speichern" href="${urls[0]}" download="${esc(dateiname)}.pdf">${t.speichern}</a>
    </div><p class="klein" id="hinweis" role="status"></p>
    <img class="zertifikat" src="${urls[1]}" alt="${t.bildAlt}">
    <div class="knoepfe"><button class="knopf zweit" id="neu">${t.neu}</button></div>`;
  document.getElementById('senden').onclick = () => {
    if (navigator.canShare && navigator.canShare({ files: [foto] })) {
      navigator.share({ files: [foto] }).catch(() => {});
      return;
    }
    // Ohne Teilen-Funktion (viele Computer): Bild speichern, Versand von Hand.
    const a = document.createElement('a');
    a.href = urls[1]; a.download = foto.name; a.click();
    document.getElementById('hinweis').textContent = t.bildGespeichert;
  };
  document.getElementById('neu').onclick = async () => { await neuerTest(); zeige(); };
}

document.getElementById('sprachen').onclick = e => {
  if (e.target.dataset.s) { sprache = e.target.dataset.s; zeige(false); }
};
// Kurslink: index.html#kurs=UR+201.27&code=123456
function oeffneLink() {
  const p = new URLSearchParams(location.hash.slice(1));
  eingabe.kurs = p.get('kurs') || ''; eingabe.code = p.get('code') || '';
  oeffne();
}
addEventListener('hashchange', oeffneLink);
if (location.hash.length > 1) oeffneLink(); else zeige(false);
