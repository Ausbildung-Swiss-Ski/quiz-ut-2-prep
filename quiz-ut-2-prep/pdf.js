// Bestätigung: auf Canvas gezeichnet (alle Schriftzeichen in Namen möglich) und als einseitiges A4-PDF verpackt.
function umbrechen(ctx, text, breite) {
  const zeilen = [];
  let zeile = '';
  for (const wort of text.split(' ')) {
    const probe = zeile ? zeile + ' ' + wort : wort;
    if (ctx.measureText(probe).width > breite && zeile) { zeilen.push(zeile); zeile = wort; } else zeile = probe;
  }
  return zeilen.concat(zeile);
}

function zeichneBestaetigung(t, daten, logo) {
  const B = 1654, H = 2339, R = 170;
  const c = document.createElement('canvas');
  c.width = B; c.height = H;
  const x = c.getContext('2d');
  const schrift = (gewicht, px) => { x.font = `${gewicht} ${px}px "Cera Pro", "Cera PRO", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`; };
  x.fillStyle = '#FFFFFF'; x.fillRect(0, 0, B, H);
  x.drawImage(logo, R, 150, 440, 440 * 86 / 286.9);
  x.fillStyle = '#E2001A'; x.fillRect(R, 430, B - 2 * R, 8);
  x.fillStyle = '#3E3E3E'; schrift(700, 104); x.fillText(t.bestaetigung, R, 620);
  schrift(400, 46);
  let y = 700, px = 92;
  for (const z of umbrechen(x, t.zertifikatTitel, B - 2 * R)) { x.fillText(z, R, y); y += 64; }
  y += 170;
  schrift(700, px);
  while (px > 60 && x.measureText(daten.name).width > B - 2 * R) schrift(700, px -= 4);
  for (const z of umbrechen(x, daten.name, B - 2 * R)) { x.fillText(z, R, y, B - 2 * R); y += px * 1.2; }
  schrift(400, 46); y += 10;
  for (const z of umbrechen(x, t.fuer, B - 2 * R)) { x.fillText(z, R, y); y += 64; }
  y += 110;
  for (const [k, v] of [[t.modulLabel, `${t.zertifikatModul} – ${daten.variante}, ${daten.sportart}`], [t.kursnummer, daten.kurs], [t.resultat, t.ergebnis(daten.punkte, daten.total)], [t.anzahlVersuche, String(daten.versuch)], [t.datum, daten.datum]]) {
    x.fillStyle = '#D4D4D4'; x.fillRect(R, y - 74, B - 2 * R, 2);
    x.fillStyle = '#3E3E3E'; schrift(400, 42); x.fillText(k, R, y);
    schrift(700, 42); x.fillText(v, R + 440, y, B - 2 * R - 440);
    y += 124;
  }
  c.ende = y + 60;
  return c;
}

// Bild zum Versenden: Bestätigung ohne den leeren unteren Teil der A4-Seite.
function canvasZuBild(canvas, name) {
  const c = document.createElement('canvas');
  c.width = canvas.width; c.height = Math.min(canvas.height, Math.round(canvas.ende));
  c.getContext('2d').drawImage(canvas, 0, 0);
  const bin = atob(c.toDataURL('image/jpeg', 0.9).split(',')[1]);
  return new File([Uint8Array.from(bin, z => z.charCodeAt(0))], name, { type: 'image/jpeg' });
}

function canvasZuPdf(canvas, titel) {
  const bin = atob(canvas.toDataURL('image/jpeg', 0.92).split(',')[1]);
  const utf16 = 'FEFF' + [...Array(titel.length)].map((_, i) => titel.charCodeAt(i).toString(16).padStart(4, '0')).join('');
  const inhalt = 'q 595.28 0 0 841.89 0 0 cm /B Do Q';
  const objekte = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Contents 4 0 R /Resources << /XObject << /B 5 0 R >> >> >>',
    `<< /Length ${inhalt.length} >>\nstream\n${inhalt}\nendstream`,
    `<< /Type /XObject /Subtype /Image /Width ${canvas.width} /Height ${canvas.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${bin.length} >>\nstream\n${bin}\nendstream`,
    `<< /Title <${utf16}> >>`,
  ];
  let pdf = '%PDF-1.4\n';
  const start = objekte.map((o, i) => { const p = pdf.length; pdf += `${i + 1} 0 obj\n${o}\nendobj\n`; return p; });
  const xref = pdf.length;
  pdf += `xref\n0 ${objekte.length + 1}\n0000000000 65535 f \n` + start.map(p => String(p).padStart(10, '0') + ' 00000 n \n').join('');
  pdf += `trailer\n<< /Size ${objekte.length + 1} /Root 1 0 R /Info 6 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return new Blob([Uint8Array.from(pdf, z => z.charCodeAt(0))], { type: 'application/pdf' });
}
