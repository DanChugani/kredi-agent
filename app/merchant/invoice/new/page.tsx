'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { useMerchantAuth } from '@/hooks/useAuth';
import { QRGenerator } from '@/components/shared/QRGenerator';
import { BottomNav } from '@/components/merchant/BottomNav';

type Status = 'form' | 'loading' | 'qr' | 'paid';

export default function NewInvoicePage() {
    const router = useRouter();
    const { merchantId } = useMerchantAuth();

    const [status, setStatus] = useState<Status>('form');
    const [amount, setAmount] = useState('');
    const [description, setDescription] = useState('');
    const [error, setError] = useState<string | null>(null);
    const [qrUrl, setQrUrl] = useState<string | null>(null);
    const [invoiceId, setInvoiceId] = useState<string | null>(null);

    useEffect(() => {
        if (!merchantId) {
            router.push('/merchant/login');
        }
    }, [merchantId, router]);

    // Poll for payment status when showing QR
    useEffect(() => {
        if (status !== 'qr' || !invoiceId) return;

        const interval = setInterval(async () => {
            try {
                const res = await fetch(`/api/invoice/${invoiceId}`);
                const data = await res.json();

                if (data.status === 'paid') {
                    setStatus('paid');
                }
            } catch (err) {
                console.error('Failed to check invoice status:', err);
            }
        }, 3000);

        return () => clearInterval(interval);
    }, [status, invoiceId]);

    const handleCreateInvoice = async () => {
        if (!amount || parseFloat(amount) <= 0) {
            setError('Please enter a valid amount');
            return;
        }

        setStatus('loading');
        setError(null);

        try {
            const res = await fetch('/api/invoice/create', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    merchantId,
                    amount: parseFloat(amount),
                    description: description || undefined,
                }),
            });

            const data = await res.json();

            if (!res.ok) {
                throw new Error(data.error || 'Failed to create invoice');
            }

            setQrUrl(data.qrUrl);
            setInvoiceId(data.invoiceId);
            setStatus('qr');
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Something went wrong');
            setStatus('form');
        }
    };

    const handleNewInvoice = () => {
        setAmount('');
        setDescription('');
        setQrUrl(null);
        setInvoiceId(null);
        setStatus('form');
    };

    if (!merchantId) {
        return (
            <div className="min-h-screen bg-gray-950 flex items-center justify-center">
                <div className="w-12 h-12 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin" />
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gray-950 pb-24">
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
                    <h1 className="text-xl font-bold">New Invoice</h1>
                </div>
            </div>

            <div className="p-4 flex flex-col items-center">
                <AnimatePresence mode="wait">
                    {/* Form */}
                    {status === 'form' && (
                        <motion.div
                            key="form"
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -20 }}
                            className="w-full max-w-sm"
                        >
                            <div className="mb-6">
                                <label className="block text-gray-400 text-sm mb-2">Amount (USDC)</label>
                                <div className="relative">
                                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 text-2xl">$</span>
                                    <input
                                        type="number"
                                        value={amount}
                                        onChange={(e) => setAmount(e.target.value)}
                                        placeholder="0.00"
                                        step="0.01"
                                        min="0.01"
                                        max="500"
                                        className="w-full pl-10 pr-4 py-4 bg-gray-800 border border-gray-700 rounded-xl text-white text-2xl placeholder-gray-600 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                                    />
                                </div>
                            </div>

                            <div className="mb-6">
                                <label className="block text-gray-400 text-sm mb-2">Description (optional)</label>
                                <input
                                    type="text"
                                    value={description}
                                    onChange={(e) => setDescription(e.target.value)}
                                    placeholder="What is this payment for?"
                                    className="w-full px-4 py-3 bg-gray-800 border border-gray-700 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                                />
                            </div>

                            {error && (
                                <p className="text-red-400 text-sm mb-4">{error}</p>
                            )}

                            <button
                                onClick={handleCreateInvoice}
                                disabled={!amount}
                                className="w-full py-4 bg-emerald-500 hover:bg-emerald-600 disabled:bg-gray-600 disabled:cursor-not-allowed text-white font-semibold rounded-xl transition-colors"
                            >
                                Generate QR Code
                            </button>
                        </motion.div>
                    )}

                    {/* Loading */}
                    {status === 'loading' && (
                        <motion.div
                            key="loading"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="flex flex-col items-center py-12"
                        >
                            <div className="w-12 h-12 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin mb-4" />
                            <p className="text-gray-400">Creating invoice...</p>
                        </motion.div>
                    )}

                    {/* QR Code */}
                    {status === 'qr' && qrUrl && (
                        <motion.div
                            key="qr"
                            initial={{ opacity: 0, scale: 0.9 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.9 }}
                            className="text-center"
                        >
                            <div className="mb-6">
                                <p className="text-gray-400 text-sm mb-1">Amount</p>
                                <p className="text-3xl font-bold">${parseFloat(amount).toFixed(2)}</p>
                                {description && (
                                    <p className="text-gray-500 mt-1">{description}</p>
                                )}
                            </div>

                            <QRGenerator value={qrUrl} size={240} className="mb-6" />

                            <p className="text-gray-400 text-sm mb-6">
                                Ask customer to scan this code with Kredi app
                            </p>

                            <div className="flex items-center justify-center gap-2 text-emerald-400 mb-8">
                                <div className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse" />
                                <span className="text-sm">Waiting for payment...</span>
                            </div>

                            <button
                                onClick={handleNewInvoice}
                                className="w-full py-4 bg-gray-800 hover:bg-gray-700 text-white font-semibold rounded-xl transition-colors"
                            >
                                Create New Invoice
                            </button>
                        </motion.div>
                    )}

                    {/* Paid */}
                    {status === 'paid' && (
                        <motion.div
                            key="paid"
                            initial={{ opacity: 0, scale: 0.9 }}
                            animate={{ opacity: 1, scale: 1 }}
                            className="text-center"
                        >
                            <motion.div
                                initial={{ scale: 0 }}
                                animate={{ scale: 1 }}
                                transition={{ type: 'spring', delay: 0.2 }}
                                className="w-24 h-24 rounded-full bg-emerald-500 flex items-center justify-center mx-auto mb-6"
                            >
                                <svg className="w-12 h-12 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                </svg>
                            </motion.div>

                            <h2 className="text-2xl font-bold mb-2">Payment Received!</h2>
                            <p className="text-3xl font-bold text-emerald-400 mb-6">
                                ${parseFloat(amount).toFixed(2)}
                            </p>

                            <button
                                onClick={handleNewInvoice}
                                className="w-full py-4 bg-emerald-500 hover:bg-emerald-600 text-white font-semibold rounded-xl transition-colors"
                            >
                                Create New Invoice
                            </button>
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>

            <BottomNav />
        </div>
    );
}
