'use client';

import { motion, AnimatePresence } from 'framer-motion';

interface CreditIncreaseModalProps {
    isOpen: boolean;
    currentLimit: number;
    newLimit: number;
    reason: string;
    onAccept: () => void;
    onDecline: () => void;
    isLoading?: boolean;
}

export function CreditIncreaseModal({
    isOpen,
    currentLimit,
    newLimit,
    reason,
    onAccept,
    onDecline,
    isLoading = false,
}: CreditIncreaseModalProps) {
    const increaseAmount = newLimit - currentLimit;
    const increasePercent = Math.round((increaseAmount / currentLimit) * 100);

    return (
        <AnimatePresence>
            {isOpen && (
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
                >
                    <motion.div
                        initial={{ scale: 0.9, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        exit={{ scale: 0.9, opacity: 0 }}
                        className="bg-gray-900 rounded-3xl p-6 max-w-sm w-full shadow-2xl border border-gray-700"
                    >
                        {/* Celebration Icon */}
                        <div className="flex justify-center mb-4">
                            <motion.div
                                initial={{ scale: 0 }}
                                animate={{ scale: 1 }}
                                transition={{ type: 'spring', delay: 0.2 }}
                                className="w-20 h-20 rounded-full bg-gradient-to-br from-emerald-500 to-emerald-700 flex items-center justify-center"
                            >
                                <span className="text-4xl">🎉</span>
                            </motion.div>
                        </div>

                        {/* Title */}
                        <h2 className="text-xl font-bold text-center mb-2">
                            Credit Increase Available!
                        </h2>
                        <p className="text-gray-400 text-center text-sm mb-6">
                            You&apos;ve been a great borrower. Here&apos;s a reward.
                        </p>

                        {/* Limit Comparison */}
                        <div className="bg-gray-800 rounded-2xl p-4 mb-4">
                            <div className="flex items-center justify-between mb-3">
                                <div className="text-center flex-1">
                                    <p className="text-gray-500 text-xs uppercase tracking-wider">Current</p>
                                    <p className="text-xl font-bold text-gray-400 line-through">${currentLimit.toFixed(2)}</p>
                                </div>
                                <div className="px-3">
                                    <svg className="w-6 h-6 text-emerald-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                                    </svg>
                                </div>
                                <div className="text-center flex-1">
                                    <p className="text-gray-500 text-xs uppercase tracking-wider">New</p>
                                    <p className="text-2xl font-bold text-emerald-400">${newLimit.toFixed(2)}</p>
                                </div>
                            </div>
                            <div className="flex items-center justify-center gap-2 text-emerald-400">
                                <span className="text-sm font-semibold">+{increasePercent}%</span>
                                <span className="text-xs text-gray-500">(+${increaseAmount.toFixed(2)})</span>
                            </div>
                        </div>

                        {/* Reason */}
                        <div className="text-center text-sm text-gray-400 mb-6 px-2">
                            <span className="text-emerald-400 font-medium">&quot;{reason}&quot;</span>
                        </div>

                        {/* Actions */}
                        <div className="space-y-3">
                            <button
                                onClick={onAccept}
                                disabled={isLoading}
                                className="w-full py-4 bg-emerald-500 hover:bg-emerald-600 disabled:bg-gray-600 text-white font-semibold rounded-xl transition-colors flex items-center justify-center gap-2"
                            >
                                {isLoading ? (
                                    <>
                                        <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                        Updating...
                                    </>
                                ) : (
                                    <>
                                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                        </svg>
                                        Accept Increase
                                    </>
                                )}
                            </button>
                            <button
                                onClick={onDecline}
                                disabled={isLoading}
                                className="w-full py-3 text-gray-400 hover:text-white font-medium transition-colors"
                            >
                                Maybe Later
                            </button>
                        </div>
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>
    );
}
