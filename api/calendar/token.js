/**
 * Vercel Serverless Function: GET/POST /api/calendar/token
 * Manages private calendar feed tokens (get, regenerate, revoke) for a user.
 */
import crypto from 'node:crypto';
import { createClient } from '@supabase/supabase-js';

export default async function handler(req, res) {
  const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceKey) {
    return res.status(503).json({ error: 'Calendar token service not configured' });
  }
  const supabase = createClient(supabaseUrl, serviceKey);

  const userId = String(req.query?.userId || req.body?.userId || '').trim();
  if (!userId) {
    return res.status(400).json({ error: 'userId is required' });
  }

  if (req.method === 'GET') {
    const { data } = await supabase
      .from('calendar_feed_tokens')
      .select('id, user_id, token, created_at')
      .eq('user_id', userId)
      .is('revoked_at', null)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (data) return res.status(200).json(data);

    const token = crypto.randomBytes(24).toString('hex');
    const id = `cft_${crypto.randomUUID().slice(0, 8)}`;
    const { data: inserted, error } = await supabase
      .from('calendar_feed_tokens')
      .insert({ id, user_id: userId, token })
      .select()
      .single();
    if (error) return res.status(500).json({ error: error.message });
    return res.status(200).json(inserted);
  }

  if (req.method === 'POST') {
    const action = req.body?.action || 'regenerate';
    await supabase
      .from('calendar_feed_tokens')
      .update({ revoked_at: new Date().toISOString() })
      .eq('user_id', userId)
      .is('revoked_at', null);

    if (action === 'revoke') {
      return res.status(200).json({ revoked: true });
    }

    const token = crypto.randomBytes(24).toString('hex');
    const id = `cft_${crypto.randomUUID().slice(0, 8)}`;
    const { data: inserted, error } = await supabase
      .from('calendar_feed_tokens')
      .insert({ id, user_id: userId, token })
      .select()
      .single();
    if (error) return res.status(500).json({ error: error.message });
    return res.status(200).json(inserted);
  }

  return res.status(405).json({ error: 'Method not allowed' });
}
