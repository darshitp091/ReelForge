import crypto from 'node:crypto';
import type { Request, Response } from 'express';
import { getSupabaseAnonClient } from './supabase';
import type { UserPlan, UserSession } from '../types';

const EPHEMERAL_SECRET = crypto.randomBytes(32).toString('hex');
function getSigningSecret(): string {
  return process.env.SESSION_SECRET || EPHEMERAL_SECRET;
}

export const TRIAL_COOKIE_NAME = 'rf_trial';
export const SESSION_COOKIE_NAME = 'rf_session';

export const PLAN_MONTHLY_CAPS: Record<UserPlan, number> = {
  free: 15,
  creator: 100,
  pro: 500,
};

export interface TrialTokenPayload {
  id: string;
  used: boolean;
  iat: number;
}

function signPayload(data: unknown): string {
  const encoded = Buffer.from(JSON.stringify(data)).toString('base64url');
  const sig = crypto
    .createHmac('sha256', getSigningSecret())
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

function verifyPayload<T>(token: string | undefined): T | null {
  if (!token || !token.includes('.')) return null;
  const [encoded, sig] = token.split('.');
  if (!encoded || !sig) return null;
  const expected = crypto
    .createHmac('sha256', getSigningSecret())
    .update(encoded)
    .digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    return JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as T;
  } catch {
    return null;
  }
}

export function setSignedCookie(res: Response, name: string, payload: unknown, maxAgeMs: number) {
  const token = signPayload(payload);
  res.cookie(name, token, {
    httpOnly: true,
    secure: true,
    sameSite: 'none',
    partitioned: true,
    maxAge: maxAgeMs,
    path: '/',
  });
}

export function readTrialCookie(req: Request): TrialTokenPayload | null {
  const raw = req.cookies?.[TRIAL_COOKIE_NAME];
  return verifyPayload<TrialTokenPayload>(raw);
}

export function issueDemoSessionCookie(res: Response, user: UserSession) {
  setSignedCookie(res, SESSION_COOKIE_NAME, user, 1000 * 60 * 60 * 24 * 7);
}

export async function resolveUserSession(req: Request): Promise<UserSession | null> {
  // 1. Check Bearer JWT (Supabase Auth or signed session token)
  const authHeader = req.headers.authorization;
  if (authHeader?.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim();
    const supabase = getSupabaseAnonClient(token);
    if (supabase) {
      const { data, error } = await supabase.auth.getUser(token);
      if (!error && data.user) {
        const plan = (data.user.user_metadata?.plan as UserPlan) || 'creator';
        return {
          id: data.user.id,
          email: data.user.email || 'creator@reelforge.app',
          name: (data.user.user_metadata?.full_name as string) || 'Creator',
          plan,
          monthly_cap_reels: PLAN_MONTHLY_CAPS[plan] ?? 100,
        };
      }
    }
    const localToken = verifyPayload<UserSession>(token);
    if (localToken) return localToken;
  }

  // 2. Check HttpOnly signed session cookie
  const cookieToken = req.cookies?.[SESSION_COOKIE_NAME];
  const session = verifyPayload<UserSession>(cookieToken);
  if (session) return session;

  return null;
}

export function verifySameOriginMutation(req: Request): boolean {
  // If called with Bearer token (non-cookie), CSRF via cookie does not apply
  if (req.headers.authorization?.startsWith('Bearer ')) return true;
  if (req.headers['x-requested-with'] === 'XMLHttpRequest') return true;
  const origin = req.headers.origin;
  const host = (req.headers['x-forwarded-host'] as string) || req.headers.host;
  if (!origin || !host) return true;
  try {
    const originHost = new URL(origin).host;
    return originHost === host;
  } catch {
    return false;
  }
}

export function validateExternalMediaUrl(rawUrl: string): boolean {
  if (rawUrl.startsWith('//')) return false;
  if (rawUrl.startsWith('/')) return true;
  try {
    const u = new URL(rawUrl);
    if (u.protocol !== 'https:' && u.protocol !== 'http:') return false;
    const h = u.hostname.toLowerCase();
    if (
      h === 'localhost' ||
      h === '127.0.0.1' ||
      h === '0.0.0.0' ||
      h === '::1' ||
      h === '169.254.169.254' ||
      h.startsWith('10.') ||
      h.startsWith('192.168.') ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(h)
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}
