'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { useMerchantAuth } from '@/hooks/useAuth';
import { QRGenerator } from '@/components/shared/QRGenerator';
import { MerchantLayout } from '@/components/merchant/MerchantLayout';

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
        <MerchantLayout>
            <div className="p-4 md:p-8">
                {/* Page Title - Desktop */}
                <div className="hidden md:block mb-8">
                    <h1 className="text-2xl font-bold">Create New Invoice</h1>
                    <p className="text-gray-400">Generate a payment QR code for your customer</p>
                </div>

                {/* Mobile Title */}
                <div className="md:hidden mb-6">
                    <h1 className="text-xl font-bold">New Invoice</h1>
                </div>

                {/* Desktop layout - side by side form and QR */}
                <div className="md:grid md:grid-cols-2 md:gap-8">
                    <AnimatePresence mode="wait">
                        {/* Form */}
                        {status === 'form' && (
                            <motion.div
                                key="form"
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -20 }}
                                className="w-full max-w-md mx-auto md:mx-0"
                            >
                                <div className="bg-gray-800 rounded-2xl p-6 md:p-8">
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
                                                className="w-full pl-10 pr-4 py-4 bg-gray-900 border border-gray-700 rounded-xl text-white text-2xl placeholder-gray-600 focus:outline-none focus:ring-2 focus:ring-emerald-500"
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
                                            className="w-full px-4 py-3 bg-gray-900 border border-gray-700 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-emerald-500"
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
                                </div>
                            </motion.div>
                        )}

                        {/* Loading */}
                        {status === 'loading' && (
                            <motion.div
                                key="loading"
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                exit={{ opacity: 0 }}
                                className="flex flex-col items-center py-12 md:col-span-2"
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
                                className="text-center md:col-span-2"
                            >
                                <div className="md:grid md:grid-cols-2 md:gap-8 md:items-center">
                                    {/* QR Code */}
                                    <div className="flex flex-col items-center">
                                        <div className="mb-6">
                                            <p className="text-gray-400 text-sm mb-1">Amount</p>
                                            <p className="text-3xl font-bold">${parseFloat(amount).toFixed(2)}</p>
                                            {description && (
                                                <p className="text-gray-500 mt-1">{description}</p>
                                            )}
                                        </div>

                                        <QRGenerator value={qrUrl} size={280} className="mb-6" />

                                        <div className="flex items-center justify-center gap-2 text-emerald-400 mb-4">
                                            <div className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse" />
                                            <span className="text-sm">Waiting for payment...</span>
                                        </div>
                                    </div>

                                    {/* Instructions */}
                                    <div className="hidden md:block bg-gray-800 rounded-2xl p-6">
                                        <h3 className="font-semibold mb-4">How it works</h3>
                                        <ol className="space-y-3 text-gray-400 text-sm">
                                            <li className="flex gap-3">
                                                <span className="w-6 h-6 bg-emerald-500/20 text-emerald-400 rounded-full flex items-center justify-center flex-shrink-0 text-xs font-bold">1</span>
                                                Customer scans QR with Kredi app
                                            </li>
                                            <li className="flex gap-3">
                                                <span className="w-6 h-6 bg-emerald-500/20 text-emerald-400 rounded-full flex items-center justify-center flex-shrink-0 text-xs font-bold">2</span>
                                                Kredi approves their credit instantly
                                            </li>
                                            <li className="flex gap-3">
                                                <span className="w-6 h-6 bg-emerald-500/20 text-emerald-400 rounded-full flex items-center justify-center flex-shrink-0 text-xs font-bold">3</span>
                                                You receive USDC in your wallet
                                            </li>
                                            <li className="flex gap-3">
                                                <span className="w-6 h-6 bg-emerald-500/20 text-emerald-400 rounded-full flex items-center justify-center flex-shrink-0 text-xs font-bold">4</span>
                                                Customer repays Kredi over time
                                            </li>
                                        </ol>
                                    </div>
                                </div>

                                <p className="text-gray-400 text-sm my-6 md:hidden">
                                    Ask customer to scan this code with Kredi app
                                </p>

                                <button
                                    onClick={handleNewInvoice}
                                    className="w-full max-w-md py-4 bg-gray-800 hover:bg-gray-700 text-white font-semibold rounded-xl transition-colors"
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
                                className="text-center md:col-span-2"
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
                                    className="w-full max-w-md py-4 bg-emerald-500 hover:bg-emerald-600 text-white font-semibold rounded-xl transition-colors"
                                >
                                    Create New Invoice
                                </button>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>
            </div>
        </MerchantLayout>
    );
}
