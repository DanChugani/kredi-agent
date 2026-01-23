import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { User, TrustScore } from '@/lib/types';

interface AuthState {
    user: User | null;
    trustScore: TrustScore | null;
    token: string | null;
    isLoading: boolean;
    setUser: (user: User | null) => void;
    setTrustScore: (trustScore: TrustScore | null) => void;
    setToken: (token: string | null) => void;
    setLoading: (loading: boolean) => void;
    logout: () => void;
}

export const useAuth = create<AuthState>()(
    persist(
        (set) => ({
            user: null,
            trustScore: null,
            token: null,
            isLoading: false,
            setUser: (user) => set({ user }),
            setTrustScore: (trustScore) => set({ trustScore }),
            setToken: (token) => set({ token }),
            setLoading: (isLoading) => set({ isLoading }),
            logout: () => set({ user: null, trustScore: null, token: null }),
        }),
        {
            name: 'kredi-auth',
            partialize: (state) => ({
                user: state.user,
                trustScore: state.trustScore,
                token: state.token,
            }),
        }
    )
);

// Merchant auth store
interface MerchantAuthState {
    merchantId: string | null;
    businessName: string | null;
    token: string | null;
    setMerchant: (id: string, name: string, token: string) => void;
    logout: () => void;
}

export const useMerchantAuth = create<MerchantAuthState>()(
    persist(
        (set) => ({
            merchantId: null,
            businessName: null,
            token: null,
            setMerchant: (merchantId, businessName, token) =>
                set({ merchantId, businessName, token }),
            logout: () => set({ merchantId: null, businessName: null, token: null }),
        }),
        {
            name: 'kredi-merchant-auth',
        }
    )
);
