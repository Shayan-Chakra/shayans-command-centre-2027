import React, { useState } from 'react';
import {
  BillItem,
  CurrencyCode,
  ExpenseCategory,
  ExpenseItem,
  PlannerData,
} from '../../types/planner';
import { computeMonthlyMoney, formatMoney } from '../../utils/calculations';
import {
  addMonthsToKey,
  formatMonthDay,
  formatMonthShort,
  formatMonthYear,
} from '../../utils/dates';
import { t } from '../../utils/i18n';
import { IconCheck, IconChevronLeft, IconChevronRight } from '../Icons';

const EXPENSE_CATS: ExpenseCategory[] = [
  'Food',
  'Transport',
  'Shopping',
  'Home',
  'Health',
  'Fun',
  'Other',
];

const EXPENSE_COLORS: Record<string, string> = {
  Bills: 'var(--fitness)',
  Food: 'var(--home)',
  Health: 'var(--fitness)',
  Shopping: 'var(--self)',
  Home: 'var(--personal)',
  Transport: 'var(--work)',
  Fun: 'var(--work)',
  Other: 'var(--muted)',
};

interface MoneyViewProps {
  data: PlannerData;
  selectedDate: string;
  onChangeCurrency: (currency: CurrencyCode) => void;
  onOpenBudgetModal: (monthKey: string) => void;
  onAddExpense: (name: string, amount: number, cat: ExpenseCategory, date: string) => void;
  onEditExpense: (exp: ExpenseItem) => void;
  onAddBillModal: () => void;
  onEditBillModal: (bill: BillItem) => void;
  onToggleBillPaid: (billId: string, monthKey: string) => void;
}

export const MoneyView: React.FC<MoneyViewProps> = ({
  data,
  selectedDate,
  onChangeCurrency,
  onOpenBudgetModal,
  onAddExpense,
  onEditExpense,
  onAddBillModal,
  onEditBillModal,
  onToggleBillPaid,
}) => {
  const lang = data.settings.lang;
  const tr = t(lang);
  const currency = data.settings.currency;

  const [monthKey, setMonthKey] = useState<string>(selectedDate.slice(0, 7));
  const [expName, setExpName] = useState('');
  const [expAmt, setExpAmt] = useState('');
  const [expCat, setExpCat] = useState<ExpenseCategory>('Food');
  const [expDate, setExpDate] = useState(selectedDate);

  const summary = computeMonthlyMoney(data, monthKey);
  const monthShort = formatMonthShort(`${monthKey}-01`, lang);

  const handleAddExp = (e: React.FormEvent) => {
    e.preventDefault();
    const nm = expName.trim();
    const amt = Number(expAmt);
    if (!nm || !Number.isFinite(amt) || amt <= 0) return;
    onAddExpense(nm, amt, expCat, expDate || `${monthKey}-01`);
    setExpName('');
    setExpAmt('');
  };

  return (
    <div>
      <div className="row-hd">
        <div>
          <h1>{tr.tabs.money}</h1>
          <div className="muted" style={{ marginTop: 4 }}>
            {tr.moneySubtitle}
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <select
            className="fi"
            aria-label="Currency"
            value={currency}
            onChange={(e) => onChangeCurrency(e.target.value as CurrencyCode)}
          >
            <option value="INR">₹ INR</option>
            <option value="USD">$ USD</option>
            <option value="EUR">€ EUR</option>
          </select>
          <button
            type="button"
            className="ibtn"
            aria-label="Previous month"
            onClick={() => setMonthKey((m) => addMonthsToKey(m, -1))}
          >
            <IconChevronLeft />
          </button>
          <span style={{ fontWeight: 500, minWidth: 120, textAlign: 'center' }}>
            {formatMonthYear(monthKey, lang)}
          </span>
          <button
            type="button"
            className="ibtn"
            aria-label="Next month"
            onClick={() => setMonthKey((m) => addMonthsToKey(m, 1))}
          >
            <IconChevronRight />
          </button>
        </div>
      </div>

      {/* Summary card */}
      <section className="card">
        <div className="c2" style={{ gap: 18 }}>
          <div>
            <div className="lab">{tr.leftThisMonth}</div>
            <div
              style={{ fontFamily: 'var(--serif)', fontSize: 42, lineHeight: 1.12, marginTop: 4 }}
              className="num"
            >
              {formatMoney(summary.left, currency)}
            </div>
            <div className="lab" style={{ marginTop: 18 }}>
              {tr.spent}
            </div>
            <div
              style={{ fontFamily: 'var(--serif)', fontSize: 32, lineHeight: 1.12, marginTop: 4 }}
              className="num"
            >
              {formatMoney(summary.spent, currency)}
            </div>
          </div>
          <div>
            <div className="lab">{tr.income}</div>
            <div
              style={{ fontFamily: 'var(--serif)', fontSize: 34, lineHeight: 1.12, marginTop: 4 }}
              className="num"
            >
              {formatMoney(summary.income, currency)}
            </div>
          </div>
        </div>

        <div className="pr" style={{ margin: '18px 0 12px' }}>
          <i
            style={{
              width: `${Math.min(100, summary.budgetPct)}%`,
              background: summary.budgetPct > 100 ? 'var(--home)' : 'var(--fitness)',
            }}
          />
        </div>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
          <span className="muted" style={{ fontSize: 13.5 }}>
            {summary.budget > 0
              ? tr.budgetUsed(summary.budgetPct, formatMoney(summary.budget, currency))
              : tr.noBudgetSet}
          </span>
          <button
            type="button"
            className="btn sm"
            onClick={() => onOpenBudgetModal(monthKey)}
          >
            {tr.editIncomeBudget}
          </button>
        </div>
      </section>

      {/* Bottom: Expenses + Where it went & Bills */}
      <div className="c21 mt">
        <section className="card">
          <h2 style={{ marginBottom: 14 }}>{tr.expenses}</h2>
          <form className="inline-form" style={{ marginBottom: 14 }} onSubmit={handleAddExp}>
            <input
              type="text"
              className="fi grow"
              placeholder={tr.whatWasIt}
              value={expName}
              onChange={(e) => setExpName(e.target.value)}
            />
            <input
              type="number"
              className="fi"
              style={{ width: 96 }}
              min={0}
              step="any"
              placeholder={tr.amount}
              value={expAmt}
              onChange={(e) => setExpAmt(e.target.value)}
            />
            <select
              className="fi"
              aria-label="Expense category"
              value={expCat}
              onChange={(e) => setExpCat(e.target.value as ExpenseCategory)}
            >
              {EXPENSE_CATS.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <input
              type="date"
              className="fi"
              style={{ width: 'auto' }}
              aria-label="Expense date"
              value={expDate}
              onChange={(e) => setExpDate(e.target.value)}
            />
            <button type="submit" className="btn p">
              {tr.addExpense}
            </button>
          </form>

          <div className="list">
            {summary.monthExpenses.length === 0 ? (
              <div className="muted" style={{ fontSize: 13.5, padding: '8px 0' }}>
                {tr.noExpenses}
              </div>
            ) : (
              summary.monthExpenses.map((ex) => {
                const c = EXPENSE_COLORS[ex.cat] ?? 'var(--muted)';
                return (
                  <button
                    key={ex.id}
                    type="button"
                    className="li"
                    style={{ width: '100%', textAlign: 'left' }}
                    onClick={() => onEditExpense(ex)}
                  >
                    <span className="muted" style={{ width: 52, fontSize: 12.5 }}>
                      {formatMonthDay(ex.date, lang)}
                    </span>
                    <span className="tx">{ex.name}</span>
                    <span
                      className="cat-pill"
                      style={{ background: `color-mix(in srgb, ${c} 16%, var(--card))` }}
                    >
                      <i className="cat-dot" style={{ background: c }} />
                      {ex.cat}
                    </span>
                    <span className="num" style={{ fontWeight: 500 }}>
                      {formatMoney(ex.amount, currency)}
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </section>

        <div className="stack">
          <section className="card">
            <h2 style={{ marginBottom: 14 }}>{tr.whereItWent}</h2>
            {summary.breakdown.length === 0 ? (
              <div className="muted" style={{ fontSize: 13.5 }}>
                {tr.nothingSpent}
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {summary.breakdown.map((row) => (
                  <div key={row.name}>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        fontSize: 13.5,
                        marginBottom: 6,
                      }}
                    >
                      <span>{row.name}</span>
                      <span className="muted num">
                        {formatMoney(row.total, currency)} · {row.pct}%
                      </span>
                    </div>
                    <div className="pr">
                      <i
                        style={{
                          width: `${row.pct}%`,
                          background: EXPENSE_COLORS[row.name] ?? 'var(--work)',
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="card">
            <div className="card-hd">
              <h2>{tr.billsSubscriptions}</h2>
              <button
                type="button"
                className="ibtn"
                aria-label="Add bill"
                onClick={onAddBillModal}
              >
                +
              </button>
            </div>
            <div className="list">
              {data.money.bills.length === 0 ? (
                <div className="muted" style={{ fontSize: 13.5, padding: '8px 0' }}>
                  {tr.noBills}
                </div>
              ) : (
                data.money.bills.map((bill) => {
                  const isPaid = Boolean(bill.paid[monthKey]);
                  return (
                    <div key={bill.id} className={`li${isPaid ? ' done' : ''}`}>
                      <button
                        type="button"
                        className={`chk${isPaid ? ' on' : ''}`}
                        style={{
                          background: isPaid ? 'var(--fitness)' : 'transparent',
                          borderColor: isPaid ? 'transparent' : 'var(--fitness)',
                        }}
                        aria-label={`Mark ${bill.name} paid`}
                        onClick={() => onToggleBillPaid(bill.id, monthKey)}
                      >
                        {isPaid && <IconCheck />}
                      </button>
                      <button
                        type="button"
                        className="tx"
                        onClick={() => onEditBillModal(bill)}
                      >
                        <div>{bill.name}</div>
                        <div className="muted" style={{ fontSize: 12 }}>
                          {tr.due(`${monthShort} ${bill.day}`)}
                        </div>
                      </button>
                      <span className="num" style={{ fontWeight: 500 }}>
                        {formatMoney(bill.amount, currency)}
                      </span>
                    </div>
                  );
                })
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
