// Edge Function: admin
// Gestiona los docentes (clientes) usando la SERVICE ROLE KEY, que vive SOLO aquí
// (variable de entorno del servidor), nunca en la app.
//
// Acciones (POST JSON { action: ... }):
//   whoami  -> { isAdmin, email }                    (cualquier usuario autenticado)
//   list    -> { users: [...], total }               (solo admin)
//   create  -> { user }   body: {email,password}     (solo admin)
//   delete  -> { ok }     body: {id}                 (solo admin)
//
// Variables de entorno:
//   SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY  -> las inyecta Supabase solas
//   ADMIN_EMAILS  -> tú la defines: correo(s) de administrador separados por coma

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const ADMINS = (Deno.env.get("ADMIN_EMAILS") || "")
  .toLowerCase().split(",").map((s) => s.trim()).filter(Boolean);

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function json(obj: unknown, status = 200) {
  return new Response(JSON.stringify(obj), { status, headers: { ...CORS, "Content-Type": "application/json" } });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  try {
    const authHeader = req.headers.get("Authorization") || "";
    const token = authHeader.replace(/^Bearer\s+/i, "");

    // Cliente con permisos de servicio (la secret key vive solo aquí).
    const admin = createClient(URL, SERVICE, { auth: { autoRefreshToken: false, persistSession: false } });

    // ¿Quién llama? Verificamos el token de la sesión del usuario.
    const { data: ures } = await admin.auth.getUser(token);
    const caller = ures?.user || null;
    const email = (caller?.email || "").toLowerCase();
    const isAdmin = !!email && ADMINS.includes(email);

    const body = req.method === "POST" ? await req.json().catch(() => ({})) : {};
    const action = body.action || "whoami";

    if (action === "whoami") return json({ isAdmin, email });
    if (!caller) return json({ error: "No autenticado" }, 401);
    if (!isAdmin) return json({ error: "No autorizado" }, 403);

    if (action === "list") {
      const { data, error } = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 });
      if (error) throw error;
      const users = (data.users || []).map((u) => ({
        id: u.id, email: u.email, created_at: u.created_at, last_sign_in_at: u.last_sign_in_at,
      }));
      return json({ users, total: users.length });
    }

    if (action === "create") {
      const e = String(body.email || "").trim();
      const password = String(body.password || "");
      if (!/^\S+@\S+\.\S+$/.test(e)) return json({ error: "Correo no válido." }, 400);
      if (password.length < 8) return json({ error: "La contraseña debe tener al menos 8 caracteres." }, 400);
      const { data, error } = await admin.auth.admin.createUser({ email: e, password, email_confirm: true });
      if (error) throw error;
      return json({ user: { id: data.user?.id, email: data.user?.email } });
    }

    if (action === "delete") {
      const id = String(body.id || "");
      if (!id) return json({ error: "Falta el id del usuario." }, 400);
      if (caller && id === caller.id) return json({ error: "No puedes eliminar tu propia cuenta de administrador." }, 400);
      const { error } = await admin.auth.admin.deleteUser(id);
      if (error) throw error;
      return json({ ok: true });
    }

    return json({ error: "Acción desconocida." }, 400);
  } catch (e) {
    return json({ error: String((e as Error)?.message || e) }, 500);
  }
});
