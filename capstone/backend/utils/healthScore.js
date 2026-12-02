/**
 * Computes a deterministic 0-100 Financial Health Score and actionable insights
 * from the current month's cashflow, budget adherence, and savings progress.
 */
export function computeFinancialHealth({
  income = 0,
  expense = 0,
  prevExpense = 0,
  budgets = [],
  goals = [],
  topCategories = [],
}) {
  const netSavings = income - expense;
  const savingsRate = income > 0 ? Math.max(-100, Math.round((netSavings / income) * 100)) : 0;

  // 1. Savings Rate pillar (0 - 45 pts): 20%+ savings rate earns full points
  let savingsScore = 0;
  if (income > 0) {
    if (savingsRate >= 30) savingsScore = 45;
    else if (savingsRate >= 20) savingsScore = 38 + Math.round(((savingsRate - 20) / 10) * 7);
    else if (savingsRate >= 10) savingsScore = 24 + Math.round(((savingsRate - 10) / 10) * 14);
    else if (savingsRate > 0) savingsScore = 10 + Math.round((savingsRate / 10) * 14);
    else savingsScore = 5;
  } else {
    savingsScore = 15;
  }

  // 2. Budget Adherence pillar (0 - 35 pts)
  let budgetScore = 25;
  let overBudgetCount = 0;
  let warningBudgetCount = 0;
  if (budgets.length > 0) {
    overBudgetCount = budgets.filter((b) => b.spent > b.limitAmount).length;
    warningBudgetCount = budgets.filter(
      (b) => b.spent <= b.limitAmount && b.percentUsed >= (b.alertThreshold || 80)
    ).length;
    const healthyRatio = (budgets.length - overBudgetCount) / budgets.length;
    budgetScore = Math.max(0, Math.round(healthyRatio * 35) - warningBudgetCount * 2);
  }

  // 3. Goal Momentum pillar (0 - 20 pts)
  let goalScore = 10;
  if (goals.length > 0) {
    const avgProgress =
      goals.reduce((acc, g) => acc + Math.min(1, g.currentAmount / Math.max(1, g.targetAmount)), 0) /
      goals.length;
    goalScore = Math.min(20, Math.round(8 + avgProgress * 12));
  }

  const totalScore = Math.max(0, Math.min(100, savingsScore + budgetScore + goalScore));

  let grade = 'Needs Attention';
  let tone = 'danger';
  if (totalScore >= 82) {
    grade = 'Excellent';
    tone = 'success';
  } else if (totalScore >= 65) {
    grade = 'Steady';
    tone = 'info';
  } else if (totalScore >= 48) {
    grade = 'Watchful';
    tone = 'warning';
  }

  // Build specific, data-backed insights
  const insights = [];

  if (income > 0) {
    if (savingsRate >= 25) {
      insights.push({
        type: 'positive',
        title: `Strong ${savingsRate}% savings rate`,
        detail: `You retained ${savingsRate}% of your monthly income, beating the standard 20% benchmark.`,
      });
    } else if (savingsRate < 10) {
      insights.push({
        type: 'warning',
        title: `Tight ${savingsRate}% savings margin`,
        detail: 'Outflows are absorbing over 90% of inflows this month. Review discretionary categories.',
      });
    }
  }

  const worstBudget = budgets
    .filter((b) => b.percentUsed >= (b.alertThreshold || 80))
    .sort((a, b) => b.percentUsed - a.percentUsed)[0];

  if (worstBudget) {
    const isOver = worstBudget.spent > worstBudget.limitAmount;
    insights.push({
      type: isOver ? 'danger' : 'warning',
      title: isOver
        ? `${worstBudget.category} exceeded budget (${worstBudget.percentUsed}%)`
        : `${worstBudget.category} at ${worstBudget.percentUsed}% of monthly cap`,
      detail: isOver
        ? `Spent ${Math.round(worstBudget.spent - worstBudget.limitAmount).toLocaleString()} above your planned monthly limit.`
        : `Only ${Math.round(worstBudget.limitAmount - worstBudget.spent).toLocaleString()} remaining in this category for the month.`,
    });
  }

  if (prevExpense > 0 && expense > 0) {
    const pctDelta = Math.round(((expense - prevExpense) / prevExpense) * 100);
    if (pctDelta >= 12) {
      insights.push({
        type: 'warning',
        title: `Spending up ${pctDelta}% vs last month`,
        detail: topCategories[0]
          ? `${topCategories[0].category} leads outflow at ${topCategories[0].share}% of total expenses.`
          : 'Check recent high-value transactions to spot one-off spikes.',
      });
    } else if (pctDelta <= -8) {
      insights.push({
        type: 'positive',
        title: `Spending down ${Math.abs(pctDelta)}% vs last month`,
        detail: 'Lower monthly outflow gives you room to top up an active savings goal.',
      });
    }
  }

  if (insights.length === 0) {
    insights.push({
      type: 'info',
      title: 'Budgets and cashflow are balanced',
      detail: 'Add monthly category budgets or savings goals to unlock deeper pacing alerts.',
    });
  }

  return {
    score: totalScore,
    grade,
    tone,
    savingsRate,
    pillars: {
      savings: { score: savingsScore, max: 45 },
      budgets: { score: budgetScore, max: 35 },
      goals: { score: goalScore, max: 20 },
    },
    counts: {
      overBudgetCount,
      warningBudgetCount,
    },
    insights: insights.slice(0, 3),
  };
}
