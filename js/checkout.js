// Standard-Finisher für Double Out (ein Weg pro Restwert, so wenig Darts wie möglich).
// Schreibweise: "T20" Triple, "D16" Doppel, "20" Single, "25" Single-Bull, "Bull" = 50.

const THREE_DARTS = {
  170: 'T20 T20 Bull', 167: 'T20 T19 Bull', 164: 'T20 T18 Bull', 161: 'T20 T17 Bull',
  160: 'T20 T20 D20', 158: 'T20 T20 D19', 157: 'T20 T19 D20', 156: 'T20 T20 D18',
  155: 'T20 T19 D19', 154: 'T20 T18 D20', 153: 'T20 T19 D18', 152: 'T20 T20 D16',
  151: 'T20 T17 D20', 150: 'T20 T18 D18', 149: 'T20 T19 D16', 148: 'T20 T16 D20',
  147: 'T20 T17 D18', 146: 'T20 T18 D16', 145: 'T20 T15 D20', 144: 'T20 T20 D12',
  143: 'T20 T17 D16', 142: 'T20 T14 D20', 141: 'T20 T19 D12', 140: 'T20 T20 D10',
  139: 'T20 T13 D20', 138: 'T20 T18 D12', 137: 'T20 T19 D10', 136: 'T20 T20 D8',
  135: 'T20 T17 D12', 134: 'T20 T14 D16', 133: 'T20 T19 D8', 132: 'T20 T16 D12',
  131: 'T20 T13 D16', 130: 'T20 T20 D5', 129: 'T19 T16 D12', 128: 'T18 T14 D16',
  127: 'T20 T17 D8', 126: 'T19 T19 D6', 125: '25 T20 D20', 124: 'T20 T16 D8',
  123: 'T19 T16 D9', 122: 'T18 T18 D7', 121: 'T17 T10 D20', 120: 'T20 20 D20',
  119: 'T19 T10 D16', 118: 'T20 18 D20', 117: 'T20 17 D20', 116: 'T20 16 D20',
  115: 'T20 15 D20', 114: 'T20 14 D20', 113: 'T20 13 D20', 112: 'T20 12 D20',
  111: 'T20 11 D20', 109: 'T20 9 D20', 108: 'T20 16 D16', 106: 'T20 6 D20',
  105: 'T20 5 D20', 103: 'T20 3 D20', 102: 'T20 10 D16', 99: 'T19 10 D16',
};

const TWO_DARTS = {
  110: 'T20 Bull', 107: 'T19 Bull', 104: 'T18 Bull', 101: 'T17 Bull',
  100: 'T20 D20', 98: 'T20 D19', 97: 'T19 D20', 96: 'T20 D18', 95: 'T19 D19',
  94: 'T18 D20', 93: 'T19 D18', 92: 'T20 D16', 91: 'T17 D20', 90: 'T18 D18',
  89: 'T19 D16', 88: 'T16 D20', 87: 'T17 D18', 86: 'T18 D16', 85: 'T15 D20',
  84: 'T20 D12', 83: 'T17 D16', 82: 'Bull D16', 81: 'T19 D12', 80: 'T20 D10',
  79: 'T13 D20', 78: 'T18 D12', 77: 'T19 D10', 76: 'T20 D8', 75: 'T17 D12',
  74: 'T14 D16', 73: 'T19 D8', 72: 'T16 D12', 71: 'T13 D16', 70: 'T10 D20',
  69: 'T15 D12', 68: 'T16 D10', 67: 'T17 D8', 66: 'T10 D18', 65: '25 D20',
  64: 'T16 D8', 63: 'T13 D12', 62: 'T10 D16', 61: 'T15 D8',
  49: '9 D20', 48: '16 D16', 47: '15 D16', 46: '6 D20', 45: '13 D16', 44: '12 D16',
  43: '3 D20', 42: '10 D16', 41: '9 D16',
};

/** Liefert den Finisher-Weg als Array (z. B. ['T20','D20']) oder null. */
export function checkoutFor(rest) {
  if (!Number.isInteger(rest) || rest < 2 || rest > 170) return null;
  if (rest === 50) return ['Bull'];
  if (THREE_DARTS[rest]) return THREE_DARTS[rest].split(' ');
  if (TWO_DARTS[rest]) return TWO_DARTS[rest].split(' ');
  if (rest >= 51 && rest <= 60) return [String(rest - 40), 'D20'];
  if (rest <= 40) {
    if (rest % 2 === 0) return ['D' + rest / 2];
    // Ungerade: Single auf die größte "halbierbare" Doppelzahl stellen
    for (const d of [32, 16, 8, 4, 2]) {
      if (d < rest) return [String(rest - d), 'D' + d / 2];
    }
  }
  return null;
}

/** Wert eines Darts in der Schreibweise oben. */
export function dartValue(d) {
  if (d === 'Bull') return 50;
  if (d === '25') return 25;
  if (d[0] === 'T') return 3 * Number(d.slice(1));
  if (d[0] === 'D') return 2 * Number(d.slice(1));
  return Number(d);
}

// Summen, die mit 3 Darts nicht möglich sind (0-Darts eingerechnet).
const IMPOSSIBLE = new Set([163, 166, 169, 172, 173, 175, 176, 178, 179]);

export function isPossibleVisit(sum) {
  return Number.isInteger(sum) && sum >= 0 && sum <= 180 && !IMPOSSIBLE.has(sum);
}
