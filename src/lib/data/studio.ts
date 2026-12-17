import {
  ACTIVITY_FIXTURES,
  ANALYTICS_SERIES,
  BLOG_POSTS,
  CREDIT_USAGE_FIXTURE,
  INVOICES_FIXTURE,
  PRICING_PLANS,
  SCHEDULE_FIXTURES,
  TEMPLATES_FIXTURES,
  TESTIMONIALS,
  type ActivityItem,
  type BlogPost,
  type CreditUsage,
  type InvoiceItem,
  type PipelineStage,
  type PricingPlan,
  type ScheduleItem,
  type Template,
  type Testimonial,
} from '../mock-data';
import { apiFetch, ensureStudioSession } from './reels';

export async function getActivityFeed(): Promise<ActivityItem[]> {
  try {
    await ensureStudioSession();
    const data = await apiFetch<{ items: Array<Record<string, unknown>> }>('/api/activity');
    return data.items.map((a) => ({
      id: String(a.id),
      reel_id: String(a.reel_id),
      reel_title: String(a.reel_title || 'Reel Job'),
      stage: (a.stage as PipelineStage) || 'render',
      status: (a.status as ActivityItem['status']) || 'completed',
      message: String(a.message),
      timestamp: String(a.created_at || new Date().toISOString()),
      duration_ms: Number(a.duration_ms || 0),
    }));
  } catch {
    return ACTIVITY_FIXTURES;
  }
}

export async function getScheduleItems(): Promise<ScheduleItem[]> {
  try {
    await ensureStudioSession();
    const data = await apiFetch<{ items: ScheduleItem[] }>('/api/schedule');
    return data.items;
  } catch {
    return SCHEDULE_FIXTURES;
  }
}

export async function upsertScheduleItem(item: ScheduleItem): Promise<ScheduleItem[]> {
  await ensureStudioSession();
  const isExisting = /^sch_[0-9a-f]{2,}$/.test(item.id);
  if (isExisting) {
    try {
      await apiFetch(`/api/schedule/${encodeURIComponent(item.id)}`, {
        method: 'PATCH',
        body: JSON.stringify(item),
      });
      return getScheduleItems();
    } catch {
      // Fall through to create if item not on server yet
    }
  }
  await apiFetch('/api/schedule', {
    method: 'POST',
    body: JSON.stringify(item),
  });
  return getScheduleItems();
}

export async function deleteScheduleItem(id: string): Promise<ScheduleItem[]> {
  await ensureStudioSession();
  await apiFetch(`/api/schedule/${encodeURIComponent(id)}`, { method: 'DELETE' });
  return getScheduleItems();
}

export async function getTemplates(): Promise<Template[]> {
  try {
    await ensureStudioSession();
    const data = await apiFetch<{ items: Template[] }>('/api/templates');
    return data.items;
  } catch {
    return TEMPLATES_FIXTURES;
  }
}

export async function upsertTemplate(tpl: Template): Promise<Template[]> {
  await ensureStudioSession();
  try {
    await apiFetch(`/api/templates/${encodeURIComponent(tpl.id)}`, {
      method: 'PATCH',
      body: JSON.stringify(tpl),
    });
    return getTemplates();
  } catch {
    await apiFetch('/api/templates', {
      method: 'POST',
      body: JSON.stringify(tpl),
    });
    return getTemplates();
  }
}

export async function getCreditUsage(): Promise<CreditUsage> {
  try {
    await ensureStudioSession();
    const data = await apiFetch<{
      credits_spent: number;
      credits_remaining: number;
      account_cap: number;
      plan_name: string;
      reset_date: string;
      recent_ledger: Array<{
        id: string;
        action: string;
        credits_used: number;
        created_at: string;
        reel_id: string;
        reel_title?: string;
      }>;
    }>('/api/billing/usage');

    return {
      credits_spent: data.credits_spent,
      credits_remaining: data.credits_remaining,
      monthly_allowance: data.account_cap,
      reset_date: data.reset_date,
      plan_name: data.plan_name,
      recent_ledger: data.recent_ledger.map((l) => ({
        id: l.id,
        action: l.action,
        credits: l.credits_used,
        timestamp: l.created_at,
        reel_title: l.reel_title || l.reel_id,
      })),
    };
  } catch {
    return CREDIT_USAGE_FIXTURE;
  }
}

export async function consumeCredits(_amount: number, _reelTitle: string): Promise<CreditUsage> {
  return getCreditUsage();
}

export async function getInvoices(): Promise<InvoiceItem[]> {
  return INVOICES_FIXTURE;
}

export async function getPricingPlans(): Promise<PricingPlan[]> {
  return PRICING_PLANS;
}

export async function getTestimonials(): Promise<Testimonial[]> {
  return TESTIMONIALS;
}

export async function getAnalyticsSeries(range = '30d', platform = 'All') {
  try {
    await ensureStudioSession();
    const qs = new URLSearchParams({ range, platform });
    return await apiFetch<typeof ANALYTICS_SERIES>(`/api/analytics/summary?${qs.toString()}`);
  } catch {
    return ANALYTICS_SERIES;
  }
}

export async function getBlogPosts(): Promise<BlogPost[]> {
  return BLOG_POSTS;
}

export async function getBlogPostBySlug(slug: string): Promise<BlogPost | undefined> {
  return BLOG_POSTS.find((p) => p.slug === slug);
}
