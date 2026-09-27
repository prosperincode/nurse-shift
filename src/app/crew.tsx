import { router, useLocalSearchParams } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { Text, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { CrewAvatar } from '@/components/crew-avatar';
import { CycleEditor, StartPicker } from '@/components/pattern-editor';
import { Sheet, SheetTextInput } from '@/components/sheet';
import { SheetHeader } from '@/components/sheet-header';
import { OutlineButton, PrimaryButton } from '@/components/ui/buttons';
import { Icon, type IconName } from '@/components/ui/icon';
import { Pop } from '@/components/ui/pop';
import { PressableScale } from '@/components/ui/pressable-scale';
import { Segmented } from '@/components/ui/segmented';
import { Toggle } from '@/components/ui/toggle';
import { useNow } from '@/hooks/use-now';
import { DOW_LETTER, dow, offsetDay, todayRef, type DayRef } from '@/lib/calendar';
import { CREW_COLORS, TEAM_LETTERS, crewInk, newCrewId, nextCrewColor, teamCounts, teamWithMember, wardPatterns, type Crew } from '@/lib/crew';
import { MONTHS } from '@/lib/demo-data';
import { DISMISS_MS, enterPop, enterUp } from '@/lib/motion';
import { PRESETS, patternAt, type PatternCode, type RotaPattern } from '@/lib/pattern';
import { SHIFT } from '@/lib/shifts';
import { useCrew, useCrews, usePattern, useShiftActions } from '@/store/shift-store';
import { useUiActions } from '@/store/ui-store';

type Kind = Crew['kind'] | 'ward';

const KINDS: { kind: Kind; title: string; sub: string; icon: IconName; bg: string }[] = [
  { kind: 'team', title: 'A team', sub: 'A group that shares one rota, like Team B. Everyone on it is covered.', icon: 'repeat', bg: '#D5F5E6' },
  { kind: 'person', title: 'A person', sub: 'A colleague with their own rota.', icon: 'note', bg: '#FFE9A8' },
  { kind: 'ward', title: 'My whole ward', sub: 'Teams that take turns on one pattern — set them all up at once.', icon: 'cal', bg: '#D9D0FF' },
];

const RING = '0 0 0 2.5px #F5F2EC, 0 0 0 5px #141414';

/** The month the start picker opens on. */
const pickerMonth = (start: DayRef | null | undefined) => {
  const want = start?.m ?? todayRef(Date.now()).m;
  return MONTHS.includes(want) ? want : 8;
};

export default function CrewSheet() {
  const params = useLocalSearchParams<{ id?: string; kind?: Kind }>();
  const editing = useCrew(params.id);
  const [kind, setKind] = useState<Kind | null>(editing?.kind ?? params.kind ?? null);

  return (
    <Sheet height="92%" className="gap-3 px-[18px] pb-safe-offset-6 pt-2">
      {!kind ? <KindPicker onPick={setKind} /> : kind === 'ward' ? <WardForm /> : <CrewForm kind={kind} editing={editing} />}
    </Sheet>
  );
}

function KindPicker({ onPick }: { onPick: (k: Kind) => void }) {
  return (
    <>
      <SheetHeader title="Who are you following?" sub="See their shifts next to yours, day by day." />
      {KINDS.map((k, i) => (
        <Animated.View key={k.kind} entering={enterUp(450, 60 + i * 60)}>
          <PressableScale pressScale={0.97} onPress={() => onPick(k.kind)} className="flex-row items-center gap-3.5 rounded-[26px] p-4" style={{ backgroundColor: k.bg }}>
            <View className="h-12 w-12 items-center justify-center rounded-full bg-ink">
              <Icon name={k.icon} size={20} strokeWidth={2.4} color="#FFFFFF" />
            </View>
            <View className="min-w-0 flex-1 gap-0.5">
              <Text className="font-display text-[22px] leading-[24px] tracking-[-0.8px] text-ink">{k.title}</Text>
              <Text className="font-sans text-[13px] leading-[18px] text-ink">{k.sub}</Text>
            </View>
            <Icon name="chevR" size={18} strokeWidth={2.6} />
          </PressableScale>
        </Animated.View>
      ))}
    </>
  );
}

function CrewForm({ kind, editing }: { kind: Crew['kind']; editing?: Crew }) {
  const crews = useCrews();
  const mine = usePattern();
  const { addCrews, updateCrew, removeCrew, startCrewMonth } = useShiftActions();
  const { showToast, viewRotaOf, showRotaMonth } = useUiActions();
  const team = kind === 'team';

  const [name, setName] = useState(editing?.name ?? '');
  const [color, setColor] = useState(editing?.color ?? nextCrewColor(crews));
  const [members, setMembers] = useState<string[]>(editing?.members ?? []);
  const [member, setMember] = useState('');
  const [repeating, setRepeating] = useState(editing ? !!editing.pattern : true);
  const [cycle, setCycle] = useState<PatternCode[]>(editing?.pattern?.cycle ?? mine?.cycle ?? PRESETS[0].cycle);
  const [start, setStart] = useState<DayRef | null>(editing?.pattern?.start ?? null);
  const [m, setM] = useState(() => pickerMonth(editing?.pattern?.start ?? mine?.start));
  const [nudge, setNudge] = useState({ name: 0, start: 0 });
  const [dupOk, setDupOk] = useState(false);

  const dup = !team && !editing && !dupOk ? teamWithMember(crews, name) : null;
  const taken = crews.some((c) => c.id !== editing?.id && c.name.trim().toLowerCase() === name.trim().toLowerCase());

  const addMember = () => {
    const v = member.trim();
    if (v && !members.some((x) => x.toLowerCase() === v.toLowerCase())) setMembers([...members, v]);
    setMember('');
  };

  const view = (id: string, month: number) => {
    const idx = MONTHS.indexOf(month);
    if (idx >= 0) showRotaMonth(idx, { m: month, d: 1 });
    viewRotaOf(id);
    router.navigate('/rota');
  };

  const save = () => {
    const n = name.trim();
    if (!n || taken) return setNudge((x) => ({ ...x, name: x.name + 1 }));
    if (repeating && !start) return setNudge((x) => ({ ...x, start: x.start + 1 }));
    const pattern: RotaPattern | null = repeating && start ? { cycle, start } : null;
    const allMembers = member.trim() ? [...members, member.trim()] : members;
    const here = MONTHS.includes(todayRef(Date.now()).m) ? todayRef(Date.now()).m : 8;

    router.back();
    if (editing) {
      updateCrew(editing.id, { name: n, color, pattern, members: team ? allMembers : [] });
      showToast(`${n} updated`, 250);
      return;
    }
    const crew: Crew = { id: newCrewId(), kind, name: n, color, pattern, rota: {}, members: team ? allMembers : [] };
    addCrews([crew]);
    if (!pattern) {
      // Nothing to show until their days are tapped in, so go straight to their month.
      startCrewMonth(crew.id, here);
      setTimeout(() => {
        view(crew.id, here);
        showToast(`Tap days to fill in ${n}’s shifts`);
      }, DISMISS_MS);
      return;
    }
    showToast(`Following ${n}`, 250, { label: 'See rota', run: () => view(crew.id, pattern.start.m) });
  };

  const remove = () => {
    if (!editing) return;
    const index = crews.findIndex((c) => c.id === editing.id);
    router.back();
    removeCrew(editing.id);
    viewRotaOf(null);
    showToast(`Stopped following ${editing.name}`, 250, { label: 'Undo', run: () => addCrews([editing], index) });
  };

  return (
    <>
      <SheetHeader
        title={editing ? `Edit ${editing.name}` : team ? 'Follow a team' : 'Follow a person'}
        sub={team ? 'One rota for everyone on the team.' : 'Their rota, next to yours.'}
      />

      <View className="flex-row items-center gap-3 rounded-[28px] bg-white py-3 pl-3 pr-[18px]">
        <CrewAvatar crew={{ name: name || (team ? 'Team' : '?'), color, kind }} size={52} />
        <View className="min-w-0 flex-1">
          <Text className="font-sans-bold text-xs text-muted">{team ? 'Team name' : 'Their name'}</Text>
          <Pop trigger={nudge.name || null} ms={400} bounce={1.8}>
            <SheetTextInput
              value={name}
              onChangeText={(v) => {
                setName(v);
                setDupOk(false);
              }}
              autoFocus={!editing}
              autoCapitalize="words"
              returnKeyType="done"
              placeholder={team ? 'Team B' : 'Thabo'}
              placeholderTextColorClassName="accent-faint"
              cursorColorClassName="accent-ink"
              accessibilityLabel={team ? 'Team name' : 'Their name'}
              className="p-0 font-display text-[26px] tracking-[-1px] text-ink"
            />
          </Pop>
          {taken && <Text className="font-sans-bold text-xs text-coral">You already follow someone called that</Text>}
        </View>
      </View>

      {dup && (
        <Animated.View entering={enterPop(450, 1.4)} className="gap-2.5 rounded-[26px] bg-peach p-4">
          <Text className="font-sans text-[13.5px] leading-[19px] text-ink">
            <Text className="font-sans-bold">{dup.member}</Text> is on <Text className="font-sans-bold">{dup.team.name}</Text>, and you already follow that team — their shifts are there.
          </Text>
          <View className="flex-row gap-2">
            <PressableScale
              onPress={() => {
                router.back();
                setTimeout(() => view(dup.team.id, pickerMonth(null)), DISMISS_MS);
              }}
              className="h-10 justify-center rounded-full bg-ink px-4"
            >
              <Text className="font-sans-bold text-[13px] text-white">See {dup.team.name}</Text>
            </PressableScale>
            <PressableScale onPress={() => setDupOk(true)} className="h-10 justify-center rounded-full bg-white px-4">
              <Text className="font-sans-bold text-[13px] text-ink">Their rota is different</Text>
            </PressableScale>
          </View>
        </Animated.View>
      )}

      <View className="flex-row gap-2 px-1">
        {CREW_COLORS.map((c) => {
          const on = c.fill === color;
          return (
            <PressableScale
              key={c.fill}
              onPress={() => setColor(c.fill)}
              accessibilityLabel="Colour"
              accessibilityState={{ selected: on }}
              raise={{ scale: on ? 1.1 : 1 }}
              className="h-9 w-9 items-center justify-center rounded-full"
              style={{ backgroundColor: c.fill, boxShadow: on ? RING : undefined }}
            >
              {on && <Icon name="check" size={16} strokeWidth={3} color={crewInk(c.fill)} />}
            </PressableScale>
          );
        })}
      </View>

      {team && (
        <View className="gap-2.5 rounded-[26px] bg-white p-3.5">
          <View>
            <Text className="font-sans-bold text-[13px] text-ink">Who’s on the team?</Text>
            <Text className="font-sans text-xs text-muted">Optional — lets you find someone by name.</Text>
          </View>
          <View className="flex-row flex-wrap gap-1.5">
            {members.map((mb) => (
              <PressableScale
                key={mb}
                onPress={() => setMembers(members.filter((x) => x !== mb))}
                accessibilityLabel={`Remove ${mb}`}
                className="h-9 flex-row items-center gap-1.5 rounded-full bg-paper pl-3 pr-2.5"
              >
                <Text className="font-sans-bold text-[13px] text-ink">{mb}</Text>
                <Icon name="x" size={12} strokeWidth={3} color="#8A857C" />
              </PressableScale>
            ))}
            <SheetTextInput
              value={member}
              onChangeText={setMember}
              onSubmitEditing={addMember}
              submitBehavior="submit"
              autoCapitalize="words"
              returnKeyType="next"
              placeholder="+ Add a name"
              placeholderTextColorClassName="accent-muted"
              cursorColorClassName="accent-ink"
              accessibilityLabel="Add a team member"
              className="h-9 min-w-[120px] rounded-full border-[1.5px] border-dashed border-line px-3 font-sans-bold text-[13px] text-ink"
            />
          </View>
        </View>
      )}

      <Segmented options={['Repeating', 'Day by day']} index={repeating ? 0 : 1} onChange={(i) => setRepeating(i === 0)} height={40} />

      {repeating ? (
        <>
          {mine && !editing && cycle === mine.cycle && (
            <Text className="px-2 font-sans text-[12.5px] leading-[17px] text-sub">Starting from your cycle — most teams share it. Change it below if theirs is different.</Text>
          )}
          <CycleEditor cycle={cycle} onChange={setCycle} whose="Their" />
          <StartPicker m={m} setM={setM} cycle={cycle} start={start} nudge={nudge.start} onPick={setStart} prompt={`Tap ${team ? 'the team’s' : 'their'} first day of the cycle`} />
        </>
      ) : (
        <View className="gap-1 rounded-[26px] bg-white p-4">
          <Text className="font-sans-bold text-[13.5px] text-ink">No fixed pattern?</Text>
          <Text className="font-sans text-[13px] leading-[18px] text-sub">
            {editing ? 'Their days stay as you’ve tapped them in on the Rota tab.' : 'You’ll land on their month in Rota — tap each day to set their shift.'}
          </Text>
        </View>
      )}

      <PrimaryButton label={editing ? 'Save' : `Follow ${name.trim() || (team ? 'team' : 'them')}`} onPress={save} />
      {editing && <OutlineButton label="Stop following" onPress={remove} className="h-[50px]" />}
    </>
  );
}

function WardForm() {
  const crews = useCrews();
  const mine = usePattern();
  const { addCrews, applyPattern } = useShiftActions();
  const { showToast, viewRotaOf } = useUiActions();

  const [cycle, setCycle] = useState<PatternCode[]>(mine?.cycle ?? PRESETS[0].cycle);
  const [start, setStart] = useState<DayRef | null>(mine?.start ?? null);
  const [m, setM] = useState(() => pickerMonth(mine?.start));
  const counts = teamCounts(cycle);
  const [count, setCount] = useState(counts.includes(4) ? 4 : (counts.at(-1) ?? 0));
  const [myTeam, setMyTeam] = useState(0);
  const [fillMine, setFillMine] = useState(!mine);
  const [nudge, setNudge] = useState(0);

  const n = counts.includes(count) ? count : (counts.at(-1) ?? 0);
  const me = Math.min(myTeam, Math.max(0, n - 1));
  const patterns = start && n ? wardPatterns({ cycle, start }, n, me) : [];
  const today = todayRef(useNow(60_000));

  const save = () => {
    if (!start) return setNudge((x) => x + 1);
    const colors = [...crews];
    const added: Crew[] = [];
    patterns.forEach((p, i) => {
      if (i === me) return;
      const name = `Team ${TEAM_LETTERS[i]}`;
      if (crews.some((c) => c.name.toLowerCase() === name.toLowerCase())) return;
      const crew: Crew = { id: newCrewId() + i, kind: 'team', name, color: nextCrewColor(colors), pattern: p, rota: {}, members: [] };
      colors.push(crew);
      added.push(crew);
    });
    router.back();
    setTimeout(() => {
      addCrews(added);
      if (fillMine) applyPattern(patterns[me], true);
      viewRotaOf(null);
      showToast(added.length ? `${added.length} teams added${fillMine ? ' · your rota filled' : ''}` : 'Those teams are already here', 0, { label: 'See rota', run: () => router.navigate('/rota') });
    }, DISMISS_MS);
  };

  return (
    <>
      <SheetHeader title="Your ward’s teams" sub="One pattern, each team a few days along it." />
      <CycleEditor
        cycle={cycle}
        onChange={(c) => {
          setCycle(c);
          setMyTeam(0);
        }}
        whose="The"
      />
      <StartPicker m={m} setM={setM} cycle={cycle} start={start} nudge={nudge} onPick={setStart} prompt="Tap your team’s first day of the cycle" />

      {counts.length ? (
        <View className="gap-3 rounded-[26px] bg-white p-3.5">
          <Row label="How many teams?">
            {counts.map((c) => (
              <Chip key={c} label={String(c)} on={c === n} onPress={() => setCount(c)} />
            ))}
          </Row>
          <Row label="Which one are you on?">
            {Array.from({ length: n }, (_, i) => (
              <Chip key={i} label={TEAM_LETTERS[i]} on={i === me} onPress={() => setMyTeam(i)} />
            ))}
          </Row>
          {!!patterns.length && (
            <View className="gap-1.5 pt-1">
              <View className="flex-row gap-[3px] pl-[70px]">
                {Array.from({ length: 14 }, (_, o) => {
                  const day = offsetDay(today, o);
                  return (
                    <Text key={o} className="flex-1 text-center font-sans-bold text-[9px] text-muted">
                      {DOW_LETTER[dow(day.m, day.d)]}
                    </Text>
                  );
                })}
              </View>
              {patterns.map((p, i) => (
                <View key={i} className="flex-row items-center gap-[3px]">
                  <Text className={i === me ? 'w-[67px] font-sans-bold text-[12px] text-ink' : 'w-[67px] font-sans text-[12px] text-sub'} numberOfLines={1}>
                    {i === me ? `${TEAM_LETTERS[i]} · you` : `Team ${TEAM_LETTERS[i]}`}
                  </Text>
                  {Array.from({ length: 14 }, (_, o) => {
                    const day = offsetDay(today, o);
                    const k = day.inYear ? patternAt(p, day.m, day.d) : 'O';
                    return <View key={o} className="h-[18px] flex-1 rounded-[5px]" style={{ backgroundColor: SHIFT[k].fill }} />;
                  })}
                </View>
              ))}
              <Text className="pt-1 font-sans text-[11.5px] text-muted">Next two weeks · day, night and off</Text>
            </View>
          )}
        </View>
      ) : (
        <View className="rounded-[26px] bg-peach p-4">
          <Text className="font-sans text-[13px] leading-[18px] text-ink">A {cycle.length}-day cycle doesn’t split evenly between teams. Add each team on its own instead.</Text>
        </View>
      )}

      {counts.length > 0 && (
        <View className="flex-row items-center gap-3 rounded-[26px] bg-white px-4 py-3.5">
          <View className="min-w-0 flex-1">
            <Text className="font-sans-bold text-[14px] text-ink">Fill my rota from Team {TEAM_LETTERS[me]}</Text>
            <Text className="font-sans text-xs text-sub">{mine ? 'Replaces your current pattern. Months you filled in stay.' : 'Months you already filled in stay as they are.'}</Text>
          </View>
          <Toggle value={fillMine} onChange={() => setFillMine((v) => !v)} label="Fill my rota from my team" />
        </View>
      )}

      {counts.length > 0 && <PrimaryButton label={`Add ${Math.max(0, n - 1)} teams`} onPress={save} />}
    </>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <View className="gap-2">
      <Text className="font-sans-bold text-[13px] text-ink">{label}</Text>
      <View className="flex-row flex-wrap gap-1.5">{children}</View>
    </View>
  );
}

function Chip({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  return (
    <PressableScale
      onPress={onPress}
      accessibilityState={{ selected: on }}
      raise={{ scale: on ? 1.06 : 1, bounce: 1.5 }}
      className={on ? 'h-10 min-w-10 items-center justify-center rounded-full bg-ink px-3.5' : 'h-10 min-w-10 items-center justify-center rounded-full bg-paper px-3.5'}
    >
      <Text className={on ? 'font-sans-bold text-sm text-white' : 'font-sans-bold text-sm text-ink'}>{label}</Text>
    </PressableScale>
  );
}
