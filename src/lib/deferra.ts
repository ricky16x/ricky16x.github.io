// Deferra's credit and loan rules, ported from Go: internal/scorecard, pricing, money and lending/collector.go.
// Amounts are integer paise and rates are basis points, as in the original.

const BPS = 10_000;
const DAY = 86_400_000;

export const LATE_FEE = 10_000;
const MDR_BPS = 400;
const EXPOSURE_CAP_NEW = 1_000_000;
const EXPOSURE_CAP_RETURNING = 5_000_000;

/* ---------------------------------------------------------------- Money */

/** Integer division, rounding half away from zero. */
export function roundDiv(num: number, denom: number): number {
  return Math.sign(num) * Math.floor((Math.abs(num) + Math.floor(denom / 2)) / denom);
}

/** Reducing-balance instalment. BigInt, because the powers pass 2^53 within a few months. */
export function computeEmi(principal: number, rateBps: number, months: number): number {
  const d = 120_000n;
  const a = (d + BigInt(rateBps)) ** BigInt(months);
  const b = d ** BigInt(months);
  const num = BigInt(principal) * BigInt(rateBps) * a;
  const denom = d * (a - b);
  return Number((num + denom / 2n) / denom);
}

/** Simple interest for the free period, charged only if the customer doesn't pay in full by its end. */
export function catchUpInterest(principal: number, rateBps: number, days: number): number {
  return roundDiv(principal * rateBps * days, 365 * BPS);
}

/** Adds calendar months, stopping at the end of a shorter month. */
export function addMonths(ms: number, n: number): number {
  const d = new Date(ms);
  const lastDay = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + n + 1, 0)).getUTCDate();
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + n, Math.min(d.getUTCDate(), lastDay));
}

export interface Instalment {
  seq: number;
  due: number;
  principal: number;
  /** Includes the catch-up interest on the first instalment. */
  interest: number;
}

export function buildSchedule(principal: number, rateBps: number, months: number, start: number, catchUp: number): Instalment[] {
  const emi = computeEmi(principal, rateBps, months);
  let outstanding = principal;
  return Array.from({ length: months }, (_, i) => {
    const interest = roundDiv(outstanding * rateBps, 120_000);
    // The last instalment takes the remainder, so the principal parts add up exactly
    const part = i === months - 1 ? outstanding : Math.min(Math.max(emi - interest, 1), outstanding);
    outstanding -= part;
    return { seq: i + 1, due: addMonths(start, i + 1), principal: part, interest: interest + (i === 0 ? catchUp : 0) };
  });
}

/* ------------------------------------------------------------ Scorecard */

export interface BureauFile {
  score: number;
  thin?: boolean;
  worstDpd: number;
  missed: number;
  enquiries: number;
  utilisationBps: number;
  historyMonths: number;
  monthlyEmi: number;
  activeLoans: number;
  activeDefault?: boolean;
}

export interface Application {
  amount: number;
  /** 0 means not given. */
  income: number;
  bureau: BureauFile | null;
  /** null for a new customer. */
  history: { completed: number; due: number; onTime: number; late3m: number; largestOrder: number; exposure: number } | null;
  merchantRating: number;
  orders90d: number;
  returns90d: number;
}

export interface Rule {
  id: number;
  name: string;
  weight: number;
  /** 1 to 5 */
  rating: number;
  /** 0 to 1. Rules with no evidence don't count towards the score. */
  evidence: number;
  reason: string;
}

export interface Decision {
  outcome: 'APPROVED' | 'DECLINED' | 'NEEDS_MORE_INFO';
  /** Set when one fact alone settles it, before any rule runs. */
  knockout?: 'ACTIVE_DEFAULT_ON_BUREAU' | 'EXPOSURE_CAP_EXCEEDED';
  score: number;
  capped: boolean;
  rules: Rule[];
}

/** The rating is how many of the limits the value has reached, so limits run from worst to best. */
const band = (value: number, limits: [number, number, number, number]) => 1 + limits.filter((l) => value >= l).length;
/** The same for values where lower is better: limits run from best to worst. */
const bandDown = (value: number, limits: [number, number, number, number]) => 5 - limits.filter((l) => value >= l).length;

const percent = (x: number) => `${Math.round(x * 100)}%`;
const count = (n: number, noun: string) => `${n} ${noun}${n === 1 ? '' : 's'}`;

export function exposureCap(app: Application): number {
  return app.history ? EXPOSURE_CAP_RETURNING : EXPOSURE_CAP_NEW;
}

export function evaluateScorecard(app: Application): Decision {
  const { bureau, history } = app;
  const stop = (outcome: Decision['outcome'], knockout?: Decision['knockout']): Decision => ({
    outcome,
    knockout,
    score: 0,
    capped: false,
    rules: [],
  });

  if (bureau?.activeDefault) return stop('DECLINED', 'ACTIVE_DEFAULT_ON_BUREAU');
  if ((history?.exposure ?? 0) + app.amount > exposureCap(app)) return stop('DECLINED', 'EXPOSURE_CAP_EXCEEDED');
  if ((!bureau || bureau.thin) && !history && app.income <= 0) return stop('NEEDS_MORE_INFO');

  const rules: Rule[] = [];
  const rule = (name: string, weight: number, rating: number, evidence: number, reason: string) =>
    rules.push({ id: rules.length + 1, name, weight, rating, evidence, reason });

  const none = 'No credit file';
  const known = bureau ? 1 : 0;
  rule('Credit score', 14, bureau ? band(bureau.score, [600, 650, 700, 750]) : 3, known, bureau ? String(bureau.score) : none);
  rule('Longest overdue, 12 months', 12, bureau ? bandDown(bureau.worstDpd, [1, 30, 60, 90]) : 3, known, bureau ? count(bureau.worstDpd, 'day') : none);
  rule('Missed payments, 24 months', 6, bureau ? bandDown(bureau.missed, [1, 2, 3, 5]) : 3, known, bureau ? String(bureau.missed) : none);

  const enquiries = bureau?.enquiries ?? 0;
  rule('Credit enquiries, 90 days', 6, bandDown(enquiries, [2, 3, 4, 6]), 1, String(enquiries));

  const used = bureau?.utilisationBps ?? 0;
  rule('Credit limit used', 5, bureau ? bandDown(used, [3000, 5000, 7000, 9001]) : 3, known, bureau ? percent(used / BPS) : none);

  const months = bureau?.historyMonths ?? 0;
  rule('Length of credit history', 3, bureau ? band(months, [6, 12, 24, 60]) : 1, 1, bureau ? count(months, 'month') : none);

  if (app.income > 0) {
    // Assumes a 6-month plan at 30% for this order, since the real terms aren't known yet
    const ratio = roundDiv(((bureau?.monthlyEmi ?? 0) + computeEmi(app.amount, 3000, 6)) * BPS, app.income);
    rule('Instalments against income', 12, bandDown(ratio, [2000, 4000, 5000, 6001]), 1, `${percent(ratio / BPS)} of income`);
  } else {
    rule('Instalments against income', 12, 3, 0, 'Income not given');
  }

  const loans = bureau?.activeLoans ?? 0;
  rule('Active loans', 3, bandDown(loans, [2, 3, 4, 5]), 1, String(loans));

  const h = history && history.due > 0 ? history : null;
  const trust = h ? Math.min(1, h.due / 12) : 0;
  const fresh = 'No loans with us yet';
  const onTime = h ? h.onTime / h.due : 0;
  rule('Paid on time with us', 12, h ? band(onTime, [0.7, 0.8, 0.9, 1]) : 3, trust, h ? `${h.onTime} of ${h.due}` : fresh);
  const late = h?.late3m ?? 0;
  rule('Late payments with us', 6, !h || late === 1 ? 3 : late === 0 ? 5 : late === 2 ? 2 : 1, trust, h ? String(late) : fresh);
  const done = h?.completed ?? 0;
  rule('Loans finished with us', 3, !h ? 3 : done >= 5 ? 5 : done >= 2 ? 4 : done + 1, trust, h ? String(done) : fresh);

  rule('Shop’s rating', 3, band(app.merchantRating, [2, 3, 4, 4.5]), 1, `${app.merchantRating} of 5`);

  if (app.orders90d >= 3) {
    const share = app.returns90d / app.orders90d;
    const rating = share > 0.4 ? 1 : share >= 0.25 ? 2 : share >= 0.15 ? 3 : share >= 0.05 ? 4 : 5;
    rule('Returns at this shop', 3, rating, Math.min(1, app.orders90d / 5), `${app.returns90d} of ${count(app.orders90d, 'order')}`);
  } else {
    rule('Returns at this shop', 3, 3, 0, 'Fewer than 3 orders');
  }

  let orderShare = 0;
  if (app.income > 0) {
    orderShare = app.amount / app.income;
    const rating = orderShare > 1 ? 1 : orderShare >= 0.6 ? 2 : orderShare >= 0.35 ? 3 : orderShare >= 0.15 ? 4 : 5;
    rule('Order against income', 9, rating, 1, `${percent(orderShare)} of income`);
  } else if (history && history.largestOrder > 0) {
    const ratio = app.amount / history.largestOrder;
    const rating = ratio > 3 ? 1 : ratio >= 2 ? 2 : ratio >= 1.5 ? 3 : ratio >= 1 ? 4 : 5;
    rule('Order against income', 9, rating, 0.8, `${ratio.toFixed(1)}× largest past order`);
  } else {
    rule('Order against income', 9, 3, 0, 'Income not given');
  }

  rule('Identity', 3, bureau ? 5 : 2, 1, bureau ? 'PAN and mobile match' : 'PAN not at the bureau');

  let sum = 0;
  let weights = 0;
  for (const r of rules) {
    sum += r.rating * (r.weight * r.evidence);
    weights += r.weight * r.evidence;
  }
  let score = Math.min(5, Math.max(1, sum / weights));

  // Many enquiries, nearly full credit and a large order together are worse than each alone
  const capped = enquiries >= 4 && used > 7000 && orderShare > 0.35 && score > 2.5;
  if (capped) score = 2.5;
  score = Math.round(score * 100) / 100;

  return { outcome: score < 2 ? 'DECLINED' : 'APPROVED', score, capped, rules };
}

/* -------------------------------------------------------------- Pricing */

export interface Tier {
  tier: number;
  minScore: number;
  freeDays: number;
  rateBps: number;
  tenors: number[];
}

export const TIERS: Tier[] = [
  { tier: 1, minScore: 4.4, freeDays: 55, rateBps: 2400, tenors: [3, 6, 9, 12] },
  { tier: 2, minScore: 3.8, freeDays: 50, rateBps: 3000, tenors: [3, 6, 9, 12] },
  { tier: 3, minScore: 3.2, freeDays: 45, rateBps: 3600, tenors: [3, 6, 9, 12] },
  { tier: 4, minScore: 2.6, freeDays: 40, rateBps: 4200, tenors: [3, 6] },
  { tier: 5, minScore: 2, freeDays: 35, rateBps: 4800, tenors: [3, 6] },
];

export interface Offer extends Tier {
  financed: number;
  downPayment: number;
  cappedNew: boolean;
  cappedByIncome: boolean;
}

/** Terms for an approved application, or null when nothing can be lent within half the income. */
export function priceOffer(score: number, app: Application): Offer | null {
  const earned = TIERS.find((t) => score >= t.minScore) ?? TIERS[4];
  const cappedNew = !app.history && earned.tier < 3;
  const tier = cappedNew ? TIERS[2] : earned;

  let financed = app.amount;
  if (score < 3) financed = Math.min(app.amount, 500_000);
  else if (score < 4) financed = app.amount - roundDiv(app.amount * 2000, BPS);
  financed = Math.min(financed, exposureCap(app) - (app.history?.exposure ?? 0));

  let cappedByIncome = false;
  if (app.income > 0) {
    const room = Math.floor(app.income / 2) - (app.bureau?.monthlyEmi ?? 0);
    if (room <= 0) return null;
    if (computeEmi(financed, tier.rateBps, 6) > room) {
      cappedByIncome = true;
      let low = 0;
      let high = financed;
      while (low < high) {
        const mid = Math.ceil((low + high) / 2);
        if (computeEmi(mid, tier.rateBps, 6) <= room) low = mid;
        else high = mid - 1;
      }
      financed = low;
    }
  }
  if (financed <= 0) return null;
  return { ...tier, financed, downPayment: app.amount - financed, cappedNew, cappedByIncome };
}

/* --------------------------------------------------------------- Ledger */

export type Account =
  | 'customer_principal_receivable'
  | 'merchant_payable'
  | 'mdr_income'
  | 'cash'
  | 'interest_income'
  | 'fee_income'
  | 'credit_loss_expense';

export interface Entry {
  account: Account;
  debit: number;
  credit: number;
}

export interface Posting {
  key: string;
  entries: Entry[];
}

const dr = (account: Account, debit: number): Entry => ({ account, debit, credit: 0 });
const cr = (account: Account, credit: number): Entry => ({ account, debit: 0, credit });

/** Adds a posting. One whose key is already there changes nothing, and an unbalanced one is refused. */
export function recordPosting(ledger: Posting[], posting: Posting): { ledger: Posting[]; isNew: boolean } {
  if (ledger.some((p) => p.key === posting.key)) return { ledger, isNew: false };
  const { debit, credit } = totals([posting]);
  if (debit !== credit) throw new Error(`Unbalanced posting ${posting.key}: ${debit} and ${credit}`);
  return { ledger: [...ledger, posting], isNew: true };
}

export function totals(ledger: Posting[]): { debit: number; credit: number } {
  const entries = ledger.flatMap((p) => p.entries);
  return { debit: entries.reduce((s, e) => s + e.debit, 0), credit: entries.reduce((s, e) => s + e.credit, 0) };
}

/** Debits minus credits for each account, in the order they were first used. */
export function balances(ledger: Posting[]): [Account, number][] {
  const sums = new Map<Account, number>();
  for (const e of ledger.flatMap((p) => p.entries)) sums.set(e.account, (sums.get(e.account) ?? 0) + e.debit - e.credit);
  return [...sums];
}

/* ------------------------------------------------------------ Loan life */

export type LoanState = 'ACTIVE_INTEREST_FREE' | 'ACTIVE_EMI' | 'DELINQUENT' | 'DEFAULTED' | 'CLOSED';
/** The four kinds of payer that Deferra simulates. */
export type Payer = 'full' | 'monthly' | 'late' | 'stops';

export interface LoanStep {
  kind: 'funded' | 'paid_in_full' | 'converted' | 'collected' | 'failed' | 'late_fee' | 'delinquent' | 'defaulted';
  day: number;
  date: number;
  state: LoanState;
  /** Principal still owed after this step. */
  outstanding: number;
  /** The Kafka topic this step's event is sent to. */
  topic: 'loan.events' | 'installment.events' | 'bureau.furnish';
  seq?: number;
  attempt?: number;
  amount?: number;
  posting?: Posting;
}

/** How many debits of an instalment fail first. Four failures means it is never collected. */
export function failedAttempts(payer: Payer, seq: number): number {
  if (payer === 'late') return [3, 1, 2, 0][(seq - 1) % 4];
  return payer === 'stops' && seq >= 2 ? 4 : 0;
}

export interface LoanTerms {
  id: number;
  principal: number;
  rateBps: number;
  freeDays: number;
  months: number;
  start: number;
}

/** Runs the collector once a day from purchase until the loan is closed or written off. */
export function simulateLoan(loan: LoanTerms, payer: Payer): LoanStep[] {
  const { id, principal, start } = loan;
  const steps: LoanStep[] = [];
  let state: LoanState = 'ACTIVE_INTEREST_FREE';
  let outstanding = principal;

  const mdr = roundDiv(principal * MDR_BPS, BPS);
  const add = (day: number, kind: LoanStep['kind'], topic: LoanStep['topic'], rest: Partial<LoanStep> = {}) =>
    steps.push({ kind, day, date: start + day * DAY, state, outstanding, topic, ...rest });

  add(0, 'funded', 'loan.events', {
    amount: principal,
    posting: {
      key: `loan_${id}:disburse`,
      entries: [dr('customer_principal_receivable', principal), cr('merchant_payable', principal - mdr), ...(mdr > 0 ? [cr('mdr_income', mdr)] : [])],
    },
  });

  if (payer === 'full') {
    state = 'CLOSED';
    outstanding = 0;
    add(loan.freeDays, 'paid_in_full', 'loan.events', {
      amount: principal,
      posting: { key: `loan_${id}:full_pay`, entries: [dr('cash', principal), cr('customer_principal_receivable', principal)] },
    });
    return steps;
  }

  const catchUp = catchUpInterest(principal, loan.rateBps, loan.freeDays);
  const plan = buildSchedule(principal, loan.rateBps, loan.months, start + loan.freeDays * DAY, catchUp).map((i) => ({
    ...i,
    paid: false,
    tried: 0,
    fee: false,
  }));
  state = 'ACTIVE_EMI';
  add(loan.freeDays, 'converted', 'loan.events', { amount: catchUp });

  for (let day = loan.freeDays + 1; ; day++) {
    const now = start + day * DAY;
    for (const inst of plan) {
      if (inst.paid || inst.due > now) continue;
      const overdue = Math.floor((now - inst.due) / DAY);
      const { seq } = inst;

      if (overdue >= 90) {
        const loss = outstanding;
        state = 'DEFAULTED';
        outstanding = 0;
        add(day, 'defaulted', 'bureau.furnish', {
          seq,
          amount: loss,
          posting: { key: `loan_${id}:write_off`, entries: [dr('credit_loss_expense', loss), cr('customer_principal_receivable', loss)] },
        });
        return steps;
      }
      if (overdue >= 30 && state !== 'DELINQUENT') {
        state = 'DELINQUENT';
        add(day, 'delinquent', 'bureau.furnish', { seq });
      }
      if (overdue >= 5 && !inst.fee) {
        inst.fee = true;
        add(day, 'late_fee', 'installment.events', {
          seq,
          amount: LATE_FEE,
          posting: { key: `inst_${seq}:late_fee`, entries: [dr('cash', LATE_FEE), cr('fee_income', LATE_FEE)] },
        });
      }

      // Debits are tried on the due date, then 1, 3 and 5 days later
      const attempt = [0, 1, 3, 5].indexOf(overdue) + 1;
      if (attempt === 0 || inst.tried >= attempt) continue;
      inst.tried = attempt;
      const amount = inst.principal + inst.interest;
      if (attempt <= failedAttempts(payer, seq)) {
        add(day, 'failed', 'installment.events', { seq, attempt, amount });
        continue;
      }
      inst.paid = true;
      outstanding -= inst.principal;
      const closed = plan.every((i) => i.paid);
      if (closed) state = 'CLOSED';
      add(day, 'collected', 'installment.events', {
        seq,
        attempt,
        amount,
        posting: {
          key: `inst_${seq}:collection`,
          entries: [
            dr('cash', amount),
            cr('customer_principal_receivable', inst.principal),
            ...(inst.interest > 0 ? [cr('interest_income', inst.interest)] : []),
          ],
        },
      });
      if (closed) return steps;
    }
  }
}

/* ------------------------------------------------------------ Formatting */

export function formatInr(paise: number): string {
  const abs = Math.abs(paise);
  const rest = abs % 100;
  return `${paise < 0 ? '-' : ''}₹${Math.floor(abs / 100).toLocaleString('en-IN')}${rest ? `.${String(rest).padStart(2, '0')}` : ''}`;
}
