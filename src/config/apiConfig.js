/**
 * Browser-side API settings. Everything here is public.
 * Keys, secrets and tokens belong in src/lib/frontApi.js, which runs on the server only.
 */
export const apiConfig = {
  get baseUrl() {
    return process.env.NEXT_PUBLIC_API_BASE_URL || '';
  },
  get timeout() {
    return parseInt(process.env.NEXT_PUBLIC_API_TIMEOUT || '', 10) || 30000;
  },
};

export default apiConfig;
