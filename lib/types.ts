// Database Types

export interface User {
  id: string;
  phone: string;
  name?: string;
  phone_verified: boolean;
  onboarding_completed?: boolean;
  created_at: string;
  updated_at: string;
}

export interface UserProfile {
  id: string;
  user_id: string;
  work_type: string | null;
  weekly_income_estimate: number | null;
  income_variability: 'stable' | 'variable' | 'seasonal' | null;
  past_repayment_issues: boolean;
  repayment_method: 'bank' | 'wallet' | 'cash' | null;
  country: string | null;
  currency: string | null;
  onboarding_responses: Record<string, unknown> | null;
  created_at: string;
}

export interface TrustScore {
  id: string;
  user_id: string;
  score: number;
  credit_limit: number;
  total_loans: number;
  successful_repayments: number;
  late_repayments: number;
  defaults: number;
  rejection_count: number;
  last_updated: string;
}

export interface Merchant {
  id: string;
  business_name: string;
  owner_name: string | null;
  phone: string;
  email: string | null;
  wallet_id: string | null;
  wallet_address: string | null;
  is_verified: boolean;
  signup_qr_code: string | null;
  created_at: string;
}

export interface Invoice {
  id: string;
  merchant_id: string;
  amount: number;
  description: string | null;
  status: 'pending' | 'paid' | 'expired' | 'cancelled';
  expires_at: string;
  created_at: string;
  // Joined fields
  merchant?: Merchant;
}

export interface Loan {
  id: string;
  user_id: string;
  merchant_id: string;
  invoice_id: string;
  principal: number;
  fee: number;
  total_due: number;
  status: 'active' | 'repaid' | 'overdue' | 'defaulted';
  due_date: string;
  tx_hash: string | null;
  created_at: string;
  repaid_at: string | null;
  // Joined fields
  merchant?: Merchant;
  invoice?: Invoice;
}

export interface Repayment {
  id: string;
  loan_id: string;
  amount: number;
  method: 'bank' | 'wallet' | 'cash';
  confirmed_by: string | null;
  confirmed_at: string | null;
  created_at: string;
}

// Chat Types

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  functionCall?: {
    name: string;
    result: unknown;
  };
}

export interface OnboardingContext {
  userId: string;
  userName?: string;
  userPhone?: string;
  userProfile?: UserProfile;
  trustScore?: TrustScore;
  merchantId?: string;
  conversationHistory: ChatMessage[];
}

export interface PaymentContext {
  userId: string;
  invoice: Invoice;
  userTrustScore: TrustScore;
  activeLoans: Loan[];
}

// API Request/Response Types

export interface SendOtpRequest {
  phone: string;
}

export interface VerifyOtpRequest {
  phone: string;
  otp: string;
}

export interface VerifyOtpResponse {
  user: User;
  isNewUser: boolean;
  token: string;
}

export interface OnboardingChatRequest {
  userId: string;
  message: string;
  conversationHistory: ChatMessage[];
  merchantId?: string;
}

export interface OnboardingChatResponse {
  response: string;
  isComplete: boolean;
  creditLimit?: number;
  functionResult?: {
    name: string;
    result: unknown;
  };
}

export interface CreateInvoiceRequest {
  merchantId: string;
  amount: number;
  description?: string;
}

export interface CreateInvoiceResponse {
  invoiceId: string;
  qrUrl: string;
  expiresAt: string;
}

export interface ProcessPaymentRequest {
  userId: string;
  invoiceId: string;
}

export interface ProcessPaymentResponse {
  success: boolean;
  txHash?: string;
  loan?: Loan;
  reason?: string;
  suggestion?: string;
}

export interface ConfirmRepaymentRequest {
  loanId: string;
  merchantId: string;
}

// Gemini Function Call Types

export interface CompleteOnboardingParams {
  credit_limit: number;
  trust_signals?: string[];
  risk_flags?: string[];
  summary: string;
}

export interface DisburseLoanParams {
  invoice_id: string;
  amount: number;
  merchant_wallet_id: string;
  fee: number;
  due_date: string;
  reasoning: string;
}

export interface RejectLoanParams {
  reason: string;
  suggestion?: string;
}

// Fee calculation helper types
export interface FeeCalculation {
  principal: number;
  fee: number;
  totalDue: number;
  dueDate: Date;
}
