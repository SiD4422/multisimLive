/**
 * Safely evaluates user math expressions over probe voltages (e.g. "V(PRB1) - V(PRB2)").
 */
export function evaluateMathExpression(
  expr: string,
  row: Record<string, number>,
  probeMap: Record<string, string>
): number | null {
  try {
    let resolved = expr;

    // Replace V(probeName) with actual node voltage values
    resolved = resolved.replace(/V\((\w+)\)/gi, (_match, probeName) => {
      if (probeName === '0') return '0';
      const pnLower = probeName.toLowerCase();
      let mapped = probeMap[probeName];
      if (!mapped) {
        for (const [k, v] of Object.entries(probeMap)) {
          if (k.toLowerCase() === pnLower) {
            mapped = v;
            break;
          }
        }
      }
      if (!mapped) mapped = probeName;
      if (mapped === '0') return '0';

      const candidates = [
        mapped,
        mapped.toLowerCase(),
        `v(${mapped})`,
        `v(${mapped.toLowerCase()})`,
        `V(${mapped})`,
        probeName,
        probeName.toLowerCase(),
        `v(${probeName})`,
        `v(${probeName.toLowerCase()})`,
        `V(${probeName})`,
      ];

      for (const k of candidates) {
        const val = row[k];
        if (typeof val === 'number' && !Number.isNaN(val)) {
          return String(val);
        }
      }

      // Case-insensitive fallback search in row keys
      const mappedLower = mapped.toLowerCase();
      const vMappedLower = `v(${mappedLower})`;
      for (const key of Object.keys(row)) {
        const kl = key.toLowerCase();
        if (kl === mappedLower || kl === vMappedLower || kl === probeName.toLowerCase() || kl === `v(${probeName.toLowerCase()})`) {
          const val = row[key];
          if (typeof val === 'number' && !Number.isNaN(val)) return String(val);
        }
      }

      return 'NaN';
    });

    const val = evaluateArithmetic(resolved);
    return val !== null && Number.isFinite(val) ? val : null;
  } catch {
    return null;
  }
}

function evaluateArithmetic(input: string): number | null {
  let pos = 0;
  const len = input.length;

  const skipWhitespace = () => {
    while (pos < len && /\s/.test(input[pos])) {
      pos++;
    }
  };

  const parseNumber = (): number | null => {
    skipWhitespace();
    const start = pos;
    let hasDigits = false;
    while (pos < len && input[pos] >= '0' && input[pos] <= '9') {
      hasDigits = true;
      pos++;
    }
    if (pos < len && input[pos] === '.') {
      pos++;
      while (pos < len && input[pos] >= '0' && input[pos] <= '9') {
        hasDigits = true;
        pos++;
      }
    }
    if (!hasDigits) return null;

    if (pos < len && (input[pos] === 'e' || input[pos] === 'E')) {
      const expPos = pos;
      pos++;
      if (pos < len && (input[pos] === '+' || input[pos] === '-')) {
        pos++;
      }
      let expDigits = false;
      while (pos < len && input[pos] >= '0' && input[pos] <= '9') {
        expDigits = true;
        pos++;
      }
      if (!expDigits) {
        pos = expPos;
        return null;
      }
    }

    const parsed = Number(input.slice(start, pos));
    return Number.isNaN(parsed) ? null : parsed;
  };

  const parsePrimary = (): number | null => {
    skipWhitespace();
    if (pos < len && input[pos] === '(') {
      pos++;
      const inner = parseExpression();
      if (inner === null) return null;
      skipWhitespace();
      if (pos >= len || input[pos] !== ')') return null;
      pos++;
      return inner;
    }
    return parseNumber();
  };

  const parseUnary = (): number | null => {
    skipWhitespace();
    if (pos < len && input[pos] === '+') {
      pos++;
      return parseUnary();
    }
    if (pos < len && input[pos] === '-') {
      pos++;
      const operand = parseUnary();
      return operand === null ? null : -operand;
    }
    return parsePrimary();
  };

  const parseTerm = (): number | null => {
    let left = parseUnary();
    if (left === null) return null;
    while (true) {
      skipWhitespace();
      if (pos >= len) break;
      const op = input[pos];
      if (op !== '*' && op !== '/') break;
      pos++;
      const right = parseUnary();
      if (right === null) return null;
      left = op === '*' ? left * right : left / right;
    }
    return left;
  };

  const parseExpression = (): number | null => {
    let left = parseTerm();
    if (left === null) return null;
    while (true) {
      skipWhitespace();
      if (pos >= len) break;
      const op = input[pos];
      if (op !== '+' && op !== '-') break;
      pos++;
      const right = parseTerm();
      if (right === null) return null;
      left = op === '+' ? left + right : left - right;
    }
    return left;
  };

  if (!/^[\d\s.+\-*/()eE]+$/.test(input)) return null;
  const result = parseExpression();
  skipWhitespace();
  return result !== null && pos === len ? result : null;
}
