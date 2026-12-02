import { api } from '@/lib/api';
import { ApiError } from '@/lib/http-errors';

const fetchMock = vi.fn<typeof fetch>();

beforeEach(() => {
  vi.stubEnv('VITE_API_URL', 'http://localhost:8081');
  vi.stubGlobal('fetch', fetchMock);
});

afterEach(() => {
  fetchMock.mockReset();
});

describe('api', () => {
  it('sends the session token and returns the JSON body', async () => {
    fetchMock.mockResolvedValue(Response.json({ status: 'ok' }));

    await expect(api('/data')).resolves.toEqual({ status: 'ok' });

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('http://localhost:8081/api/v1/data');
    expect(new Headers(init?.headers).get('Authorization')).toMatch(/^Bearer token-/);
  });

  it("throws ApiError with the server's message", async () => {
    fetchMock.mockResolvedValue(Response.json({ error: 'goal not found' }, { status: 404 }));

    const error = await api('/goals/1').catch((e: unknown) => e);

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 404, message: 'goal not found' });
  });

  it("falls back to the status text when the error body isn't JSON", async () => {
    fetchMock.mockResolvedValue(
      new Response('upstream down', { status: 502, statusText: 'Bad Gateway' })
    );

    await expect(api('/data')).rejects.toMatchObject({ status: 502, message: 'Bad Gateway' });
  });

  it('keeps headers passed as a Headers object', async () => {
    fetchMock.mockResolvedValue(Response.json({}));

    await api('/data', { headers: new Headers({ 'If-Match': 'v2' }) });

    const headers = new Headers(fetchMock.mock.calls[0][1]?.headers);
    expect(headers.get('If-Match')).toBe('v2');
    expect(headers.get('Content-Type')).toBe('application/json');
  });

  it('returns undefined for 204 No Content', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }));

    await expect(api('/data', { method: 'DELETE' })).resolves.toBeUndefined();
  });
});
