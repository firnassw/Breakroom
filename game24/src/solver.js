// Brute-force 24 solver: every permutation of the 4 numbers x every choice of
// 3 operators x all 5 bracket shapes for 4 operands.
export const TARGET = 24;
export const EPS = 1e-9;

const OPS = ['+', '-', '*', '/'];

function apply(a, op, b) {
  if (op === '+') return a + b;
  if (op === '-') return a - b;
  if (op === '*') return a * b;
  return b === 0 ? NaN : a / b;
}

function permutations(arr) {
  if (arr.length <= 1) return [arr.slice()];
  const out = [];
  arr.forEach((v, i) => {
    const rest = arr.slice(0, i).concat(arr.slice(i + 1));
    for (const p of permutations(rest)) out.push([v, ...p]);
  });
  return out;
}

// The 5 ways to bracket a o b o c o d
const SHAPES = [
  (a, b, c, d, [x, y, z]) => [apply(apply(apply(a, x, b), y, c), z, d), `((${a} ${x} ${b}) ${y} ${c}) ${z} ${d}`],
  (a, b, c, d, [x, y, z]) => [apply(apply(a, x, apply(b, y, c)), z, d), `(${a} ${x} (${b} ${y} ${c})) ${z} ${d}`],
  (a, b, c, d, [x, y, z]) => [apply(apply(a, x, b), y, apply(c, z, d)), `(${a} ${x} ${b}) ${y} (${c} ${z} ${d})`],
  (a, b, c, d, [x, y, z]) => [apply(a, x, apply(apply(b, y, c), z, d)), `${a} ${x} ((${b} ${y} ${c}) ${z} ${d})`],
  (a, b, c, d, [x, y, z]) => [apply(a, x, apply(b, y, apply(c, z, d))), `${a} ${x} (${b} ${y} (${c} ${z} ${d}))`],
];

const pretty = (s) => s.replace(/\*/g, '×').replace(/\//g, '÷');

// Returns one solution string (using × and ÷) or null.
export function solve(nums) {
  for (const [a, b, c, d] of permutations(nums)) {
    for (const x of OPS) for (const y of OPS) for (const z of OPS) {
      for (const shape of SHAPES) {
        const [v, expr] = shape(a, b, c, d, [x, y, z]);
        if (Number.isFinite(v) && Math.abs(v - TARGET) < EPS) return pretty(expr);
      }
    }
  }
  return null;
}

// Deal 4 random cards 1..10 and re-deal until the hand is solvable.
export function dealSolvable(rng = Math.random) {
  for (;;) {
    const cards = Array.from({ length: 4 }, () => 1 + Math.floor(rng() * 10));
    const solution = solve(cards);
    if (solution) return { cards, solution };
  }
}
