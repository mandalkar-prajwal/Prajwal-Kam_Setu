import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.4';
import { corsHeaders } from '../_shared/cors.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get('Authorization') ?? '';
    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY') ?? '';

    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: userData, error: authErr } = await userClient.auth.getUser();
    if (authErr || !userData.user) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const adminClient = createClient(supabaseUrl, serviceKey);
    const { data: actorProfile } = await adminClient
      .from('profiles')
      .select('role, is_suspended')
      .eq('id', userData.user.id)
      .single();

    if (!actorProfile || actorProfile.role !== 'admin' || actorProfile.is_suspended) {
      return new Response(JSON.stringify({ error: 'Forbidden: Admin role required' }), {
        status: 403,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const body = await req.json();
    if (body.action === 'review_verification') {
      const { requestId, decision, reviewerNotes } = body as {
        requestId: string;
        decision: 'verified' | 'rejected';
        reviewerNotes?: string;
      };

      const { data: vr, error: vrErr } = await adminClient
        .from('verification_requests')
        .update({
          status: decision,
          reviewed_by: userData.user.id,
          reviewer_notes: reviewerNotes ?? '',
          reviewed_at: new Date().toISOString(),
        })
        .eq('id', requestId)
        .select('worker_id')
        .single();

      if (vrErr || !vr) throw vrErr ?? new Error('Verification request not found');

      const { data: wp } = await adminClient
        .from('worker_profiles')
        .update({ verification_status: decision })
        .eq('id', vr.worker_id)
        .select('user_id')
        .single();

      if (wp?.user_id) {
        await adminClient.from('notifications').insert({
          user_id: wp.user_id,
          type: 'verification_update',
          title: decision === 'verified' ? 'Profile Verified' : 'Verification Update',
          message:
            decision === 'verified'
              ? 'Your KAAM-SETU AI worker verification request has been approved.'
              : `Your verification request was not approved. ${reviewerNotes ?? ''}`,
          link: '/dashboard/worker',
        });
      }

      await adminClient.from('activity_logs').insert({
        actor_id: userData.user.id,
        action: `verification_${decision}`,
        entity_type: 'verification_request',
        entity_id: requestId,
        metadata: { reviewerNotes: reviewerNotes ?? '' },
      });

      return new Response(JSON.stringify({ ok: true }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    return new Response(JSON.stringify({ error: 'Unsupported admin action' }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: (err as Error).message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
