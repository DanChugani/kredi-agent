'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import Link from 'next/link';
import { QRScanner } from '@/components/shared/QRScanner';
import { useAuth } from '@/hooks/useAuth';

type ScanState = 'scanning' | 'processing' | 'error';

export default function ScanPage() {
    const router = useRouter();
    const { user, isLoading: authLoading } = useAuth();
    const [state, setState] = useState<ScanState>('scanning');
    const [error, setError] = useState<string | null>(null);

    // Loading state
    if (authLoading) {
        return (
            <div className="min-h-screen bg-gray-950 flex items-center justify-center">
                <div className="w-12 h-12 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin" />
            </div>
        );
    }

    const handleScan = (data: string) => {
        setState('processing');

        try {
            // Expected format: https://app.kredi.io/pay/{invoiceId}
            // or: http://localhost:3000/pay/{invoiceId}
            const url = new URL(data);
            const pathParts = url.pathname.split('/');

            // Find the invoice ID (after /pay/)
            const payIndex = pathParts.indexOf('pay');
            if (payIndex === -1 || payIndex >= pathParts.length - 1) {
                throw new Error('Invalid QR code');
            }

            const invoiceId = pathParts[payIndex + 1];
            if (!invoiceId) {
                throw new Error('Invalid invoice ID');
            }

            // Navigate to payment page
            router.push(`/pay/${invoiceId}`);
        } catch (err) {
            setError('Invalid QR code. Please scan a valid Kredi payment QR.');
            setState('error');
        }
    };

    const handleError = (error: string) => {
        setError(error);
        setState('error');
    };

    // Check if user is logged in
    if (!user) {
        return (
            <div className="min-h-screen bg-gray-950 flex flex-col items-center justify-center p-6">
                <div className="text-center">
                    <div className="w-20 h-20 rounded-full bg-gray-800 flex items-center justify-center mx-auto mb-6">
                        <svg className="w-10 h-10 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                        </svg>
                    </div>
                    <h2 className="text-xl font-bold mb-2">Login Required</h2>
                    <p className="text-gray-400 mb-6">
                        Please log in to scan payment QR codes
                    </p>
                    <Link
                        href="/onboard"
                        className="inline-block px-6 py-3 bg-emerald-500 hover:bg-emerald-600 text-white font-semibold rounded-xl transition-colors"
                    >
                        Log In or Sign Up
                    </Link>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gray-950 flex flex-col">
            {/* Header */}
            <div className="p-4 border-b border-gray-800">
                <div className="flex items-center gap-3">
                    <button
                        onClick={() => router.back()}
                        className="p-2 hover:bg-gray-800 rounded-xl transition-colors"
                    >
                        <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                        </svg>
                    </button>
                    <h1 className="text-xl font-bold">Scan to Pay</h1>
                </div>
            </div>

            <div className="flex-1 flex flex-col items-center justify-center p-6">
                {state === 'scanning' && (
                    <motion.div
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className="w-full max-w-sm"
                    >
                        <QRScanner
                            onScan={handleScan}
                            onError={handleError}
                        />
                        <p className="text-center text-gray-400 mt-4">
                            Point your camera at a merchant's payment QR code
                        </p>
                    </motion.div>
                )}

                {state === 'processing' && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="text-center"
                    >
                        <div className="w-16 h-16 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
                        <p className="text-gray-400">Loading payment details...</p>
                    </motion.div>
                )}

                {state === 'error' && (
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="text-center"
                    >
                        <div className="w-20 h-20 rounded-full bg-red-500/20 flex items-center justify-center mx-auto mb-6">
                            <svg className="w-10 h-10 text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                            </svg>
                        </div>
                        <h2 className="text-xl font-bold mb-2">Scan Error</h2>
                        <p className="text-gray-400 mb-6">{error}</p>
                        <button
                            onClick={() => {
                                setError(null);
                                setState('scanning');
                            }}
                            className="px-6 py-3 bg-emerald-500 hover:bg-emerald-600 text-white font-semibold rounded-xl transition-colors"
                        >
                            Try Again
                        </button>
                    </motion.div>
                )}
            </div>
        </div>
    );
}
