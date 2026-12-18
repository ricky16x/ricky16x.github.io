import React, { useState } from 'react';
import { SkipForward, StepBack, StepForward } from 'lucide-react';
import {
  Application,
  balances,
  buildSchedule,
  BureauFile,
  catchUpInterest,
  Decision,
  evaluateScorecard,
  exposureCap,
  formatInr,
  LoanState,
  LoanStep,
  Offer,
  Payer,
  Posting,
  priceOffer,
  recordPosting,
  Rule,
  simulateLoan,
  TIERS,
  totals,
} from '../lib/deferra';
import { Frame, Label } from './PlaygroundFrame';

const DAY = 86_400_000;
const LOAN_ID = 1042;

const SHOP = { merchantRating: 4.5, orders90d: 5, returns90d: 0 };
const GOOD_FILE: BureauFile = {
  score: 780,
  worstDpd: 0,
  missed: 0,
  enquiries: 1,
  utilisationBps: 1800,
  historyMonths: 48,
  monthlyEmi: 250_000,
  activeLoans: 2,
};

const APPLICANTS: { name: string; detail: string; app: Application }[] = [
  {
    name: 'Regular customer',
    detail: 'Three loans repaid, none late',
    app: {
      ...SHOP,
      amount: 1_200_000,
      income: 6_000_000,
      bureau: GOOD_FILE,
      history: { completed: 3, due: 18, onTime: 18, late3m: 0, largestOrder: 1_500_000, exposure: 0 },
    },
  },
  {
    name: 'First purchase',
    detail: 'Good credit, new to us',
    app: { ...SHOP, amount: 800_000, income: 5_000_000, bureau: { ...GOOD_FILE, score: 760 }, history: null, orders90d: 1 },
  },
  {
    name: 'Stretched',
    detail: 'Card nearly full, asking around',
    app: {
      ...SHOP,
      amount: 1_500_000,
      income: 4_000_000,
      bureau: { score: 680, worstDpd: 20, missed: 2, enquiries: 4, utilisationBps: 7800, historyMonths: 30, monthlyEmi: 1_000_000, activeLoans: 3 },
      history: { completed: 1, due: 6, onTime: 5, late3m: 1, largestOrder: 900_000, exposure: 0 },
    },
  },
  {
    name: 'No credit file',
    detail: 'New, and income not given',
    app: { ...SHOP, amount: 600_000, income: 0, bureau: null, history: null, orders90d: 0 },
  },
  {
    name: 'Past default',
    detail: 'An unpaid loan elsewhere',
    app: {
      ...SHOP,
      amount: 600_000,
      income: 4_500_000,
      bureau: { ...GOOD_FILE, score: 560, worstDpd: 90, missed: 4, activeDefault: true },
      history: null,
    },
  },
];

const PAYERS: { id: Payer; name: string }[] = [
  { id: 'full', name: 'Pays in full' },
  { id: 'monthly', name: 'Pays monthly' },
  { id: 'late', name: 'Pays late' },
  { id: 'stops', name: 'Stops paying' },
];

const Slider: React.FC<{
  label: string;
  value: number;
  shown: string;
  min: number;
  max: number;
  step: number;
  disabled?: boolean;
  onChange: (n: number) => void;
}> = ({ label, value, shown, min, max, step, disabled, onChange }) => (
  <label className={`block text-sm font-bold ${disabled ? 'opacity-50' : ''}`}>
    {label}
    <span className="block text-2xl font-extrabold tabular-nums">{shown}</span>
    <input
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      disabled={disabled}
      aria-valuetext={shown}
      onChange={(e) => onChange(Number(e.target.value))}
      className="mt-1 h-8 w-full"
    />
  </label>
);

function verdict(decision: Decision, offer: Offer | null, app: Application): { tone: string; title: string; why: string } {
  if (decision.outcome === 'NEEDS_MORE_INFO') {
    return { tone: 'yellow', title: 'Needs more info', why: 'There’s no credit file and no history, so Deferra asks for income. Give one above.' };
  }
  if (decision.knockout === 'ACTIVE_DEFAULT_ON_BUREAU') {
    return { tone: 'red', title: 'Declined', why: 'An unpaid default on the credit file ends it here. The 15 rules never run.' };
  }
  if (decision.knockout) {
    return {
      tone: 'red',
      title: 'Declined',
      why: `${app.history ? 'Customers' : 'New customers'} can owe ${formatInr(exposureCap(app))} at most. The 15 rules never run.`,
    };
  }
  if (decision.outcome === 'DECLINED') return { tone: 'red', title: 'Declined', why: 'The score is below 2.' };
  if (!offer) return { tone: 'red', title: 'Declined', why: 'Existing instalments already take half the income or more, so there’s no room for another.' };
  const why = [
    decision.capped && 'Many enquiries, a nearly full card and a large order together cap the score at 2.5.',
    offer.cappedNew && 'New customers start at tier 3, however good the score.',
    offer.cappedByIncome && 'The loan is cut so that instalments stay within half the income.',
    !offer.cappedByIncome && offer.downPayment > 0 && (decision.score < 3 ? 'Below a score of 3, the most it lends is ₹5,000.' : 'Below a score of 4, 20% is paid upfront.'),
  ].filter(Boolean);
  return { tone: 'green', title: 'Approved', why: why.join(' ') || 'The full amount, with nothing upfront.' };
}

/** The score from 1 to 5, over the tiers it can land in. */
const ScoreBar: React.FC<{ score: number; tier?: number }> = ({ score, tier }) => {
  const at = (s: number) => ((s - 1) / 4) * 100;
  const bands = [...TIERS].reverse();
  return (
    <div className="relative pt-3" role="img" aria-label={`Score ${score.toFixed(2)} out of 5`}>
      <div className="flex h-7 gap-0.5 overflow-hidden rounded-lg text-xs leading-7 font-bold">
        <span className="bg-elevated pl-2 text-secondary" style={{ width: `${at(2)}%` }}>
          No
        </span>
        {bands.map((t, i) => (
          <span
            key={t.tier}
            className={`truncate text-center ${t.tier === tier ? 'accent-bg' : 'bg-elevated text-secondary'}`}
            style={{ width: `${at(bands[i + 1]?.minScore ?? 5) - at(t.minScore)}%` }}
          >
            {t.tier}
          </span>
        ))}
      </div>
      <span
        aria-hidden="true"
        className="absolute top-0 h-13 w-1 -translate-x-1/2 rounded-full bg-[var(--text-primary)] transition-[left] duration-500"
        style={{ left: `${at(score)}%` }}
      />
    </div>
  );
};

const RuleRow: React.FC<{ rule: Rule }> = ({ rule }) => {
  const used = rule.evidence > 0;
  const tone = rule.rating >= 4 ? 'line-green' : rule.rating === 3 ? 'line-yellow' : 'line-red';
  return (
    <li className={`flex items-center gap-3 border-t border-subtle py-1.5 text-sm ${used ? '' : 'opacity-60'}`}>
      <span className="min-w-0 flex-1">
        <span className="font-semibold">{rule.name}</span> <span className="text-secondary">{rule.reason}</span>
      </span>
      <span className={`${tone} flex shrink-0 gap-0.5`} role="img" aria-label={used ? `${rule.rating} of 5` : 'Not counted'}>
        {[1, 2, 3, 4, 5].map((n) => (
          <span key={n} className={`h-3 w-2 rounded-sm transition-colors ${used && n <= rule.rating ? 'bg-line' : 'bg-[var(--border-subtle)]'}`} />
        ))}
      </span>
      <span className="w-8 shrink-0 text-right font-mono text-xs text-secondary" title="Weight">
        ×{rule.weight}
      </span>
    </li>
  );
};

const STATES: Record<LoanState, { name: string; tone: string }> = {
  ACTIVE_INTEREST_FREE: { name: 'Interest-free', tone: 'blue' },
  ACTIVE_EMI: { name: 'Paying monthly', tone: 'blue' },
  DELINQUENT: { name: 'Delinquent', tone: 'orange' },
  DEFAULTED: { name: 'Defaulted', tone: 'red' },
  CLOSED: { name: 'Closed', tone: 'green' },
};

function stepText(s: LoanStep, months: number): { title: string; detail: string } {
  const money = formatInr(s.amount ?? 0);
  const of = `Instalment ${s.seq} of ${months}`;
  switch (s.kind) {
    case 'funded':
      return { title: 'The shop is paid', detail: `${money} is lent. Deferra keeps 4% as the shop’s fee.` };
    case 'paid_in_full':
      return { title: 'Paid in full, no interest', detail: `${money} is collected when the free period ends.` };
    case 'converted':
      return { title: 'Turned into instalments', detail: `The free period ended unpaid, so ${money} of interest for those days joins the first instalment.` };
    case 'collected':
      return {
        title: s.state === 'CLOSED' ? 'Last instalment paid' : `${of} paid`,
        detail: s.attempt === 1 ? `${money}, on the due date.` : `${money}, on attempt ${s.attempt}.`,
      };
    case 'failed':
      return { title: `${of} bounced`, detail: s.attempt! < 4 ? `Attempt ${s.attempt}. It tries again in ${s.attempt === 1 ? '1 day' : '2 days'}.` : 'The last of four attempts.' };
    case 'late_fee':
      return { title: `${money} late fee`, detail: `${of} is 5 days overdue. The fee is charged once.` };
    case 'delinquent':
      return { title: 'Reported to the credit bureau', detail: `${of} is 30 days overdue.` };
    case 'defaulted':
      return { title: 'Written off', detail: `${of} is 90 days overdue, so the remaining ${money} becomes a loss.` };
  }
}

const BAD: LoanStep['kind'][] = ['failed', 'late_fee', 'delinquent', 'defaulted'];

const ACCOUNT_NAMES: Record<string, string> = {
  customer_principal_receivable: 'Customer owes',
  merchant_payable: 'Owed to the shop',
  mdr_income: 'Shop fee income',
  cash: 'Cash',
  interest_income: 'Interest income',
  fee_income: 'Late fee income',
  credit_loss_expense: 'Credit loss',
};

const Ledger: React.FC<{ ledger: Posting[] }> = ({ ledger }) => {
  // Which posting was sent again, so the message goes away when a new one arrives
  const [resent, setResent] = useState<string | null>(null);
  const latest = ledger[ledger.length - 1];
  const { debit, credit } = totals(ledger);
  const resend = () => {
    if (!recordPosting(ledger, latest).isNew) setResent(latest.key);
  };
  return (
    <div className="rounded-2xl accent-bg-soft p-4">
      <Label>Latest posting</Label>
      <p className="mt-1 font-mono text-sm font-semibold break-all">{latest.key}</p>
      <table className="mt-1 w-full text-sm">
        <thead>
          <tr className="text-right text-xs text-secondary">
            <th className="text-left font-medium">Account</th>
            <th className="font-medium">Debit</th>
            <th className="font-medium">Credit</th>
          </tr>
        </thead>
        <tbody className="tabular-nums">
          {latest.entries.map((e) => (
            <tr key={e.account} className="border-t border-subtle text-right">
              <td className="py-1.5 text-left">{ACCOUNT_NAMES[e.account]}</td>
              <td className="pl-2 font-semibold">{e.debit > 0 && formatInr(e.debit)}</td>
              <td className="pl-2 font-semibold">{e.credit > 0 && formatInr(e.credit)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2">
        <button type="button" onClick={resend} className="btn btn-sm">
          Send it again
        </button>
        <p aria-live="polite" className="flex-1 basis-40 text-sm">
          {resent === latest.key && 'That key is already in the ledger, so nothing was added.'}
        </p>
      </div>

      <div className="mt-5">
        <Label>
          Balances after {ledger.length} posting{ledger.length === 1 ? '' : 's'}
        </Label>
      </div>
      <dl className="mt-1 text-sm tabular-nums">
        {balances(ledger).map(([account, amount]) => (
          <div key={account} className="flex justify-between gap-3 py-0.5">
            <dt>{ACCOUNT_NAMES[account]}</dt>
            <dd className="font-semibold">
              {formatInr(Math.abs(amount))}
              <span className="ml-1.5 inline-block w-5 text-xs font-medium text-secondary">{amount > 0 ? 'Dr' : amount < 0 ? 'Cr' : ''}</span>
            </dd>
          </div>
        ))}
      </dl>
      <p className="mt-3 border-t border-subtle pt-3 text-sm font-bold text-good">
        Debits {formatInr(debit)} = credits {formatInr(credit)}
      </p>
    </div>
  );
};

const LoanLife: React.FC<{ offer: Offer; months: number; start: number }> = ({ offer, months, start }) => {
  const [payer, setPayer] = useState<Payer>('late');
  const [chosen, setChosen] = useState(0);

  const steps = simulateLoan({ id: LOAN_ID, principal: offer.financed, rateBps: offer.rateBps, freeDays: offer.freeDays, months, start }, payer);
  const at = Math.min(chosen, steps.length - 1);
  const now = steps[at];
  const lastDay = steps[steps.length - 1].day;
  const past = steps.slice(0, at + 1);
  const ledger = past.reduce<Posting[]>((l, s) => (s.posting ? recordPosting(l, s.posting).ledger : l), []);
  const state = STATES[now.state];
  const text = stepText(now, months);

  return (
    <section className="mt-8 border-t border-subtle pt-6">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <h3 className="text-2xl">Then follow the loan</h3>
        <div className="flex flex-wrap gap-2" role="group" aria-label="How the customer pays">
          {PAYERS.map((p) => (
            <button
              key={p.id}
              type="button"
              aria-pressed={payer === p.id}
              onClick={() => {
                setPayer(p.id);
                setChosen(0);
              }}
              className="chip"
            >
              {p.name}
            </button>
          ))}
        </div>
      </div>

      <div className="relative mx-1.5 mt-6 h-6" aria-hidden="true">
        <span className="absolute inset-x-0 top-2.5 h-1 rounded-full bg-[var(--border-subtle)]" />
        <span className="absolute top-2.5 left-0 h-1 rounded-full bg-line transition-[width] duration-300" style={{ width: `${(now.day / lastDay) * 100}%` }} />
        {steps.map((s, i) => (
          <span
            key={i}
            className={`absolute top-1.5 h-3 w-3 -translate-x-1/2 rounded-full border-2 border-[var(--bg-surface)] transition-colors ${
              BAD.includes(s.kind) ? 'line-red' : 'line-green'
            } ${i <= at ? 'bg-line' : 'bg-[var(--border-strong)]'} ${i === at ? 'scale-150' : ''}`}
            style={{ left: `${(s.day / lastDay) * 100}%` }}
          />
        ))}
      </div>
      <div className="mt-5 grid gap-6 lg:grid-cols-[3fr_2fr]">
        <div>
          <div className="flex flex-wrap gap-2">
            <button type="button" disabled={at === 0} onClick={() => setChosen(at - 1)} aria-label="Previous event" title="Previous event" className="btn px-3!">
              <StepBack className="h-4 w-4" />
            </button>
            <button type="button" disabled={at === steps.length - 1} onClick={() => setChosen(at + 1)} className="btn btn-primary">
              <StepForward className="h-4 w-4" /> Next event
            </button>
            <button type="button" disabled={at === steps.length - 1} onClick={() => setChosen(steps.length - 1)} className="btn">
              <SkipForward className="h-4 w-4" /> To the end
            </button>
          </div>

          <div aria-live="polite" className="mt-5 min-h-30">
            <p className="text-sm font-bold text-secondary">
              Day {now.day}, {new Date(now.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })}
            </p>
            <p className="text-2xl font-extrabold">{text.title}</p>
            <p className="mt-1">{text.detail}</p>
          </div>
          <p className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <span className={`line-${state.tone} rounded-full accent-bg px-3 py-1 text-sm font-bold`}>{state.name}</span>
            <span>
              <strong className="tabular-nums">{formatInr(now.outstanding)}</strong> still owed
            </span>
          </p>
          <p className="mt-2 text-sm text-secondary">
            In the real system this event goes to Kafka as <span className="font-mono">{now.topic}</span>.
          </p>

          {past.length > 1 && (
            <ol className="mt-4 max-h-44 overflow-y-auto border-t border-subtle text-sm" tabIndex={0} aria-label="Earlier events">
              {past
                .slice(0, -1)
                .reverse()
                .map((s, i) => (
                  <li key={past.length - i} className="flex gap-3 border-b border-subtle py-1.5">
                    <span className="w-14 shrink-0 text-secondary tabular-nums">Day {s.day}</span>
                    {stepText(s, months).title}
                  </li>
                ))}
            </ol>
          )}
        </div>
        <Ledger ledger={ledger} />
      </div>
    </section>
  );
};

export const DeferraPlayground: React.FC = () => {
  const [app, setApp] = useState(APPLICANTS[0].app);
  const [applicant, setApplicant] = useState(0);
  const [tenor, setTenor] = useState(6);
  const [start] = useState(() => Math.floor(Date.now() / DAY) * DAY);

  const decision = evaluateScorecard(app);
  const offer = decision.outcome === 'APPROVED' ? priceOffer(decision.score, app) : null;
  const months = offer?.tenors.includes(tenor) ? tenor : 6;
  const { tone, title, why } = verdict(decision, offer, app);
  const { bureau } = app;
  const setBureau = (change: Partial<BureauFile>) => setApp((a) => ({ ...a, bureau: a.bureau && { ...a.bureau, ...change } }));

  const catchUp = offer ? catchUpInterest(offer.financed, offer.rateBps, offer.freeDays) : 0;
  const schedule = offer ? buildSchedule(offer.financed, offer.rateBps, months, start + offer.freeDays * DAY, catchUp) : [];
  const interest = schedule.reduce((sum, i) => sum + i.interest, 0);

  return (
    <Frame>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Applicant">
        {APPLICANTS.map((a, i) => (
          <button
            key={a.name}
            type="button"
            aria-pressed={applicant === i}
            onClick={() => {
              setApplicant(i);
              setApp(a.app);
            }}
            className="chip"
          >
            {a.name}
          </button>
        ))}
      </div>
      <p className="mt-2 text-sm text-secondary">{APPLICANTS[applicant].detail}. Change anything below.</p>

      <div className="mt-5 grid grid-cols-2 gap-x-6 gap-y-4 lg:grid-cols-4">
        <Slider label="Purchase" value={app.amount / 100} shown={formatInr(app.amount)} min={1000} max={60000} step={500} onChange={(n) => setApp((a) => ({ ...a, amount: n * 100 }))} />
        <Slider
          label="Monthly income"
          value={app.income / 100}
          shown={app.income ? formatInr(app.income) : 'Not given'}
          min={0}
          max={150000}
          step={1000}
          onChange={(n) => setApp((a) => ({ ...a, income: n * 100 }))}
        />
        <Slider label="Credit score" value={bureau?.score ?? 450} shown={bureau ? String(bureau.score) : 'No file'} min={450} max={850} step={5} disabled={!bureau} onChange={(score) => setBureau({ score })} />
        <Slider
          label="Credit limit used"
          value={(bureau?.utilisationBps ?? 0) / 100}
          shown={bureau ? `${bureau.utilisationBps / 100}%` : 'No file'}
          min={0}
          max={100}
          step={1}
          disabled={!bureau}
          onChange={(n) => setBureau({ utilisationBps: n * 100 })}
        />
      </div>

      <div className="mt-6 grid gap-x-10 gap-y-8 lg:grid-cols-2">
        <div>
          <div aria-live="polite">
            <p className={`line-${tone} inline-block rounded-full accent-bg px-4 py-1.5 font-bold`}>{title}</p>
            <p className="mt-2">{why}</p>
          </div>

          {decision.rules.length > 0 && (
            <div className="mt-4">
              <p className="text-3xl font-black tabular-nums">
                {decision.score.toFixed(2)} <span className="text-base font-bold text-secondary">out of 5{offer && `, tier ${offer.tier} of 5`}</span>
              </p>
              <ScoreBar score={decision.score} tier={offer?.tier} />
            </div>
          )}

          {offer && (
            <>
              <dl className="mt-5 grid grid-cols-2 gap-x-6 gap-y-3 tabular-nums">
                {[
                  ['Lent', formatInr(offer.financed)],
                  ['Paid upfront', formatInr(offer.downPayment)],
                  ['Interest-free', `${offer.freeDays} days`],
                  ['After that', `${offer.rateBps / 100}% a year`],
                ].map(([k, v]) => (
                  <div key={k}>
                    <dt className="text-sm text-secondary">{k}</dt>
                    <dd className="text-xl font-extrabold">{v}</dd>
                  </div>
                ))}
              </dl>

              <div className="mt-5">
                <Label>If it isn’t paid by then, pay over</Label>
                <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label="Number of months">
                  {[3, 6, 9, 12].map((t) => (
                    <button key={t} type="button" disabled={!offer.tenors.includes(t)} aria-pressed={months === t} onClick={() => setTenor(t)} className="chip">
                      {t} months
                    </button>
                  ))}
                </div>
                <ol className="mt-4 flex h-28 items-end gap-1" aria-label="Instalments">
                  {schedule.map((i) => {
                    const total = i.principal + i.interest;
                    return (
                      <li
                        key={i.seq}
                        title={`Month ${i.seq}: ${formatInr(i.principal)} of the loan and ${formatInr(i.interest)} interest`}
                        className="flex flex-1 flex-col overflow-hidden rounded-t-md"
                        style={{ height: `${(total / (schedule[0].principal + schedule[0].interest)) * 100}%` }}
                      >
                        <span className="line-orange bg-line" style={{ height: `${(i.interest / total) * 100}%` }} />
                        <span className="flex-1 bg-line" />
                      </li>
                    );
                  })}
                </ol>
                <p className="mt-2 text-sm">
                  <span className="mr-1.5 inline-block h-2.5 w-2.5 rounded-sm bg-line" />
                  {formatInr(offer.financed)} loan
                  <span className="line-orange mr-1.5 ml-4 inline-block h-2.5 w-2.5 rounded-sm bg-line" />
                  {formatInr(interest)} interest, {formatInr(catchUp)} of it for the free days
                </p>
              </div>
            </>
          )}
        </div>

        <div>
          <Label>The 15 rules</Label>
          {decision.rules.length > 0 ? (
            <ol className="mt-2">
              {decision.rules.map((r) => (
                <RuleRow key={r.id} rule={r} />
              ))}
            </ol>
          ) : (
            <p className="mt-2 rounded-2xl bg-elevated p-4">
              {decision.outcome === 'NEEDS_MORE_INFO' ? 'They run once the income is known.' : 'Skipped. One fact was enough to decide.'}
            </p>
          )}
          {decision.rules.some((r) => r.evidence === 0) && <p className="mt-2 text-sm text-secondary">Faded rules have nothing to go on, so they don’t count.</p>}
        </div>
      </div>

      {offer && <LoanLife key={applicant} offer={offer} months={months} start={start} />}

      <p className="mt-6 text-sm text-secondary">
        These are Deferra’s rules, pricing, collector and ledger postings, ported from Go to run in your browser. Every amount is in whole paise.
      </p>
    </Frame>
  );
};
