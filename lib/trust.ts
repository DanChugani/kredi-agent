import { TrustScore, FeeCalculation } from './types';

/**
 * Calculate the fee and due date for a loan
 */
export function calculateLoanFee(amount: number): FeeCalculation {
    let fee: number;
    let dueDays: number;

    if (amount < 30) {
        // Micro loans: $0.50 flat fee, 7 days
        fee = 0.50;
        dueDays = 7;
    } else if (amount < 100) {
        // Small loans: $1.00 flat + 3%, 7 days
        fee = 1.00 + (amount * 0.03);
        dueDays = 7;
    } else {
        // Larger loans: $2.00 flat + 5%, 14 days
        fee = 2.00 + (amount * 0.05);
        dueDays = 14;
    }

    const dueDate = new Date();
    dueDate.setDate(dueDate.getDate() + dueDays);

    return {
        principal: amount,
        fee: Math.round(fee * 100) / 100, // Round to 2 decimal places
        totalDue: Math.round((amount + fee) * 100) / 100,
        dueDate,
    };
}

/**
 * Calculate the credit limit based on trust score history
 */
export function calculateCreditLimit(trustScore: TrustScore): number {
    const { successful_repayments, late_repayments, defaults } = trustScore;

    // Blocked if any defaults
    if (defaults > 0) {
        return 0;
    }

    // Base progression
    const baseLimit = 10;
    const perSuccessfulLoan = 5;
    const latePenalty = 10;

    let limit = baseLimit + (successful_repayments * perSuccessfulLoan) - (late_repayments * latePenalty);

    // Ensure minimum of 0
    limit = Math.max(0, limit);

    // Caps by tier
    if (successful_repayments < 3) {
        return Math.min(limit, 30);
    }
    if (successful_repayments < 10) {
        return Math.min(limit, 100);
    }
    return Math.min(limit, 500);
}

/**
 * Update trust score after a repayment
 * @param trustScore Current trust score
 * @param isOnTime Whether the repayment was on time
 * @param repaidAmount The amount that was repaid (for credit limit bonus)
 */
export function updateTrustScoreOnRepayment(
    trustScore: TrustScore,
    isOnTime: boolean,
    repaidAmount?: number
): Partial<TrustScore> {
    const updates: Partial<TrustScore> = {
        last_updated: new Date().toISOString(),
    };

    if (isOnTime) {
        // Successful on-time repayment
        updates.successful_repayments = trustScore.successful_repayments + 1;
        updates.score = Math.min(1000, trustScore.score + 50);

        // Formula-based credit increase: +5% of repaid amount for on-time payments
        // This rewards users proportionally to their repayment behavior
        const bonusIncrease = repaidAmount ? Math.round(repaidAmount * 0.05 * 100) / 100 : 0;

        // Recalculate base credit limit
        const newTrustScore = { ...trustScore, ...updates };
        const baseLimit = calculateCreditLimit(newTrustScore as TrustScore);

        // Add bonus on top of base limit (cap at tier maximum)
        updates.credit_limit = Math.min(
            baseLimit + bonusIncrease,
            getMaxLimitForTier(newTrustScore.successful_repayments as number)
        );
    } else {
        // Late repayment - no bonus
        updates.late_repayments = trustScore.late_repayments + 1;
        updates.score = Math.max(0, trustScore.score - 100);

        // Recalculate credit limit (may decrease)
        const newTrustScore = { ...trustScore, ...updates };
        updates.credit_limit = calculateCreditLimit(newTrustScore as TrustScore);
    }

    return updates;
}

/**
 * Get maximum credit limit for a user's tier
 */
export function getMaxLimitForTier(successfulRepayments: number): number {
    if (successfulRepayments < 3) return 30;
    if (successfulRepayments < 10) return 100;
    return 500;
}

/**
 * Mark a loan as defaulted and update trust score
 */
export function handleLoanDefault(trustScore: TrustScore): Partial<TrustScore> {
    return {
        defaults: trustScore.defaults + 1,
        score: 0,
        credit_limit: 0,
        last_updated: new Date().toISOString(),
    };
}

/**
 * Check if a loan is overdue
 */
export function isLoanOverdue(dueDate: string): boolean {
    return new Date(dueDate) < new Date();
}

/**
 * Get trust level label for display
 */
export function getTrustLevelLabel(score: number): string {
    if (score >= 800) return 'Excellent';
    if (score >= 600) return 'Good';
    if (score >= 400) return 'Building';
    if (score >= 200) return 'New';
    return 'Limited';
}

/**
 * Get trust level color for UI
 */
export function getTrustLevelColor(score: number): string {
    if (score >= 800) return '#22c55e'; // green-500
    if (score >= 600) return '#84cc16'; // lime-500
    if (score >= 400) return '#eab308'; // yellow-500
    if (score >= 200) return '#f97316'; // orange-500
    return '#ef4444'; // red-500
}
