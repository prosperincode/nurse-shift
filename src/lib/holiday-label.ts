import { pula } from './money';
import { holidayStatus, isPast } from './rota';
import type { Rota } from './demo-data';

export type HolidayLabel = { t: string; bg: string; fg: string };

export function holidayLabel(rota: Rota, m: number, d: number, extra: number, now: number): HolidayLabel {
  const status = holidayStatus(rota, m, d);
  const past = isPast(m, d, now);
  switch (status) {
    case 'worked':
      return { t: `${past ? 'Worked' : 'Working'} · +${pula(extra)}`, bg: '#141414', fg: '#FFE27A' };
    case 'owed':
      return { t: past ? 'Off · day owed' : 'Off · 1 day owed', bg: '#D4F27A', fg: '#141414' };
    case 'leave':
      return { t: 'On leave · not deducted', bg: '#FFFFFF', fg: '#141414' };
    default:
      return { t: 'Rota not in yet', bg: 'rgba(255,255,255,0.7)', fg: '#5E5A52' };
  }
}
