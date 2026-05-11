import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

type RedditPost = {
  id: string;
  title: string;
  selftext: string;
  permalink: string;
  url: string;
  author: string;
  created_utc: number;
  is_video?: boolean;
  over_18?: boolean;
  stickied?: boolean;
  link_flair_text?: string | null;
};

function parseLocation(title: string): {
  city: string | null;
  state: string | null;
  location_text: string | null;
} {
  // [City, ST] or [City, State]
  const bracket = title.match(/\[([^,\]]+),\s*([A-Z]{2}|[A-Za-z\s]+)\]/);
  if (bracket) {
    return {
      city: bracket[1].trim(),
      state: bracket[2].trim(),
      location_text: `${bracket[1].trim()}, ${bracket[2].trim()}`,
    };
  }
  // "in/over/near City, ST"
  const inline = title.match(/(?:in|over|near|above)\s+([A-Z][a-zA-Z]+(?:\s[A-Z][a-zA-Z]+){0,2}),?\s*([A-Z]{2})\b/);
  if (inline) {
    return {
      city: inline[1].trim(),
      state: inline[2].trim(),
      location_text: `${inline[1].trim()}, ${inline[2].trim()}`,
    };
  }
  return { city: null, state: null, location_text: null };
}

function detectShape(text: string): string | null {
  const shapes = [
    'tic tac', 'tic-tac', 'triangle', 'triangular', 'orb', 'disc', 'disk',
    'cigar', 'sphere', 'rectangle', 'cylinder', 'cone', 'diamond',
    'cross', 'fireball', 'oval', 'saucer', 'chevron', 'boomerang',
  ];
  const lower = text.toLowerCase();
  for (const shape of shapes) {
    if (lower.includes(shape)) return shape.replace('-', ' ');
  }
  return null;
}

function detectDuration(text: string): string | null {
  const m = text.match(/(\d+)\s*(seconds?|minutes?|hours?|sec|min|hr)/i);
  if (m) return `${m[1]} ${m[2].toLowerCase()}`;
  return null;
}

function extractMediaUrls(post: RedditPost): string[] {
  const urls: string[] = [];
  if (!post.url) return urls;
  if (/\.(jpg|jpeg|png|gif|webp)$/i.test(post.url)) urls.push(post.url);
  else if (post.url.includes('i.redd.it') || post.url.includes('imgur.com')) urls.push(post.url);
  else if (post.is_video && post.url.includes('v.redd.it')) urls.push(post.url);
  return urls;
}

function isRelevantPost(post: RedditPost): boolean {
  if (post.stickied) return false;
  if (post.over_18) return false;
  const skipFlairs = ['Discussion', 'News', 'Question', 'Meta', 'Podcast', 'Article'];
  if (post.link_flair_text && skipFlairs.includes(post.link_flair_text)) return false;
  const skipStarts = ['meta:', 'discussion:', 'news:', 'question:', 'help:'];
  const lower = post.title.toLowerCase().trim();
  if (skipStarts.some((s) => lower.startsWith(s))) return false;
  return true;
}

async function runIngest() {
  const supabase = supabaseAdmin();
  const res = await fetch('https://www.reddit.com/r/ufos/new.json?limit=100', {
    headers: { 'User-Agent': 'bluebook/0.1 (anomaly aggregator; +https://github.com/jeremedotxyz)' },
    cache: 'no-store',
  });

  if (!res.ok) {
    return { ok: false, error: `reddit fetch failed: ${res.status}` };
  }

  const data = await res.json();
  const posts: RedditPost[] = (data?.data?.children || []).map((c: { data: RedditPost }) => c.data);

  let inserted = 0;
  let skipped = 0;
  let filtered = 0;

  for (const post of posts) {
    if (!isRelevantPost(post)) {
      filtered++;
      continue;
    }

    const { data: existing } = await supabase
      .from('sightings')
      .select('id')
      .eq('source', 'reddit_ufos')
      .eq('source_id', post.id)
      .maybeSingle();

    if (existing) {
      skipped++;
      continue;
    }

    const fullText = `${post.title} ${post.selftext || ''}`;
    const { city, state, location_text } = parseLocation(post.title);
    const shape = detectShape(fullText);
    const duration = detectDuration(fullText);
    const media_urls = extractMediaUrls(post);
    const reportedAt = new Date(post.created_utc * 1000).toISOString();
    const year = new Date(post.created_utc * 1000).getFullYear();
    const case_number = `BB-${year}-${post.id.toUpperCase()}`;

    // Simple credibility heuristics
    let credibility_score = 0;
    if (media_urls.length > 0) credibility_score += 20;
    if (location_text) credibility_score += 15;
    if (duration) credibility_score += 10;
    if (shape) credibility_score += 5;
    if ((post.selftext || '').length > 300) credibility_score += 10;

    const { error } = await supabase.from('sightings').insert({
      case_number,
      reported_at: reportedAt,
      occurred_at: reportedAt,
      location_text,
      city,
      state,
      shape,
      duration,
      description: post.selftext || post.title,
      source: 'reddit_ufos',
      source_url: `https://reddit.com${post.permalink}`,
      source_id: post.id,
      media_urls: media_urls.length ? media_urls : null,
      credibility_score,
    });

    if (!error) inserted++;
    else skipped++;
  }

  return { ok: true, inserted, skipped, filtered, total: posts.length };
}

function isAuthorized(req: NextRequest): boolean {
  // Vercel cron sends: Authorization: Bearer ${CRON_SECRET}
  const auth = req.headers.get('authorization');
  if (auth === `Bearer ${process.env.CRON_SECRET}`) return true;
  // Manual trigger: x-ingest-secret header
  const secret = req.headers.get('x-ingest-secret');
  if (secret && secret === process.env.INGEST_SECRET) return true;
  // Query param fallback for manual browser testing
  const url = new URL(req.url);
  const querySecret = url.searchParams.get('secret');
  if (querySecret && querySecret === process.env.INGEST_SECRET) return true;
  return false;
}

export async function GET(req: NextRequest) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }
  const result = await runIngest();
  return NextResponse.json(result);
}

export async function POST(req: NextRequest) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }
  const result = await runIngest();
  return NextResponse.json(result);
}
