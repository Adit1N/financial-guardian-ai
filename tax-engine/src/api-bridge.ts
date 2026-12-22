import fs from "node:fs";
import path from "node:path";

import {
  importTransactionsCsv,
  calculateSummary,
  calculateForecast,
  calculateExpenseBreakdown,
  calculateIndiaTax,
  buildDeductionReview,
} from "./index";

function rupees(paise: number): number {
  return Math.round((paise / 100) * 100) / 100;
}

function loadTransactions() {
  const csvPath = path.resolve(
    process.cwd(),
    "data",
    "transactions.csv"
  );

  const csvText = fs.readFileSync(
    csvPath,
    "utf8"
  );

  return importTransactionsCsv(csvText);
}

function getDateRange(
  transactions: ReturnType<
    typeof importTransactionsCsv
  >
) {
  const dates = transactions
    .map((transaction) => transaction.date)
    .sort();

  if (dates.length === 0) {
    throw new Error(
      "No transactions are available."
    );
  }

  return {
    start: dates[0],
    end: dates[dates.length - 1],
  };
}

function output(data: unknown) {
  process.stdout.write(
    JSON.stringify(data)
  );
}

function getTransactions() {
  const transactions = loadTransactions();

  return transactions.map(
    (transaction, index) => ({
      id: transaction.id || String(index + 1),
      merchant: transaction.description,
      amount: rupees(
        transaction.amountPaise
      ),
      date: transaction.date,
      category: transaction.category,
      type: transaction.type,
      status: transaction.status,
      currency: transaction.currency,

      // Person C's engine requires expense
      // deductions to be reviewed rather
      // than automatically approved.
      deductible: false,
      deduction_status:
        transaction.type === "expense"
          ? "needs_review"
          : "not_applicable",
    })
  );
}

function getSummary() {
  const transactions = loadTransactions();

  const summary =
    calculateSummary(transactions);

  const deductions =
    buildDeductionReview(transactions);

  const annualTaxableIncomePaise =
    Math.max(
      summary.incomePaise * 12,
      0
    );

  const tax = calculateIndiaTax({
    taxYear: "2026-27",
    regime: "new",
    residentIndividual: true,
    hasSpecialRateIncome: false,
    annualTaxableIncomePaise,
  });

  const reviewAmountPaise =
    deductions.reduce(
      (total, item) =>
        total + item.amountPaise,
      0
    );

  return {
    monthly_income:
      rupees(summary.incomePaise),

    monthly_expenses:
      rupees(summary.expensePaise),

    net_cash_flow:
      rupees(summary.netCashFlowPaise),

    estimated_annual_tax:
      rupees(tax.estimatedTaxPaise),

    estimated_quarterly_tax:
      rupees(tax.estimatedTaxPaise / 4),

    deductions_found:
      rupees(reviewAmountPaise),

    deduction_review_count:
      deductions.length,

    // Do not claim confirmed savings before
    // deduction review is completed.
    potential_tax_savings: 0,

    currency: "INR",

    tax_year: tax.taxYear,
    tax_regime: tax.regime,
  };
}

function getForecast() {
  const transactions = loadTransactions();

  const range =
    getDateRange(transactions);

  const summary =
    calculateSummary(transactions);

  const currentBalancePaise =
    Math.max(
      summary.netCashFlowPaise,
      0
    );

  const forecast =
    calculateForecast(
      transactions,
      {
        historyStart: range.start,
        historyEnd: range.end,
        forecastDays: 30,
        currentBalancePaise,
      }
    );

  return {
    current_balance:
      rupees(currentBalancePaise),

    projected_30_day_balance:
      rupees(
        forecast.projectedBalancePaise
      ),

    projected_income:
      rupees(
        forecast.projectedIncomePaise
      ),

    projected_expenses:
      rupees(
        forecast.projectedExpensePaise
      ),

    projected_net_cash_flow:
      rupees(
        forecast.projectedNetCashFlowPaise
      ),

    cash_flow_status:
      forecast.projectedNetCashFlowPaise >= 0
        ? "POSITIVE"
        : "NEGATIVE",

    history_days:
      forecast.historyDays,

    forecast_days:
      forecast.forecastDays,

    currency: "INR",
  };
}

function getDeductions() {
  const transactions =
    loadTransactions();

  return buildDeductionReview(
    transactions
  ).map((item) => ({
    transaction_id:
      item.transactionId,

    date: item.date,

    description:
      item.description,

    category:
      item.category,

    amount:
      rupees(item.amountPaise),

    status:
      item.status,

    review_prompt:
      item.reviewPrompt,

    currency: "INR",
  }));
}

function getExpenseBreakdown() {
  const transactions =
    loadTransactions();

  return calculateExpenseBreakdown(
    transactions
  );
}

function calculateTax(
  annualIncomeRupees: number
) {
  if (
    !Number.isFinite(
      annualIncomeRupees
    ) ||
    annualIncomeRupees < 0
  ) {
    throw new Error(
      "Annual income must be a non-negative number."
    );
  }

  const result =
    calculateIndiaTax({
      taxYear: "2026-27",
      regime: "new",
      residentIndividual: true,
      hasSpecialRateIncome: false,

      annualTaxableIncomePaise:
        Math.round(
          annualIncomeRupees * 100
        ),
    });

  return {
    tax_year: result.taxYear,
    regime: result.regime,

    annual_taxable_income:
      rupees(
        result.annualTaxableIncomePaise
      ),

    slab_tax:
      rupees(
        result.slabTaxPaise
      ),

    rebate:
      rupees(
        result.rebatePaise
      ),

    marginal_relief:
      rupees(
        result.marginalReliefPaise
      ),

    cess:
      rupees(
        result.cessPaise
      ),

    estimated_tax:
      rupees(
        result.estimatedTaxPaise
      ),

    currency: "INR",
  };
}

async function main() {
  const command =
    process.argv[2];

  switch (command) {
    case "summary":
      output(getSummary());
      break;

    case "transactions":
      output(getTransactions());
      break;

    case "forecast":
      output(getForecast());
      break;

    case "deductions":
      output(getDeductions());
      break;

    case "expense-breakdown":
      output(
        getExpenseBreakdown()
      );
      break;

    case "tax": {
      const income =
        Number(process.argv[3]);

      output(
        calculateTax(income)
      );

      break;
    }

    default:
      throw new Error(
        `Unknown finance command: ${command}`
      );
  }
}

main().catch((error) => {
  process.stderr.write(
    error instanceof Error
      ? error.message
      : String(error)
  );

  process.exit(1);
});