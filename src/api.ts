const API_BASE = 'https://api.torn.com';
const API_V2_BASE = 'https://api.torn.com/v2';

export interface ApiResponse<T> {
  data?: T;
  error?: string;
  /** Torn's own error code, when Torn answered with an error. */
  code?: number;
  /** True when Torn said the key is wrong, disabled or paused and it has been removed. */
  keyRejected?: boolean;
}

// Torn's API terms: a key Torn rejects or disables must be removed and not sent again (repeated requests
// with an invalid key can get the player's IP address banned). 1 empty, 2 incorrect, 13 disabled after
// the owner was inactive for over 7 days, 18 paused by the owner.
const DEAD_KEY_CODES = new Set([1, 2, 13, 18]);

// Keys Torn has already rejected this page load. The honors and medals checks run side by side and make
// several calls each, so once one call is rejected no other call may send the same key.
const rejectedKeys = new Set<string>();

export function getApiKey(): string {
  return GM_getValue<string>('torn_api_key', '');
}

export function setApiKey(key: string): void {
  GM_setValue('torn_api_key', key);
}

interface TornApiError {
  error: {
    code: number;
    error: string;
  };
}

export async function fetchFromApi<T>(endpoint: string, apiKey: string, selections?: string[]): Promise<ApiResponse<T>> {
  const isV2 = endpoint.startsWith('/v2/');
  const base = isV2 ? API_V2_BASE : API_BASE;
  let path = endpoint.startsWith('/v2') ? endpoint.replace('/v2', '') : endpoint;
  const hasQueryParams = path.includes('?');

  if (rejectedKeys.has(apiKey)) {
    return Promise.resolve({ error: 'API key was rejected', keyRejected: true });
  }

  return new Promise((resolve) => {
    let url = `${base}${path}`;

    if (selections && selections.length > 0 && !path.includes('selections=')) {
      url += `${hasQueryParams ? '&' : '?'}selections=${selections.join(',')}`;
    }

    GM_xmlhttpRequest({
      method: 'GET',
      url,
      // The key travels in a header, not in the web address, so it cannot end up in logs or history.
      headers: { Authorization: `ApiKey ${apiKey}` },
      onload: (response) => {
        try {
          const data = JSON.parse(response.responseText);

          if ('error' in data) {
            const apiError = data as TornApiError;
            const code = apiError.error.code;
            console.error('[Torn API] Error:', apiError.error.error);
            if (DEAD_KEY_CODES.has(code)) {
              rejectedKeys.add(apiKey);
              setApiKey('');
              resolve({ error: apiError.error.error, code, keyRejected: true });
              return;
            }
            resolve({ error: apiError.error.error, code });
            return;
          }

          resolve({ data: data as T });
        } catch (e) {
          resolve({ error: 'Failed to parse API response' });
        }
      },
      onerror: () => {
        resolve({ error: 'Network error' });
      },
    });
  });
}
