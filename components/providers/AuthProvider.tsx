'use client';

import { useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/hooks/useAuth';
import { useRouter, usePathname } from 'next/navigation';
import { User, TrustScore } from '@/lib/types';

export function AuthProvider({ children }: { children: React.ReactNode }) {
    const { setUser, setTrustScore, setLoading, logout } = useAuth();
    const router = useRouter();
    const pathname = usePathname();

    useEffect(() => {
        const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
            console.log(`Supabase Auth Event: ${event}`);

            if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') {
                if (session?.user) {
                    try {
                        // Fetch extended user profile
                        const { data: userData, error: userError } = await supabase
                            .from('users')
                            .select('*')
                            .eq('id', session.user.id)
                            .single();

                        if (userError) {
                            console.error('Error fetching user profile:', userError);
                            // If user doesn't exist in our DB but exists in Auth, we might need to handle that
                            // For now, assume if they are in Auth they should be in DB or will be created
                        }

                        if (userData) {
                            setUser(userData as User);

                            // Fetch trust score
                            const { data: trustData } = await supabase
                                .from('trust_scores')
                                .select('*')
                                .eq('user_id', session.user.id)
                                .single();

                            if (trustData) {
                                setTrustScore(trustData as TrustScore);
                            }
                        }
                    } catch (error) {
                        console.error('Unexpected error loading user data:', error);
                    }
                }
                setLoading(false);
            } else if (event === 'SIGNED_OUT') {
                logout();
                setLoading(false);
                // Optional: Redirect to login if on a protected route
                if (pathname.includes('/dashboard') || pathname.includes('/pay')) {
                    router.push('/onboard');
                }
            } else if (event === 'INITIAL_SESSION') {
                // handle initial load
                if (!session) {
                    setLoading(false);
                }
            }
        });

        return () => {
            subscription.unsubscribe();
        };
    }, [setUser, setTrustScore, setLoading, logout, router, pathname]);

    return <>{children}</>;
}
