-- Esquema PostgreSQL para «El Umbral del Asombro» (Editorial Arjé)
-- Compatible con Neon, Vercel Postgres y Supabase.
-- Nota: El backend también ejecuta estas sentencias automáticamente al iniciar.

CREATE TABLE IF NOT EXISTS readers (
    id SERIAL PRIMARY KEY,
    full_name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    country TEXT DEFAULT '',
    age_range TEXT DEFAULT '',
    trilogy_interest TEXT DEFAULT '',
    volume_interest TEXT DEFAULT '',
    preferred_format TEXT DEFAULT 'Tapa blanda (5,5" × 8,5")',
    reading_circle BOOLEAN DEFAULT FALSE,
    compass_result TEXT DEFAULT '',
    favorites JSONB DEFAULT '[]'::jsonb,
    notes TEXT DEFAULT '',
    status TEXT DEFAULT 'nuevo',
    source_referrer TEXT DEFAULT '',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_readers_created_at ON readers (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_readers_status ON readers (status);
CREATE INDEX IF NOT EXISTS idx_readers_trilogy ON readers (trilogy_interest);

CREATE TABLE IF NOT EXISTS analytics_events (
    id SERIAL PRIMARY KEY,
    visitor_id TEXT NOT NULL,
    event_type TEXT NOT NULL DEFAULT 'pageview',
    page_path TEXT DEFAULT '/',
    event_label TEXT DEFAULT '',
    referrer TEXT DEFAULT '',
    device_type TEXT DEFAULT 'desktop',
    browser TEXT DEFAULT 'Otro',
    country TEXT DEFAULT 'Desconocido',
    city TEXT DEFAULT '',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_analytics_created_at ON analytics_events (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_analytics_event_type ON analytics_events (event_type);
CREATE INDEX IF NOT EXISTS idx_analytics_visitor_id ON analytics_events (visitor_id);
