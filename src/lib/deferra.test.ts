import { describe, expect, it } from 'vitest';
import {
  addMonths,
  Application,
  balances,
  buildSchedule,
  catchUpInterest,
  computeEmi,
  evaluateScorecard,
  formatInr,
  Payer,
  Posting,
  priceOffer,
  recordPosting,
  simulateLoan,
  TIERS,
  totals,
} from './deferra';

const start = Date.UTC(2026, 9, 17);

const regular: Application = {
  amount: 1_200_000,
  income: 6_000_000,
  bureau: { score: 780, worstDpd: 0, missed: 0, enquiries: 1, utilisationBps: 1800, historyMonths: 48, monthlyEmi: 250_000, activeLoans: 2 },
  history: { completed: 3, due: 18, onTime: 18, late3m: 0, largestOrder: 1_500_000, exposure: 0 },
  merchantRating: 4.5,
  orders90d: 5,
  returns90d: 0,
};

describe('Deferra scorecard and pricing', () => {
  it('runs 15 rules and gives a good customer the best tier', () => {
    const decision = evaluateScorecard(regular);
    expect(decision.rules).toHaveLength(15);
    expect(decision.outcome).toBe('APPROVED');
    expect(priceOffer(decision.score, regular)).toMatchObject({ tier: 1, financed: 1_200_000, downPayment: 0 });
  });

  it('lets one fact decide before any rule runs', () => {
    const defaulted = { ...regular, bureau: { ...regular.bureau!, activeDefault: true } };
    expect(evaluateScorecard(defaulted)).toMatchObject({ knockout: 'ACTIVE_DEFAULT_ON_BUREAU', rules: [] });
    expect(evaluateScorecard({ ...regular, amount: 5_000_001 }).knockout).toBe('EXPOSURE_CAP_EXCEEDED');
    expect(evaluateScorecard({ ...regular, history: null, amount: 1_000_001 }).knockout).toBe('EXPOSURE_CAP_EXCEEDED');
  });

  it('asks for income when there is nothing else to go on', () => {
    const unknown = { ...regular, amount: 600_000, bureau: null, history: null, income: 0 };
    expect(evaluateScorecard(unknown).outcome).toBe('NEEDS_MORE_INFO');
    expect(evaluateScorecard({ ...unknown, income: 3_000_000 }).outcome).toBe('APPROVED');
  });

  it('caps the score when three warning signs appear together', () => {
    const risky = { ...regular, amount: 2_400_000, bureau: { ...regular.bureau!, enquiries: 4, utilisationBps: 7800 } };
    const decision = evaluateScorecard(risky);
    expect(decision).toMatchObject({ capped: true, score: 2.5 });
    expect(priceOffer(decision.score, risky)).toMatchObject({ tier: 5, financed: 500_000, downPayment: 1_900_000 });
  });

  it('holds new customers at tier 3 and instalments within half the income', () => {
    expect(priceOffer(4.8, { ...regular, history: null, amount: 800_000 })).toMatchObject({ tier: 3, cappedNew: true });

    const tight = { ...regular, amount: 4_000_000, income: 1_500_000 };
    const offer = priceOffer(4.5, tight)!;
    const room = 750_000 - 250_000;
    expect(offer.cappedByIncome).toBe(true);
    expect(computeEmi(offer.financed, offer.rateBps, 6)).toBeLessThanOrEqual(room);
    expect(computeEmi(offer.financed + 5, offer.rateBps, 6)).toBeGreaterThan(room);
    expect(priceOffer(4.5, { ...tight, income: 500_000 })).toBeNull();
  });
});

describe('Deferra loans', () => {
  it('charges the spec’s catch-up interest: ₹12,000 at 30% for 50 days is ₹493.15', () => {
    expect(catchUpInterest(1_200_000, 3000, 50)).toBe(49_315);
  });

  it('builds schedules whose principal adds up to the exact loan', () => {
    for (const { rateBps } of TIERS) {
      for (const months of [3, 6, 9, 12]) {
        for (const principal of [100, 99_999, 1_234_567, 5_000_000]) {
          const total = buildSchedule(principal, rateBps, months, start, 0).reduce((s, i) => s + i.principal, 0);
          expect(total).toBe(principal);
        }
      }
    }
  });

  it('keeps month-end due dates inside the month', () => {
    expect(addMonths(Date.UTC(2026, 0, 31), 1)).toBe(Date.UTC(2026, 1, 28));
  });

  const run = (payer: Payer) => simulateLoan({ id: 1, principal: 1_200_000, rateBps: 3000, freeDays: 50, months: 6, start }, payer);
  const ledgerOf = (payer: Payer) =>
    run(payer).reduce<Posting[]>((l, s) => (s.posting ? recordPosting(l, s.posting).ledger : l), []);

  it('ends every loan with nothing owed and a balanced ledger', () => {
    for (const payer of ['full', 'monthly', 'late', 'stops'] as const) {
      const last = run(payer).at(-1)!;
      expect(last.state).toBe(payer === 'stops' ? 'DEFAULTED' : 'CLOSED');
      const ledger = ledgerOf(payer);
      expect(totals(ledger).debit).toBe(totals(ledger).credit);
      expect(new Map(balances(ledger)).get('customer_principal_receivable')).toBe(0);
    }
  });

  it('charges no interest to someone who pays in full', () => {
    expect(new Map(balances(ledgerOf('full'))).has('interest_income')).toBe(false);
  });

  it('retries after 1, 3 and 5 days, with one late fee on the fifth', () => {
    const first = run('late').filter((s) => s.seq === 1);
    const due = first[0].day;
    expect(first.map((s) => [s.kind, s.day - due])).toEqual([
      ['failed', 0],
      ['failed', 1],
      ['failed', 3],
      ['late_fee', 5],
      ['collected', 5],
    ]);
  });

  it('reports at 30 days overdue and writes off at 90', () => {
    const second = run('stops').filter((s) => s.seq === 2);
    const due = second[0].day;
    expect(second.find((s) => s.kind === 'delinquent')!.day - due).toBe(30);
    expect(second.find((s) => s.kind === 'defaulted')!.day - due).toBe(90);
  });

  it('ignores a posting it already has, and refuses an unbalanced one', () => {
    const ledger = ledgerOf('full');
    expect(recordPosting(ledger, ledger[0])).toEqual({ ledger, isNew: false });
    expect(() => recordPosting(ledger, { key: 'x', entries: [{ account: 'cash', debit: 5, credit: 0 }] })).toThrow('Unbalanced');
  });
});

it('formats paise as rupees', () => {
  expect(formatInr(10_000_000)).toBe('₹1,00,000');
  expect(formatInr(166_666)).toBe('₹1,666.66');
  expect(formatInr(-5)).toBe('-₹0.05');
});
