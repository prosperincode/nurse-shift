import type { ReactNode } from 'react';
import { View } from 'react-native';

type Props<T> = { items: T[]; cols: number; gap: number; render: (item: T, i: number) => ReactNode };

/** Equal-width grid built from flex rows (RN has no CSS grid). Short last rows are padded. */
export function Grid<T>({ items, cols, gap, render }: Props<T>) {
  const rows: T[][] = [];
  for (let i = 0; i < items.length; i += cols) rows.push(items.slice(i, i + cols));
  return (
    <View style={{ gap }}>
      {rows.map((row, r) => (
        <View key={r} className="flex-row" style={{ gap }}>
          {row.map((item, c) => (
            <View key={c} className="flex-1">
              {render(item, r * cols + c)}
            </View>
          ))}
          {Array.from({ length: cols - row.length }, (_, k) => (
            <View key={`pad-${k}`} className="flex-1" />
          ))}
        </View>
      ))}
    </View>
  );
}
