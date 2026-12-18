import 'dotenv/config';
import express from 'express';
import cookieParser from 'cookie-parser';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { authRouter } from './server/routes/auth';
import { reelsRouter } from './server/routes/reels';
import { studioRouter } from './server/routes/studio';
import { webhooksRouter } from './server/routes/webhooks';
import {
  getSupabaseServiceClient,
  isServiceRoleConfigured,
  isSupabaseConfigured,
} from './server/lib/supabase';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

function classifySupabaseKeyRole(key?: string): string {
  const k = key?.trim() || '';
  if (!k) return 'missing';
  if (k.startsWith('sb_secret_')) return 'sb_secret';
  if (k.startsWith('sb_publishable_')) return 'sb_publishable';
  const parts = k.split('.');
  if (parts.length === 3) {
    try {
      const payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8')) as {
        role?: string;
      };
      return payload.role || 'jwt_unknown_role';
    } catch {
      return 'malformed_jwt';
    }
  }
  return 'unknown_format';
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);

  app.use(express.json({ limit: '4mb' }));
  app.use(express.urlencoded({ extended: true }));
  app.use(cookieParser());

  // Mount API routes
  app.use('/api/auth', authRouter);
  app.use('/api/reels', reelsRouter);
  app.use('/api/webhooks', webhooksRouter);
  app.use('/api', studioRouter);

  app.get('/api/health', async (req, res) => {
    const dbProbe: Record<string, string> = {};
    let storageProbe = 'not_configured';
    const sb = getSupabaseServiceClient();
    if (sb) {
      for (const tbl of ['reels', 'render_jobs', 'activity', 'credit_usage', 'schedules', 'templates']) {
        const { error } = await sb.from(tbl).select('id').limit(1);
        dbProbe[tbl] = error ? `err:${error.code || ''}:${error.message}` : 'ok';
      }
      const { data: buckets, error: bErr } = await sb.storage.listBuckets();
      if (bErr) {
        storageProbe = `err:${bErr.message}`;
      } else {
        const found = buckets?.find((b) => b.name === 'reel-inputs');
        storageProbe = found ? `ok(public=${found.public})` : 'err:bucket_reel-inputs_missing';
      }
    }

    let externalProbes: Record<string, unknown> | undefined;
    if (req.query.deep === '1') {
      externalProbes = {};
      const groqKey = process.env.GROQ_API_KEY?.trim();
      if (groqKey) {
        try {
          const gRes = await fetch('https://api.groq.com/openai/v1/models', {
            headers: { Authorization: `Bearer ${groqKey}` },
          });
          if (gRes.ok) {
            const gJson = (await gRes.json()) as { data?: Array<{ id: string }> };
            const ids = new Set((gJson.data || []).map((m) => m.id));
            externalProbes.groq = {
              status: gRes.status,
              ok: true,
              available_models: Array.from(ids).sort(),
            };
          } else {
            externalProbes.groq = { status: gRes.status, ok: false };
          }
        } catch (err) {
          externalProbes.groq = { ok: false, error: err instanceof Error ? err.message : 'fetch_error' };
        }
      }

      const deapiKey = process.env.DEAPI_API_KEY?.trim();
      if (deapiKey) {
        try {
          const { fetchDeapiModels } = await import('./server/lib/deapi');
          const list = await fetchDeapiModels(deapiKey);
          const videoModels = list.filter((m) => m.inference_types?.includes('txt2video'));
          externalProbes.deapi = {
            status: 200,
            auth_ok: true,
            txt2video_models: videoModels.map((m) => m.slug),
            img2video_models: list
              .filter((m) => m.inference_types?.includes('img2video'))
              .map((m) => m.slug),
            primary_model_limits: videoModels[0]?.info?.limits,
          };
        } catch (err) {
          externalProbes.deapi = {
            auth_ok: false,
            error: err instanceof Error ? err.message : 'fetch_error',
          };
        }
      }

      const j2vKey = process.env.JSON2VIDEO_API_KEY?.trim();
      if (j2vKey) {
        try {
          const jRes = await fetch('https://api.json2video.com/v2/movies?project=nonexistent_probe', {
            headers: { 'x-api-key': j2vKey },
          });
          const jText = await jRes.text();
          let jJson: Record<string, unknown> = {};
          try { jJson = JSON.parse(jText) as Record<string, unknown>; } catch { /* noop */ }
          // 404 / "not found" means API key authenticated cleanly; 401/403 means bad key
          const authOk = jRes.status !== 401 && jRes.status !== 403;
          externalProbes.json2video = {
            status: jRes.status,
            auth_ok: authOk,
            message: typeof jJson.message === 'string' ? jJson.message : undefined,
            remaining_quota: jJson.remaining_quota,
          };
        } catch (err) {
          externalProbes.json2video = { auth_ok: false, error: err instanceof Error ? err.message : 'fetch_error' };
        }
      }
    }

    res.json({
      ok: true,
      service: 'reelforge',
      integrations: {
        supabase_url: Boolean(process.env.SUPABASE_URL?.trim()),
        supabase_anon_key: Boolean(process.env.SUPABASE_ANON_KEY?.trim()),
        supabase_anon_role: classifySupabaseKeyRole(process.env.SUPABASE_ANON_KEY),
        supabase_service_role_key: isServiceRoleConfigured(),
        supabase_service_role: classifySupabaseKeyRole(process.env.SUPABASE_SERVICE_ROLE_KEY),
        supabase_ready: isSupabaseConfigured(),
        supabase_storage_probe: storageProbe,
        supabase_db_probe: dbProbe,
        vite_supabase_url: Boolean(process.env.VITE_SUPABASE_URL?.trim()),
        vite_supabase_anon_key: Boolean(process.env.VITE_SUPABASE_ANON_KEY?.trim()),
        groq_api_key: Boolean(process.env.GROQ_API_KEY?.trim()),
        deapi_api_key: Boolean(process.env.DEAPI_API_KEY?.trim()),
        json2video_api_key: Boolean(process.env.JSON2VIDEO_API_KEY?.trim()),
        pixabay_api_key: Boolean(process.env.PIXABAY_API_KEY?.trim()),
        gemini_api_key: Boolean(process.env.GEMINI_API_KEY?.trim()),
        app_url: Boolean(process.env.APP_URL?.trim()),
      },
      ...(externalProbes ? { external_probes: externalProbes } : {}),
    });
  });

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API route not found' });
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req, res) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output missing. Run npm run build.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ReelForge server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
