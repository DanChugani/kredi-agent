'use client';

// Simplified AuthProvider - no longer uses Supabase Auth
// Auth state is managed via localStorage persistence in useAuth hook

export function AuthProvider({ children }: { children: React.ReactNode }) {
    return <>{children}</>;
}
