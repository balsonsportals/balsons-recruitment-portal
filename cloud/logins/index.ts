// Creates or renews a login. Two ways in: a signed-in Admin, or a one-time setup code.
// verify_jwt is off because the first Admin has no login yet: this function checks the caller itself.
import { createClient } from "npm:@supabase/supabase-js@2";

const SITE = "https://balsonsportals.github.io";
const head = { "access-control-allow-origin": SITE, "access-control-allow-headers": "authorization, apikey, content-type", "access-control-allow-methods": "POST, OPTIONS", "content-type": "application/json", "cache-control": "no-store", "vary": "origin" };
const say = (status: number, code: string) => new Response(JSON.stringify({ code }), { status, headers: head });

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: head });
  if (req.method !== "POST") return say(405, "bad_request");
  let d: Record<string, unknown>;
  try { const t = await req.text(); if (t.length > 4000) return say(413, "bad_request"); d = JSON.parse(t); } catch { return say(400, "bad_request"); }
  const email = String(d.email ?? "").trim().toLowerCase(), password = String(d.password ?? ""), code = typeof d.code === "string" ? d.code : null, role = d.role === "admin" ? "admin" : "hr";
  if (!/^[^\s@]{1,64}@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 200) return say(400, "bad_email");
  if (password.length < 10 || password.length > 72) return say(400, "weak_password");

  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false, autoRefreshToken: false } });
  let caller: string | null = null;
  if (!code) {
    const token = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
    const { data } = token ? await db.auth.getUser(token) : { data: { user: null } };
    if (!data.user) return say(401, "not_allowed");
    caller = data.user.id;
  }
  const who = { new_role: role, code, caller };
  const begin = await db.rpc("login_begin", { mail: email, ...who });
  if (begin.error) return say(403, begin.error.message === "not_yourself" ? "not_yourself" : "not_allowed");
  let id = begin.data as string | null;
  const made = id ? await db.auth.admin.updateUserById(id, { password, email_confirm: true }) : await db.auth.admin.createUser({ email, password, email_confirm: true });
  if (made.error || !made.data.user) { console.error("login not saved:", made.error?.code ?? made.error?.message); return say(400, made.error?.code === "weak_password" ? "weak_password" : "failed"); }
  id = made.data.user.id;
  const end = await db.rpc("login_finish", { u: id, ...who });
  if (end.error) { console.error("access not saved:", end.error.message); return say(500, "failed"); }
  return say(200, "ok");
});
