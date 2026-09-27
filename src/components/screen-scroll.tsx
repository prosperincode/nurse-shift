import { useScrollToTop } from 'expo-router';
import { useRef, type ReactNode } from 'react';
import { ScrollView } from 'react-native';

/** Tab screen scroller: clears the floating tab bar and scrolls to top on re-tap. */
export function ScreenScroll({ children }: { children: ReactNode }) {
  const ref = useRef<ScrollView>(null);
  useScrollToTop(ref);
  return (
    <ScrollView
      ref={ref}
      className="flex-1 bg-paper"
      contentContainerClassName="gap-2.5 px-4 pt-safe-offset-2 pb-safe-offset-28"
      showsVerticalScrollIndicator={false}
    >
      {children}
    </ScrollView>
  );
}
