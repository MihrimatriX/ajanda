/**
 * Hesap makinesi: metni parçalara ayırır (`tokenize`), sonra özyinelemeli inişle hesaplar
 * (`Parser`). `evaluate.ts`, satır başka hiçbir komuta uymuyorsa buraya getirir.
 *
 * `eval` yok: girdi kod olarak hiç çalıştırılmaz; üstelik JavaScript'te `%` kalan demektir, burada
 * yüzdedir. Hazır bir matematik kitaplığı da alınmadı, çünkü asıl iş olan Türkçe sayı
 * (“1.250,50”) ve Türkçe yüzde (“%20”) onunla da elle yazılacaktı.
 *
 * Dil bilgisi, önceliği düşükten yükseğe:
 *
 *     sum     = product { ("+" | "-") product }
 *     product = unary { ("*" | "/") unary }
 *     unary   = ("+" | "-") unary | power
 *     power   = atom [ "^" unary ]
 *     atom    = "%" value | value [ "%" ]
 *     value   = number | "(" sum ")"
 */
import { parseNumber } from '@/lib/numbers';

type Token = { kind: 'number'; value: number } | { kind: 'op'; value: string };

/** Yüzde, hesapta sıradan bir sayı değildir: `100 + %18` ile `100 * %18` farklı işler. */
interface Operand {
  value: number;
  percent: boolean;
}

/** Elle yazılan ve başka yerden yapıştırılan işaretler. İki nokta Türkçede bölme işaretidir. */
const aliases: Record<string, string> = {
  '×': '*',
  '·': '*',
  x: '*',
  X: '*',
  '÷': '/',
  ':': '/',
  '−': '-',
};

function tokenize(text: string): Token[] | null {
  const tokens: Token[] = [];
  let rest = text.trim();
  while (rest) {
    // Sondaki ayraç sayıya katılmaz; tanınmayan işaret olarak kalır ve “5, + 3” yarım sayılır.
    const number = /^\d[\d.,]*/.exec(rest)?.[0].replace(/[.,]+$/, '');
    if (number) {
      const value = parseNumber(number);
      if (value === null) return null;
      tokens.push({ kind: 'number', value });
      rest = rest.slice(number.length).trimStart();
      continue;
    }
    const symbol = aliases[rest.charAt(0)] ?? rest.charAt(0);
    if (!'+-*/^()%'.includes(symbol)) return null;
    tokens.push({ kind: 'op', value: symbol });
    rest = rest.slice(1).trimStart();
  }
  return tokens;
}

/** İletisi varsa kullanıcıya gösterilir; iletisizse satır yarım ya da hesap değildir. */
class CalculationError extends Error {}

/**
 * Özyinelemeli iniş ayrıştırıcısı: her öncelik düzeyi bir yöntemdir. Ağaç kurmaz, okurken hesaplar.
 * İşlem sırası: parantez, üs, çarpma ve bölme, toplama ve çıkarma.
 */
class Parser {
  private at = 0;
  private readonly tokens: readonly Token[];

  // `constructor(private tokens)` kısaltması `erasableSyntaxOnly` ile yazılamaz.
  constructor(tokens: readonly Token[]) {
    this.tokens = tokens;
  }

  run(): number {
    const { value } = this.sum();
    if (this.at !== this.tokens.length) throw new CalculationError();
    return value;
  }

  private take(...symbols: string[]): string | null {
    const token = this.tokens[this.at];
    if (token?.kind !== 'op' || !symbols.includes(token.value)) return null;
    this.at += 1;
    return token.value;
  }

  private sum(): Operand {
    let left = this.product();
    for (let op = this.take('+', '-'); op; op = this.take('+', '-')) {
      const right = this.product();
      // `100 + %18`, 100'ün yüzde 18'ini ekler. Oran o ana kadarki toplama uygulanır, yani
      // `100 + %18 + %18` = 139,24. İki yan da yüzdeyse oranlar toplanır: `%10 + %20` = 0,3.
      const amount = right.percent && !left.percent ? left.value * right.value : right.value;
      left = {
        value: op === '+' ? left.value + amount : left.value - amount,
        percent: left.percent && right.percent,
      };
    }
    return left;
  }

  private product(): Operand {
    let left = this.unary();
    for (let op = this.take('*', '/'); op; op = this.take('*', '/')) {
      const right = this.unary();
      if (op === '/' && right.value === 0) throw new CalculationError('Sıfıra bölünmez');
      left = {
        value: op === '*' ? left.value * right.value : left.value / right.value,
        // Çarpımın sonucu artık düz sayıdır: `200 * %50` = 100.
        percent: false,
      };
    }
    return left;
  }

  /** Eksi, üsten sonra uygulanır: `-2 ^ 2` = -4. */
  private unary(): Operand {
    const sign = this.take('-', '+');
    if (!sign) return this.power();
    const operand = this.unary();
    return sign === '-' ? { ...operand, value: -operand.value } : operand;
  }

  /** Sağdan birleşir: `2 ^ 3 ^ 2` = 512. Üs `unary` olduğu için eksi de olabilir: `2 ^ -1`. */
  private power(): Operand {
    const base = this.atom();
    if (!this.take('^')) return base;
    const exponent = this.unary().value;
    // JavaScript burada hata vermez: `0 ** -1` sonsuz, `(-4) ** 0.5` ise NaN döner.
    if (base.value === 0 && exponent < 0) throw new CalculationError('Sıfıra bölünmez');
    if (base.value < 0 && !Number.isInteger(exponent))
      throw new CalculationError('Eksi sayının kesirli üssü alınmaz');
    return { value: base.value ** exponent, percent: false };
  }

  private atom(): Operand {
    // Türkçede yüzde işareti başta yazılır: %18. Alışkanlıkla sona yazılan 18% de okunur.
    const prefixed = this.take('%') !== null;
    let value: number;
    if (this.take('(')) {
      ({ value } = this.sum());
      if (!this.take(')')) throw new CalculationError();
    } else {
      const token = this.tokens[this.at];
      if (token?.kind !== 'number') throw new CalculationError();
      this.at += 1;
      ({ value } = token);
    }
    const percent = prefixed || this.take('%') !== null;
    return { value: percent ? value / 100 : value, percent };
  }
}

/** Bundan uzun işlem okunmaz; binlerce iç içe parantez çağrı yığınını taşırırdı. */
const MAX_TOKENS = 500;

export type Calculation = { ok: true; value: number } | { ok: false; message: string } | null;

/**
 * İşlem değilse ya da yarım kaldıysa `null`; matematik hatasında iletisiyle birlikte `ok: false`.
 */
export function calculate(text: string): Calculation {
  const tokens = tokenize(text);
  if (!tokens || tokens.length > MAX_TOKENS) return null;
  if (!tokens.some((t) => t.kind === 'op') || !tokens.some((t) => t.kind === 'number')) {
    return null;
  }
  try {
    const value = new Parser(tokens).run();
    // 0,1 + 0,2 = 0,30000000000000004 gibi ikili taban artıklarını at.
    const rounded = Number(value.toPrecision(12));
    return Number.isFinite(rounded)
      ? { ok: true, value: rounded }
      : { ok: false, message: 'Sonuç gösterilemeyecek kadar büyük' };
  } catch (error) {
    if (!(error instanceof CalculationError)) throw error;
    return error.message ? { ok: false, message: error.message } : null;
  }
}
