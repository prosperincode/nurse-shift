import { Text, View } from 'react-native';

import { crewInk, initials, type Crew } from '@/lib/crew';
import { SHIFT, type ShiftCode } from '@/lib/shifts';

type Props = {
  crew: Pick<Crew, 'name' | 'color' | 'kind'>;
  size?: number;
  /** A small shift badge in the corner (D / N). */
  code?: ShiftCode;
  ring?: string;
};

/** Round initials badge. Teams get a rounded square so they read apart from people at a glance. */
export function CrewAvatar({ crew, size = 40, code, ring }: Props) {
  const t = code && SHIFT[code].work ? SHIFT[code] : null;
  return (
    <View style={{ width: size, height: size }}>
      <View
        className="flex-1 items-center justify-center"
        style={{ backgroundColor: crew.color, borderRadius: crew.kind === 'team' ? size * 0.32 : size / 2, boxShadow: ring ? `0 0 0 2.5px ${ring}` : undefined }}
      >
        <Text className="font-display" style={{ color: crewInk(crew.color), fontSize: size * 0.38, letterSpacing: -size * 0.015 }}>
          {initials(crew.name)}
        </Text>
      </View>
      {t && (
        <View
          className="absolute -bottom-1 -right-1 h-[18px] min-w-[18px] items-center justify-center rounded-full px-1"
          style={{ backgroundColor: t.fill, boxShadow: '0 0 0 2px #FFFFFF' }}
        >
          <Text className="font-sans-bold text-[9px]" style={{ color: t.ink }}>
            {code}
          </Text>
        </View>
      )}
    </View>
  );
}
