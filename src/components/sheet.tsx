import BottomSheet, {
  BottomSheetBackdrop,
  BottomSheetScrollView,
  BottomSheetTextInput,
  BottomSheetView,
  useBottomSheetTimingConfigs,
  type BottomSheetBackdropProps,
} from '@gorhom/bottom-sheet';
import { useNavigation } from 'expo-router';
import { useEffect, useRef, type ReactNode } from 'react';
import { View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { withUniwind } from 'uniwind';

import { DISMISS_MS, EASE_SLIDE } from '@/lib/motion';

/** A TextInput the sheet can lift above the keyboard. Takes the same className props as TextInput. */
export const SheetTextInput = withUniwind(BottomSheetTextInput);

const renderBackdrop = (p: BottomSheetBackdropProps) => (
  <BottomSheetBackdrop {...p} appearsOnIndex={0} disappearsOnIndex={-1} opacity={0.4} pressBehavior="close" />
);

/**
 * Bottom sheet for a sheet route (presented as a transparent modal).
 * Without `height` it fits its content; with one it scrolls.
 *
 * Leaving the route any way — `router.back()`, a navigate, Android back, a swipe or a backdrop tap —
 * slides the sheet down first, then completes the navigation.
 */
export function Sheet({ children, height, className }: { children: ReactNode; height?: `${number}%`; className?: string }) {
  const navigation = useNavigation();
  const ref = useRef<BottomSheet>(null);
  /** The navigation that was held back while the sheet slides away. */
  const pending = useRef<(() => void) | null>(null);
  const closed = useRef(false);
  const animationConfigs = useBottomSheetTimingConfigs({ duration: DISMISS_MS, easing: EASE_SLIDE });

  useEffect(
    () =>
      navigation.addListener('beforeRemove', (e) => {
        if (closed.current) return;
        e.preventDefault();
        const { action } = e.data;
        pending.current = () => navigation.dispatch(action);
        ref.current?.close();
      }),
    [navigation],
  );

  const onClose = () => {
    closed.current = true;
    if (pending.current) pending.current();
    else navigation.goBack();
  };

  const body = <View className={className}>{children}</View>;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <BottomSheet
        ref={ref}
        snapPoints={height ? [height] : undefined}
        enableDynamicSizing={!height}
        enablePanDownToClose
        onClose={onClose}
        animationConfigs={animationConfigs}
        backdropComponent={renderBackdrop}
        backgroundStyle={{ backgroundColor: '#F5F2EC', borderRadius: 40 }}
        handleIndicatorStyle={{ backgroundColor: '#D2CCC0', width: 40, height: 5 }}
        keyboardBehavior="interactive"
        keyboardBlurBehavior="restore"
        android_keyboardInputMode="adjustResize"
      >
        {height ? (
          <BottomSheetScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
            {body}
          </BottomSheetScrollView>
        ) : (
          <BottomSheetView>{body}</BottomSheetView>
        )}
      </BottomSheet>
    </GestureHandlerRootView>
  );
}
