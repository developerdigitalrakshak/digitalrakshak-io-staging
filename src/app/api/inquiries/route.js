import { refuse, relay } from '@/lib/frontApi';

export const dynamic = 'force-dynamic';

const MAX_BYTES = 20_000;
const WINDOW_MS = 60_000;
const MAX_PER_WINDOW = 6;
const recentRequests = new Map();

/** The API sees one address for all visitors of this site, so each visitor is limited here. */
function isLimited(address) {
  const now = Date.now();
  const recent = (recentRequests.get(address) ?? []).filter((time) => now - time < WINDOW_MS);
  recent.push(now);
  recentRequests.set(address, recent);
  if (recentRequests.size > 5000) {
    for (const [key, times] of recentRequests) {
      if (now - times[times.length - 1] > WINDOW_MS) recentRequests.delete(key);
    }
  }
  return recent.length > MAX_PER_WINDOW;
}

export async function POST(request) {
  const origin = request.headers.get('origin');
  if (origin && (!URL.canParse(origin) || new URL(origin).host !== request.headers.get('host'))) {
    return refuse('This request came from another site.', 403);
  }
  if (isLimited(request.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'local')) {
    return refuse('Too many attempts. Please wait a minute and try again.', 429);
  }

  const raw = await request.text();
  if (Buffer.byteLength(raw) > MAX_BYTES) return refuse('The message is too long.', 413);
  let body;
  try {
    body = JSON.parse(raw);
  } catch {
    body = null;
  }
  if (!body || typeof body !== 'object' || Array.isArray(body)) return refuse('The form could not be read.', 400);

  return relay('/api/v1/front/inquiries', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}
