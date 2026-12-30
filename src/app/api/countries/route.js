import { relay } from '@/lib/frontApi';

export const dynamic = 'force-dynamic';

export function GET() {
  return relay('/api/v1/front/countries');
}
