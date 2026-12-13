import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';
import { SequenzyProvider } from './providers';

describe('SequenzyProvider', () => {
  const originalFetch = globalThis.fetch;

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  it('posts transactional email payload to Sequenzy API', async () => {
    let capturedUrl = '';
    let capturedInit: RequestInit | undefined;

    globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
      capturedUrl = String(input);
      capturedInit = init;
      return new Response(JSON.stringify({ success: true, emailSendId: 'send_123' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }) as typeof fetch;

    const provider = new SequenzyProvider('seq_live_test');
    await provider.sendEmail({
      from: 'noreply@example.com',
      to: 'user@example.com',
      subject: 'Welcome',
      html: '<p>Hello</p>',
    });

    assert.equal(capturedUrl, 'https://api.sequenzy.com/api/v1/transactional/send');
    assert.equal(
      (capturedInit?.headers as Record<string, string> | undefined)?.Authorization,
      'Bearer seq_live_test'
    );
    assert.deepEqual(JSON.parse(String(capturedInit?.body)), {
      from: 'noreply@example.com',
      to: 'user@example.com',
      subject: 'Welcome',
      body: '<p>Hello</p>',
    });
  });

  it('throws descriptive error without leaking API key on failure', async () => {
    globalThis.fetch = (async () =>
      new Response(JSON.stringify({ success: false, error: 'Invalid API key' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' },
      })) as typeof fetch;

    const provider = new SequenzyProvider('seq_live_secret_value');
    await assert.rejects(
      () =>
        provider.sendEmail({
          from: 'noreply@example.com',
          to: 'user@example.com',
          subject: 'Welcome',
          html: '<p>Hello</p>',
        }),
      (err: Error) => {
        assert.match(err.message, /401/);
        assert.match(err.message, /Invalid API key/);
        assert.ok(!err.message.includes('seq_live_secret_value'));
        return true;
      }
    );
  });
});
