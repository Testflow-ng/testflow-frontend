// Client-side relationship signals for organisation duplicate review.
// These use only the fields the current admin API exposes (name, slug, contact email).
// A signal is never proof of duplication: the admin API does not expose owner accounts,
// verified email domains, membership overlap or payment identity yet.

const PUBLIC_EMAIL_DOMAINS = new Set([
  'gmail.com',
  'googlemail.com',
  'yahoo.com',
  'yahoo.co.uk',
  'outlook.com',
  'hotmail.com',
  'live.com',
  'icloud.com',
  'proton.me',
  'protonmail.com',
  'aol.com',
  'ymail.com',
]);

const ORG_STOP_WORDS = new Set([
  'cbt', 'ict', 'exam', 'exams', 'test', 'tests', 'academy', 'school', 'schools',
  'college', 'tutorial', 'tutorials', 'centre', 'center', 'learning', 'institute',
  'educational', 'education', 'services', 'nigeria', 'ng', 'limited', 'ltd', 'plc',
  'the', 'and', 'of', 'for',
]);

export const normalizeOrgName = (name = '') =>
  String(name)
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\b(ltd|limited|plc|inc|the|and)\b/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

export const significantTokens = (name = '') =>
  normalizeOrgName(name)
    .split(' ')
    .filter((token) => token && !ORG_STOP_WORDS.has(token));

export const emailDomain = (email) => {
  if (!email || typeof email !== 'string' || !email.includes('@')) return null;
  const domain = email.split('@').pop().trim().toLowerCase();
  if (!domain || PUBLIC_EMAIL_DOMAINS.has(domain)) return null;
  return domain;
};

const normalizeSlug = (slug = '') => String(slug).toLowerCase().replace(/[^a-z0-9]/g, '');

const overlap = (a, b) => {
  const bSet = new Set(b);
  return [...new Set(a)].filter((token) => bSet.has(token));
};

const jaccard = (a, b) => {
  const union = new Set([...a, ...b]);
  if (!union.size) return 0;
  return overlap(a, b).length / union.size;
};

/**
 * Compare every organisation pair and return suspected relationships.
 * Output pairs are sorted by evidence strength, then name, and have stable IDs.
 */
export function findDuplicateSignals(orgs = []) {
  const list = Array.isArray(orgs) ? orgs : [];
  const pairs = [];

  for (let i = 0; i < list.length; i += 1) {
    for (let j = i + 1; j < list.length; j += 1) {
      const a = list[i];
      const b = list[j];
      const reasons = [];
      let strength = 0;

      const emailA = String(a.contactEmail ?? '').trim().toLowerCase();
      const emailB = String(b.contactEmail ?? '').trim().toLowerCase();
      const domainA = emailDomain(emailA);
      const domainB = emailDomain(emailB);

      if (emailA && emailB && emailA === emailB) {
        reasons.push('Same contact email');
        strength += 4;
      } else if (domainA && domainB && domainA === domainB) {
        reasons.push(`Same email domain (${domainA})`);
        strength += 2;
      }

      const nameA = normalizeOrgName(a.name);
      const nameB = normalizeOrgName(b.name);
      if (nameA && nameB && nameA === nameB) {
        reasons.push('Same normalised name');
        strength += 3;
      } else {
        const tokensA = significantTokens(a.name);
        const tokensB = significantTokens(b.name);
        const shared = overlap(tokensA, tokensB);
        const contained =
          shared.length >= 1 &&
          nameA.length >= 5 &&
          nameB.length >= 5 &&
          (nameA.includes(nameB) || nameB.includes(nameA));
        const similar = (jaccard(tokensA, tokensB) >= 0.75 && shared.length >= 2) || contained;
        if (similar) {
          reasons.push(`Similar name (${shared.slice(0, 3).join(', ')})`);
          strength += 1;
        }
      }

      const slugA = normalizeSlug(a.slug);
      const slugB = normalizeSlug(b.slug);
      if (slugA && slugB && slugA === slugB) {
        reasons.push('Same subdomain after normalisation');
        strength += 2;
      }

      if (reasons.length) {
        pairs.push({
          id: `${a.id ?? a._id ?? a.slug}::${b.id ?? b._id ?? b.slug}`,
          a,
          b,
          reasons,
          strength,
          confidence: strength >= 4 ? 'Strong signal' : 'Review needed',
        });
      }
    }
  }

  return pairs.sort((x, y) => y.strength - x.strength || String(x.a.name ?? '').localeCompare(String(y.a.name ?? '')));
}

/** Relationships involving one organisation. */
export function signalsForOrganization(orgs, organizationId) {
  return findDuplicateSignals(orgs).filter(
    (pair) => String(pair.a.id ?? pair.a._id) === String(organizationId) || String(pair.b.id ?? pair.b._id) === String(organizationId),
  );
}
