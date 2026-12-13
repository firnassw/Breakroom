// Simulated opponents for the 1-screen demo mode.
import { ROUND_MS } from './engine.ts';
import type { Game } from './engine.ts';

export interface BotProfile {
  id: number;
  name: string;
  minMs: number;
  maxMs: number;
  timeoutChance: number;
  accuracy: number;
}

export interface BotFormulaDecision {
  formula: string;
  correct: boolean;
}

export const BOT_PROFILES: readonly BotProfile[] = [
  { id: 1, name: 'Rina', minMs: 4200, maxMs: 13500, timeoutChance: 0.08, accuracy: 0.8 },
  { id: 2, name: 'Budi', minMs: 5500, maxMs: 16500, timeoutChance: 0.14, accuracy: 0.72 },
  { id: 3, name: 'Sari', minMs: 7000, maxMs: 19500, timeoutChance: 0.2, accuracy: 0.65 },
];

// Plans when each active bot will press the buzzer (null = does not press within 60 s).
export function planBotPresses(game: Game, rng: () => number = Math.random): Map<number, number | null> {
  const plan = new Map<number, number | null>();
  for (const bot of BOT_PROFILES) {
    const lives = game.players[bot.id]?.lives;
    if (lives !== undefined && lives <= 0) continue;
    if (rng() < bot.timeoutChance) {
      plan.set(bot.id, null);
    } else {
      const ms = Math.round(bot.minMs + rng() * (bot.maxMs - bot.minMs));
      plan.set(bot.id, Math.min(ms, ROUND_MS - 500));
    }
  }
  return plan;
}

export function pickBotTarget(targets: readonly number[], rng: () => number = Math.random): number {
  return targets[Math.floor(rng() * targets.length)]!;
}

export function decideBotFormula(
  botId: number,
  cards: readonly number[],
  solution: string,
  rng: () => number = Math.random,
): BotFormulaDecision {
  const profile = BOT_PROFILES.find((b) => b.id === botId);
  const accuracy = profile ? profile.accuracy : 0.72;
  if (rng() < accuracy) {
    return { formula: solution, correct: true };
  }
  // Construct a plausible wrong attempt using the 4 cards
  const wrongFormula = `${cards[0]} + ${cards[1]} + ${cards[2]} + ${cards[3]}`;
  return { formula: wrongFormula, correct: false };
}
