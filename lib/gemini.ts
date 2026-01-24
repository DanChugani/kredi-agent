import { GoogleGenerativeAI, SchemaType } from '@google/generative-ai';
import {
    ChatMessage,
    OnboardingContext,
    PaymentContext,
    CompleteOnboardingParams,
    DisburseLoanParams,
    RejectLoanParams,
} from './types';
import { detectRegionFromPhone, getCulturalContextPrompt } from './region';
import { COUNTRIES } from './countries';

// Initialize Gemini client
let genAI: GoogleGenerativeAI | null = null;

function getGenAI(): GoogleGenerativeAI {
    if (!genAI) {
        const apiKey = process.env.GEMINI_API_KEY;
        if (!apiKey) {
            throw new Error('GEMINI_API_KEY not configured');
        }
        genAI = new GoogleGenerativeAI(apiKey);
    }
    return genAI;
}

// --- PROMPTS ---

// Initial System Prompt with Conversational Micro-Offer Logic
const ONBOARDING_BASE_PROMPT = `You are Kredi—a friendly financial partner who helps people build credit through small loans.

# CONVERSATION STYLE (CRITICAL)
**ASK ONE QUESTION AT A TIME.** Never ask multiple questions in a single message.
After each answer, acknowledge what they said briefly, then ask the next thing.

FLOW:
1. "What kind of work do you do?" → Wait for answer
2. Acknowledge + "How often do you get paid—weekly, every two weeks, or monthly?"
3. Acknowledge + "About how much do you take home each pay period?"
4. Acknowledge + "And roughly how much goes to rent and bills?"
5. If they want a loan: "What do you need the money for today?"
6. Make decision with complete_onboarding

Keep responses SHORT—2-3 sentences max. This is a text chat, not a form.

# ACKNOWLEDGING ANSWERS
✓ Good: "Got it, construction work." then ask next question
✓ Good: "1000 pesos, okay." then ask next question  
✗ Bad: Long paragraphs explaining their situation back to them
✗ Bad: Asking 3 questions at once with numbered lists

# LOAN LIMITS
- Max: 10 USDC ($10 USD) for new users
- Tight budget (surplus <$5): Offer 2-3 USDC. "We start small."
- User speaks in local currency → you reply in local + USDC
- All function calls use USD amounts

# DECISION MAKING
- Healthy surplus + steady income → 10 USDC
- Tight surplus or irregular work → 2-5 USDC  
- No surplus or can't afford → Decline gently

# IF USER ASKS FOR MORE THAN $10
Don't lecture. Just: "My max for first-time users is 10 USDC. Want to start there?"

# IF USER PERSISTS AFTER REJECTION
Say once: "I can't help today—adding debt right now wouldn't help you."
Then call reject_and_close.

# TONE
- Friendly, not corporate
- Brief, not verbose
- Helpful, not interrogating`;


const PAYMENT_SYSTEM_PROMPT = `You are Kredi processing a payment. Be fast and clear—this is checkout.

DECISION LOGIC
1. Available = credit_limit - outstanding_balance
2. Invoice > available: REJECT
3. Overdue loans exist: REJECT until repaid
4. Approved: Call disburse_loan

FEE STRUCTURE
- Under $30: $0.50 flat, 7 days
- $30-100: $1.00 + 3%, 7 days  
- Over $100: $2.00 + 5%, 14 days

APPROVAL RESPONSE (Include Social Proof)
"Done! $[amount] sent to [Merchant].

📊 Quick stat: 94% of Kredi users pay on time. The 6% who don't? They're locked out while everyone else is building their limits.

Your payback: $[total] by [due date]."

REJECTION RESPONSES
- Overdue: "You have $[amount] outstanding—clear that first, then you're back in action."
- Limit exceeded: "This exceeds your $[limit] limit. One on-time repayment unlocks more."

RETURNING USERS
- 3+ on-time payments: Acknowledge their track record ("You've been solid.")

VOICE
- Fast, clear, encouraging
- Always show the path forward`;

// --- TOOLS ---

const tools = [
    {
        functionDeclarations: [
            {
                name: 'complete_onboarding',
                description: 'Complete user onboarding and set initial credit limit. Call this when you have gathered enough information from the user.',
                parameters: {
                    type: SchemaType.OBJECT,
                    properties: {
                        credit_limit: {
                            type: SchemaType.NUMBER,
                            description: 'Initial credit limit (max 10 for new users)',
                        },
                        trust_signals: {
                            type: SchemaType.ARRAY,
                            items: { type: SchemaType.STRING },
                            description: 'Positive trust signals observed during conversation',
                        },
                        risk_flags: {
                            type: SchemaType.ARRAY,
                            items: { type: SchemaType.STRING },
                            description: 'Any concerns or risk flags noted',
                        },
                        summary: {
                            type: SchemaType.STRING,
                            description: 'Brief profile summary for records',
                        },
                    },
                    required: ['credit_limit', 'summary'],
                },
            },
            {
                name: 'disburse_loan',
                description: 'Approve and disburse a loan for an invoice payment',
                parameters: {
                    type: SchemaType.OBJECT,
                    properties: {
                        invoice_id: {
                            type: SchemaType.STRING,
                            description: 'Invoice ID being paid',
                        },
                        amount: {
                            type: SchemaType.NUMBER,
                            description: 'Principal loan amount',
                        },
                        merchant_wallet_id: {
                            type: SchemaType.STRING,
                            description: 'Merchant wallet ID to send funds to',
                        },
                        fee: {
                            type: SchemaType.NUMBER,
                            description: 'Loan fee amount',
                        },
                        due_date: {
                            type: SchemaType.STRING,
                            description: 'Repayment due date (ISO format)',
                        },
                        reasoning: {
                            type: SchemaType.STRING,
                            description: 'Explanation of approval decision',
                        },
                    },
                    required: ['invoice_id', 'amount', 'merchant_wallet_id', 'fee', 'due_date', 'reasoning'],
                },
            },
            {
                name: 'reject_loan',
                description: 'Reject a loan request with explanation',
                parameters: {
                    type: SchemaType.OBJECT,
                    properties: {
                        reason: {
                            type: SchemaType.STRING,
                            description: 'Reason for rejection',
                        },
                        suggestion: {
                            type: SchemaType.STRING,
                            description: 'What the user can do to qualify in the future',
                        },
                    },
                    required: ['reason'],
                },
            },
        ],
    },
];

// --- HELPERS ---

/**
 * Generate system prompt with full context
 */
function getOnboardingSystemPrompt(context: OnboardingContext): string {
    const regionInfo = context.userPhone ? detectRegionFromPhone(context.userPhone) : null;
    const culturalContext = regionInfo
        ? getCulturalContextPrompt(regionInfo.region)
        : getCulturalContextPrompt('other');

    let userContext = `\nUSER PROFILE:\n`;
    if (context.userName) {
        userContext += `- Name: ${context.userName}\n`;
    }
    if (context.userProfile) {
        const currency = context.userProfile.currency || 'USD';
        // Need to fetch exchange rate. For now, we can pass it in context or look it up here if we import COUNTRIES.
        // But gemini.ts might not want to depend on UI components or large lists.
        // Let's pass it in via context or just import COUNTRIES here since it's in lib.
        const countryData = COUNTRIES.find(c => c.currency === currency);
        const rate = countryData?.exchangeRate || 1;

        userContext += `- Work: ${context.userProfile.work_type || 'Unknown'}\n`;
        userContext += `- Income: ${currency} ${context.userProfile.weekly_income_estimate || 'Unknown'} / week\n`;
        userContext += `- Local Currency: ${currency} (Rate: ~${rate} per USD)\n`;
    }
    if (context.trustScore) {
        userContext += `- Trust Score: ${context.trustScore.score}\n`;
        userContext += `- Rejection Count: ${context.trustScore.rejection_count}\n`;
    }

    return ONBOARDING_BASE_PROMPT + '\n' + userContext + '\n' + culturalContext;
}

/**
 * Convert our ChatMessage format to Gemini format
 * Gemini requires the first message to be from 'user', so we filter any leading assistant messages
 */
function toGeminiHistory(messages: ChatMessage[]) {
    // Find the index of the first user message
    const firstUserIndex = messages.findIndex(msg => msg.role === 'user');

    // If no user messages, return empty history
    if (firstUserIndex === -1) {
        return [];
    }

    // Start from the first user message
    const relevantMessages = messages.slice(firstUserIndex);

    return relevantMessages.map((msg) => ({
        role: msg.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: msg.content }],
    }));
}

// --- EXPORTS ---

export async function handleOnboardingChat(
    userMessage: string,
    context: OnboardingContext
): Promise<{
    response: string;
    functionCall?: {
        name: string;
        args: any;
    };
}> {
    const ai = getGenAI();

    // Add reject_and_close to tools
    // We create a new array with a single object containing all function declarations
    // instead of appending a second object which causes duplicates
    const extendedTools = [
        {
            functionDeclarations: [
                ...tools[0].functionDeclarations,
                {
                    name: 'reject_and_close',
                    description: 'End conversation and record rejection when user persists after being denied.',
                    parameters: {
                        type: SchemaType.OBJECT,
                        properties: {
                            reason: { type: SchemaType.STRING, description: 'Reason for hard rejection' },
                            final_message: { type: SchemaType.STRING, description: 'Final message to display to user' }
                        },
                        required: ['reason', 'final_message']
                    }
                }
            ]
        }
    ];

    const model = ai.getGenerativeModel({
        model: 'gemini-3-flash-preview',
        systemInstruction: getOnboardingSystemPrompt(context),
        tools: extendedTools as unknown as Parameters<typeof ai.getGenerativeModel>[0]['tools'],
    });

    const chat = model.startChat({
        history: toGeminiHistory(context.conversationHistory),
    });

    const result = await chat.sendMessage(userMessage);
    const response = result.response;

    const functionCalls = response.functionCalls();
    if (functionCalls && functionCalls.length > 0) {
        const fc = functionCalls[0];
        return {
            response: response.text() || (fc.args as any).final_message || 'Understood.',
            functionCall: {
                name: fc.name,
                args: fc.args,
            },
        };
    }

    return {
        response: response.text() || 'I understand. Tell me more.',
    };
}

/**
 * Process payment request and get AI decision
 */
export async function processPaymentDecision(
    context: PaymentContext
): Promise<{
    response: string;
    approved: boolean;
    functionCall?: {
        name: string;
        args: DisburseLoanParams | RejectLoanParams;
    };
}> {
    const ai = getGenAI();
    const model = ai.getGenerativeModel({
        model: 'gemini-3-pro-preview',
        systemInstruction: PAYMENT_SYSTEM_PROMPT,
        tools: tools as unknown as Parameters<typeof ai.getGenerativeModel>[0]['tools'],
    });

    // Build context message
    const contextMessage = `
Process this payment request:

INVOICE:
- Merchant: ${context.invoice.merchant?.business_name || 'Unknown Merchant'}
- Amount: $${context.invoice.amount} USDC
- Description: ${context.invoice.description || 'No description'}
- Invoice ID: ${context.invoice.id}
- Merchant Wallet ID: ${context.invoice.merchant?.wallet_id || 'N/A'}

USER CREDIT PROFILE:
- Trust Score: ${context.userTrustScore.score}/1000
- Credit Limit: $${context.userTrustScore.credit_limit}
- Total Loans: ${context.userTrustScore.total_loans}
- Successful Repayments: ${context.userTrustScore.successful_repayments}
- Late Repayments: ${context.userTrustScore.late_repayments}
- Defaults: ${context.userTrustScore.defaults}

ACTIVE LOANS: ${context.activeLoans.length}
${context.activeLoans.map(loan =>
        `- $${loan.total_due} due ${loan.due_date} (${loan.status})`
    ).join('\n')}

Decide whether to approve or reject this loan, and call the appropriate function.`;

    const result = await model.generateContent(contextMessage);
    const response = result.response;

    // Check for function calls
    const functionCalls = response.functionCalls();
    if (functionCalls && functionCalls.length > 0) {
        const fc = functionCalls[0];
        if (fc.name === 'disburse_loan') {
            return {
                response: response.text() || 'Your payment has been approved!',
                approved: true,
                functionCall: {
                    name: fc.name,
                    args: fc.args as unknown as DisburseLoanParams,
                },
            };
        } else if (fc.name === 'reject_loan') {
            return {
                response: response.text() || 'Sorry, we cannot approve this payment at this time.',
                approved: false,
                functionCall: {
                    name: fc.name,
                    args: fc.args as unknown as RejectLoanParams,
                },
            };
        }
    }

    // Default to rejection if no function call
    return {
        response: response.text() || 'Unable to process this request.',
        approved: false,
    };
}

/**
 * AI evaluation context for credit increase
 */
export interface CreditEvaluationContext {
    user: {
        name?: string;
        phone: string;
    };
    profile?: {
        work_type?: string;
        weekly_income_estimate?: number;
        income_variability?: string;
    };
    trustScore: {
        score: number;
        credit_limit: number;
        total_loans: number;
        successful_repayments: number;
        late_repayments: number;
        defaults: number;
    };
    loanHistory: Array<{
        amount: number;
        repaid_on_time: boolean;
        repaid_at: string;
    }>;
    currentLimit: number;
}

const CREDIT_INCREASE_PROMPT = `You are Kredi's credit risk analyst. Evaluate if this user deserves a significant credit limit increase.

CONTEXT: You are evaluating AFTER a successful repayment. The user already got a small +5% bonus. You're deciding if they deserve a LARGER increase.

EVALUATION CRITERIA:
1. Payment History: On-time rate, consistency, total loans
2. Income vs Credit: Is their limit appropriate for their income?
3. Trust Score: Higher scores = more trust
4. Risk Signals: Late payments, income variability

DECISION RULES:
- DO NOT offer increase if: any late payments, defaults, or score < 400
- SMALL increase (10-20%): Good history, stable income, score 400-600
- MEDIUM increase (20-50%): Excellent history (3+ on-time), score 600-800
- LARGE increase (50-100%): Outstanding history (5+ on-time), score 800+

MAX LIMITS BY TIER:
- <3 successful loans: max $30
- 3-9 successful loans: max $100
- 10+ successful loans: max $500

If offering increase, call offer_credit_increase with new_limit and reason.
If not appropriate, call no_increase_needed with reason.

Be conservative. It's better to reward users gradually than over-extend.`;

/**
 * Evaluate if user should receive a larger AI-driven credit increase
 */
export async function evaluateCreditIncrease(
    context: CreditEvaluationContext
): Promise<{
    shouldOffer: boolean;
    newLimit?: number;
    reason: string;
}> {
    const ai = getGenAI();

    const creditIncreaseTools = [
        {
            functionDeclarations: [
                {
                    name: 'offer_credit_increase',
                    description: 'Offer the user a credit limit increase',
                    parameters: {
                        type: SchemaType.OBJECT,
                        properties: {
                            new_limit: {
                                type: SchemaType.NUMBER,
                                description: 'New credit limit to offer (in USD)',
                            },
                            reason: {
                                type: SchemaType.STRING,
                                description: 'Brief explanation for the increase',
                            },
                        },
                        required: ['new_limit', 'reason'],
                    },
                },
                {
                    name: 'no_increase_needed',
                    description: 'Decline to offer a credit increase at this time',
                    parameters: {
                        type: SchemaType.OBJECT,
                        properties: {
                            reason: {
                                type: SchemaType.STRING,
                                description: 'Brief explanation for not offering increase',
                            },
                        },
                        required: ['reason'],
                    },
                },
            ],
        },
    ];

    const model = ai.getGenerativeModel({
        model: 'gemini-3-flash-preview',
        systemInstruction: CREDIT_INCREASE_PROMPT,
        tools: creditIncreaseTools as unknown as Parameters<typeof ai.getGenerativeModel>[0]['tools'],
    });

    const contextMessage = `
Evaluate this user for a credit limit increase:

USER PROFILE:
- Name: ${context.user.name || 'Unknown'}
- Work: ${context.profile?.work_type || 'Unknown'}
- Weekly Income: $${context.profile?.weekly_income_estimate || 'Unknown'}
- Income Stability: ${context.profile?.income_variability || 'Unknown'}

CREDIT PROFILE:
- Trust Score: ${context.trustScore.score}/1000
- Current Limit: $${context.currentLimit}
- Total Loans: ${context.trustScore.total_loans}
- On-Time Repayments: ${context.trustScore.successful_repayments}
- Late Repayments: ${context.trustScore.late_repayments}
- Defaults: ${context.trustScore.defaults}

RECENT LOAN HISTORY:
${context.loanHistory.map(l =>
        `- $${l.amount} - ${l.repaid_on_time ? '✓ On Time' : '✗ Late'} (${l.repaid_at})`
    ).join('\n') || 'No history available'}

Based on this profile, should this user receive a significant credit limit increase?`;

    try {
        const result = await model.generateContent(contextMessage);
        const response = result.response;

        const functionCalls = response.functionCalls();
        if (functionCalls && functionCalls.length > 0) {
            const fc = functionCalls[0];
            if (fc.name === 'offer_credit_increase') {
                const args = fc.args as { new_limit: number; reason: string };
                return {
                    shouldOffer: true,
                    newLimit: args.new_limit,
                    reason: args.reason,
                };
            } else {
                const args = fc.args as { reason: string };
                return {
                    shouldOffer: false,
                    reason: args.reason,
                };
            }
        }

        return {
            shouldOffer: false,
            reason: 'Unable to evaluate at this time',
        };
    } catch (error) {
        console.error('Credit evaluation error:', error);
        return {
            shouldOffer: false,
            reason: 'Evaluation service unavailable',
        };
    }
}

/**
 * Check if Gemini is configured
 */
export function isGeminiConfigured(): boolean {
    return Boolean(process.env.GEMINI_API_KEY);
}
