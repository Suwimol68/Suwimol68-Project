import { auth, viewer } from './firebase';
import { error as apiError } from './http';
declare const siteFiles: Record<string, { type: string; base64: string; requiresSignIn: boolean }>;

function decode(base64: string) {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

function videoResponse(request: Request, base64: string, headers: Headers) {
  const size = base64.length / 4 * 3 - (base64.endsWith('==') ? 2 : base64.endsWith('=') ? 1 : 0);
  headers.set('Accept-Ranges', 'bytes');
  headers.set('Content-Length', String(size));
  if (request.method === 'HEAD') return new Response(null, { headers });
  const match = /^bytes=(\d*)-(\d*)$/.exec(request.headers.get('Range') ?? '');
  if (!match || (!match[1] && !match[2])) return new Response(decode(base64), { headers });

  const start = match[1] ? Number(match[1]) : Math.max(0, size - Number(match[2]));
  const end = match[1] && match[2] ? Math.min(Number(match[2]), size - 1) : size - 1;
  if (start >= size || end < start) {
    headers.set('Content-Range', `bytes */${size}`);
    headers.set('Content-Length', '0');
    return new Response(null, { status: 416, headers });
  }
  headers.set('Content-Range', `bytes ${start}-${end}/${size}`);
  headers.set('Content-Length', String(end - start + 1));
  return new Response(decode(base64).subarray(start, end + 1), { status: 206, headers });
}

export default {
  async fetch(request: Request, env: {FIREBASE_API_KEY:string}) {
    const { pathname } = new URL(request.url);
    if(pathname.startsWith('/api/'))return auth(request,env.FIREBASE_API_KEY,pathname);
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      return new Response('Method not allowed', { status: 405 });
    }
    const assetPath = pathname === '/index.html' ? '/' : pathname;
    const file = Object.hasOwn(siteFiles, assetPath) ? siteFiles[assetPath] : undefined;
    if (!file) return new Response('Not found', { status: 404 });
    if (file.requiresSignIn) {
      try {
        if (!await viewer(request,env.FIREBASE_API_KEY)) return apiError(401, 'sign_in_required');
      } catch {
        return apiError(503, 'temporarily_unavailable');
      }
    }
    const headers = new Headers({
      'Content-Type': file.type,
      'Cache-Control': file.requiresSignIn ? 'private, no-store'
        : pathname.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache',
      'X-Content-Type-Options': 'nosniff',
    });
    if (file.type.startsWith('video/')) return videoResponse(request, file.base64, headers);
    return new Response(request.method === 'HEAD' ? null : decode(file.base64), { headers });
  },
};
