import { usePattern, useShiftActions } from '@/store/shift-store';
import { useUiActions } from '@/store/ui-store';

/** Clears the repeating pattern, with an Undo in the toast. The nurse's own entries are untouched. */
export function useClearPattern() {
  const pattern = usePattern();
  const { setPattern } = useShiftActions();
  const { showToast } = useUiActions();

  /** `delayMs` holds the change back until a closing sheet is out of the way, so the rota's refill is seen. */
  return (delayMs = 0) => {
    if (!pattern) return;
    const clear = () => {
      setPattern(null);
      showToast('Pattern cleared', 0, { label: 'Undo', run: () => setPattern(pattern) });
    };
    if (delayMs) setTimeout(clear, delayMs);
    else clear();
  };
}
