import registry from './markets.json';
import type { MarketMeta } from './types';

/**
 * Markets with built data files under public/market/<slug>/, largest first.
 * The registry is written by tools/market-data/publish.py alongside those
 * files.
 */
export const MARKETS = registry as MarketMeta[];

/** The market for a `?m=` value, falling back to the largest market. */
export function resolveMarket(slug: string | undefined): MarketMeta | null {
  return MARKETS.find((market) => market.slug === slug) ?? MARKETS[0] ?? null;
}
