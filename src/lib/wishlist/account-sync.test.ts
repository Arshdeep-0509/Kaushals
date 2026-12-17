import { beforeEach, describe, expect, it } from 'vitest';

import { createAccountSync } from './account-sync';
import type { WishlistItem } from './store';

const A = 'customer-a';
const B = 'customer-b';
const item = (handle: string, minute: number): WishlistItem => ({
  handle,
  addedAt: new Date(Date.UTC(2026, 11, 1, 10, minute)).toISOString(),
});
const handles = (items: WishlistItem[] | null | undefined) => items?.map((i) => i.handle);

/** The server: one list per customer. */
let accounts: Map<string, WishlistItem[]>;

/** A browser signed in as `customer`, optionally offline. */
function browser(customer: string, items: WishlistItem[] = []) {
  const state = { items, customer, offline: false, saves: 0 };
  const store = new Map<string, string>();
  const reach = () => {
    if (state.offline) throw new Error('offline');
  };
  const sync = createAccountSync({
    local: { read: () => state.items, write: (next) => void (state.items = next) },
    remote: {
      load: async () => {
        reach();
        return accounts.get(state.customer) ?? null;
      },
      save: async (next) => {
        reach();
        state.saves += 1;
        accounts.set(state.customer, next);
        return next;
      },
    },
    storage: {
      getItem: (k) => store.get(k) ?? null,
      setItem: (k, v) => void store.set(k, v),
      removeItem: (k) => void store.delete(k),
    },
  });
  return { state, ...sync };
}

beforeEach(() => {
  accounts = new Map();
});

describe('account sync', () => {
  it('first sync keeps both lists, then saves nothing more', async () => {
    accounts.set(A, [item('account', 1)]);
    const phone = browser(A, [item('phone', 2)]);
    expect(await phone.sync(A)).toBe(true);
    expect(handles(phone.state.items)).toEqual(['phone', 'account']);
    expect(handles(accounts.get(A))).toEqual(['phone', 'account']);
    await phone.sync(A);
    await phone.push(A);
    expect(phone.state.saves).toBe(1);
  });

  it('takes changes from another device without undoing them', async () => {
    const phone = browser(A, [item('x', 1), item('y', 2)]);
    const laptop = browser(A);
    await phone.sync(A);
    await laptop.sync(A);
    laptop.state.items = laptop.state.items.filter((i) => i.handle !== 'x');
    await laptop.push(A);
    await phone.sync(A);
    expect(handles(phone.state.items)).toEqual(['y']);
    expect(handles(accounts.get(A))).toEqual(['y']);
  });

  it('replays changes that never reached the account, next to the other device’s', async () => {
    const phone = browser(A, [item('x', 1), item('y', 2)]);
    const laptop = browser(A);
    await phone.sync(A);
    await laptop.sync(A);

    phone.state.offline = true;
    phone.state.items = [item('new', 9), item('y', 2)]; // saved "new", removed "x"
    expect(await phone.push(A)).toBe(false);
    laptop.state.items = [item('z', 5), ...laptop.state.items];
    await laptop.push(A);

    phone.state.offline = false;
    expect(await phone.sync(A)).toBe(true);
    expect(handles(phone.state.items)).toEqual(['new', 'z', 'y']);
    expect(handles(accounts.get(A))).toEqual(['new', 'z', 'y']);
  });

  it('keeps the local list when the account has none (or lost it)', async () => {
    const phone = browser(A, [item('x', 1)]);
    await phone.sync(A);
    accounts.clear();
    phone.state.items = [item('y', 2), ...phone.state.items];
    await phone.sync(A);
    expect(handles(accounts.get(A))).toEqual(['y', 'x']);
  });

  it('never mixes customers after signing out', async () => {
    const shared = browser(A, [item('a-only', 1)]);
    await shared.sync(A);
    shared.state.items = [];
    shared.forget();
    shared.state.customer = B;
    await shared.sync(B);
    expect(accounts.get(B)).toEqual([]);
    expect(handles(accounts.get(A))).toEqual(['a-only']);

    // Back as A: an emptied browser is not read as "everything was removed".
    shared.forget();
    shared.state.customer = A;
    await shared.sync(A);
    expect(handles(shared.state.items)).toEqual(['a-only']);
  });
});
