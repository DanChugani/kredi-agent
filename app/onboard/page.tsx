'use client';

import { useState, useRef, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { PhoneInput } from '@/components/user/PhoneInput';
import { OTPInput } from '@/components/user/OTPInput';
import { ChatBubble, TypingIndicator } from '@/components/user/ChatBubble';
import { useAuth } from '@/hooks/useAuth';
import { useChat, sendOnboardingMessage } from '@/hooks/useChat';

type Step = 'welcome' | 'phone' | 'otp' | 'chat' | 'complete';

function OnboardingContent() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const merchantId = searchParams.get('merchant');

    const [step, setStep] = useState<Step>('welcome');
    const [phone, setPhone] = useState('');
    const [error, setError] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [inputValue, setInputValue] = useState('');

    const { setUser, setTrustScore, setToken } = useAuth();
    const { messages, isLoading: chatLoading, addMessage, setLoading, setComplete, creditLimit, isComplete } = useChat();
    const chatEndRef = useRef<HTMLDivElement>(null);

    // Auto-scroll chat
    useEffect(() => {
        chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages, chatLoading]);

    // Start chat with greeting
    useEffect(() => {
        if (step === 'chat' && messages.length === 0) {
            addMessage('assistant', "Hi there! 👋 I'm Kredi, your micro-credit assistant.\n\nI help people like you get small loans instantly - no credit history needed. Let's get you set up!\n\nTo start, what kind of work do you do?");
        }
    }, [step, messages.length, addMessage]);

    const handleSendOtp = async () => {
        setIsLoading(true);
        setError(null);

        try {
            const res = await fetch('/api/auth/send-otp', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ phone }),
            });

            const data = await res.json();

            if (!res.ok) {
                throw new Error(data.error || 'Failed to send code');
            }

            // For demo: show OTP in console
            if (data.demo_otp) {
                console.log(`Demo OTP: ${data.demo_otp}`);
            }

            setStep('otp');
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Something went wrong');
        } finally {
            setIsLoading(false);
        }
    };

    const handleVerifyOtp = async (otp: string) => {
        setIsLoading(true);
        setError(null);

        try {
            const res = await fetch('/api/auth/verify-otp', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ phone, otp }),
            });

            const data = await res.json();

            if (!res.ok) {
                throw new Error(data.error || 'Invalid code');
            }

            setUser(data.user);
            setTrustScore(data.trustScore);
            setToken(data.token);

            if (data.isNewUser) {
                setStep('chat');
            } else {
                router.push('/dashboard');
            }
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Invalid code');
        } finally {
            setIsLoading(false);
        }
    };

    const handleSendMessage = async () => {
        if (!inputValue.trim() || chatLoading) return;

        const message = inputValue.trim();
        setInputValue('');
        addMessage('user', message);
        setLoading(true);

        try {
            const { user } = useAuth.getState();
            if (!user) throw new Error('Not authenticated');

            const result = await sendOnboardingMessage(
                user.id,
                message,
                messages,
                merchantId || undefined
            );

            addMessage('assistant', result.response);

            if (result.isComplete && result.creditLimit) {
                setComplete(true, result.creditLimit);
                setStep('complete');
            }
        } catch (err) {
            addMessage('assistant', "I'm having trouble right now. Please try again.");
            console.error('Chat error:', err);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-gray-950 flex flex-col">
            <AnimatePresence mode="wait">
                {/* Welcome Step */}
                {step === 'welcome' && (
                    <motion.div
                        key="welcome"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="flex-1 flex flex-col items-center justify-center p-6"
                    >
                        <motion.div
                            initial={{ scale: 0.8 }}
                            animate={{ scale: 1 }}
                            transition={{ delay: 0.2 }}
                            className="w-24 h-24 rounded-3xl bg-gradient-to-br from-emerald-400 to-emerald-600 flex items-center justify-center mb-8 shadow-lg shadow-emerald-500/20"
                        >
                            <span className="text-5xl font-bold text-white">K</span>
                        </motion.div>

                        <motion.h1
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.3 }}
                            className="text-3xl font-bold text-center mb-3"
                        >
                            Welcome to Kredi
                        </motion.h1>

                        <motion.p
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.4 }}
                            className="text-gray-400 text-center mb-12 max-w-xs"
                        >
                            Get instant credit for your purchases. Start with $10 and grow your limit.
                        </motion.p>

                        <motion.button
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.5 }}
                            onClick={() => setStep('phone')}
                            className="w-full max-w-xs py-4 bg-emerald-500 hover:bg-emerald-600 text-white font-semibold rounded-xl transition-colors"
                        >
                            Let's Get Started
                        </motion.button>
                    </motion.div>
                )}

                {/* Phone Step */}
                {step === 'phone' && (
                    <motion.div
                        key="phone"
                        initial={{ opacity: 0, x: 50 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -50 }}
                        className="flex-1 flex flex-col items-center justify-center p-6"
                    >
                        <h2 className="text-2xl font-bold mb-2">Enter Your Phone</h2>
                        <p className="text-gray-400 text-center mb-8">
                            We'll send you a verification code
                        </p>

                        <PhoneInput
                            value={phone}
                            onChange={setPhone}
                            onSubmit={handleSendOtp}
                            isLoading={isLoading}
                            error={error}
                        />

                        <button
                            onClick={() => setStep('welcome')}
                            className="mt-6 text-gray-500 hover:text-gray-300 transition-colors"
                        >
                            Back
                        </button>
                    </motion.div>
                )}

                {/* OTP Step */}
                {step === 'otp' && (
                    <motion.div
                        key="otp"
                        initial={{ opacity: 0, x: 50 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -50 }}
                        className="flex-1 flex flex-col items-center justify-center p-6"
                    >
                        <h2 className="text-2xl font-bold mb-2">Enter Code</h2>
                        <p className="text-gray-400 text-center mb-8">
                            Sent to {phone}
                        </p>

                        <OTPInput
                            onComplete={handleVerifyOtp}
                            isLoading={isLoading}
                            error={error}
                            onResend={handleSendOtp}
                        />

                        <button
                            onClick={() => setStep('phone')}
                            className="mt-6 text-gray-500 hover:text-gray-300 transition-colors"
                        >
                            Change number
                        </button>
                    </motion.div>
                )}

                {/* Chat Step */}
                {step === 'chat' && (
                    <motion.div
                        key="chat"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="flex-1 flex flex-col"
                    >
                        {/* Header */}
                        <div className="p-4 border-b border-gray-800 flex items-center gap-3">
                            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-emerald-400 to-emerald-600 flex items-center justify-center">
                                <span className="text-lg font-bold text-white">K</span>
                            </div>
                            <div>
                                <h3 className="font-semibold">Kredi</h3>
                                <p className="text-xs text-emerald-400">Online</p>
                            </div>
                        </div>

                        {/* Messages */}
                        <div className="flex-1 overflow-y-auto p-4 hide-scrollbar">
                            {messages.map((msg) => (
                                <ChatBubble key={msg.id} message={msg} />
                            ))}
                            {chatLoading && <TypingIndicator />}
                            <div ref={chatEndRef} />
                        </div>

                        {/* Input */}
                        <div className="p-4 border-t border-gray-800 safe-area-pb">
                            <div className="flex gap-2">
                                <input
                                    type="text"
                                    value={inputValue}
                                    onChange={(e) => setInputValue(e.target.value)}
                                    onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
                                    placeholder="Type a message..."
                                    className="flex-1 px-4 py-3 bg-gray-800 border border-gray-700 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                                    disabled={chatLoading}
                                />
                                <button
                                    onClick={handleSendMessage}
                                    disabled={!inputValue.trim() || chatLoading}
                                    className="px-4 py-3 bg-emerald-500 hover:bg-emerald-600 disabled:bg-gray-600 text-white rounded-xl transition-colors"
                                >
                                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                                    </svg>
                                </button>
                            </div>
                        </div>
                    </motion.div>
                )}

                {/* Complete Step */}
                {step === 'complete' && (
                    <motion.div
                        key="complete"
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className="flex-1 flex flex-col items-center justify-center p-6"
                    >
                        <motion.div
                            initial={{ scale: 0 }}
                            animate={{ scale: 1 }}
                            transition={{ type: 'spring', delay: 0.2 }}
                            className="w-24 h-24 rounded-full bg-emerald-500 flex items-center justify-center mb-8"
                        >
                            <svg className="w-12 h-12 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                            </svg>
                        </motion.div>

                        <h2 className="text-2xl font-bold mb-2">You're All Set! 🎉</h2>
                        <p className="text-gray-400 text-center mb-4">
                            Your Kredi account is ready
                        </p>

                        <div className="bg-gray-800 rounded-2xl p-6 mb-8 text-center">
                            <p className="text-gray-400 text-sm mb-1">Your Credit Limit</p>
                            <p className="text-4xl font-bold text-emerald-400">${creditLimit}</p>
                            <p className="text-gray-500 text-sm mt-2">
                                Repay on time to increase your limit
                            </p>
                        </div>

                        <button
                            onClick={() => router.push('/dashboard')}
                            className="w-full max-w-xs py-4 bg-emerald-500 hover:bg-emerald-600 text-white font-semibold rounded-xl transition-colors"
                        >
                            Go to Dashboard
                        </button>

                        <p className="text-gray-500 text-sm mt-4 text-center">
                            Scan a payment QR to make your first purchase
                        </p>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}

export default function OnboardingPage() {
    return (
        <Suspense fallback={
            <div className="min-h-screen bg-gray-950 flex items-center justify-center">
                <div className="w-12 h-12 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin" />
            </div>
        }>
            <OnboardingContent />
        </Suspense>
    );
}
