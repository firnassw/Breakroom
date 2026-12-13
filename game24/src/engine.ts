// Pure round rules for "24". No DOM, no timers: the UI feeds it times and choices.
import type { SolvableDeal } from './solver.ts';

export const ROUND_MS = 60000;
export const START_LIVES = 3;

export interface Player {
  id: number;
  name: string;
  lives: number;
}

export interface OrderEntry {
  id: number;
  ms: number;
  pressed: boolean;
}

export interface Game {
  players: Player[];
  round: number;
  cards: number[];
  solution: string;
  presses: Map<number, number>;
  order: OrderEntry[];
  lastId: number | null;
  pointedId: number | null;
}

export interface ResolveResult {
  loserId: number | null;
  eliminated: boolean;
}

export function createGame(names: readonly string[]): Game {
  if (names.length < 3) throw new Error('Butuh lebih dari 2 pemain');
  return {
    players: names.map((name, id) => ({ id, name, lives: START_LIVES })),
    round: 0,
    cards: [],
    solution: '',
    presses: new Map(),
    order: [],
    lastId: null,
    pointedId: null,
  };
}

export const isActive = (game: Game, id: number): boolean => (game.players[id]?.lives ?? 0) > 0;
export const activeIds = (game: Game): number[] => game.players.filter((p) => p.lives > 0).map((p) => p.id);

export function startRound(game: Game, deal: SolvableDeal): void {
  game.round += 1;
  game.cards = deal.cards.slice();
  game.solution = deal.solution;
  game.presses = new Map();
  game.order = [];
  game.lastId = null;
  game.pointedId = null;
}

// Records a buzzer press. Ignored for eliminated players or repeat presses.
export function press(game: Game, id: number, ms: number): boolean {
  if (!isActive(game, id) || game.presses.has(id)) return false;
  game.presses.set(id, Math.min(Math.max(0, ms), ROUND_MS));
  return true;
}

export const allPressed = (game: Game): boolean => activeIds(game).every((id) => game.presses.has(id));

// Closes the buzzer phase. Anyone who did not press counts as pressing at 60 s.
// Equal times are ordered randomly.
export function finishPresses(game: Game, rng: () => number = Math.random): number {
  const rows = activeIds(game).map((id) => {
    const pressed = game.presses.has(id);
    return { id, ms: pressed ? game.presses.get(id) ?? ROUND_MS : ROUND_MS, pressed, tie: rng() };
  });
  rows.sort((a, b) => a.ms - b.ms || a.tie - b.tie);
  game.order = rows.map(({ id, ms, pressed }) => ({ id, ms, pressed }));
  game.lastId = rows[rows.length - 1]!.id;
  return game.lastId;
}

export const pointTargets = (game: Game): number[] => activeIds(game).filter((id) => id !== game.lastId);

export function point(game: Game, fromId: number, toId: number): void {
  if (fromId !== game.lastId) throw new Error('Hanya penekan terakhir yang boleh menunjuk');
  if (toId === fromId) throw new Error('Tidak boleh menunjuk diri sendiri');
  if (!isActive(game, toId)) throw new Error('Pemain itu sudah gugur');
  game.pointedId = toId;
}

// correct formula -> last presser loses a life; wrong or timeout -> pointed player loses one.
export function resolveExplanation(game: Game, correct: boolean): ResolveResult {
  const loserId = correct ? game.lastId : game.pointedId;
  const loser = game.players[loserId!]!;
  loser.lives = Math.max(0, loser.lives - 1);
  return { loserId, eliminated: loser.lives === 0 };
}

export function winner(game: Game): Player | null {
  const ids = activeIds(game);
  return ids.length === 1 ? game.players[ids[0]!] ?? null : null;
}
