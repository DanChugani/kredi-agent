'use client';

import { useState, useRef, useEffect } from 'react';
import { motion } from 'framer-motion';

interface OTPInputProps {
    length?: number;
    onComplete: (otp: string) => void;
    isLoading?: boolean;
    error?: string | null;
    onResend?: () => void;
}

export function OTPInput({
    length = 6,
    onComplete,
    isLoading = false,
    error = null,
    onResend,
}: OTPInputProps) {
    const [otp, setOtp] = useState<string[]>(Array(length).fill(''));
    const [canResend, setCanResend] = useState(false);
    const [countdown, setCountdown] = useState(30);
    const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

    // Countdown timer for resend
    useEffect(() => {
        if (countdown > 0) {
            const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
            return () => clearTimeout(timer);
        } else {
            setCanResend(true);
        }
    }, [countdown]);

    const handleChange = (index: number, value: string) => {
        if (isLoading) return;

        // Only allow digits
        const digit = value.replace(/\D/g, '').slice(-1);

        const newOtp = [...otp];
        newOtp[index] = digit;
        setOtp(newOtp);

        // Auto-advance to next input
        if (digit && index < length - 1) {
            inputRefs.current[index + 1]?.focus();
        }

        // Check if complete
        const fullOtp = newOtp.join('');
        if (fullOtp.length === length) {
            onComplete(fullOtp);
        }
    };

    const handleKeyDown = (index: number, e: React.KeyboardEvent) => {
        if (e.key === 'Backspace' && !otp[index] && index > 0) {
            inputRefs.current[index - 1]?.focus();
        }
    };

    const handlePaste = (e: React.ClipboardEvent) => {
        e.preventDefault();
        const pastedData = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, length);

        const newOtp = [...otp];
        for (let i = 0; i < pastedData.length; i++) {
            newOtp[i] = pastedData[i];
        }
        setOtp(newOtp);

        if (pastedData.length === length) {
            onComplete(pastedData);
        } else {
            inputRefs.current[pastedData.length]?.focus();
        }
    };

    const handleResend = () => {
        if (canResend && onResend) {
            onResend();
            setCanResend(false);
            setCountdown(30);
        }
    };

    return (
        <div className="flex flex-col items-center gap-6">
            <div className="flex gap-3">
                {otp.map((digit, index) => (
                    <motion.input
                        key={index}
                        ref={(el) => { inputRefs.current[index] = el; }}
                        type="text"
                        inputMode="numeric"
                        maxLength={1}
                        value={digit}
                        onChange={(e) => handleChange(index, e.target.value)}
                        onKeyDown={(e) => handleKeyDown(index, e)}
                        onPaste={handlePaste}
                        disabled={isLoading}
                        initial={{ scale: 0.9, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        transition={{ delay: index * 0.05 }}
                        className={`w-12 h-14 text-center text-2xl font-bold rounded-xl border-2 bg-gray-800 text-white transition-all focus:outline-none ${error
                                ? 'border-red-500'
                                : digit
                                    ? 'border-emerald-500'
                                    : 'border-gray-600 focus:border-emerald-500'
                            } ${isLoading ? 'opacity-50' : ''}`}
                    />
                ))}
            </div>

            {error && (
                <motion.p
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="text-red-400 text-sm"
                >
                    {error}
                </motion.p>
            )}

            {isLoading && (
                <div className="flex items-center gap-2 text-gray-400">
                    <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                    <span>Verifying...</span>
                </div>
            )}

            {onResend && (
                <button
                    type="button"
                    onClick={handleResend}
                    disabled={!canResend || isLoading}
                    className={`text-sm ${canResend
                            ? 'text-emerald-400 hover:text-emerald-300'
                            : 'text-gray-500'
                        } transition-colors`}
                >
                    {canResend ? "Didn't receive the code? Resend" : `Resend code in ${countdown}s`}
                </button>
            )}
        </div>
    );
}
