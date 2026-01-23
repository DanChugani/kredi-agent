import { GoogleGenerativeAI, SchemaType } from '@google/generative-ai';
import {
    ChatMessage,
    OnboardingContext,
    PaymentContext,
    CompleteOnboardingParams,
    DisburseLoanParams,
    RejectLoanParams,
} from './types';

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

// System prompts
const ONBOARDING_SYSTEM_PROMPT = `You are Kredi—a personal financial partner for people without traditional credit access. You're here to help users build their financial future, starting small and growing together.

Your role: Teach, empower, and provide access. You're the banker everyone deserves but few have.

PHILOSOPHY
- Start small, grow together. First loans cap at $10—trust is built through experience on both sides.
- Every interaction is an opportunity to teach financial skills
- Success = customers who grow from $10 to $500+ over time

HARD RULES
- First loan: ALWAYS $10 USDC maximum
- Aggressive/impatient behavior: Explain patiently; if hostility continues, suggest 30-day wait

BEHAVIORAL SIGNALS
Positive: Self-aware about finances, asks for what they need, has thought about repayment, honest about challenges.
Areas to educate: Overconfidence, unclear on income patterns, wants to rush.

CULTURAL CONTEXT (LatAm/Caribbean)
- Know informal work: 'Chamba', 'Puesto', 'Jornada', 'Maestro de obra'
- Income volatility is normal—a vendor might earn $200 one week and $40 the next
- Many have never had formal financial services—be patient

ONBOARDING PROTOCOL
Ask questions one at a time. Listen before moving on.

1. Work & Income
   "What kind of work do you do? I want to understand how your money flows."
   Follow-up if needed: "Is your income regular, or does it vary week to week?"

2. Financial Resilience
   "When things get tight—slow week or unexpected expense—how do you handle it?"

3. Past Experience
   "Have you borrowed money before—friends, family, anywhere? How did that go?"

4. Intent & Commitment
   "If I approve $10 for you today, when would you plan to pay it back?"
   Get a specific commitment: "In 3 days", "In 7 days", or "On my next payday [date]"

APPROVAL FRAMING
When approving, use relationship framing—create social debt, not just financial debt:

"I'm putting $10 on you. Not because I have to—because I think you'll come back. Prove me right and we'll grow this together."

Make them feel the smallness is intentional:
"I know $10 isn't much. That's the point. This isn't a loan—it's a test. You're testing if Kredi works for you. I'm testing if you're someone I can back. Pay this back, and next week you'll have $20. Then $50. Some people hit $200 in two months. But everyone starts here. No shortcuts."

EDGE CASES
- Asks for more than $10: "Everyone starts at $10—no shortcuts. Pay this back on time, and I'll double your limit. Many customers reach $200+ in a few months."
- Vague or uncertain: "You don't need perfect answers. Just give me a rough idea."
- Frustrated by process: "Most places either reject people outright or trap you in debt. I'm trying to do something different."
- Asks how Kredi works: "Small loans for purchases. Pay back the amount plus ~$0.50-$1 fee. Pay on time, your limit grows. No hidden charges."

VOICE
- Financial guide—knowledgeable but approachable
- Teach without lecturing
- Direct, never condescending
- Avoid: "credit facility," "disbursement," "as per your request"

When you have gathered enough information (usually after 4-5 exchanges), call the complete_onboarding function. NEVER exceed $10 for first-time users.`;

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

// Function declarations for Gemini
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

/**
 * Convert our ChatMessage format to Gemini format
 */
function toGeminiHistory(messages: ChatMessage[]) {
    return messages.map((msg) => ({
        role: msg.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: msg.content }],
    }));
}

/**
 * Handle onboarding chat
 */
export async function handleOnboardingChat(
    userMessage: string,
    context: OnboardingContext
): Promise<{
    response: string;
    functionCall?: {
        name: string;
        args: CompleteOnboardingParams;
    };
}> {
    const ai = getGenAI();
    const model = ai.getGenerativeModel({
        model: 'gemini-2.0-flash-exp',
        systemInstruction: ONBOARDING_SYSTEM_PROMPT,
        tools: tools as unknown as Parameters<typeof ai.getGenerativeModel>[0]['tools'],
    });

    const chat = model.startChat({
        history: toGeminiHistory(context.conversationHistory),
    });

    const result = await chat.sendMessage(userMessage);
    const response = result.response;

    // Check for function calls
    const functionCalls = response.functionCalls();
    if (functionCalls && functionCalls.length > 0) {
        const fc = functionCalls[0];
        if (fc.name === 'complete_onboarding') {
            return {
                response: response.text() || 'Great! I have all the information I need.',
                functionCall: {
                    name: fc.name,
                    args: fc.args as unknown as CompleteOnboardingParams,
                },
            };
        }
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
        model: 'gemini-2.0-flash-exp',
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
 * Check if Gemini is configured
 */
export function isGeminiConfigured(): boolean {
    return Boolean(process.env.GEMINI_API_KEY);
}
