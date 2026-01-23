import { create } from 'zustand';
import { ChatMessage } from '@/lib/types';
import { v4 as uuidv4 } from 'uuid';

interface ChatState {
    messages: ChatMessage[];
    isLoading: boolean;
    isComplete: boolean;
    creditLimit: number | null;
    addMessage: (role: 'user' | 'assistant', content: string) => void;
    setLoading: (loading: boolean) => void;
    setComplete: (complete: boolean, creditLimit?: number) => void;
    reset: () => void;
}

export const useChat = create<ChatState>((set) => ({
    messages: [],
    isLoading: false,
    isComplete: false,
    creditLimit: null,
    addMessage: (role, content) =>
        set((state) => ({
            messages: [
                ...state.messages,
                {
                    id: uuidv4(),
                    role,
                    content,
                    timestamp: new Date(),
                },
            ],
        })),
    setLoading: (isLoading) => set({ isLoading }),
    setComplete: (isComplete, creditLimit) => set({ isComplete, creditLimit }),
    reset: () => set({ messages: [], isLoading: false, isComplete: false, creditLimit: null }),
}));

// Send message to onboarding API
export async function sendOnboardingMessage(
    userId: string,
    message: string,
    conversationHistory: ChatMessage[],
    merchantId?: string
): Promise<{
    response: string;
    isComplete: boolean;
    creditLimit?: number;
}> {
    const res = await fetch('/api/chat/onboarding', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            userId,
            message,
            conversationHistory,
            merchantId,
        }),
    });

    if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.error || `Failed to send message (${res.status})`);
    }

    return res.json();
}
