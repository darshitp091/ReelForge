import { Router } from 'express';
import {
  DEFAULT_DEMO_USER_ID,
} from '../lib/store';
import {
  issueDemoSessionCookie,
  PLAN_MONTHLY_CAPS,
  resolveUserSession,
  SESSION_COOKIE_NAME,
  verifySameOriginMutation,
} from '../lib/auth';
import type { UserPlan, UserSession } from '../types';

export const authRouter = Router();

authRouter.get('/me', async (req, res) => {
  const session = await resolveUserSession(req);
  if (!session) {
    res.json({ authenticated: false, user: null });
    return;
  }
  res.json({ authenticated: true, user: session });
});

authRouter.post('/session', (req, res) => {
  if (!verifySameOriginMutation(req)) {
    res.status(403).json({ error: 'Origin mismatch' });
    return;
  }
  const body = req.body as { email?: string; name?: string; plan?: UserPlan };
  const email = typeof body?.email === 'string' && body.email.includes('@')
    ? body.email.trim()
    : 'maya@northlight.studio';
  const name = typeof body?.name === 'string' && body.name.trim()
    ? body.name.trim().slice(0, 64)
    : 'Maya Chen';
  const plan: UserPlan =
    body?.plan === 'free' || body?.plan === 'pro' ? body.plan : 'creator';

  const user: UserSession = {
    id: DEFAULT_DEMO_USER_ID,
    email,
    name,
    plan,
    monthly_cap_reels: PLAN_MONTHLY_CAPS[plan],
  };

  issueDemoSessionCookie(res, user);
  res.json({ authenticated: true, user });
});

authRouter.post('/logout', (req, res) => {
  if (!verifySameOriginMutation(req)) {
    res.status(403).json({ error: 'Origin mismatch' });
    return;
  }
  res.clearCookie(SESSION_COOKIE_NAME, {
    httpOnly: true,
    secure: true,
    sameSite: 'none',
    partitioned: true,
    path: '/',
  });
  res.json({ ok: true });
});
