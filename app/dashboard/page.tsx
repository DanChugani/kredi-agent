'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import Link from 'next/link';
import Image from 'next/image';
import { useAuth } from '@/hooks/useAuth';
import { Loan } from '@/lib/types';
import { getTrustLevelLabel, getTrustLevelColor, isLoanOverdue } from '@/lib/trust';

export default function DashboardPage() {
    const router = useRouter();
    const { user, trustScore, logout, isLoading: authLoading } = useAuth();
    const [loans, setLoans] = useState<Loan[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        if (authLoading) return;

        if (!user) {
            router.push('/');
            return;
        }

        async function fetchLoans() {
            try {
                console.log('Fetching loans for user:', user!.id);
                const res = await fetch(`/api/user/loans?userId=${user!.id}`);
                const data = await res.json();

                console.log('Loans fetched:', data);
                if (!res.ok) throw new Error(data.error || 'Failed to fetch loans');

                if (data.loans) {
                    setLoans(data.loans);
                    console.log('All loans:', data.loans.map((l: Loan) => ({ id: l.id, status: l.status, amount: l.principal })));
                }
            } catch (err) {
                console.error('Error fetching loans:', err);
            } finally {
                setIsLoading(false);
            }
        }

        fetchLoans();
    }, [user, router, authLoading]);

    const activeLoans = loans.filter((l) => l.status === 'active' || l.status === 'overdue');
    console.log('Active loans after filter:', activeLoans);

    // Calculate available credit (credit limit - outstanding total due)
    const outstandingBalance = activeLoans.reduce((sum, loan) => sum + Number(loan.total_due), 0);
    const availableCredit = Math.max(0, (trustScore?.credit_limit || 0) - outstandingBalance);
    const paidLoans = loans.filter((l) => l.status === 'repaid');

    const handleLogout = () => {
        logout();
        router.push('/');
    };

    // Check auth loading first, then check for data
    if (authLoading || !user || !trustScore) {
        return (
            <div className="min-h-screen bg-gray-950 flex items-center justify-center">
                <div className="w-12 h-12 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin" />
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gray-950">
            {/* Header */}
            <div className="p-4 border-b border-gray-800">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <Image
                            src="/icon.png"
                            alt="Kredi"
                            width={40}
                            height={40}
                            className="rounded-lg"
                        />
                        <span className="font-semibold">Kredi</span>
                    </div>
                    <button
                        onClick={handleLogout}
                        className="text-gray-500 hover:text-gray-300 transition-colors"
                    >
                        <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                        </svg>
                    </button>
                </div>
            </div>

            <div className="p-4 mobile-container">
                {/* Credit Card */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="bg-gradient-to-br from-emerald-600 to-emerald-800 rounded-3xl p-6 mb-6 relative overflow-hidden"
                >
                    <div className="absolute top-0 right-0 w-40 h-40 bg-white/10 rounded-full -translate-y-1/2 translate-x-1/2" />
                    <div className="absolute bottom-0 left-0 w-32 h-32 bg-white/5 rounded-full translate-y-1/2 -translate-x-1/2" />

                    <div className="relative z-10">
                        <p className="text-emerald-100 text-sm mb-1">Available Credit</p>
                        <p className="text-4xl font-bold text-white mb-6">${availableCredit.toFixed(2)}</p>

                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-emerald-200 text-xs">Trust Level</p>
                                <p className="text-white font-semibold" style={{ color: getTrustLevelColor(trustScore.score) }}>
                                    {getTrustLevelLabel(trustScore.score)}
                                </p>
                            </div>
                            <div className="text-right">
                                <p className="text-emerald-200 text-xs">Score</p>
                                <p className="text-white font-semibold">{trustScore.score}/1000</p>
                            </div>
                        </div>
                    </div>
                </motion.div>

                {/* Quick Actions */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.1 }}
                    className="grid grid-cols-2 gap-3 mb-6"
                >
                    <Link
                        href="/scan"
                        className="flex flex-col items-center justify-center gap-2 p-4 bg-gray-800 rounded-2xl hover:bg-gray-700 transition-colors"
                    >
                        <div className="w-12 h-12 rounded-xl bg-emerald-500/20 flex items-center justify-center text-emerald-400">
                            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h4M4 12h4m12 0h.01M5 8h2a1 1 0 001-1V5a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1zm12 0h2a1 1 0 001-1V5a1 1 0 00-1-1h-2a1 1 0 00-1 1v2a1 1 0 001 1zM5 20h2a1 1 0 001-1v-2a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1z" />
                            </svg>
                        </div>
                        <span className="text-sm font-medium">Scan QR</span>
                    </Link>

                    {activeLoans.length > 0 ? (
                        <div className="flex flex-col items-center justify-center gap-2 p-4 bg-gray-800 rounded-2xl hover:bg-gray-700 transition-colors cursor-pointer" onClick={() => alert('Repay via mobile money or bank transfer. Contact merchant to confirm cash payments.')}>
                            <div className="w-12 h-12 rounded-xl bg-amber-500/20 flex items-center justify-center text-amber-400">
                                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
                                </svg>
                            </div>
                            <span className="text-sm font-medium">How to Repay</span>
                        </div>
                    ) : (
                        <Link
                            href="/onboard"
                            className="flex flex-col items-center justify-center gap-2 p-4 bg-gray-800 rounded-2xl hover:bg-gray-700 transition-colors"
                        >
                            <div className="w-12 h-12 rounded-xl bg-emerald-500/20 flex items-center justify-center text-emerald-400">
                                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                </svg>
                            </div>
                            <span className="text-sm font-medium">Apply for Credit</span>
                        </Link>
                    )}
                </motion.div>

                {/* Active Loans */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.2 }}
                >
                    <h2 className="text-lg font-semibold mb-3">Active Loans</h2>

                    {isLoading ? (
                        <div className="bg-gray-800 rounded-2xl p-8 flex justify-center">
                            <div className="w-8 h-8 border-3 border-emerald-500 border-t-transparent rounded-full animate-spin" />
                        </div>
                    ) : activeLoans.length === 0 ? (
                        <div className="bg-gray-800 rounded-2xl p-8 text-center">
                            <div className="w-16 h-16 rounded-full bg-gray-700 flex items-center justify-center mx-auto mb-4">
                                <svg className="w-8 h-8 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                                </svg>
                            </div>
                            <p className="text-gray-400">No active loans</p>
                            <p className="text-gray-500 text-sm mt-1">Scan a payment QR to get started</p>
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {activeLoans.map((loan) => {
                                const overdue = isLoanOverdue(loan.due_date);
                                return (
                                    <div
                                        key={loan.id}
                                        className={`bg-gray-800 rounded-2xl p-4 border-l-4 ${overdue ? 'border-red-500' : 'border-emerald-500'
                                            }`}
                                    >
                                        <div className="flex justify-between items-start mb-2">
                                            <div>
                                                <p className="font-semibold">${loan.total_due}</p>
                                                <p className="text-gray-400 text-sm">{loan.merchant?.business_name}</p>
                                            </div>
                                            <span className={`px-2 py-1 rounded-full text-xs font-medium ${overdue
                                                ? 'bg-red-500/20 text-red-400'
                                                : 'bg-emerald-500/20 text-emerald-400'
                                                }`}>
                                                {overdue ? 'Overdue' : 'Active'}
                                            </span>
                                        </div>
                                        <p className="text-gray-500 text-sm">
                                            Due {new Date(loan.due_date).toLocaleDateString()}
                                        </p>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </motion.div>

                {/* Stats */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.3 }}
                    className="mt-6 grid grid-cols-3 gap-3"
                >
                    <div className="bg-gray-800 rounded-2xl p-4 text-center">
                        <p className="text-2xl font-bold">{trustScore.total_loans}</p>
                        <p className="text-gray-500 text-xs">Total Loans</p>
                    </div>
                    <div className="bg-gray-800 rounded-2xl p-4 text-center">
                        <p className="text-2xl font-bold text-emerald-400">{trustScore.successful_repayments}</p>
                        <p className="text-gray-500 text-xs">On Time</p>
                    </div>
                    <div className="bg-gray-800 rounded-2xl p-4 text-center">
                        <p className="text-2xl font-bold text-red-400">{trustScore.late_repayments}</p>
                        <p className="text-gray-500 text-xs">Late</p>
                    </div>
                </motion.div>
            </div>
        </div>
    );
}
