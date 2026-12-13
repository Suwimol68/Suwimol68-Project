import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import worker from './worker.mjs';
const env={FIREBASE_API_KEY:process.env.FIREBASE_API_KEY?.trim()||''};
export default async function handler(incoming, outgoing) {
  const headers = new Headers(incoming.headers);
  for (const name of [...headers.keys()]) {
    if (name.startsWith('oai-authenticated-') || name === 'cf-connecting-ip') headers.delete(name);
  }
  if (process.env.VERCEL === '1' && headers.has('x-vercel-forwarded-for')) {
    headers.set('cf-connecting-ip', headers.get('x-vercel-forwarded-for'));
  }
  const url = new URL(incoming.url, `https://${headers.get('host')}`);
  const request = new Request(url, {
    method: incoming.method,
    headers,
    ...(['GET', 'HEAD'].includes(incoming.method) ? {} : { body: Readable.toWeb(incoming), duplex: 'half' }),
  });
  const response = await worker.fetch(request, env);
  outgoing.statusCode = response.status;
  response.headers.forEach((value, name) => {
    if (name !== 'set-cookie') outgoing.setHeader(name, value);
  });
  const cookies = response.headers.getSetCookie();
  if (cookies.length) outgoing.setHeader('Set-Cookie', cookies);
  if (response.body) await pipeline(Readable.fromWeb(response.body), outgoing);
  else outgoing.end();
}
