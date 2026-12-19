import { mergeWishlists, parseWishlist, replayChanges, type WishlistItem } from './store';

/*
 * Keeps a signed-in customer's two copies of the wishlist together: the one in this browser
 * and the one in the account (the real one).
 *
 * The browser also remembers the list the account last held ("synced"). Whatever differs
 * from that is a change made here that the account has not heard about, so nothing is lost
 * when a save never left (tab closed, offline) or when another device changed the list:
 * the next sync replays the local changes on the account's current list.
 */

export const SYNCED_KEY = 'kaushals:wishlist-synced';

export type SyncDependencies = {
  /** This browser's list. */
  local: { read: () => WishlistItem[]; write: (items: WishlistItem[]) => void };
  /** Server actions. `null` means refused: signed out, or (load) nothing saved yet. */
  remote: {
    load: () => Promise<WishlistItem[] | null>;
    save: (items: WishlistItem[]) => Promise<WishlistItem[] | null>;
  };
  /** Where "synced" is kept (localStorage). */
  storage: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
};

const same = (a: readonly WishlistItem[], b: readonly WishlistItem[]) =>
  JSON.stringify(a) === JSON.stringify(b);

export function createAccountSync({ local, remote, storage }: SyncDependencies) {
  /** Null when this browser has never synced with that customer. */
  const readSynced = (customerId: string): WishlistItem[] | null => {
    try {
      const stored = JSON.parse(storage.getItem(SYNCED_KEY) ?? 'null') as {
        customerId?: unknown;
        items?: unknown;
      } | null;
      if (stored?.customerId !== customerId) return null;
      return parseWishlist(JSON.stringify(stored.items));
    } catch {
      return null;
    }
  };
  const writeSynced = (customerId: string, items: WishlistItem[]) => {
    try {
      storage.setItem(SYNCED_KEY, JSON.stringify({ customerId, items }));
    } catch {
      // Storage blocked: the next sync merges instead of replaying.
    }
  };

  const push = async (customerId: string): Promise<boolean> => {
    const items = local.read();
    const synced = readSynced(customerId);
    if (synced && same(synced, items)) return true;
    if (!(await remote.save(items))) return false;
    writeSynced(customerId, items);
    return true;
  };

  const sync = async (customerId: string): Promise<boolean> => {
    const account = await remote.load();
    const synced = readSynced(customerId);
    const here = local.read();
    if (account) {
      // First time on this browser: keep both lists. Later: only what changed here.
      const next = synced ? replayChanges(synced, here, account) : mergeWishlists(here, account);
      if (!same(next, here)) local.write(next);
      writeSynced(customerId, account);
    }
    return push(customerId);
  };

  // One at a time: a save must not overtake a load that is still on its way.
  let queue: Promise<unknown> = Promise.resolve();
  const enqueue = (task: () => Promise<boolean>): Promise<boolean> => {
    const run = queue.then(task).catch(() => false);
    queue = run;
    return run;
  };

  return {
    /** Brings both copies together. False when the account could not be reached. */
    sync: (customerId: string) => enqueue(() => sync(customerId)),
    /** Sends this browser's list if the account does not have it yet. */
    push: (customerId: string) => enqueue(() => push(customerId)),
    /** On sign-out: this browser no longer belongs to the customer. */
    forget: () => {
      try {
        storage.removeItem(SYNCED_KEY);
      } catch {
        // Storage blocked: there is nothing to forget.
      }
    },
  };
}
