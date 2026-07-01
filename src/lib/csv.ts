// Parsing tolérant pour les exports bancaires (montants et dates au format
// français ou anglo-saxon).

export function parseAmount(raw: string): number | null {
  if (raw === undefined || raw === null) return null;
  let s = String(raw).trim();
  if (!s) return null;

  s = s.replace(/[€$£\s]/g, "");
  const negativeParens = /^\(.*\)$/.test(s);
  if (negativeParens) s = s.slice(1, -1);

  const hasComma = s.includes(",");
  const hasDot = s.includes(".");

  if (hasComma && hasDot) {
    // Le séparateur le plus à droite est le séparateur décimal.
    if (s.lastIndexOf(",") > s.lastIndexOf(".")) {
      s = s.replace(/\./g, "").replace(",", ".");
    } else {
      s = s.replace(/,/g, "");
    }
  } else if (hasComma) {
    s = s.replace(",", ".");
  }

  const value = Number(s);
  if (Number.isNaN(value)) return null;
  return negativeParens ? -Math.abs(value) : value;
}

export function parseDate(raw: string): string | null {
  if (!raw) return null;
  const s = String(raw).trim();

  // ISO: YYYY-MM-DD
  let m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) return `${m[1]}-${m[2]}-${m[3]}`;

  // DD/MM/YYYY ou DD-MM-YYYY
  m = s.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  if (m) {
    const day = m[1].padStart(2, "0");
    const month = m[2].padStart(2, "0");
    return `${m[3]}-${month}-${day}`;
  }

  // DD/MM/YY
  m = s.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{2})$/);
  if (m) {
    const day = m[1].padStart(2, "0");
    const month = m[2].padStart(2, "0");
    const year = Number(m[3]) < 70 ? `20${m[3]}` : `19${m[3]}`;
    return `${year}-${month}-${day}`;
  }

  return null;
}

export function detectDelimiter(sample: string): string {
  const candidates = [";", ",", "\t"];
  const firstLine = sample.split(/\r?\n/)[0] ?? "";
  let best = ",";
  let bestCount = -1;
  for (const d of candidates) {
    const count = firstLine.split(d).length;
    if (count > bestCount) {
      bestCount = count;
      best = d;
    }
  }
  return best;
}
