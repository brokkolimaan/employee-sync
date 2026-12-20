import { Agent, fetch as undiciFetch } from 'undici';

type FetchOptions = Parameters<typeof undiciFetch>[1];

export class PlatformClient {
  private csrf: string = '';
  private sessionCookie: string = '';
  private baseUrl: string;
  private insecure: boolean;
  private dispatcher: Agent | undefined;
  private username: string = '';
  private password: string = '';

  constructor(baseUrl: string, options: { insecure?: boolean } = {}) {
    this.baseUrl = baseUrl.replace(/\/$/, '');
    this.insecure = options.insecure ?? false;
    if (this.insecure) {
      this.dispatcher = new Agent({ connect: { rejectUnauthorized: false } });
    }
  }

  private async fetchWithAgent(url: string, options: FetchOptions = {}): Promise<Response> {
    return undiciFetch(url, {
      ...options,
      dispatcher: this.dispatcher,
      signal: AbortSignal.timeout(30000),
    }) as unknown as Response;
  }

  async init(): Promise<void> {
    const res = await this.fetchWithAgent(`${this.baseUrl}/v2/csrf`);
    if (!res.ok) throw new Error(`CSRF failed: ${res.status}`);
    const data = await res.json();
    this.csrf = data.token;
    const setCookie = res.headers.get('set-cookie');
    if (setCookie) this.sessionCookie = setCookie.split(';')[0];
  }

  async login(username: string, password: string): Promise<void> {
    this.username = username;
    this.password = password;
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'X-Csrf-Token': this.csrf,
      'Enable-Session': '1',
    };
    if (this.sessionCookie) headers['Cookie'] = this.sessionCookie;

    const res = await this.fetchWithAgent(`${this.baseUrl}/v2/auth`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ username, password }),
    });
    if (!res.ok) throw new Error(`Login failed: ${res.status}`);
    const setCookie = res.headers.get('set-cookie');
    if (setCookie) this.sessionCookie = setCookie.split(';')[0];
  }

  private async reauth(): Promise<void> {
    await this.init();
    await this.login(this.username, this.password);
  }

  private async requestWithRetry(url: string, options: FetchOptions, retries = 2): Promise<Response> {
    let attempt = 0;
    while (attempt <= retries) {
      try {
        const res = await this.fetchWithAgent(url, options);
        if (res.status === 401 || res.status === 403) {
          await this.reauth();
          attempt++;
          continue;
        }
        return res;
      } catch (error) {
        if (attempt === retries) throw error;
        await new Promise((r) => setTimeout(r, 1000 * 2 ** attempt));
        attempt++;
      }
    }
    throw new Error(`Request failed after ${retries} retries: ${url}`);
  }

  async listEmployees(): Promise<any[]> {
    const res = await this.requestWithRetry(`${this.baseUrl}/v2/targets`, {
      headers: {
        'X-Csrf-Token': this.csrf,
        'Enable-Session': '1',
        'Cookie': this.sessionCookie,
      },
    });
    if (!res.ok) throw new Error(`List failed: ${res.status}`);
    return res.json();
  }

  async listLanguages(): Promise<Array<{ id: number; name: string }>> {
    const res = await this.requestWithRetry(`${this.baseUrl}/v2/languages`, {
      headers: {
        'X-Csrf-Token': this.csrf,
        'Enable-Session': '1',
        'Cookie': this.sessionCookie,
      },
    });
    if (!res.ok) throw new Error(`Languages failed: ${res.status}`);
    return res.json();
  }

  async updateEmployee(internalId: number, patch: Record<string, any>): Promise<any> {
    const res = await this.requestWithRetry(`${this.baseUrl}/v2/targets/${internalId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'X-Csrf-Token': this.csrf,
        'Enable-Session': '1',
        'Cookie': this.sessionCookie,
      },
      body: JSON.stringify({ id: internalId, ...patch }),
    });
    if (!res.ok) throw new Error(`Update failed: ${res.status}`);
    return res.json();
  }
}