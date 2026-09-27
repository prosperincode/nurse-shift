import { offsetDay } from './calendar';
import type { Rota } from './demo-data';
import { resolveRota, type PatternCode, type RotaPattern } from './pattern';
import { shiftAt } from './rota';
import type { ShiftCode } from './shifts';

/**
 * Someone else's rota the nurse keeps an eye on. A team is one shared rota; its members are just names,
 * so finding a colleague on a tracked team never needs them tracked separately.
 */
export type Crew = {
  id: string;
  kind: 'team' | 'person';
  name: string;
  color: string;
  pattern: RotaPattern | null;
  /** Same meaning as the nurse's own entries: overrides on the pattern, or painted months without one. */
  rota: Rota;
  members: string[];
};

export const CREW_COLORS: { fill: string; ink: string }[] = [
  { fill: '#75AADB', ink: '#141414' },
  { fill: '#3CCB8A', ink: '#141414' },
  { fill: '#9B87F5', ink: '#FFFFFF' },
  { fill: '#FF9EC7', ink: '#141414' },
  { fill: '#C9B79C', ink: '#141414' },
  { fill: '#141414', ink: '#FFFFFF' },
];

export const crewInk = (fill: string) => CREW_COLORS.find((c) => c.fill === fill)?.ink ?? '#141414';

/** First colour not already taken, cycling once they all are. */
export const nextCrewColor = (crews: Crew[]) =>
  (CREW_COLORS.find((c) => !crews.some((x) => x.color === c.fill)) ?? CREW_COLORS[crews.length % CREW_COLORS.length]).fill;

/** "Team B" → "B", "Thabo Molefe" → "TM". */
export function initials(name: string) {
  const words = name.trim().replace(/^team\s+/i, '').split(/\s+/).filter(Boolean);
  if (!words.length) return '?';
  return words.length === 1 ? words[0].slice(0, 2).toUpperCase() : (words[0][0] + words.at(-1)![0]).toUpperCase();
}

export const newCrewId = () => `c${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

const cache = new WeakMap<Crew, Rota>();
/** A crew's rota as it shows: their entries over their pattern. Cached per crew object — edits replace the object. */
export function crewRota(c: Crew): Rota {
  let r = cache.get(c);
  if (!r) cache.set(c, (r = resolveRota(c.rota, c.pattern)));
  return r;
}

export type CrewOn = { crew: Crew; code: ShiftCode };

/** Every tracked crew's shift on a day, day shifts first, then nights, then everyone else. */
export function crewsOn(crews: Crew[], m: number, d: number): CrewOn[] {
  const rank = (k: ShiftCode) => (k === 'D' ? 0 : k === 'N' ? 1 : k === 'X' ? 3 : 2);
  return crews.map((crew) => ({ crew, code: shiftAt(crewRota(crew), m, d) })).sort((a, b) => rank(a.code) - rank(b.code));
}

const norm = (s: string) => s.trim().toLowerCase();

/** A team already tracking someone by this name — so they needn't be added on their own. */
export function teamWithMember(crews: Crew[], name: string): { team: Crew; member: string } | null {
  const q = norm(name);
  if (q.length < 2) return null;
  for (const team of crews) {
    if (team.kind !== 'team') continue;
    const member = team.members.find((mb) => norm(mb) === q || norm(mb).split(/\s+/)[0] === q);
    if (member) return { team, member };
  }
  return null;
}

/** Team counts that split a cycle into equal steps (8 days → 2 or 4 teams). */
export const teamCounts = (cycle: PatternCode[]) => [2, 3, 4, 5, 6].filter((n) => cycle.length % n === 0 && cycle.length / n >= 1);

export const TEAM_LETTERS = 'ABCDEF';

/**
 * A ward running one cycle across `n` teams, each starting `cycle / n` days after the last.
 * `mine` is the nurse's own team; its pattern is `pattern` exactly.
 */
export function wardPatterns(pattern: RotaPattern, n: number, mine: number): RotaPattern[] {
  const len = pattern.cycle.length;
  const step = len / n;
  return Array.from({ length: n }, (_, i) => {
    // Any start a whole cycle apart is the same pattern, so keep the new start inside the rota year.
    const k = ((((i - mine) * step) % len) + len) % len;
    let day = offsetDay(pattern.start, k);
    if (!day.inYear) day = offsetDay(pattern.start, k - len);
    return { cycle: pattern.cycle, start: { m: day.m, d: day.d } };
  });
}

/** How the nurse's rota lines up with a crew's on a day. */
export type Overlap = 'together' | 'both-off' | 'apart' | 'unknown';
export function overlapAt(mine: Rota, theirs: Rota, m: number, d: number): Overlap {
  const a = shiftAt(mine, m, d);
  const b = shiftAt(theirs, m, d);
  if (a === 'X' || b === 'X') return 'unknown';
  const aw = a === 'D' || a === 'N';
  const bw = b === 'D' || b === 'N';
  if (aw && a === b) return 'together';
  if (!aw && !bw) return 'both-off';
  return 'apart';
}
