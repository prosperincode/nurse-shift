import { router } from 'expo-router';
import { Image, Pressable, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { ScreenScroll } from '@/components/screen-scroll';
import { Icon } from '@/components/ui/icon';
import { PressableScale } from '@/components/ui/pressable-scale';
import { Toggle } from '@/components/ui/toggle';
import { useRotaNav } from '@/hooks/use-rota-nav';
import { HOLIDAYS } from '@/lib/holidays';
import { pula } from '@/lib/money';
import { enterUp } from '@/lib/motion';
import { patternLabel } from '@/lib/pattern';
import { annualLeaveLeft, owedDays } from '@/lib/rota';
import { ANNUAL_LEAVE_DAYS } from '@/lib/shifts';
import { useCrews, useNurseName, usePattern, usePayRates, usePrefs, useRota, useShiftActions, useWard, type Prefs } from '@/store/shift-store';
import { useUiActions } from '@/store/ui-store';

type Row = { title: string; sub: string; dot?: string; danger?: boolean; onPress?: () => void; toggle?: keyof Prefs };

export default function YouTab() {
  const name = useNurseName();
  const ward = useWard();
  const prefs = usePrefs();
  const rota = useRota();
  const pattern = usePattern();
  const crews = useCrews();
  const { salary, extra, multiplier } = usePayRates();
  const { togglePref, restartOnboarding } = useShiftActions();
  const { showToast } = useUiActions();
  const nav = useRotaNav();

  const restart = () => {
    restartOnboarding();
    router.replace('/welcome');
  };

  const groups: { title: string; rows: Row[] }[] = [
    {
      title: 'PAY & DAYS',
      rows: [
        { title: 'Salary & holiday pay', sub: `${pula(salary)} / month · +${pula(extra)} per holiday worked`, dot: '#D9D0FF', onPress: () => router.push('/profile') },
        { title: 'Public holidays', sub: `Botswana · ${HOLIDAYS.length} in 2026`, dot: '#75AADB', onPress: () => router.push('/holidays') },
        { title: 'Leave & owed days', sub: `Annual ${annualLeaveLeft(rota)} of ${ANNUAL_LEAVE_DAYS} left · Owed ${owedDays(rota).left}`, dot: '#9B87F5', onPress: nav.bookLeave },
        {
          title: 'Repeating pattern',
          sub: pattern ? `${patternLabel(pattern.cycle)} · edit or clear` : 'Not set · 4 on 4 off, or build your own',
          dot: '#FF6B4A',
          onPress: () => router.push('/pattern'),
        },
        { title: 'Scan a paper rota', sub: 'Fill a whole month from a photo', dot: '#D4F27A', onPress: () => router.push({ pathname: '/scan', params: { month: '9' } }) },
      ],
    },
    {
      title: 'YOUR WARD',
      rows: [
        {
          title: 'People & teams',
          sub: crews.length ? `Following ${crews.length} · ${crews.slice(0, 3).map((c) => c.name).join(', ')}${crews.length > 3 ? '…' : ''}` : 'See who’s on with you each day',
          dot: '#D5F5E6',
          onPress: () => router.push('/crews'),
        },
      ],
    },
    {
      title: 'CONNECTIONS',
      rows: [
        { title: 'Calendar sync', sub: prefs.cal ? 'Apple Calendar · on' : 'Off', dot: '#BFE3FF', toggle: 'cal' },
        { title: 'Notifications', sub: prefs.notif ? 'Swaps & holiday reminders' : 'Muted', dot: '#FFD7CC', toggle: 'notif' },
        { title: 'Shift reminders', sub: prefs.remind ? '2 hours before each shift' : 'Off', dot: '#D5F5E6', toggle: 'remind' },
        { title: 'Lock-screen widget', sub: 'Next shift at a glance', dot: '#FFE9A8', onPress: () => router.push('/widget') },
      ],
    },
    {
      title: 'SUPPORT',
      rows: [
        { title: 'Help & feedback', sub: 'Tell us what nurses need next', dot: '#FFE9A8', onPress: () => showToast('Thanks — we read every message') },
        { title: 'Restart onboarding', sub: 'Set up your rota again', onPress: restart },
        { title: 'Sign out', sub: '', dot: '#FF6B4A', danger: true, onPress: restart },
      ],
    },
  ];

  return (
    <ScreenScroll>
      <Animated.View entering={enterUp(500)} className="px-1 pt-1">
        <Text className="font-display text-[44px] leading-[48px] tracking-[-2.4px] text-ink">You</Text>
      </Animated.View>

      <Animated.View entering={enterUp(500, 40)}>
        <PressableScale
          pressScale={0.97}
          onPress={() => router.push('/profile')}
          accessibilityLabel="Edit pay and profile"
          className="relative flex-row items-center gap-4 overflow-hidden rounded-[34px] bg-sun p-5"
        >
          <View className="absolute -bottom-[50px] -right-9 h-[140px] w-[140px] rounded-full bg-butter" />
          <Image source={require('@/assets/images/art/avatar.png')} className="h-[74px] w-[74px] rounded-full border-[3px] border-ink" />
          <View className="min-w-0 flex-1 gap-0.5">
            <Text className="font-display text-[28px] leading-[30px] tracking-[-1.1px] text-ink" numberOfLines={1}>
              {name || 'there'}
            </Text>
            <Text className="font-sans-bold text-[13px] text-ink">Registered Nurse · {ward}</Text>
            <Text className="font-sans text-[12.5px] text-ink">
              {pula(salary)} / month · holidays {multiplier}×
            </Text>
          </View>
          <View className="rounded-full bg-ink px-[13px] py-[7px]">
            <Text className="font-sans-bold text-xs text-white">Edit</Text>
          </View>
        </PressableScale>
      </Animated.View>

      {groups.map((g, gi) => (
        <Animated.View key={g.title} entering={enterUp(500, 100 + gi * 60)} className="gap-2">
          <Text className="px-2 pt-1.5 font-sans-bold text-xs tracking-[1px] text-muted">{g.title}</Text>
          <View className="rounded-[28px] bg-white px-[18px] py-0.5">
            {g.rows.map((r, i) => (
              <View key={r.title} className={i ? 'flex-row items-center gap-3 border-t-[1.5px] border-hair py-3.5' : 'flex-row items-center gap-3 py-3.5'}>
                <View className="h-3 w-3 rounded-[4px]" style={{ backgroundColor: r.dot ?? '#EAE5DC' }} />
                <Pressable
                  onPress={r.toggle ? () => togglePref(r.toggle!) : r.onPress}
                  accessibilityRole="button"
                  className="min-w-0 flex-1 gap-0.5 active:opacity-60"
                >
                  <Text className={r.danger ? 'font-sans-bold text-[15px] text-danger' : 'font-sans-bold text-[15px] text-ink'}>{r.title}</Text>
                  {!!r.sub && <Text className="font-sans text-[12.5px] text-sub">{r.sub}</Text>}
                </Pressable>
                {r.toggle ? <Toggle value={prefs[r.toggle]} onChange={() => togglePref(r.toggle!)} label={r.title} /> : <Icon name="chevR" size={18} strokeWidth={2.6} />}
              </View>
            ))}
          </View>
        </Animated.View>
      ))}

      <Text className="py-1.5 text-center font-sans text-xs text-muted">ShiftMate · Botswana · built by nurses, for nurses</Text>
    </ScreenScroll>
  );
}
