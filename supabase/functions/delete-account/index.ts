// Deletes the calling user's account (App Store rule 5.1.1(v): accounts can be deleted in
// the app). Their rows go with it through `on delete cascade`. Runs on Supabase (Deno).
import { createClient } from 'npm:@supabase/supabase-js@2';

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: cors });
  if (req.method !== 'POST') return json(405, { error: 'method_not_allowed' });

  const url = Deno.env.get('SUPABASE_URL')!;
  const authorization = req.headers.get('Authorization') ?? '';
  const asUser = createClient(url, Deno.env.get('SUPABASE_ANON_KEY')!, {
    global: { headers: { Authorization: authorization } },
  });
  const { data, error } = await asUser.auth.getUser();
  if (error || !data.user) return json(401, { error: 'not_signed_in' });

  // The service role key only exists on the server; the app never has it.
  const admin = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  const deleted = await admin.auth.admin.deleteUser(data.user.id);
  if (deleted.error) {
    console.error('Deleting user failed', deleted.error);
    return json(500, { error: 'delete_failed' });
  }
  return json(200, { deleted: true });
});
