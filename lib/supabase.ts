import { createClient, SupabaseClient } from '@supabase/supabase-js';

// Lazy initialization to avoid errors during build when env vars aren't set
let supabaseInstance: SupabaseClient | null = null;
let supabaseAdminInstance: SupabaseClient | null = null;

function getSupabaseUrl(): string {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    if (!url) {
        throw new Error('NEXT_PUBLIC_SUPABASE_URL is not configured');
    }
    return url;
}

function getSupabaseAnonKey(): string {
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!key) {
        throw new Error('NEXT_PUBLIC_SUPABASE_ANON_KEY is not configured');
    }
    return key;
}

// Client-side Supabase client (uses anon key) - lazy initialized
export const supabase = new Proxy({} as SupabaseClient, {
    get(_target, prop) {
        if (!supabaseInstance) {
            supabaseInstance = createClient(getSupabaseUrl(), getSupabaseAnonKey());
        }
        return (supabaseInstance as unknown as Record<string, unknown>)[prop as string];
    },
});

// Server-side Supabase client (uses service role key for admin operations) - lazy initialized
export const supabaseAdmin = new Proxy({} as SupabaseClient, {
    get(_target, prop) {
        if (!supabaseAdminInstance) {
            const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
            supabaseAdminInstance = createClient(
                getSupabaseUrl(),
                serviceKey || getSupabaseAnonKey()
            );
        }
        return (supabaseAdminInstance as unknown as Record<string, unknown>)[prop as string];
    },
});

// Helper to check if Supabase is configured
export function isSupabaseConfigured(): boolean {
    return Boolean(
        process.env.NEXT_PUBLIC_SUPABASE_URL &&
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    );
}
