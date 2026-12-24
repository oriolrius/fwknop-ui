import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { api, InsufficientScopeError } from './api';

const jsonResponse = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

let assign: ReturnType<typeof vi.fn>;

describe('api client', () => {
  beforeEach(() => {
    assign = vi.fn();
    vi.stubGlobal('location', { pathname: '/', search: '', assign });
  });
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('sends the session cookie (credentials: include) on requests', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ version: '1', bin: 'fwknop', stanzas: [] }));
    vi.stubGlobal('fetch', fetchMock);
    await api.meta();
    expect(fetchMock).toHaveBeenCalledWith('/api/meta', expect.objectContaining({ credentials: 'include' }));
  });

  it('redirects to /auth/login on 401', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('', { status: 401 })));
    await expect(api.presets()).rejects.toThrow();
    expect(assign).toHaveBeenCalledWith(expect.stringContaining('/auth/login'));
  });

  it('throws InsufficientScopeError on 403', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse({ required: ['fwknop:knock'] }, 403)));
    await expect(api.knock({})).rejects.toBeInstanceOf(InsufficientScopeError);
  });

  it('me() resolves without redirecting (it is the probe)', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse({ disabled: true })));
    expect(await api.me()).toEqual({ disabled: true });
    expect(assign).not.toHaveBeenCalled();
  });
});

describe('browser IP detection', () => {
  afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers(); });
  it('uses the owned resolver directly without cookies or a referrer', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response('203.0.113.42\n'));
    vi.stubGlobal('fetch', fetchMock);
    expect(await api.browserIp()).toBe('203.0.113.42');
    expect(fetchMock).toHaveBeenCalledWith('https://ip.joor.net/', expect.objectContaining({credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store'}));
  });
  it.each(['999.1.1.1', '<html>error</html>', '', '1.2.3.04', '2001:db8::1'])('rejects invalid IPv4 %s', async body => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(body)));
    await expect(api.browserIp()).rejects.toThrow('Invalid IPv4');
  });
  it('rejects HTTP errors', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('Unavailable', {status:503})));
    await expect(api.browserIp()).rejects.toThrow();
  });
  it('aborts slow lookups', async () => {
    vi.useFakeTimers();
    vi.stubGlobal('fetch', vi.fn((_url, init) => new Promise((_resolve,reject) => init.signal.addEventListener('abort',()=>reject(new Error('aborted'))))));
    const result = expect(api.browserIp()).rejects.toThrow('aborted');
    await vi.advanceTimersByTimeAsync(8000);
    await result;
  });
});
