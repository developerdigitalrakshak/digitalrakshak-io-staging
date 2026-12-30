import 'server-only';

/**
 * Calls to the DigitalRakshak front API. Server only: the token must never be part of the browser code.
 * The older NEXT_PUBLIC_ names are still read so existing deployments keep working,
 * but new deployments should use DIGITALRAKSHAK_API_TOKEN and DIGITALRAKSHAK_API_BASE_URL.
 */
const baseUrl = () =>
  (process.env.DIGITALRAKSHAK_API_BASE_URL || process.env.NEXT_PUBLIC_API_BASE_URL || '').replace(/\/+$/, '');

const apiToken = () =>
  process.env.DIGITALRAKSHAK_API_TOKEN ||
  process.env.NEXT_PUBLIC_X_API_TOKEN ||
  process.env.NEXT_PUBLIC_API_TOKEN ||
  process.env.NEXT_PUBLIC_FRONT_API_TOKEN ||
  '';

export const UNAVAILABLE = 'The service is not available right now. Please try again later.';

export function refuse(message, status) {
  return Response.json({ status: false, message, data: null }, { status });
}

/** Sends the request on with the token and returns the answer. Internal errors are not shown to the visitor. */
export async function relay(endpoint, init = {}) {
  const headers = new Headers(init.headers);
  headers.set('Accept', 'application/json');
  if (process.env.NEXT_PUBLIC_APP_ID) headers.set('X-App-ID', process.env.NEXT_PUBLIC_APP_ID);
  if (process.env.NEXT_PUBLIC_CLIENT_ID) headers.set('X-Client-ID', process.env.NEXT_PUBLIC_CLIENT_ID);
  const token = apiToken();
  if (token) headers.set('X-API-TOKEN', token);
  else console.warn('DIGITALRAKSHAK_API_TOKEN is not configured, so the front API will refuse requests.');

  try {
    const response = await fetch(`${baseUrl()}${endpoint}`, {
      ...init,
      headers,
      cache: 'no-store',
      signal: AbortSignal.timeout(15_000),
    });
    // 401, 403 and 5xx describe this server's own setup, not something the visitor did.
    if (response.status === 401 || response.status === 403 || response.status >= 500) {
      console.error('The front API refused a request with status', response.status);
      return refuse(UNAVAILABLE, 502);
    }
    return Response.json(await response.json(), { status: response.status });
  } catch (error) {
    console.error('The front API could not be reached:', error instanceof Error ? error.name : 'unknown error');
    return refuse(UNAVAILABLE, 502);
  }
}
