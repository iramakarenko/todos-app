# Todos App ✦

Bunte Todo-App mit Supabase als Datenbank und Vercel als Hosting.

---

## 1. Supabase einrichten

1. Geh auf [supabase.com](https://supabase.com) → kostenlos registrieren
2. "New project" erstellen
3. Im linken Menü auf **SQL Editor** klicken und diesen Code ausführen:

```sql
-- Todos Tabelle
create table todos (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid references auth.users not null,
  title       text not null,
  done        boolean default false,
  project     text,
  priority    text,
  deadline    date,
  created_at  timestamptz default now()
);

-- Projekte Tabelle
create table projects (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid references auth.users not null,
  name       text not null,
  color      text default '#F9D94E',
  created_at timestamptz default now()
);

-- Row Level Security (jeder sieht nur seine eigenen Daten)
alter table todos    enable row level security;
alter table projects enable row level security;

create policy "todos: eigene Daten" on todos
  for all using (auth.uid() = user_id);

create policy "projects: eigene Daten" on projects
  for all using (auth.uid() = user_id);
```

4. Unter **Settings → API** deine Keys kopieren:
   - `Project URL` → das ist deine VITE_SUPABASE_URL
   - `anon public` → das ist dein VITE_SUPABASE_ANON_KEY

---

## 2. Auf Vercel deployen

1. `.env.example` zu `.env` umbenennen und Keys eintragen
2. Auf GitHub hochladen:
   ```
   git init
   git add .
   git commit -m "init"
   gh repo create todos-app --public --push
   ```
3. Auf [vercel.com](https://vercel.com) → "Add New Project" → Repo auswählen
4. Unter **Environment Variables** eintragen:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
5. Deploy klicken → fertig!

---

## Lokal entwickeln

```bash
cp .env.example .env
# Keys in .env eintragen

npm install
npm run dev
```

---

## Freunde einladen

Einfach die Vercel-URL teilen. Jede Person registriert sich selbst → komplett getrennte Listen.
