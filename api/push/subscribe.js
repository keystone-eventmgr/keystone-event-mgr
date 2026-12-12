/**
 * Vercel Serverless Function: POST/DELETE /api/push/subscribe
 * Stores multiple Web Push subscriptions per user in Supabase `push_subscriptions`.
 */
import crypto from 'node:crypto';
import { createClient } from '@supabase/supabase-js';

export default async function handler(req, res) {
  const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceKey) {
    return res.status(503).json({ error: 'Push subscription storage not configured' });
  }
  const supabase = createClient(supabaseUrl, serviceKey);

  if (req.method === 'POST') {
    const { userId, subscription, userAgent } = req.body || {};
    if (!userId || !subscription?.endpoint || !subscription?.keys?.p256dh || !subscription?.keys?.auth) {
      return res.status(400).json({ error: 'Invalid push subscription payload' });
    }

    const id = `ps_${crypto.createHash('sha256').update(subscription.endpoint).digest('hex').slice(0, 16)}`;
    const { error } = await supabase.from('push_subscriptions').upsert(
      {
        id,
        user_id: userId,
        endpoint: subscription.endpoint,
        p256dh: subscription.keys.p256dh,
        auth: subscription.keys.auth,
        user_agent: userAgent || req.headers['user-agent'] || null,
        last_seen_at: new Date().toISOString(),
      },
      { onConflict: 'endpoint' }
    );

    if (error) return res.status(500).json({ error: error.message });
    return res.status(200).json({ subscribed: true, id });
  }

  if (req.method === 'DELETE') {
    const endpoint = req.body?.endpoint || req.query?.endpoint;
    if (!endpoint) return res.status(400).json({ error: 'endpoint required' });
    await supabase.from('push_subscriptions').delete().eq('endpoint', endpoint);
    return res.status(200).json({ removed: true });
  }

  return res.status(405).json({ error: 'Method not allowed' });
}
