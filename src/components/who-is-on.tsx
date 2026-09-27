import { Text, View } from 'react-native';

import { CrewAvatar } from '@/components/crew-avatar';
import { Icon } from '@/components/ui/icon';
import { PressableScale } from '@/components/ui/pressable-scale';
import { crewsOn, type CrewOn } from '@/lib/crew';
import type { ShiftCode } from '@/lib/shifts';
import { useCrews } from '@/store/shift-store';

const work = (k: ShiftCode) => k === 'D' || k === 'N';

/** One-line summary for tight spots: overlapping avatars of everyone working, and who's with the nurse. */
export function WhoIsOnLine({ m, d, mine, dark = false, onPress }: { m: number; d: number; mine: ShiftCode; dark?: boolean; onPress?: () => void }) {
  const crews = useCrews();
  if (!crews.length) return null;
  const on = crewsOn(crews, m, d).filter((x) => work(x.code));
  const withMe = work(mine) ? on.filter((x) => x.code === mine) : [];
  const names = (xs: CrewOn[]) => (xs.length > 2 ? `${xs[0].crew.name}, ${xs[1].crew.name} +${xs.length - 2}` : xs.map((x) => x.crew.name).join(' & '));
  const text = !on.length
    ? 'No one you follow is on'
    : withMe.length
      ? `With you: ${names(withMe)}`
      : `On: ${names(on)}`;

  return (
    <PressableScale onPress={onPress} disabled={!onPress} pressScale={0.97} className="flex-row items-center gap-2.5" accessibilityLabel={text}>
      {!!on.length && (
        <View className="flex-row">
          {on.slice(0, 4).map((x, i) => (
            <View key={x.crew.id} style={{ marginLeft: i ? -8 : 0 }}>
              <CrewAvatar crew={x.crew} size={26} ring={dark ? '#141414' : '#FFFFFF'} />
            </View>
          ))}
        </View>
      )}
      <Text className={dark ? 'min-w-0 flex-1 font-sans-bold text-[12.5px] text-white' : 'min-w-0 flex-1 font-sans-bold text-[12.5px] text-ink'} numberOfLines={1}>
        {text}
      </Text>
      {onPress && <Icon name="chevR" size={15} strokeWidth={2.6} color={dark ? '#BDBDBD' : '#141414'} />}
    </PressableScale>
  );
}
