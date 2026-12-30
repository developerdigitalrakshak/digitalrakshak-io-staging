import { relay } from '@/lib/frontApi';

export const dynamic = 'force-dynamic';

export function GET(request) {
  const query = new URLSearchParams();
  for (const name of ['platform', 'type']) {
    const value = request.nextUrl.searchParams.get(name);
    if (value) query.set(name, value);
  }
  return relay(`/api/v1/front/inquiry-options${query.size ? `?${query}` : ''}`);
}
