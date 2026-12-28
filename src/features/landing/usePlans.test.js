import { describe, expect, it } from 'vitest';
import { normaliseLandingPlans } from './usePlans.js';
import { EVERYBODY_FALLBACK_PLANS, buildEverybodyJsonLd } from '../../content/landing/everybody.js';

describe('normaliseLandingPlans', () => {
  it('keeps the Free plan from the API and orders Free, Pro, Studio', () => {
    const plans = normaliseLandingPlans(
      {
        plans: [
          { key: 'studio', name: 'Studio', priceMinor: 700000, currency: 'NGN', interval: 'month', available: true, adsEnabled: false },
          { key: 'free', name: 'Free', priceMinor: 0, currency: 'NGN', interval: 'month', available: true, adsEnabled: true },
          { key: 'pro', name: 'Pro', priceMinor: 200000, currency: 'NGN', interval: 'month', available: true, adsEnabled: true },
        ],
      },
      EVERYBODY_FALLBACK_PLANS,
    );
    expect(plans.map((p) => [p.key, p.priceMinor])).toEqual([
      ['free', 0],
      ['pro', 200000],
      ['studio', 700000],
    ]);
  });

  it('falls back when the payload is malformed or empty', () => {
    expect(normaliseLandingPlans(null, EVERYBODY_FALLBACK_PLANS)).toBe(EVERYBODY_FALLBACK_PLANS);
    expect(normaliseLandingPlans({ plans: [] }, EVERYBODY_FALLBACK_PLANS)).toBe(EVERYBODY_FALLBACK_PLANS);
    expect(
      normaliseLandingPlans({ plans: [{ key: 'pro', priceMinor: -5 }] }, EVERYBODY_FALLBACK_PLANS),
    ).toBe(EVERYBODY_FALLBACK_PLANS);
  });

  it('fallback plans match live pricing, including Free', () => {
    expect(EVERYBODY_FALLBACK_PLANS.map((p) => [p.key, p.priceMinor])).toEqual([
      ['free', 0],
      ['pro', 200000],
      ['studio', 700000],
    ]);
  });

  it('JSON-LD offers carry the same prices, Free included', () => {
    const graph = buildEverybodyJsonLd()['@graph'];
    const app = graph.find((node) => node['@type'] === 'SoftwareApplication');
    expect(app.offers.map((o) => [o.name, o.price])).toEqual([
      ['Free', '0'],
      ['Pro', '2000'],
      ['Studio', '7000'],
    ]);
  });
});
