'use client';

import { ReactNode } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import { useMerchantAuth } from '@/hooks/useAuth';
import { BottomNav } from '@/components/merchant/BottomNav';

interface MerchantLayoutProps {
    children: ReactNode;
}

const navItems = [
    { href: '/merchant/dashboard', label: 'Dashboard', icon: 'home' },
    { href: '/merchant/invoice/new', label: 'New Invoice', icon: 'plus' },
    { href: '/merchant/repayments', label: 'Repayments', icon: 'check' },
];

export function MerchantLayout({ children }: MerchantLayoutProps) {
    const pathname = usePathname();
    const router = useRouter();
    const { businessName, logout } = useMerchantAuth();

    const handleLogout = () => {
        logout();
        router.push('/merchant/login');
    };

    const renderIcon = (icon: string, className = 'w-5 h-5') => {
        switch (icon) {
            case 'home':
                return (
                    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
                    </svg>
                );
            case 'plus':
                return (
                    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                    </svg>
                );
            case 'check':
                return (
                    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                );
            default:
                return null;
        }
    };

    return (
        <div className="min-h-screen bg-gray-950">
            {/* Desktop Sidebar - hidden on mobile */}
            <aside className="hidden md:fixed md:inset-y-0 md:flex md:w-64 md:flex-col">
                <div className="flex flex-col flex-grow bg-gray-900 border-r border-gray-800 pt-5 pb-4 overflow-y-auto">
                    {/* Logo */}
                    <div className="flex items-center gap-3 px-4 mb-8">
                        <Image
                            src="/icon.png"
                            alt="Kredi"
                            width={40}
                            height={40}
                            className="rounded-lg"
                        />
                        <div>
                            <span className="font-bold text-lg">Kredi</span>
                            <p className="text-xs text-gray-500">Merchant Portal</p>
                        </div>
                    </div>

                    {/* Business Name */}
                    <div className="px-4 mb-6">
                        <p className="text-xs text-gray-500 uppercase tracking-wider mb-1">Business</p>
                        <p className="font-semibold text-emerald-400 truncate">{businessName || 'Loading...'}</p>
                    </div>

                    {/* Navigation */}
                    <nav className="flex-1 px-2 space-y-1">
                        {navItems.map((item) => {
                            const isActive = pathname === item.href;
                            return (
                                <Link
                                    key={item.href}
                                    href={item.href}
                                    className={`flex items-center gap-3 px-3 py-3 rounded-xl text-sm font-medium transition-colors ${isActive
                                            ? 'bg-emerald-500/20 text-emerald-400'
                                            : 'text-gray-400 hover:bg-gray-800 hover:text-white'
                                        }`}
                                >
                                    {renderIcon(item.icon)}
                                    {item.label}
                                </Link>
                            );
                        })}
                    </nav>

                    {/* Logout */}
                    <div className="px-2 mt-auto">
                        <button
                            onClick={handleLogout}
                            className="flex items-center gap-3 px-3 py-3 w-full rounded-xl text-sm font-medium text-gray-400 hover:bg-gray-800 hover:text-white transition-colors"
                        >
                            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                            </svg>
                            Sign Out
                        </button>
                    </div>
                </div>
            </aside>

            {/* Main content area */}
            <div className="md:pl-64">
                {/* Mobile header - hidden on desktop */}
                <header className="md:hidden sticky top-0 z-10 bg-gray-950 border-b border-gray-800 p-4">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                            <Image
                                src="/icon.png"
                                alt="Kredi"
                                width={32}
                                height={32}
                                className="rounded-lg"
                            />
                            <span className="font-semibold">{businessName}</span>
                        </div>
                        <button
                            onClick={handleLogout}
                            className="p-2 text-gray-500 hover:text-gray-300 transition-colors"
                        >
                            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                            </svg>
                        </button>
                    </div>
                </header>

                {/* Page content */}
                <main className="pb-24 md:pb-8">
                    <div className="max-w-6xl mx-auto">
                        {children}
                    </div>
                </main>

                {/* Mobile bottom nav - hidden on desktop */}
                <div className="md:hidden">
                    <BottomNav />
                </div>
            </div>
        </div>
    );
}
