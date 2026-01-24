'use client';

import { use, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import Link from 'next/link';
import Image from 'next/image';
import { useAuth } from '@/hooks/useAuth';
import { Invoice } from '@/lib/types';
import { calculateLoanFee } from '@/lib/trust';

type PaymentStatus = 'loading' | 'ready' | 'processing' | 'success' | 'error' | 'not-logged-in';

export default function PaymentPage({ params }: { params: Promise<{ invoiceId: string }> }) {
    const { invoiceId } = use(params);
    const router = useRouter();
    const { user, trustScore, isLoading: authLoading } = useAuth();

    const [status, setStatus] = useState<PaymentStatus>('loading');
    const [invoice, setInvoice] = useState<Invoice | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [suggestion, setSuggestion] = useState<string | null>(null);
    const [txHash, setTxHash] = useState<string | null>(null);
    const [transactionId, setTransactionId] = useState<string | null>(null);
    const [explorerUrl, setExplorerUrl] = useState<string | null>(null);

    // Fetch invoice
    useEffect(() => {
        if (authLoading) return;

        async function fetchInvoice() {
            try {
                const res = await fetch(`/api/invoice/${invoiceId}`);
                const data = await res.json();

                if (!res.ok) {
                    throw new Error(data.error || 'Invoice not found');
                }

                setInvoice(data);

                if (!user) {
                    setStatus('not-logged-in');
                } else if (data.status !== 'pending') {
                    // If we just paid successfully, don't show error
                    if (status !== 'success') {
                        setError(`This invoice is ${data.status}`);
                        setStatus('error');
                    }
                } else {
                    if (status !== 'success') {
                        setStatus('ready');
                    }
                }
            } catch (err) {
                setError(err instanceof Error ? err.message : 'Failed to load invoice');
                setStatus('error');
            }
        }

        fetchInvoice();
    }, [invoiceId, user, authLoading]);

    const handleApprove = async () => {
        if (!user || !invoice) return;

        setStatus('processing');
        setError(null);

        try {
            const res = await fetch('/api/payment/process', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    userId: user.id,
                    invoiceId: invoice.id,
                }),
            });

            const data = await res.json();

            if (!data.success) {
                setError(data.reason || 'Payment not approved');
                setSuggestion(data.suggestion);
                setStatus('error');
                return;
            }

            setTxHash(data.txHash);
            setTransactionId(data.transactionId);
            setExplorerUrl(data.explorerUrl);
            setStatus('success');
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Payment failed');
            setStatus('error');
        }
    };

    const feeCalc = invoice ? calculateLoanFee(invoice.amount) : null;

    return (
        <div className="min-h-screen bg-gray-950 flex flex-col">
            {/* Header */}
            <div className="p-4 border-b border-gray-800">
                <div className="flex items-center gap-3">
                    <Image
                        src="/icon.png"
                        alt="Kredi"
                        width={40}
                        height={40}
                        className="rounded-lg"
                    />
                    <span className="font-semibold">Kredi Pay</span>
                </div>
            </div>

            <div className="flex-1 flex flex-col items-center justify-center p-6">
                {/* Loading */}
                {status === 'loading' && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="flex flex-col items-center"
                    >
                        <div className="w-12 h-12 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin mb-4" />
                        <p className="text-gray-400">Loading invoice...</p>
                    </motion.div>
                )}

                {/* Not Logged In */}
                {status === 'not-logged-in' && invoice && (
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="text-center"
                    >
                        <div className="bg-gray-800 rounded-2xl p-6 mb-6">
                            <p className="text-gray-400 text-sm mb-1">Payment Request</p>
                            <p className="text-3xl font-bold">${invoice.amount}</p>
                            <p className="text-gray-500 mt-1">{invoice.merchant?.business_name}</p>
                            {invoice.description && (
                                <p className="text-gray-400 text-sm mt-2">{invoice.description}</p>
                            )}
                        </div>

                        <p className="text-gray-400 mb-6">
                            You need a Kredi account to pay
                        </p>

                        <Link
                            href={`/onboard?redirect=/pay/${invoiceId}`}
                            className="block w-full py-4 bg-emerald-500 hover:bg-emerald-600 text-white font-semibold rounded-xl text-center transition-colors"
                        >
                            Sign Up to Pay
                        </Link>
                    </motion.div>
                )}

                {/* Ready to Pay */}
                {status === 'ready' && invoice && feeCalc && (
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="w-full max-w-sm"
                    >
                        {/* Merchant */}
                        <div className="text-center mb-6">
                            <div className="w-16 h-16 rounded-2xl bg-gray-800 flex items-center justify-center mx-auto mb-3">
                                <span className="text-2xl font-bold text-emerald-400">
                                    {invoice.merchant?.business_name?.charAt(0) || '?'}
                                </span>
                            </div>
                            <h2 className="font-semibold text-lg">{invoice.merchant?.business_name}</h2>
                            {invoice.description && (
                                <p className="text-gray-400 text-sm mt-1">{invoice.description}</p>
                            )}
                        </div>

                        {/* Amount */}
                        <div className="bg-gray-800 rounded-2xl p-6 mb-6">
                            <div className="text-center mb-4">
                                <p className="text-gray-400 text-sm">Total Amount</p>
                                <p className="text-4xl font-bold">${invoice.amount}</p>
                            </div>

                            <div className="border-t border-gray-700 pt-4 space-y-2 text-sm">
                                <div className="flex justify-between">
                                    <span className="text-gray-400">Principal</span>
                                    <span>${feeCalc.principal.toFixed(2)}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-gray-400">Fee</span>
                                    <span>${feeCalc.fee.toFixed(2)}</span>
                                </div>
                                <div className="flex justify-between font-semibold pt-2 border-t border-gray-700">
                                    <span>Total Due</span>
                                    <span className="text-emerald-400">${feeCalc.totalDue.toFixed(2)}</span>
                                </div>
                                <div className="flex justify-between text-gray-400">
                                    <span>Due Date</span>
                                    <span>{feeCalc.dueDate.toLocaleDateString()}</span>
                                </div>
                            </div>
                        </div>

                        {/* Available Credit */}
                        {trustScore && (
                            <div className="flex justify-between text-sm mb-6 px-2">
                                <span className="text-gray-400">Available Credit</span>
                                <span className="text-emerald-400 font-semibold">${trustScore.credit_limit}</span>
                            </div>
                        )}

                        {/* Buttons */}
                        <button
                            onClick={handleApprove}
                            className="w-full py-4 bg-emerald-500 hover:bg-emerald-600 text-white font-semibold rounded-xl transition-colors mb-3"
                        >
                            Approve Payment
                        </button>

                        <button
                            onClick={() => router.back()}
                            className="w-full py-4 bg-gray-800 hover:bg-gray-700 text-white font-semibold rounded-xl transition-colors"
                        >
                            Cancel
                        </button>
                    </motion.div>
                )}

                {/* Processing */}
                {status === 'processing' && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="text-center"
                    >
                        <div className="w-20 h-20 rounded-full bg-emerald-500/20 flex items-center justify-center mx-auto mb-6 pulse-glow">
                            <div className="w-10 h-10 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin" />
                        </div>
                        <h3 className="text-xl font-semibold mb-2">Processing Payment</h3>
                        <p className="text-gray-400">Please wait...</p>
                    </motion.div>
                )}

                {/* Success */}
                {status === 'success' && invoice && feeCalc && (
                    <motion.div
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className="text-center w-full max-w-sm"
                    >
                        <motion.div
                            initial={{ scale: 0 }}
                            animate={{ scale: 1 }}
                            transition={{ type: 'spring', delay: 0.2 }}
                            className="w-20 h-20 rounded-full bg-emerald-500 flex items-center justify-center mx-auto mb-6"
                        >
                            <svg className="w-10 h-10 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                            </svg>
                        </motion.div>

                        <h2 className="text-2xl font-bold mb-2">Payment Approved!</h2>
                        <p className="text-gray-400 mb-6">
                            ${invoice.amount} sent to {invoice.merchant?.business_name}
                        </p>

                        <div className="bg-gray-800 rounded-2xl p-4 mb-6 text-left">
                            <div className="flex justify-between text-sm mb-2">
                                <span className="text-gray-400">Amount Due</span>
                                <span>${feeCalc.totalDue.toFixed(2)}</span>
                            </div>
                            <div className="flex justify-between text-sm">
                                <span className="text-gray-400">Due Date</span>
                                <span>{feeCalc.dueDate.toLocaleDateString()}</span>
                            </div>
                        </div>

                        {explorerUrl ? (
                            <a
                                href={explorerUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="block w-full py-3 bg-gray-800 hover:bg-gray-700 text-emerald-400 font-medium rounded-xl text-center transition-colors mb-3"
                            >
                                View on Arc Explorer ↗
                            </a>
                        ) : transactionId ? (
                            <div className="bg-gray-800 rounded-xl p-4 mb-3 text-center">
                                <p className="text-gray-400 text-sm mb-1">Transaction ID</p>
                                <p className="text-white font-mono text-xs break-all">{transactionId}</p>
                                <p className="text-emerald-400/60 text-xs mt-2">Processing on network</p>
                            </div>
                        ) : null}

                        <button
                            onClick={() => router.push('/dashboard')}
                            className="w-full py-4 bg-emerald-500 hover:bg-emerald-600 text-white font-semibold rounded-xl transition-colors"
                        >
                            Done
                        </button>
                    </motion.div>
                )}

                {/* Error */}
                {status === 'error' && (
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="text-center"
                    >
                        <div className="w-20 h-20 rounded-full bg-red-500/20 flex items-center justify-center mx-auto mb-6">
                            <svg className="w-10 h-10 text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                        </div>

                        <h2 className="text-xl font-bold mb-2">{error || 'Payment Failed'}</h2>
                        {suggestion && (
                            <p className="text-gray-400 mb-6">{suggestion}</p>
                        )}

                        <button
                            onClick={() => router.push('/dashboard')}
                            className="px-8 py-3 bg-gray-800 hover:bg-gray-700 text-white font-semibold rounded-xl transition-colors"
                        >
                            Go to Dashboard
                        </button>
                    </motion.div>
                )}
            </div>
        </div>
    );
}
