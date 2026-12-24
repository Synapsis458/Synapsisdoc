# 🧰 Caja de Herramientas Docente

Plataforma modular para docentes (MINEDU Perú) con **inicio de sesión por docente** y **base de datos en la nube (Supabase)**. Cada docente entra una sola vez y accede a todas las herramientas desde un **menú lateral contraíble**. Los datos se guardan solos en la nube y se recargan al entrar desde cualquier equipo.

## Estructura

```
caja-herramientas-docente/
├── index.html              ← Armazón: login + menú lateral + área de módulo
├── assets/
│   └── supabase.js         ← Librería compartida (supabase-js)
├── modules/
│   └── trayectoria.html    ← Módulo 1: Ficha de Trayectoria (Anexo N.° 3)
├── .nojekyll
└── README.md
```

El **armazón** (`index.html`) maneja el login y muestra las herramientas. Cada **módulo** es su propio HTML que comparte la misma cuenta (misma sesión de Supabase, porque están en el mismo dominio).

## Subir a GitHub Pages (una sola URL)

1. En GitHub: **New repository** → nombre p. ej. `caja-herramientas-docente` → **Public** → **Create**.
2. Sube **toda esta carpeta** (botón **Add file → Upload files**, arrastra `index.html`, la carpeta `assets/` y la carpeta `modules/`, y haz **Commit**).
3. En el repo: **Settings → Pages**.
4. En **Build and deployment → Source** elige **Deploy from a branch**, rama **main** y carpeta **/ (root)** → **Save**.
5. Espera ~1 minuto. Tu caja queda en:
   `https://TU-USUARIO.github.io/caja-herramientas-docente/`

> Con Git (alternativa a subir por web):
> ```bash
> git init && git add . && git commit -m "Caja de herramientas docente"
> git branch -M main
> git remote add origin https://github.com/TU-USUARIO/caja-herramientas-docente.git
> git push -u origin main
> ```

## Supabase (ya configurado)

- Proyecto: `zdtobqrovsgajoieoubk` · tabla `public.fichas` (una fila por docente).
- En el HTML va **solo la publishable key** (`sb_publishable_...`, pública y segura). La *secret key* nunca va aquí.
- Seguridad: **RLS** activo + `grant ... to authenticated` → cada docente solo ve/edita sus propios datos.
- Ajustes del panel ya hechos: proveedor **Email** activado, **Confirm email** desactivado.
- Recomendado (opcional): activar **Leaked password protection** en Authentication.

## Panel de administrador (crear/dar de baja docentes desde la app)

El módulo **Administración** aparece en el menú **solo para el administrador**. Desde ahí creas docentes, ves el total y los das de baja, sin entrar a Supabase. La *secret key* vive **solo en el servidor** (Edge Function), nunca en la app.

### A) Desplegar la Edge Function `admin`

**Opción 1 — Desde el panel de Supabase (sin instalar nada):**
1. Supabase → **Edge Functions** → **Create a function** (o **Deploy a new function → Via editor**).
2. Nombre: **`admin`**. Borra el ejemplo y pega el contenido de `supabase/functions/admin/index.ts` (de esta carpeta).
3. **Deploy**.

**Opción 2 — Con la CLI (si la tienes):**
```bash
npx supabase login
npx supabase link --project-ref zdtobqrovsgajoieoubk
npx supabase functions deploy admin
```

### B) Configurar quién es administrador
1. Supabase → **Edge Functions** → **Secrets** (o **Manage secrets**) → **Add secret**.
2. Nombre: **`ADMIN_EMAILS`**, Valor: **tu correo de administrador** (varios separados por coma).
   - `SUPABASE_URL`, `SUPABASE_ANON_KEY` y `SUPABASE_SERVICE_ROLE_KEY` ya están disponibles solas; no las agregues.

### C) Crear tu cuenta de administrador (una vez)
1. Supabase → **Authentication → Users → Add user** → tu **correo de admin** (el mismo de `ADMIN_EMAILS`) + una contraseña, marca **Auto Confirm User**.
2. Entra a la caja de herramientas con ese correo → verás el módulo **Administración**.
3. Desde ahí creas a todos tus docentes-clientes (botón **Crear docente** + **Generar contraseña**).

> Seguridad: la función verifica en cada llamada que tu correo esté en `ADMIN_EMAILS`; si no, responde *No autorizado*. Ningún docente normal puede crear ni ver otras cuentas.

## Agregar una herramienta nueva

1. Crea el HTML del módulo en `modules/` (p. ej. `modules/sesiones.html`).
2. Si usa la cuenta/nube, carga `../assets/supabase.js` y reutiliza el patrón de `modules/trayectoria.html`.
3. En `index.html`, agrega una entrada al arreglo `MODULES`:
   ```js
   { id:'sesiones', name:'Sesiones de Aprendizaje', sub:'...', icon:'📝', file:'modules/sesiones.html', ready:true }
   ```

---
© 2026 Martin Cahuana · Derechos reservados
