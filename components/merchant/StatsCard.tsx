'use client';

import { motion } from 'framer-motion';
import { ReactNode } from 'react';

interface StatsCardProps {
    label: string;
    value: string | number;
    sublabel?: string;
    icon?: ReactNode;
    trend?: 'up' | 'down' | 'neutral';
    trendValue?: string;
    className?: string;
}

export function StatsCard({
    label,
    value,
    sublabel,
    icon,
    trend,
    trendValue,
    className = '',
}: StatsCardProps) {
    return (
        <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className={`bg-gray-800 rounded-2xl p-5 ${className}`}
        >
            <div className="flex items-start justify-between">
                <div>
                    <p className="text-gray-400 text-sm font-medium">{label}</p>
                    <p className="text-3xl font-bold text-white mt-1">{value}</p>
                    {sublabel && (
                        <p className="text-gray-500 text-sm mt-1">{sublabel}</p>
                    )}
                    {trend && trendValue && (
                        <div className={`flex items-center gap-1 mt-2 text-sm ${trend === 'up' ? 'text-emerald-400' :
                                trend === 'down' ? 'text-red-400' :
                                    'text-gray-400'
                            }`}>
                            {trend === 'up' && (
                                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 10l7-7m0 0l7 7m-7-7v18" />
                                </svg>
                            )}
                            {trend === 'down' && (
                                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 14l-7 7m0 0l-7-7m7 7V3" />
                                </svg>
                            )}
                            <span>{trendValue}</span>
                        </div>
                    )}
                </div>
                {icon && (
                    <div className="p-3 bg-gray-700/50 rounded-xl text-emerald-400">
                        {icon}
                    </div>
                )}
            </div>
        </motion.div>
    );
}
