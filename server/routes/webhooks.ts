import { Router } from 'express';
import { findRenderJobByMovieId, getReelBasic, updateReelRecord, upsertRenderJob } from '../lib/store';
import { finalizeReelSuccess, recordRenderFailure } from '../lib/pipeline';
import { validateExternalMediaUrl } from '../lib/auth';
import { mirrorDeapiVideoToStorage } from '../lib/deapi';

export const webhooksRouter = Router();

/**
 * POST /api/webhooks/deapi
 * Receives real-time completion/error callbacks from deAPI.ai when a video job finishes.
 * Security: confirms incoming request_id exists in our `render_jobs` table before updating anything.
 */
webhooksRouter.post('/deapi', async (req, res) => {
  const raw = req.body as Record<string, unknown>;
  const data = (raw?.data && typeof raw.data === 'object' ? raw.data : raw) as Record<string, unknown>;

  const requestId =
    (typeof data?.job_request_id === 'string' && data.job_request_id) ||
    (typeof data?.request_id === 'string' && data.request_id) ||
    (typeof raw?.request_id === 'string' && raw.request_id) ||
    '';

  if (!requestId) {
    res.status(400).json({ error: 'Missing request_id' });
    return;
  }

  const job = await findRenderJobByMovieId(requestId);
  if (!job) {
    res.status(404).json({ error: 'Unknown deAPI render job' });
    return;
  }
  if (job.status === 'done' || job.status === 'failed') {
    res.json({ ok: true, status: job.status });
    return;
  }

  const status = String(data?.status || raw?.status || '').toLowerCase();
  const resultUrl =
    (typeof data?.result_url === 'string' && data.result_url) ||
    (typeof raw?.result_url === 'string' && raw.result_url) ||
    '';

  if (status === 'done' && resultUrl && validateExternalMediaUrl(resultUrl)) {
    const permanentUrl = await mirrorDeapiVideoToStorage(resultUrl, job.reel_id);
    const existingReel = await getReelBasic(job.reel_id);
    if (existingReel) {
      const updatedMovie = {
        ...existingReel.movie_definition,
        scenes: (existingReel.movie_definition?.scenes || []).map((sc, idx) =>
          idx === 0
            ? {
                ...sc,
                comment: 'deAPI AI video',
                elements: [
                  { type: 'video' as const, src: permanentUrl, resize: 'cover' as const },
                  ...(sc.elements || []).filter((e) => e.type !== 'image' && e.type !== 'video'),
                ],
              }
            : sc
        ),
      };
      await updateReelRecord(job.reel_id, { movie_definition: updatedMovie }, true);
    }

    await finalizeReelSuccess({
      reelId: job.reel_id,
      jobId: job.json2video_movie_id,
      renderUrl: permanentUrl,
      creditCost: Math.max(1, existingReel?.duration_sec || 15),
      note: 'AI video completed via deAPI webhook and saved to CDN.',
    });
    res.json({ ok: true, status: 'done' });
    return;
  }

  if (status === 'error' || status === 'failed') {
    const errorMsg =
      (typeof data?.error_reason === 'string' && data.error_reason) ||
      (typeof data?.error === 'string' && data.error) ||
      (typeof raw?.message === 'string' && raw.message) ||
      'deAPI render reported failure.';
    await recordRenderFailure({
      reelId: job.reel_id,
      job: { ...job, attempts: job.attempts + 1 },
      errorMessage: errorMsg,
    });
    res.json({ ok: true, status: 'failed' });
    return;
  }

  res.json({ ok: true, status: status || 'processing' });
});

/**
 * POST /api/webhooks/json2video
 * Public webhook called directly by JSON2Video servers when a movie render finishes or fails.
 * Security: verifies incoming movie ID exists in our `render_jobs` table before mutating anything.
 */
webhooksRouter.post('/json2video', async (req, res) => {
  const payload = req.body as {
    success?: boolean;
    project?: string;
    id?: string;
    status?: string;
    url?: string;
    duration?: number;
    message?: string;
    'client-data'?: Record<string, unknown>;
  };

  const incomingMovieId =
    (typeof payload?.project === 'string' && payload.project) ||
    (typeof payload?.id === 'string' && payload.id) ||
    '';

  if (!incomingMovieId) {
    res.status(400).json({ error: 'Missing project or movie id' });
    return;
  }

  // Never blindly trust an unsolicited POST: confirm a matching render_jobs row exists
  const job = await findRenderJobByMovieId(incomingMovieId);
  if (!job) {
    res.status(404).json({ error: 'Unknown render job' });
    return;
  }

  const isSuccess =
    payload.success === true ||
    payload.status === 'done' ||
    payload.status === 'completed';

  if (isSuccess && typeof payload.url === 'string' && validateExternalMediaUrl(payload.url)) {
    const creditCost = Math.max(1, Math.round(Number(payload.duration) || job.credit_cost || 15));
    await finalizeReelSuccess({
      reelId: job.reel_id,
      jobId: job.json2video_movie_id,
      renderUrl: payload.url,
      creditCost,
    });
    res.json({ ok: true, status: 'done' });
    return;
  }

  // Failure path: track attempts & surface JSON2Video's exact error message
  const errorMsg =
    typeof payload?.message === 'string' && payload.message.trim()
      ? payload.message.trim()
      : 'JSON2Video render reported failure.';

  const nextAttempts = job.attempts + 1;
  if (nextAttempts < 3) {
    await upsertRenderJob({
      ...job,
      attempts: nextAttempts,
      error_message: errorMsg,
      updated_at: new Date().toISOString(),
    });
    res.json({ ok: true, status: 'retrying', attempts: nextAttempts });
    return;
  }

  await recordRenderFailure({
    reelId: job.reel_id,
    job: { ...job, attempts: nextAttempts },
    errorMessage: errorMsg,
  });

  res.json({ ok: true, status: 'failed' });
});
