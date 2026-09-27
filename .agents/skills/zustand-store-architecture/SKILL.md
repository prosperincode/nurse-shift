---
name: zustand-store-architecture
description: Conventions for authoring Zustand stores in React Native/Expo apps that use persist + immer, atomic selector hooks, a stable useXActions() hook, and domain-event mutations. Use this whenever creating a new store, adding state or an action to an existing store, wiring persistence/MMKV, exposing selectors to components, or writing/changing a persisted store migration. Trigger on phrases like "add a store", "new zustand store", "add an action", "persist this state", "selector hook", or "store migration" — even if Zustand isn't named explicitly.
metadata:
  type: reference
  scope: react-native, expo, zustand, immer, persist, mmkv
  tags: zustand, state-management, immer, persist, selectors, migrations, mmkv
---

# Zustand Store Architecture

A reusable pattern for focused, durable Zustand stores. The goal is stores that are
**safe to consume** (components subscribe to the narrowest slice), **safe to evolve**
(persisted shape changes are versioned and backward-compatible), and **safe to read**
(mutations are named after what happened in the domain, not how the field is set).

These rules apply to any app following this architecture. Substitute your own domain —
the examples below use a generic `cart` store, but the shape is identical for any feature.

## The five invariants

1. **The base store is private.** Never export the raw `useStore`. Components import
   atomic selector hooks and a `useXActions()` hook. This keeps the subscription surface
   small and lets you refactor internal state shape without touching consumers.
2. **Selectors are atomic.** One hook returns one value (or a stable reference). A
   selector that builds a new object/array literal every render forces re-renders unless
   you opt into shallow comparison — so don't, unless you mean to.
3. **Actions are domain events grouped under `actions`.** Prefer `addItem`,
   `markCheckedOut`, `clearCart` over `setItems`, `setStatus`. The name should describe
   what happened, so call sites read like a story and logic stays in the store.
4. **`actions` is a stable reference.** Expose it through one `useXActions()` hook so
   components can depend on actions without re-rendering when state changes.
5. **Persisted shape is versioned.** Every `persist` store sets a `version` and a
   `migrate` that upgrades older snapshots. Never assume the data on disk matches today's
   type — a user may be upgrading from any past version.

## Canonical store template

```ts
import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { immer } from "zustand/middleware/immer";
import { randomUUID } from "expo-crypto";
import { mmkvStorage } from "@/lib/mmkv-storage"; // see "Persistence" below

type CartItem = { id: string; name: string; qty: number };

type CartState = {
  items: CartItem[];
  status: "open" | "checked-out";
  actions: {
    addItem: (name: string) => void;
    removeItem: (id: string) => void;
    markCheckedOut: () => void;
    clearCart: () => void;
  };
};

const CURRENT_VERSION = 1;

const useCartStore = create<CartState>()(
  persist(
    immer((set) => ({
      items: [],
      status: "open",
      actions: {
        addItem: (name) =>
          set((state) => {
            state.items.push({ id: randomUUID(), name, qty: 1 });
          }),
        removeItem: (id) =>
          set((state) => {
            state.items = state.items.filter((i) => i.id !== id);
          }),
        markCheckedOut: () =>
          set((state) => {
            state.status = "checked-out";
          }),
        clearCart: () =>
          set((state) => {
            state.items = [];
            state.status = "open";
          }),
      },
    })),
    {
      name: "cart-store",
      version: CURRENT_VERSION,
      storage: createJSONStorage(() => mmkvStorage),
      // Never persist actions — they're functions, not data.
      partialize: (state) => ({ items: state.items, status: state.status }),
      migrate: (persisted, fromVersion) => migrateCart(persisted, fromVersion),
    },
  ),
);

// ---- Public API (the only things components import) ----

export const useCartItems = () => useCartStore((s) => s.items);
export const useCartStatus = () => useCartStore((s) => s.status);
export const useCartActions = () => useCartStore((s) => s.actions);
```

Note what is **not** exported: `useCartStore` itself. Consumers can't subscribe to the
whole store, so an internal field rename never ripples outward.

## Selectors: keep them atomic

```ts
// GOOD — one value, stable identity, minimal re-renders
export const useCartCount = () => useCartStore((s) => s.items.length);

// RISKY — new object every render → re-renders every time *any* state changes
export const useCartSummary = () =>
  useCartStore((s) => ({ count: s.items.length, status: s.status }));
```

If you genuinely need a derived object, either (a) compute it in the component from two
atomic selectors, or (b) opt into shallow comparison explicitly so the intent is visible:

```ts
import { useShallow } from "zustand/react/shallow";

export const useCartSummary = () =>
  useCartStore(useShallow((s) => ({ count: s.items.length, status: s.status })));
```

Reach for `useShallow` deliberately, not by default — the atomic-selector path is cheaper
and harder to get wrong.

## Actions: model domain events, not setters

The `actions` object is created once and never replaced, so `useCartActions()` returns a
stable reference. Components can list it in effect deps without churn:

```tsx
function CheckoutButton() {
  const { markCheckedOut } = useCartActions();
  return <Button title="Check out" onPress={markCheckedOut} />;
}
```

Why event-named actions matter: `markCheckedOut()` keeps the rule "checkout clears the
pending discount and stamps a time" inside the store, where it's tested once. A generic
`setStatus("checked-out")` scatters that rule across every call site and invites drift.

When an action needs to read current state, use the `get` argument rather than threading
state through the component:

```ts
immer((set, get) => ({
  // ...
  actions: {
    incrementTopItem: () =>
      set((state) => {
        const top = get().items[0];
        if (top) top.qty += 1;
      }),
  },
}));
```

## Persistence

Back persisted stores with MMKV (fast, synchronous) for non-sensitive local state. Use
secure storage for tokens/secrets — never put credentials in an MMKV-backed store.

```ts
// lib/mmkv-storage.ts — a reusable StateStorage adapter
import { createMMKV } from "react-native-mmkv";
import type { StateStorage } from "zustand/middleware";

const storage = createMMKV({ id: "app-store" });

export const mmkvStorage: StateStorage = {
  getItem: (name) => storage.getString(name) ?? null,
  setItem: (name, value) => storage.set(name, value),
  removeItem: (name) => storage.remove(name),
};
```

Always `partialize` to persist data only — excluding `actions` and any transient/derived
fields. Persisting functions is a no-op at best and a hydration hazard at worst.

## Migrations: the part people get wrong

When you change the persisted shape, bump `version` and handle every older version. The
migration runs against whatever a returning user has on disk, which may be several
versions old. Keep migrations **pure**, **forward-only**, and **lossless for fields other
code may still read**.

```ts
function migrateCart(persisted: unknown, fromVersion: number): Partial<CartState> {
  const data = persisted as Record<string, unknown>;

  // v0 → v1: items used to be a string[]; wrap into objects, preserve order.
  if (fromVersion < 1) {
    const legacy = Array.isArray(data.items) ? (data.items as unknown[]) : [];
    data.items = legacy.map((name) => ({
      id: randomUUID(),
      name: String(name),
      qty: 1,
    }));
  }

  // future: if (fromVersion < 2) { ... }

  return data as Partial<CartState>;
}
```

Migration rules of thumb:
- **Don't delete legacy fields** other persisted state might still depend on; transform
  and keep, or migrate dependents in the same step.
- **Default missing fields** rather than crashing — old snapshots won't have new keys.
- **Validate untrusted shape.** The disk is an external input; narrow `unknown` and guard
  arrays/objects before indexing (see [[zod]] for schema-validating hydrated state).
- **Never reorder by accident.** If order is meaningful, preserve it explicitly.

## Cross-store composition

Keep each store focused on one domain. When one store needs another's data, read it
inside an action via the other store's `getState()` rather than duplicating state:

```ts
import { useSettingsStore } from "@/stores/settings-store";

addItem: (name) =>
  set((state) => {
    const max = useSettingsStore.getState().maxCartItems;
    if (state.items.length < max) {
      state.items.push({ id: randomUUID(), name, qty: 1 });
    }
  }),
```

Avoid bidirectional store dependencies — if A needs B and B needs A, the shared concern
probably belongs in one store or a service.

## Checklist for a new or changed store

- [ ] Base `useStore` is **not** exported; only selector hooks + `useXActions()`.
- [ ] Each selector returns one value or uses `useShallow` deliberately.
- [ ] Mutations are domain events under a single `actions` object.
- [ ] `persist` sets `name`, `version`, MMKV `storage`, and `partialize` (no actions).
- [ ] A `migrate` handles every prior version and treats disk data as untrusted.
- [ ] Secrets are in secure storage, not MMKV.
- [ ] Tests cover selectors, actions, migration paths, and hydration — see
      [[vitest-property-testing]].

For deeper MMKV configuration (encryption, instances, listeners), see [[react-native-mmkv]].
For validating hydrated/persisted shapes with schemas, see [[zod]].
