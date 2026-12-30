import BaseApiService from '../base/BaseApiService';

export class TokenApiService extends BaseApiService {
  /**
   * Generate Access Token (OAuth 2.0 Client Credentials)
   * POST /v1/oauth/token
   * @param {Object} options authorization: the header typed by the visitor, grantType
   */
  async generateToken(options = {}) {
    // Using URLSearchParams for application/x-www-form-urlencoded payload
    const payload = new URLSearchParams();
    payload.append('grant_type', options.grantType || 'client_credentials');

    const headers = {
      'Content-Type': 'application/x-www-form-urlencoded',
    };

    if (options.authorization) {
      headers.Authorization = options.authorization;
    }

    const response = await this.post('/v1/oauth/token', payload.toString(), {
      headers,
    });

    if (response && response.access_token && typeof window !== 'undefined') {
      localStorage.setItem('token', response.access_token);
      localStorage.setItem('access_token', response.access_token);
    }

    return response;
  }
}

const tokenApiService = new TokenApiService();
export default tokenApiService;
