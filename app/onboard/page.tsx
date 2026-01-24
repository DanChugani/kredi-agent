'use client';

import { useState, useRef, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import Image from 'next/image';
import { PhoneInput } from '@/components/user/PhoneInput';
import { OTPInput } from '@/components/user/OTPInput';
import { ChatBubble, TypingIndicator } from '@/components/user/ChatBubble';
import { useAuth } from '@/hooks/useAuth';
import { useChat, sendOnboardingMessage } from '@/hooks/useChat';
import { COUNTRIES, Country } from '@/lib/countries';

type Step = 'welcome' | 'phone' | 'otp' | 'profile' | 'chat' | 'complete';

function OnboardingContent() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const merchantId = searchParams.get('merchant');

    const [step, setStep] = useState<Step>('welcome');
    const [phone, setPhone] = useState('');
    const [name, setName] = useState('');
    const [workType, setWorkType] = useState('');
    const [income, setIncome] = useState('');
    const [countryCode, setCountryCode] = useState('');
    const [error, setError] = useState<string | null>(null);

    // Initial country detection for default selection
    useEffect(() => {
        fetch('/api/geo')
            .then(res => res.json())
            .then(data => {
                const detected = COUNTRIES.find(c => c.code === data.calling_code);
                if (detected) setCountryCode(detected.code); // Store call prefix to match phone
            })
            .catch(() => { }); // Silent fail
    }, []);
    const [isLoading, setIsLoading] = useState(false);
    const [inputValue, setInputValue] = useState('');

    const { user, trustScore, setUser, setTrustScore, setToken } = useAuth();
    const { messages, isLoading: chatLoading, addMessage, setLoading, setComplete, creditLimit, isComplete, reset: resetChat } = useChat();
    const chatEndRef = useRef<HTMLDivElement>(null);

    // If user is already logged in with credit, redirect to dashboard
    // If logged in but no credit, check profile completion via API
    useEffect(() => {
        if (user && step === 'welcome') {
            if (trustScore && trustScore.credit_limit > 0) {
                // User has credit, send to dashboard
                router.push('/dashboard');
            } else {
                // Check if profile is complete by fetching from API
                fetch('/api/user/profile-status', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ userId: user.id })
                })
                    .then(res => res.json())
                    .then(data => {
                        if (!data.profileComplete) {
                            // Profile not complete - go to form
                            setStep('profile');
                        } else {
                            // Profile complete - go to chat for credit
                            resetChat();
                            setStep('chat');
                        }
                    })
                    .catch(() => {
                        // On error, default to profile form
                        setStep('profile');
                    });
            }
        }
    }, [user, trustScore, step, resetChat, router]);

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

            // For demo: show OTP in console and alert
            if (data.demo_otp) {
                console.log(`Demo OTP: ${data.demo_otp}`);
                // Temporary hackathon helper
                alert(`Your verification code is: ${data.demo_otp}`);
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

            if (data.isNewUser || !data.profileComplete) {
                // New users or users without complete profile go to profile form
                setStep('profile');
            } else if (!data.trustScore?.credit_limit) {
                // Returning user with complete profile but no credit - go to chat
                resetChat();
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

    const handleSaveProfile = async () => {
        if (!name.trim()) {
            setError('Please enter your name');
            return;
        }
        if (!workType) {
            setError('Please select your work type');
            return;
        }
        if (!income || isNaN(Number(income))) {
            setError('Please enter a valid weekly income');
            return;
        }
        if (!countryCode) {
            setError('Please select your country');
            return;
        }

        setIsLoading(true);
        // Don't clear error here if it's the country mismatch warning
        if (!error?.includes('Note:')) setError(null);

        const selectedCountry = COUNTRIES.find(c => c.code === countryCode);

        try {
            const res = await fetch('/api/auth/update-profile', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    userId: user?.id,
                    name,
                    workType,
                    income,
                    country: selectedCountry?.country,
                    currency: selectedCountry?.currency
                }),
            });

            if (!res.ok) throw new Error('Failed to update profile');

            const data = await res.json();
            setUser(data.user);
            setStep('chat');
        } catch (err) {
            setError('An error occurred. Please try again.');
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

                // Update global trust score with new limit
                const { trustScore } = useAuth.getState();
                if (trustScore) {
                    setTrustScore({
                        ...trustScore,
                        credit_limit: result.creditLimit
                    });
                }

                setStep('complete');
            }
        } catch (err) {
            const errorMessage = err instanceof Error ? err.message : 'Unknown error';
            addMessage('assistant', `I'm having trouble right now. Please try again. (${errorMessage})`);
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
                            className="mb-8"
                        >
                            <Image
                                src="/icon.png"
                                alt="Kredi"
                                width={96}
                                height={96}
                                className="rounded-3xl shadow-lg"
                            />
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

                {/* Profile Step */}
                {step === 'profile' && (
                    <motion.div
                        key="profile"
                        initial={{ opacity: 0, x: 50 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -50 }}
                        className="flex-1 flex flex-col items-center justify-center p-6 w-full max-w-md mx-auto"
                    >
                        <h2 className="text-2xl font-bold mb-2">Tell us about yourself</h2>
                        <p className="text-gray-400 text-center mb-8">
                            Help us build your trust score
                        </p>

                        <div className="w-full space-y-4">
                            <div>
                                <label className="block text-sm text-gray-400 mb-1 ml-1">Full Name</label>
                                <input
                                    type="text"
                                    value={name}
                                    onChange={(e) => setName(e.target.value)}
                                    placeholder="Enter your name"
                                    className="w-full px-4 py-3 bg-gray-800 border border-gray-700 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                                />
                            </div>

                            <div>
                                <label className="block text-sm text-gray-400 mb-1 ml-1">Work Type</label>
                                <select
                                    value={workType}
                                    onChange={(e) => setWorkType(e.target.value)}
                                    className="w-full px-4 py-3 bg-gray-800 border border-gray-700 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-emerald-500 appearance-none"
                                >
                                    <option value="" disabled>Select work type</option>
                                    <option value="salaried">Salaried Employee</option>
                                    <option value="self_employed">Self-Employed / Business</option>
                                    <option value="gig_worker">Gig Worker (Uber, Rappi, etc)</option>
                                    <option value="student">Student</option>
                                    <option value="unemployed">Looking for work</option>
                                </select>
                            </div>

                            <div>
                                <label className="block text-sm text-gray-400 mb-1 ml-1">Country</label>
                                <select
                                    value={countryCode}
                                    onChange={(e) => {
                                        setCountryCode(e.target.value);
                                        // Phone validation warning
                                        const selectedCountry = COUNTRIES.find(c => c.code === e.target.value);
                                        if (selectedCountry && !phone.startsWith(selectedCountry.code)) {
                                            setError(`Note: Your phone (${phone}) doesn't match ${selectedCountry.name}. We may not be able to approve you.`);
                                        } else {
                                            setError(null);
                                        }
                                    }}
                                    className="w-full px-4 py-3 bg-gray-800 border border-gray-700 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-emerald-500 appearance-none"
                                >
                                    <option value="" disabled>Select country</option>
                                    {COUNTRIES.map(c => (
                                        <option key={c.country} value={c.code}>
                                            {c.flag} {c.name}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label className="block text-sm text-gray-400 mb-1 ml-1">Avg. Weekly Income</label>
                                <div className="relative">
                                    <span className="absolute left-4 top-3 text-gray-500">
                                        {COUNTRIES.find(c => c.code === countryCode)?.currency || '$'}
                                    </span>
                                    <input
                                        type="number"
                                        value={income}
                                        onChange={(e) => setIncome(e.target.value)}
                                        placeholder="e.g. 50"
                                        className="w-full pl-12 pr-4 py-3 bg-gray-800 border border-gray-700 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                                    />
                                </div>
                            </div>
                        </div>

                        {error && (
                            <p className="text-red-400 text-sm mt-4 text-center">{error}</p>
                        )}

                        <button
                            onClick={handleSaveProfile}
                            disabled={isLoading}
                            className="w-full mt-8 py-4 bg-emerald-500 hover:bg-emerald-600 disabled:opacity-50 text-white font-semibold rounded-xl transition-colors flex items-center justify-center gap-2"
                        >
                            {isLoading ? (
                                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                            ) : (
                                'Continue'
                            )}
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
                            <Image
                                src="/icon.png"
                                alt="Kredi"
                                width={40}
                                height={40}
                                className="rounded-lg"
                            />
                            <div>
                                <h3 className="font-semibold">Kredi</h3>
                                <p className="text-xs text-[#f5c211]">Online</p>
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
