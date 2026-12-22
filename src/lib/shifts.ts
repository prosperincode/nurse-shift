export type ShiftCode = 'D' | 'N' | 'O' | 'AL' | 'SL' | 'ML' | 'PL' | 'CL' | 'OD' | 'X';

/** Every working shift is 12 hours. */
export const SHIFT_HOURS = 12;

export type ShiftType = {
  name: string;
  short: string;
  time: string;
  start?: number;
  hrs?: number;
  work?: boolean;
  leave?: boolean;
  dashed?: boolean;
  fill: string;
  ink: string;
  orb: string;
};

export const SHIFT: Record<ShiftCode, ShiftType> = {
  D: { name: 'Day', short: 'Day', time: '07:00–19:00', start: 7, hrs: SHIFT_HOURS, work: true, fill: '#FFC53D', ink: '#141414', orb: '#FFE9A8' },
  N: { name: 'Night', short: 'Night', time: '19:00–07:00', start: 19, hrs: SHIFT_HOURS, work: true, fill: '#FF6B4A', ink: '#FFFFFF', orb: '#FFD7CC' },
  O: { name: 'Off', short: 'Off', time: 'Rest day', fill: '#EAE5DC', ink: '#6E695F', orb: '#F5F2EC' },
  AL: { name: 'Annual leave', short: 'Annual', time: 'Leave', leave: true, fill: '#9B87F5', ink: '#FFFFFF', orb: '#D9D0FF' },
  SL: { name: 'Sick leave', short: 'Sick', time: 'Leave', leave: true, fill: '#8CCBFF', ink: '#141414', orb: '#D3ECFF' },
  ML: { name: 'Maternity leave', short: 'Mat.', time: 'Leave', leave: true, fill: '#FF9EC7', ink: '#141414', orb: '#FFD6E8' },
  PL: { name: 'Paternity leave', short: 'Pat.', time: 'Leave', leave: true, fill: '#3CCB8A', ink: '#141414', orb: '#D5F5E6' },
  CL: { name: 'Compassionate leave', short: 'Comp.', time: 'Leave', leave: true, fill: '#C9B79C', ink: '#141414', orb: '#EDE4D6' },
  OD: { name: 'Owed day off', short: 'Owed', time: 'Day in lieu', leave: true, fill: '#D4F27A', ink: '#141414', orb: '#ECFABF' },
  X: { name: 'No rota', short: '—', time: '', fill: '#FFFFFF', ink: '#A39E94', orb: '#FFFFFF', dashed: true },
};

export const ALL_CODES: ShiftCode[] = ['D', 'N', 'O', 'AL', 'SL', 'ML', 'PL', 'CL', 'OD'];
export const LEAVE_CODES: ShiftCode[] = ['AL', 'SL', 'ML', 'PL', 'CL', 'OD'];

/** Chip background that reads on top of a shift's fill colour. */
export const chipOn = (t: ShiftType) => (t.ink === '#FFFFFF' ? 'rgba(255,255,255,0.22)' : 'rgba(20,20,20,0.1)');
