import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Check, Copy, Plus, Scale, Trash2, Users } from 'lucide-react';
import { useLanguage } from '../lib/i18n';

interface ExpenseEntry {
  id: string;
  title: string;
  amount: number;
  paidBy: string;
}

interface SettlementTransfer {
  from: string;
  to: string;
  amount: number;
}

const STORAGE_KEY = 'bd64_trip_settlement_v1';

interface SavedState {
  members: string[];
  expenses: ExpenseEntry[];
}

function computeSettlements(members: string[], expenses: ExpenseEntry[]): SettlementTransfer[] {
  if (members.length < 2 || expenses.length === 0) return [];
  const total = expenses.reduce((sum, e) => sum + e.amount, 0);
  const fairShare = total / members.length;

  const balances = new Map<string, number>();
  members.forEach((m) => balances.set(m, -fairShare));
  expenses.forEach((e) => {
    if (balances.has(e.paidBy)) {
      balances.set(e.paidBy, (balances.get(e.paidBy) || 0) + e.amount);
    }
  });

  const debtors: Array<{ name: string; amount: number }> = [];
  const creditors: Array<{ name: string; amount: number }> = [];

  balances.forEach((bal, name) => {
    if (bal < -0.5) debtors.push({ name, amount: -bal });
    else if (bal > 0.5) creditors.push({ name, amount: bal });
  });

  debtors.sort((a, b) => b.amount - a.amount);
  creditors.sort((a, b) => b.amount - a.amount);

  const transfers: SettlementTransfer[] = [];
  let i = 0;
  let j = 0;

  while (i < debtors.length && j < creditors.length) {
    const pay = Math.min(debtors[i].amount, creditors[j].amount);
    if (pay >= 1) {
      transfers.push({
        from: debtors[i].name,
        to: creditors[j].name,
        amount: Math.round(pay),
      });
    }
    debtors[i].amount -= pay;
    creditors[j].amount -= pay;
    if (debtors[i].amount < 0.5) i++;
    if (creditors[j].amount < 0.5) j++;
  }

  return transfers;
}

export const ExpenseSettlementTracker: React.FC = () => {
  const { lang, tr, num, formatCurrency } = useLanguage();

  const [state, setState] = useState<SavedState>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as SavedState;
        if (Array.isArray(parsed.members) && Array.isArray(parsed.expenses)) {
          return parsed;
        }
      }
    } catch {
      // ignore
    }
    return {
      members: ['রাফি', 'সাদিয়া', 'কামরুল'],
      expenses: [
        { id: 'ex_1', title: 'বাস টিকেট', amount: 3600, paidBy: 'রাফি' },
        { id: 'ex_2', title: 'রিসোর্ট বুকিং', amount: 5400, paidBy: 'কামরুল' },
      ],
    };
  });

  const [newMember, setNewMember] = useState('');
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [paidBy, setPaidBy] = useState(state.members[0] || '');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore
    }
  }, [state]);

  useEffect(() => {
    if (!state.members.includes(paidBy)) {
      setPaidBy(state.members[0] || '');
    }
  }, [state.members, paidBy]);

  const totalSpent = useMemo(
    () => state.expenses.reduce((sum, e) => sum + e.amount, 0),
    [state.expenses],
  );
  const perPersonShare = state.members.length > 0 ? Math.round(totalSpent / state.members.length) : 0;
  const settlements = useMemo(
    () => computeSettlements(state.members, state.expenses),
    [state.members, state.expenses],
  );

  const handleAddMember = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newMember.trim().slice(0, 24);
    if (!clean || state.members.includes(clean)) return;
    setState((prev) => ({ ...prev, members: [...prev.members, clean] }));
    setNewMember('');
  };

  const handleRemoveMember = (name: string) => {
    setState((prev) => ({
      members: prev.members.filter((m) => m !== name),
      expenses: prev.expenses.filter((ex) => ex.paidBy !== name),
    }));
  };

  const handleAddExpense = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Math.round(Number(amount));
    if (!title.trim() || !amt || amt <= 0 || !paidBy) return;
    setState((prev) => ({
      ...prev,
      expenses: [
        {
          id: `ex_${Date.now()}`,
          title: title.trim().slice(0, 48),
          amount: amt,
          paidBy,
        },
        ...prev.expenses,
      ],
    }));
    setTitle('');
    setAmount('');
  };

  const handleDeleteExpense = (id: string) => {
    setState((prev) => ({
      ...prev,
      expenses: prev.expenses.filter((ex) => ex.id !== id),
    }));
  };

  const handleCopySummary = async () => {
    const lines = [
      lang === 'bn'
        ? `কে-কত-দিল হিসাব (${num(state.members.length)} জন) · মোট: ${formatCurrency(totalSpent)} · জনপ্রতি: ${formatCurrency(perPersonShare)}`
        : `Trip Settlement (${state.members.length} travelers) · Total: ${formatCurrency(totalSpent)} · Per person: ${formatCurrency(perPersonShare)}`,
      ...settlements.map((s) =>
        lang === 'bn'
          ? `• ${s.from} → ${s.to}: ${formatCurrency(s.amount)}`
          : `• ${s.from} → ${s.to}: ${formatCurrency(s.amount)}`,
      ),
    ];
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopied(true);
      setTimeout(() => setCopied(false), 2400);
    } catch {
      // ignore
    }
  };

  return (
    <div className="surface-3d rounded-2xl p-5 md:p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3.5 border-b border-emerald-400/15">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full border border-emerald-400/35 bg-emerald-500/12 flex items-center justify-center shrink-0">
            <Scale className="w-5 h-5 text-emerald-300" />
          </div>
          <div>
            <h3 className="text-base md:text-lg font-bold text-[#ECF5F1]">
              {tr('কে-কত-দিল ট্র্যাকার (Who Owes Whom)', 'Who-Owes-Whom Expense Tracker')}
            </h3>
            <p className="text-xs text-[#9CB3AA]">
              {tr(
                'ট্রিপ চলাকালীন কে কোন খরচ দিয়েছে লিখুন — শেষে সবচেয়ে কম লেনদেনে হিসাব মিটিয়ে নিন',
                'Log who paid what and get the minimum settlement transfers automatically',
              )}
            </p>
          </div>
        </div>
        <div className="text-right font-mono-num">
          <div className="text-xs text-[#9CB3AA]">{tr('মোট খরচ', 'Total')}</div>
          <div className="text-lg font-bold text-amber-300">{formatCurrency(totalSpent)}</div>
        </div>
      </div>

      {/* Travelers Roster */}
      <div className="space-y-2">
        <div className="text-xs font-semibold text-[#ECF5F1] flex items-center gap-1.5">
          <Users className="w-3.5 h-3.5 text-emerald-400" />
          <span>{tr('সফরসঙ্গী তালিকা', 'Group Members')} ({num(state.members.length)})</span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {state.members.map((m) => (
            <span
              key={m}
              className="px-3 py-1 rounded-xl well-3d text-xs text-[#ECF5F1] inline-flex items-center gap-1.5"
            >
              <span>{m}</span>
              {state.members.length > 2 && (
                <button
                  type="button"
                  onClick={() => handleRemoveMember(m)}
                  aria-label={`${m} সরান`}
                  className="text-[#9CB3AA] hover:text-rose-300 cursor-pointer"
                >
                  ×
                </button>
              )}
            </span>
          ))}
          <form onSubmit={handleAddMember} className="inline-flex items-center gap-1.5">
            <input
              type="text"
              maxLength={24}
              value={newMember}
              onChange={(e) => setNewMember(e.target.value)}
              placeholder={tr('নাম লিখুন...', 'Add name...')}
              className="w-28 px-2.5 py-1 rounded-xl well-3d text-xs text-[#ECF5F1] placeholder:text-[#9CB3AA]/55 focus:outline-none focus:border-emerald-400"
            />
            <button
              type="submit"
              className="px-2.5 py-1 rounded-xl btn-3d-surface text-xs text-emerald-300 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>
      </div>

      {/* Add Expense Form + Results Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-7 space-y-3">
          <form onSubmit={handleAddExpense} className="grid grid-cols-1 sm:grid-cols-12 gap-2">
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={tr('খরচের বিবরণ (যেমন: দুপুরের খাবার)', 'Expense title...')}
              className="sm:col-span-5 px-3 py-2 rounded-xl well-3d text-xs text-[#ECF5F1] placeholder:text-[#9CB3AA]/55 focus:outline-none focus:border-emerald-400"
            />
            <input
              type="number"
              min={1}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder={tr('টাকা (৳)', 'Amount')}
              className="sm:col-span-3 px-3 py-2 rounded-xl well-3d text-xs font-mono-num text-[#ECF5F1] placeholder:text-[#9CB3AA]/55 focus:outline-none focus:border-emerald-400"
            />
            <select
              value={paidBy}
              onChange={(e) => setPaidBy(e.target.value)}
              className="sm:col-span-2 px-2 py-2 rounded-xl well-3d text-xs text-[#ECF5F1] bg-[#06110D] cursor-pointer"
            >
              {state.members.map((m) => (
                <option key={m} value={m} className="bg-[#06110D]">
                  {m}
                </option>
              ))}
            </select>
            <button
              type="submit"
              className="sm:col-span-2 py-2 px-3 rounded-xl btn-3d-emerald text-white text-xs font-semibold cursor-pointer"
            >
              {tr('যোগ', 'Add')}
            </button>
          </form>

          <div className="divide-y divide-emerald-400/12 max-h-56 overflow-y-auto pr-1">
            {state.expenses.map((ex) => (
              <div key={ex.id} className="py-2.5 flex items-center justify-between gap-2 text-xs">
                <div className="min-w-0">
                  <div className="font-semibold text-[#ECF5F1] truncate">{ex.title}</div>
                  <div className="text-[11px] text-[#9CB3AA]">
                    {tr('পরিশোধ করেছেন:', 'Paid by:')} <span className="text-emerald-300">{ex.paidBy}</span>
                  </div>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span className="font-mono-num font-bold text-amber-300">
                    {formatCurrency(ex.amount)}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleDeleteExpense(ex.id)}
                    aria-label={tr('খরচ মুছুন', 'Delete expense')}
                    className="text-rose-300/70 hover:text-rose-300 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 well-3d rounded-2xl p-4 space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-amber-300">
              {tr('চূড়ান্ত নিষ্পত্তি (Settle Up)', 'Suggested Settlements')}
            </span>
            <span className="font-mono-num text-[#9CB3AA]">
              {tr('জনপ্রতি:', 'Share:')} {formatCurrency(perPersonShare)}
            </span>
          </div>

          {settlements.length === 0 ? (
            <p className="text-xs text-[#9CB3AA] py-3">
              {tr('সবার হিসাব সমান রয়েছে!', 'Everyone is settled up!')}
            </p>
          ) : (
            <div className="space-y-2">
              {settlements.map((s, idx) => (
                <div
                  key={`${s.from}_${s.to}_${idx}`}
                  className="flex items-center justify-between gap-2 text-xs bg-emerald-950/50 border border-emerald-400/25 rounded-xl px-3 py-2"
                >
                  <span className="inline-flex items-center gap-1.5 text-[#ECF5F1] min-w-0 truncate">
                    <strong className="text-rose-300 truncate">{s.from}</strong>
                    <ArrowRight className="w-3 h-3 text-[#9CB3AA] shrink-0" />
                    <strong className="text-emerald-300 truncate">{s.to}</strong>
                  </span>
                  <span className="font-mono-num font-bold text-amber-300 shrink-0">
                    {formatCurrency(s.amount)}
                  </span>
                </div>
              ))}
            </div>
          )}

          <button
            type="button"
            onClick={handleCopySummary}
            className="w-full py-2 rounded-xl btn-3d-surface text-xs font-semibold text-emerald-300 inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? tr('হিসাব কপি হয়েছে!', 'Copied!') : tr('নিষ্পত্তি তালিকা কপি', 'Copy Settlements')}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
