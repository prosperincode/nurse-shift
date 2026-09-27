import { router } from 'expo-router';
import { Text, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { CrewAvatar } from '@/components/crew-avatar';
import { Sheet } from '@/components/sheet';
import { SheetHeader } from '@/components/sheet-header';
import { PrimaryButton } from '@/components/ui/buttons';
import { Icon } from '@/components/ui/icon';
import { PressableScale } from '@/components/ui/pressable-scale';
import { useNow } from '@/hooks/use-now';
import { todayRef } from '@/lib/calendar';
import { crewRota } from '@/lib/crew';
import { MONTHS } from '@/lib/demo-data';
import { DISMISS_MS, enterUp } from '@/lib/motion';
import { patternLabel } from '@/lib/pattern';
import { shiftAt } from '@/lib/rota';
import { SHIFT } from '@/lib/shifts';
import { useCrews } from '@/store/shift-store';
import { useUiActions } from '@/store/ui-store';

export default function CrewsSheet() {
  const crews = useCrews();
  const today = todayRef(useNow(60_000));
  const { viewRotaOf, showRotaMonth } = useUiActions();

  const view = (id: string) => {
    router.back();
    setTimeout(() => {
      const idx = MONTHS.indexOf(today.m);
      if (idx >= 0) showRotaMonth(idx, today);
      viewRotaOf(id);
      router.navigate('/rota');
    }, DISMISS_MS);
  };

  return (
    <Sheet height="90%" className="gap-3 px-[18px] pb-safe-offset-6 pt-2">
      <SheetHeader title="People & teams" sub="Rotas you follow, shown next to yours." />

      {!crews.length && (
        <Animated.View entering={enterUp(450, 50)} className="gap-3 rounded-[28px] bg-lavender p-[18px]">
          <Text className="font-display text-[24px] leading-[27px] tracking-[-0.9px] text-ink">Who’s on with you?</Text>
          <Text className="font-sans text-[13.5px] leading-[19px] text-ink">
            If your ward works in teams, follow the teams — everyone on them comes along. Someone on their own rota? Follow them by name.
          </Text>
          <PressableScale onPress={() => router.push({ pathname: '/crew', params: { kind: 'ward' } })} className="h-12 flex-row items-center justify-center gap-2 self-start rounded-full bg-ink px-5">
            <Icon name="cal" size={16} strokeWidth={2.4} color="#D9D0FF" />
            <Text className="font-sans-bold text-sm text-white">Set up my ward’s teams</Text>
          </PressableScale>
        </Animated.View>
      )}

      {!!crews.length && (
        <View className="rounded-[28px] bg-white px-3 py-1">
          {crews.map((c, i) => {
            const k = shiftAt(crewRota(c), today.m, today.d);
            const t = SHIFT[k];
            const sub = [c.pattern ? patternLabel(c.pattern.cycle) : 'Day by day', c.kind === 'team' && c.members.length ? `${c.members.length} ${c.members.length === 1 ? 'person' : 'people'}` : ''].filter(Boolean).join(' · ');
            return (
              <Animated.View key={c.id} entering={enterUp(400, 40 + i * 40)} className={i ? 'flex-row items-center gap-3 border-t-[1.5px] border-hair py-3' : 'flex-row items-center gap-3 py-3'}>
                <PressableScale
                  pressScale={0.97}
                  onPress={() => router.push({ pathname: '/crew', params: { id: c.id } })}
                  accessibilityLabel={`Edit ${c.name}`}
                  className="min-w-0 flex-1 flex-row items-center gap-3"
                >
                  <CrewAvatar crew={c} size={44} />
                  <View className="min-w-0 flex-1 gap-0.5">
                    <Text className="font-sans-bold text-[15px] text-ink" numberOfLines={1}>
                      {c.name}
                    </Text>
                    <Text className="font-sans text-[12.5px] text-sub" numberOfLines={1}>
                      {sub}
                    </Text>
                  </View>
                </PressableScale>
                <PressableScale
                  onPress={() => view(c.id)}
                  accessibilityLabel={`See ${c.name}’s rota. Today: ${t.name}`}
                  className="h-9 flex-row items-center gap-1.5 rounded-full pl-3 pr-2"
                  style={{ backgroundColor: t.fill, borderWidth: t.dashed ? 1.5 : 0, borderStyle: 'dashed', borderColor: '#D2CCC0' }}
                >
                  <Text className="font-sans-bold text-xs" style={{ color: t.ink }}>
                    Today · {k === 'X' ? 'not in' : t.short}
                  </Text>
                  <Icon name="chevR" size={13} strokeWidth={2.8} color={t.ink} />
                </PressableScale>
              </Animated.View>
            );
          })}
        </View>
      )}

      <PrimaryButton label="Follow a team or person" onPress={() => router.push('/crew')} />
    </Sheet>
  );
}
