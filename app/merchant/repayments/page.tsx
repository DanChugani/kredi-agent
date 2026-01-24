'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { useMerchantAuth } from '@/hooks/useAuth';
import { MerchantLayout } from '@/components/merchant/MerchantLayout';
import { Loan } from '@/lib/types';

export default function RepaymentPage() {
    const router = useRouter();
    const { merchantId } = useMerchantAuth();

    const [loans, setLoans] = useState<Loan[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [confirming, setConfirming] = useState<string | null>(null);
    const [showSuccess, setShowSuccess] = useState<string | null>(null);

    useEffect(() => {
        if (!merchantId) {
            router.push('/merchant/login');
            return;
        }

        fetchPendingLoans();
    }, [merchantId, router]);

    const fetchPendingLoans = async () => {
        try {
            const res = await fetch(`/api/repayment/pending?merchantId=${merchantId}`);
            const data = await res.json();
            setLoans(data.loans || []);
        } catch (err) {
            console.error('Failed to fetch loans:', err);
        } finally {
            setIsLoading(false);
        }
    };

    const handleConfirm = async (loanId: string) => {
        setConfirming(loanId);

        try {
            const res = await fetch('/api/repayment/confirm', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    loanId,
                    merchantId,
                }),
            });

            if (!res.ok) {
                throw new Error('Failed to confirm repayment');
            }

            setShowSuccess(loanId);
            setTimeout(() => {
                setLoans((prev) => prev.filter((l) => l.id !== loanId));
                setShowSuccess(null);
            }, 2000);
        } catch (err) {
            console.error('Failed to confirm:', err);
        } finally {
            setConfirming(null);
        }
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
                {/* Page Title */}
                <div className="mb-6 md:mb-8">
                    <h1 className="text-xl md:text-2xl font-bold">Confirm Repayments</h1>
                    <p className="text-gray-400 text-sm md:text-base mt-1">
                        Confirm when customers pay cash. This updates their credit.
                    </p>
                </div>

                {isLoading ? (
                    <div className="flex justify-center py-12">
                        <div className="w-12 h-12 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin" />
                    </div>
                ) : loans.length === 0 ? (
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="bg-gray-800 rounded-2xl p-8 text-center max-w-md mx-auto"
                    >
                        <div className="w-16 h-16 rounded-full bg-gray-700 flex items-center justify-center mx-auto mb-4">
                            <svg className="w-8 h-8 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                        </div>
                        <p className="text-gray-400">No pending repayments</p>
                        <p className="text-gray-500 text-sm mt-1">
                            All caught up!
                        </p>
                    </motion.div>
                ) : (
                    <>
                        {/* Desktop table view */}
                        <div className="hidden md:block">
                            <div className="bg-gray-800 rounded-2xl overflow-hidden">
                                <table className="w-full">
                                    <thead className="bg-gray-900/50">
                                        <tr>
                                            <th className="px-6 py-4 text-left text-sm font-semibold text-gray-400">Amount Due</th>
                                            <th className="px-6 py-4 text-left text-sm font-semibold text-gray-400">Due Date</th>
                                            <th className="px-6 py-4 text-left text-sm font-semibold text-gray-400">Customer</th>
                                            <th className="px-6 py-4 text-right text-sm font-semibold text-gray-400">Action</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-700">
                                        <AnimatePresence>
                                            {loans.map((loan) => (
                                                <motion.tr
                                                    key={loan.id}
                                                    initial={{ opacity: 0 }}
                                                    animate={{ opacity: 1 }}
                                                    exit={{ opacity: 0, x: -100 }}
                                                    className="hover:bg-gray-700/30 transition-colors"
                                                >
                                                    <td className="px-6 py-4">
                                                        <span className="text-lg font-bold">${loan.total_due}</span>
                                                    </td>
                                                    <td className="px-6 py-4 text-gray-400">
                                                        {new Date(loan.due_date).toLocaleDateString()}
                                                    </td>
                                                    <td className="px-6 py-4">
                                                        <span className="font-mono text-gray-400">
                                                            ****{(loan as Loan & { user?: { phone: string } }).user?.phone?.slice(-4) || '****'}
                                                        </span>
                                                    </td>
                                                    <td className="px-6 py-4 text-right">
                                                        {showSuccess === loan.id ? (
                                                            <span className="inline-flex items-center gap-2 text-emerald-400 font-semibold">
                                                                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                                                </svg>
                                                                Confirmed!
                                                            </span>
                                                        ) : (
                                                            <button
                                                                onClick={() => handleConfirm(loan.id)}
                                                                disabled={confirming === loan.id}
                                                                className="px-4 py-2 bg-emerald-500 hover:bg-emerald-600 disabled:bg-gray-600 text-white font-semibold rounded-lg transition-colors inline-flex items-center gap-2"
                                                            >
                                                                {confirming === loan.id ? (
                                                                    <>
                                                                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                                                        Confirming...
                                                                    </>
                                                                ) : (
                                                                    <>
                                                                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                                                        </svg>
                                                                        Confirm
                                                                    </>
                                                                )}
                                                            </button>
                                                        )}
                                                    </td>
                                                </motion.tr>
                                            ))}
                                        </AnimatePresence>
                                    </tbody>
                                </table>
                            </div>
                        </div>

                        {/* Mobile card view */}
                        <div className="md:hidden space-y-4">
                            <AnimatePresence>
                                {loans.map((loan) => (
                                    <motion.div
                                        key={loan.id}
                                        initial={{ opacity: 0, y: 20 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        exit={{ opacity: 0, x: -100 }}
                                        className="bg-gray-800 rounded-2xl p-4"
                                    >
                                        {showSuccess === loan.id ? (
                                            <div className="flex items-center justify-center gap-3 py-4">
                                                <motion.div
                                                    initial={{ scale: 0 }}
                                                    animate={{ scale: 1 }}
                                                    className="w-10 h-10 rounded-full bg-emerald-500 flex items-center justify-center"
                                                >
                                                    <svg className="w-6 h-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                                    </svg>
                                                </motion.div>
                                                <span className="text-emerald-400 font-semibold">Confirmed!</span>
                                            </div>
                                        ) : (
                                            <>
                                                <div className="flex justify-between items-start mb-4">
                                                    <div>
                                                        <p className="text-2xl font-bold">${loan.total_due}</p>
                                                        <p className="text-gray-500 text-sm">
                                                            Due {new Date(loan.due_date).toLocaleDateString()}
                                                        </p>
                                                    </div>
                                                    <div className="text-right">
                                                        <p className="text-gray-400 text-sm">Customer</p>
                                                        <p className="font-mono text-sm">
                                                            {(loan as Loan & { user?: { phone: string } }).user?.phone?.slice(-4) || '****'}
                                                        </p>
                                                    </div>
                                                </div>

                                                <button
                                                    onClick={() => handleConfirm(loan.id)}
                                                    disabled={confirming === loan.id}
                                                    className="w-full py-3 bg-emerald-500 hover:bg-emerald-600 disabled:bg-gray-600 text-white font-semibold rounded-xl transition-colors flex items-center justify-center gap-2"
                                                >
                                                    {confirming === loan.id ? (
                                                        <>
                                                            <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                                            <span>Confirming...</span>
                                                        </>
                                                    ) : (
                                                        <>
                                                            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                                            </svg>
                                                            <span>Confirm Cash Received</span>
                                                        </>
                                                    )}
                                                </button>
                                            </>
                                        )}
                                    </motion.div>
                                ))}
                            </AnimatePresence>
                        </div>
                    </>
                )}
            </div>
        </MerchantLayout>
    );
}
