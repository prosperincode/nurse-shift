import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Text, TextInput, View } from 'react-native';

import { SheetHeader } from '@/components/sheet-header';
import { PressableScale } from '@/components/ui/pressable-scale';
import { fmtShort, parseDayKey } from '@/lib/calendar';
import { shiftAt } from '@/lib/rota';
import { SHIFT } from '@/lib/shifts';
import { useNote, useRota, useShiftActions } from '@/store/shift-store';
import { useUiActions } from '@/store/ui-store';

export default function NoteSheet() {
  const { day } = useLocalSearchParams<{ day: string }>();
  const { m, d } = parseDayKey(day);
  const rota = useRota();
  const saved = useNote(day);
  const [text, setText] = useState(saved ?? '');
  const { saveNote } = useShiftActions();
  const { showToast } = useUiActions();
  const t = SHIFT[shiftAt(rota, m, d)];

  return (
    <View className="gap-3 px-[18px] pb-safe-offset-4 pt-6">
      <SheetHeader title="Shift note" sub={`${t.name} · ${fmtShort(m, d)}${t.work ? ` · ${t.time}` : ''}`} />
      <TextInput
        value={text}
        onChangeText={setText}
        multiline
        autoFocus
        placeholder="Bring spare scrubs, ask about bay 4…"
        placeholderTextColorClassName="accent-faint"
        cursorColorClassName="accent-ink"
        accessibilityLabel="Shift note"
        textAlignVertical="top"
        className="h-[130px] rounded-3xl bg-white p-4 font-sans text-[15.5px] leading-[22px] text-ink focus:border-[3px] focus:border-ink"
      />
      <PressableScale
        pressScale={0.96}
        onPress={() => {
          saveNote(day, text);
          router.back();
          showToast('Note saved', 250);
        }}
        className="h-[58px] items-center justify-center rounded-full bg-ink"
      >
        <Text className="font-sans-bold text-[16.5px] text-white">Save note</Text>
      </PressableScale>
    </View>
  );
}
