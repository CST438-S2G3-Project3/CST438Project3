jest.mock('@/lib/supabase', () => ({
  supabase: {
    auth: {
      getSession: jest.fn(),
    },
  },
}));

import { supabase } from '@/lib/supabase';
import { authenticatedFetch, apiFetch } from '@/lib/api';

const mockedGetSession = supabase.auth.getSession as jest.Mock;

describe('api client', () => {
  const fetchMock = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();

    global.fetch = fetchMock;

    fetchMock.mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({}),
    });
  });

  it('adds the current Supabase access token to authenticated requests', async () => {
    mockedGetSession.mockResolvedValue({
      data: {
        session: {
          access_token: 'access-token',
        },
      },
      error: null,
    });

    await authenticatedFetch('/api/v1/trips', {
      method: 'POST',
      body: JSON.stringify({
        name: 'Vacation',
      }),
    });

    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining('/api/v1/trips'),
      expect.objectContaining({
        method: 'POST',
        headers: expect.any(Headers),
      }),
    );

    const requestHeaders = fetchMock.mock.calls[0][1].headers as Headers;

    expect(requestHeaders.get('Authorization')).toBe(
      'Bearer access-token',
    );

    expect(requestHeaders.get('Content-Type')).toBe(
      'application/json',
    );
  });

  it('rejects authenticated requests when there is no session', async () => {
    mockedGetSession.mockResolvedValue({
      data: {
        session: null,
      },
      error: null,
    });

    await expect(
      authenticatedFetch('/api/v1/trips'),
    ).rejects.toThrow('You must be signed in.');

    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('surfaces Supabase session lookup errors', async () => {
    mockedGetSession.mockResolvedValue({
      data: {
        session: null,
      },
      error: {
        message: 'storage unavailable',
      },
    });

    await expect(
      authenticatedFetch('/api/v1/trips'),
    ).rejects.toThrow(
      'Unable to retrieve login session: storage unavailable',
    );

    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('does not add an Authorization header to public requests', async () => {
    await apiFetch('/api/v1/trips');

    expect(fetchMock).toHaveBeenCalled();

    const requestHeaders = fetchMock.mock.calls[0][1].headers as Headers;

    expect(requestHeaders.get('Authorization')).toBeNull();
  });

  it('sets JSON content type when a public request has a body', async () => {
    await apiFetch('/api/v1/trips', {
      method: 'POST',
      body: JSON.stringify({
        name: 'Vacation',
      }),
    });

    const requestHeaders = fetchMock.mock.calls[0][1].headers as Headers;

    expect(requestHeaders.get('Content-Type')).toBe(
      'application/json',
    );
  });
});