import { Text, View } from 'react-native';

import { PaintDay } from '@/components/paint-day';
import { CircleButton } from '@/components/ui/buttons';
import { Grid } from '@/components/ui/grid';
import { Pop } from '@/components/ui/pop';
import { PressableScale } from '@/components/ui/pressable-scale';
import { DOW_LETTER, MONTH_NAMES, fmtShort, monthWeeks, type DayRef } from '@/lib/calendar';
import { MONTHS } from '@/lib/demo-data';
import { holidayName } from '@/lib/holidays';
import { MAX_CYCLE, MIN_CYCLE, PRESETS, patternAt, patternLabel, presetFor, type PatternCode } from '@/lib/pattern';
import { SHIFT } from '@/lib/shifts';

const NEXT_CODE: Record<PatternCode, PatternCode> = { D: 'N', N: 'O', O: 'D' };
const RING = '0 0 0 2.5px #F5F2EC, 0 0 0 5px #141414';

type CycleProps = {
  cycle: PatternCode[];
  onChange: (cycle: PatternCode[]) => void;
  /** "Your" or "Their". */
  whose?: string;
};

/** Preset cards plus the tap-to-cycle day chips. */
export function CycleEditor({ cycle, onChange, whose = 'Your' }: CycleProps) {
  const preset = presetFor(cycle);
  return (
    <>
      <Grid
        items={PRESETS}
        cols={2}
        gap={8}
        render={(p) => {
          const on = p === preset;
          return (
            <PressableScale
              onPress={() => onChange(p.cycle)}
              accessibilityState={{ selected: on }}
              className="h-[66px] justify-between rounded-[20px] bg-white px-3.5 py-3"
              raise={{ y: on ? -3 : 0 }}
              style={{ boxShadow: on ? RING : undefined }}
            >
              <Text className="font-sans-bold text-[13.5px] text-ink">{p.name}</Text>
              <View className="flex-row gap-[3px]">
                {p.cycle.map((k, i) => (
                  <View key={i} className="h-2 flex-1 rounded-full" style={{ backgroundColor: SHIFT[k].fill }} />
                ))}
              </View>
            </PressableScale>
          );
        }}
      />

      <View className="gap-2.5 rounded-[26px] bg-white p-3.5">
        <View className="flex-row items-baseline justify-between">
          <Text className="font-sans-bold text-[13px] text-ink">{preset ? `${whose} cycle · ${cycle.length} days` : patternLabel(cycle)}</Text>
          <Text className="font-sans text-xs text-muted">Tap a day to change it</Text>
        </View>
        <View className="flex-row flex-wrap gap-1.5">
          {cycle.map((k, i) => {
            const t = SHIFT[k];
            return (
              <Pop key={i} trigger={`${i}${k}`} ms={400}>
                <PressableScale
                  pressScale={0.88}
                  onPress={() => onChange(cycle.map((c, j) => (j === i ? NEXT_CODE[c] : c)))}
                  accessibilityLabel={`Cycle day ${i + 1}, ${t.name}`}
                  className="h-12 w-[38px] items-center justify-center rounded-xl"
                  style={{ backgroundColor: t.fill }}
                >
                  <Text className="font-display text-[15px] leading-[17px]" style={{ color: t.ink }}>
                    {i + 1}
                  </Text>
                  <Text className="font-sans-bold text-[8.5px]" style={{ color: t.ink }}>
                    {t.short}
                  </Text>
                </PressableScale>
              </Pop>
            );
          })}
          <View className="flex-row gap-1.5">
            <CircleButton icon="minus" label="Remove a day" size={38} className="bg-paper" disabled={cycle.length <= MIN_CYCLE} onPress={() => onChange(cycle.slice(0, -1))} />
            <CircleButton icon="plus" label="Add a day" size={38} className="bg-paper" disabled={cycle.length >= MAX_CYCLE} onPress={() => onChange([...cycle, 'O'])} />
          </View>
        </View>
      </View>
    </>
  );
}

type PickerProps = {
  m: number;
  setM?: (m: number) => void;
  cycle: PatternCode[];
  start: DayRef | null;
  nudge: number;
  onPick: (d: DayRef) => void;
  /** Shown until a day is picked. */
  prompt?: string;
};

/** Month preview of the pattern. Tapping a day makes it day 1 of the cycle; the fill ripples out from there. */
export function StartPicker({ m, setM, cycle, start, nudge, onPick, prompt = 'Tap the first day of your cycle' }: PickerProps) {
  const p = start ? { cycle, start } : null;
  const origin = start?.m === m ? start.d : 1;
  const fill = start ? `${start.m}-${start.d}-${cycle.join('')}` : null;
  const idx = MONTHS.indexOf(m);

  return (
    <View className="rounded-[28px] bg-white px-2.5 py-3">
      <View className="mb-2 flex-row items-center justify-between gap-2 pl-2">
        <View className="min-w-0 flex-1">
          <Text className="font-display text-xl tracking-[-0.6px] text-ink">{MONTH_NAMES[m]}</Text>
          <Pop trigger={nudge || null} ms={400} bounce={1.8}>
            <Text className={start ? 'font-sans text-xs text-sub' : 'font-sans-bold text-xs text-coral'}>
              {start ? `Day 1 is ${fmtShort(start.m, start.d)} · repeats both ways` : prompt}
            </Text>
          </Pop>
        </View>
        {setM && (
          <View className="flex-row gap-1.5">
            <CircleButton icon="chevL" label="Previous month" size={36} className="bg-paper" disabled={idx <= 0} onPress={() => setM(MONTHS[idx - 1])} />
            <CircleButton icon="chevR" label="Next month" size={36} className="bg-paper" disabled={idx >= MONTHS.length - 1} onPress={() => setM(MONTHS[idx + 1])} />
          </View>
        )}
      </View>
      <View className="mb-1.5 flex-row gap-1">
        {DOW_LETTER.map((d, i) => (
          <Text key={i} className="flex-1 text-center font-sans-bold text-[11px] text-muted">
            {d}
          </Text>
        ))}
      </View>
      {/* Keyed by month so paging months doesn't replay the fill. */}
      <View key={m} className="gap-1">
        {monthWeeks(m).map((week, w) => (
          <View key={w} className="flex-row gap-1">
            {week.map((d, i) => {
              if (!d) return <View key={i} className="aspect-square flex-1" />;
              const k = p ? patternAt(p, m, d) : null;
              const isStart = start?.m === m && start.d === d;
              return (
                <Pop key={i} trigger={fill} ms={450} delay={Math.abs(d - origin) * 22} className="aspect-square flex-1">
                  <PaintDay
                    d={d}
                    code={k}
                    holiday={!!holidayName(m, d)}
                    selected={isStart}
                    label={`${fmtShort(m, d)}${k ? `, ${SHIFT[k].name}` : ''}${isStart ? ', cycle day 1' : ''}`}
                    onPress={() => onPick({ m, d })}
                  />
                </Pop>
              );
            })}
          </View>
        ))}
      </View>
    </View>
  );
}
