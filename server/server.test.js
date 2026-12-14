import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from './server.js';

let server;
let base;
let dist;

beforeAll(async () => {
  // мінімальна «збірка» у тимчасовій теці
  dist = fs.mkdtempSync(path.join(os.tmpdir(), 'pixel-dist-'));
  fs.mkdirSync(path.join(dist, 'assets'));
  fs.writeFileSync(path.join(dist, 'index.html'), '<!doctype html><title>Піксельна школа</title>');
  fs.writeFileSync(path.join(dist, 'assets', 'index-abc123.js'), 'console.log(1)');
  server = createApp(dist).listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  base = `http://127.0.0.1:${server.address().port}`;
});

afterAll(() => {
  server?.close();
  fs.rmSync(dist, { recursive: true, force: true });
});

describe('server', () => {
  it('віддає index.html на корені та з параметрами гри', async () => {
    for (const url of ['/', '/?game=longDivision&mode=withRemainder&problem=17:5']) {
      const res = await fetch(base + url);
      expect(res.status).toBe(200);
      expect(await res.text()).toContain('Піксельна школа');
      expect(res.headers.get('cache-control')).toBe('no-cache');
    }
  });

  it('SPA-фолбек: пряма адреса без файлу не дає 404', async () => {
    const res = await fetch(`${base}/games/long-division/step/3`);
    expect(res.status).toBe(200);
    expect(await res.text()).toContain('Піксельна школа');
  });

  it('файли збірки кешуються і доступні з вкладених адрес', async () => {
    for (const url of ['/assets/index-abc123.js', '/games/x/assets/index-abc123.js']) {
      const res = await fetch(base + url);
      expect(res.status).toBe(200);
      expect(res.headers.get('cache-control')).toContain('immutable');
    }
  });

  it('відсутній файл — 404, а не index.html', async () => {
    expect((await fetch(`${base}/assets/missing.js`)).status).toBe(404);
    expect((await fetch(`${base}/nope.png`)).status).toBe(404);
    expect((await fetch(`${base}/assets/..%2Findex.html`)).status).not.toBe(500);
  });

  it('healthz для Render', async () => {
    const res = await fetch(`${base}/healthz`);
    expect(res.status).toBe(200);
    expect(await res.text()).toBe('ok');
  });
});
