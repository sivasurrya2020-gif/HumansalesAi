import React, { useMemo, useState } from 'react';
import { Calculator, Save, Trash2 } from 'lucide-react';
import { CommissionScenario, CommissionStructure, CurrencyCode } from '../types';
import { formatMoney } from '../data/constants';
import { DonutChart } from './ui/charts';
import { GlassButton, GlassCard, GlassModuleHero, LiquidGlassPanel } from './ui/glass';

interface CommissionCalculatorViewProps {
  savedScenarios: CommissionScenario[];
  onSaveScenario: (scenario: CommissionScenario) => Promise<void>;
  onDeleteScenario: (id: string) => Promise<void>;
}

const CURRENCIES: CurrencyCode[] = ['INR', 'USD', 'GBP', 'AED', 'CAD', 'AUD'];
const STRUCTURES: { id: CommissionStructure; label: string }[] = [
  { id: 'percentage', label: 'Percentage commission' },
  { id: 'flat', label: 'Flat commission per deal' },
  { id: 'tiered', label: 'Tiered commission' },
  { id: 'appointment', label: 'Appointment-based' },
  { id: 'closed_deal', label: 'Closed-deal commission' },
];

const fieldCls =
  'w-full px-3 py-2 rounded-xl hs-neu-inset bg-transparent text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-emerald-500/45';
const optionCls = 'bg-white dark:bg-[#0c0d12] text-slate-900 dark:text-white';

function computeBreakdown(s: CommissionScenario) {
  let grossCommission = 0;
  if (s.structure === 'flat' || s.structure === 'appointment') {
    grossCommission = s.flatPerDeal * s.monthlyDeals;
  } else if (s.structure === 'tiered') {
    const baseDeals = Math.min(s.monthlyDeals, s.tierThresholdDeals);
    const bonusDeals = Math.max(0, s.monthlyDeals - s.tierThresholdDeals);
    grossCommission =
      baseDeals * s.dealValue * (s.commissionRatePct / 100) +
      bonusDeals * s.dealValue * ((s.commissionRatePct + s.tierBonusPct) / 100);
  } else {
    grossCommission = s.monthlyDeals * s.dealValue * (s.commissionRatePct / 100);
  }
  const clawbackDeduction = grossCommission * (s.refundClawbackPct / 100);
  const netCommission = Math.max(0, grossCommission - clawbackDeduction);
  const commPerDeal = s.monthlyDeals > 0 ? netCommission / s.monthlyDeals : 0;
  const monthlyTotal = s.baseSalaryMonthly + netCommission;
  const annualTotal = monthlyTotal * 12;
  return { grossCommission, clawbackDeduction, netCommission, commPerDeal, monthlyTotal, annualTotal };
}

export const CommissionCalculatorView: React.FC<CommissionCalculatorViewProps> = ({
  savedScenarios,
  onSaveScenario,
  onDeleteScenario,
}) => {
  const [form, setForm] = useState<CommissionScenario>({
    id: `comp-${Date.now()}`,
    name: 'My Offer Scenario',
    currency: 'GBP',
    structure: 'percentage',
    baseSalaryMonthly: 1800,
    commissionRatePct: 10,
    flatPerDeal: 150,
    tierThresholdDeals: 5,
    tierBonusPct: 3,
    dealValue: 3500,
    monthlyDeals: 5,
    paymentFrequency: 'Monthly',
    refundClawbackPct: 5,
    notes: '',
    createdAt: new Date().toISOString(),
  });

  const calc = useMemo(() => computeBreakdown(form), [form]);

  const handleSave = async () => {
    await onSaveScenario({
      ...form,
      id: `comp-${Date.now()}`,
      name: form.name.trim() || `${form.currency} ${form.structure} scenario`,
      createdAt: new Date().toISOString(),
    });
  };

  return (
    <div className="max-w-6xl mx-auto px-5 sm:px-8 py-8 space-y-6 animate-fade-up">
      <GlassModuleHero
        accent="emerald"
        kicker="Transparent Compensation Planner · Estimated figures only, never guaranteed income"
        title="Commission Calculator"
        description="Compare base salary, percentage, flat, tiered, and appointment-based offers with realistic refund clawback assumptions."
      />

      <div className="grid lg:grid-cols-3 gap-6 items-start">
        {/* Inputs */}
        <GlassCard elevated className="lg:col-span-2 p-5 sm:p-6 grid sm:grid-cols-2 gap-4 text-xs">
          <label className="space-y-1.5 sm:col-span-2">
            <span className="font-medium text-slate-600 dark:text-slate-300">Scenario Name</span>
            <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={fieldCls} />
          </label>
          <label className="space-y-1.5">
            <span className="font-medium text-slate-600 dark:text-slate-300">Currency</span>
            <select value={form.currency} onChange={(e) => setForm({ ...form, currency: e.target.value as CurrencyCode })} className={fieldCls}>
              {CURRENCIES.map((c) => <option key={c} value={c} className={optionCls}>{c}</option>)}
            </select>
          </label>
          <label className="space-y-1.5">
            <span className="font-medium text-slate-600 dark:text-slate-300">Commission Structure</span>
            <select value={form.structure} onChange={(e) => setForm({ ...form, structure: e.target.value as CommissionStructure })} className={fieldCls}>
              {STRUCTURES.map((s) => <option key={s.id} value={s.id} className={optionCls}>{s.label}</option>)}
            </select>
          </label>
          <label className="space-y-1.5">
            <span className="font-medium text-slate-600 dark:text-slate-300">Monthly Base Salary</span>
            <input type="number" min={0} value={form.baseSalaryMonthly} onChange={(e) => setForm({ ...form, baseSalaryMonthly: Number(e.target.value) || 0 })} className={`${fieldCls} font-mono tabular-nums`} />
          </label>
          <label className="space-y-1.5">
            <span className="font-medium text-slate-600 dark:text-slate-300">Number of Deals / Appointments (Monthly)</span>
            <input type="number" min={0} value={form.monthlyDeals} onChange={(e) => setForm({ ...form, monthlyDeals: Number(e.target.value) || 0 })} className={`${fieldCls} font-mono tabular-nums`} />
          </label>
          {form.structure === 'flat' || form.structure === 'appointment' ? (
            <label className="space-y-1.5">
              <span className="font-medium text-slate-600 dark:text-slate-300">Flat Payout per Deal / Appointment</span>
              <input type="number" min={0} value={form.flatPerDeal} onChange={(e) => setForm({ ...form, flatPerDeal: Number(e.target.value) || 0 })} className={`${fieldCls} font-mono tabular-nums`} />
            </label>
          ) : (
            <>
              <label className="space-y-1.5">
                <span className="font-medium text-slate-600 dark:text-slate-300">Average Deal Value</span>
                <input type="number" min={0} value={form.dealValue} onChange={(e) => setForm({ ...form, dealValue: Number(e.target.value) || 0 })} className={`${fieldCls} font-mono tabular-nums`} />
              </label>
              <label className="space-y-1.5">
                <span className="font-medium text-slate-600 dark:text-slate-300">Commission Percentage (%)</span>
                <input type="number" min={0} max={100} step={0.5} value={form.commissionRatePct} onChange={(e) => setForm({ ...form, commissionRatePct: Number(e.target.value) || 0 })} className={`${fieldCls} font-mono tabular-nums`} />
              </label>
            </>
          )}
          {form.structure === 'tiered' && (
            <>
              <label className="space-y-1.5">
                <span className="font-medium text-slate-600 dark:text-slate-300">Tier Threshold (deals)</span>
                <input type="number" min={1} value={form.tierThresholdDeals} onChange={(e) => setForm({ ...form, tierThresholdDeals: Number(e.target.value) || 1 })} className={`${fieldCls} font-mono tabular-nums`} />
              </label>
              <label className="space-y-1.5">
                <span className="font-medium text-slate-600 dark:text-slate-300">Extra Tier Bonus (%)</span>
                <input type="number" min={0} max={50} step={0.5} value={form.tierBonusPct} onChange={(e) => setForm({ ...form, tierBonusPct: Number(e.target.value) || 0 })} className={`${fieldCls} font-mono tabular-nums`} />
              </label>
            </>
          )}
          <label className="space-y-1.5">
            <span className="font-medium text-slate-600 dark:text-slate-300">Payment Frequency</span>
            <select value={form.paymentFrequency} onChange={(e) => setForm({ ...form, paymentFrequency: e.target.value as CommissionScenario['paymentFrequency'] })} className={fieldCls}>
              {(['Monthly', 'Bi-weekly', 'Weekly', 'Per Deal'] as const).map((f) => <option key={f} value={f} className={optionCls}>{f}</option>)}
            </select>
          </label>
          <label className="space-y-1.5">
            <span className="font-medium text-slate-600 dark:text-slate-300">Refund / Clawback Assumption (%)</span>
            <input type="number" min={0} max={100} value={form.refundClawbackPct} onChange={(e) => setForm({ ...form, refundClawbackPct: Number(e.target.value) || 0 })} className={`${fieldCls} font-mono tabular-nums`} />
          </label>
          <div className="sm:col-span-2 flex justify-end pt-2">
            <GlassButton variant="emerald" size="sm" onClick={handleSave}>
              <Save className="w-3.5 h-3.5" /> Save &amp; Compare Scenario
            </GlassButton>
          </div>
        </GlassCard>

        {/* Live Output with Donut Breakdown */}
        <LiquidGlassPanel accent="emerald" className="p-5 sm:p-6 space-y-5">
          <div className="flex items-center gap-2">
            <Calculator className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <p className="text-sm font-semibold text-slate-900 dark:text-white">Estimated Breakdown</p>
          </div>

          <DonutChart
            size={124}
            centerValue={formatMoney(Math.round(calc.monthlyTotal), form.currency)}
            centerLabel="/ month est."
            segments={[
              { label: 'Base salary', value: Math.max(0, form.baseSalaryMonthly), color: '#3b82f6' },
              { label: 'Net commission', value: Math.max(0, calc.netCommission), color: '#10b981' },
              { label: 'Clawback', value: Math.max(0, calc.clawbackDeduction), color: '#f59e0b' },
            ]}
          />

          <div className="space-y-2 text-xs pt-2 border-t border-slate-200/70 dark:border-white/[0.08]">
            <div className="flex justify-between">
              <span className="text-slate-500 dark:text-slate-400">Commission per deal (net)</span>
              <span className="font-mono tabular-nums text-slate-900 dark:text-white">{formatMoney(Math.round(calc.commPerDeal), form.currency)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500 dark:text-slate-400">Gross commission</span>
              <span className="font-mono tabular-nums text-slate-700 dark:text-slate-200">{formatMoney(Math.round(calc.grossCommission), form.currency)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500 dark:text-slate-400">Clawback reserve ({form.refundClawbackPct}%)</span>
              <span className="font-mono tabular-nums text-amber-600 dark:text-amber-300">-{formatMoney(Math.round(calc.clawbackDeduction), form.currency)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500 dark:text-slate-400">Base salary</span>
              <span className="font-mono tabular-nums text-slate-700 dark:text-slate-200">{formatMoney(form.baseSalaryMonthly, form.currency)}</span>
            </div>
            <div className="pt-3 border-t border-slate-200/70 dark:border-white/[0.08] flex justify-between text-sm font-semibold">
              <span className="text-slate-800 dark:text-slate-100">Est. Annual Total</span>
              <span className="font-mono tabular-nums text-emerald-600 dark:text-emerald-400">{formatMoney(Math.round(calc.annualTotal), form.currency)}</span>
            </div>
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
            Assumes {form.monthlyDeals} deals closed &amp; collected monthly with {form.refundClawbackPct}% clawback deduction, paid {form.paymentFrequency.toLowerCase()}. Actual earnings vary by employer, taxes, and sales volume and are never guaranteed.
          </p>
        </LiquidGlassPanel>
      </div>

      {/* Saved Comparison Table */}
      {savedScenarios.length > 0 && (
        <GlassCard elevated className="overflow-x-auto">
          <p className="p-4 sm:px-5 text-sm font-semibold text-slate-900 dark:text-white border-b border-slate-200/70 dark:border-white/[0.08]">
            Saved Scenarios Comparison ({savedScenarios.length})
          </p>
          <table className="w-full text-left text-xs">
            <thead className="text-slate-500 dark:text-slate-400 border-b border-slate-200/70 dark:border-white/[0.06]">
              <tr>
                <th className="py-2.5 px-5">Scenario</th>
                <th className="py-2.5 px-3">Structure</th>
                <th className="py-2.5 px-3 text-right">Est. Monthly</th>
                <th className="py-2.5 px-3 text-right">Est. Annual</th>
                <th className="py-2.5 px-5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/70 dark:divide-white/[0.06]">
              {savedScenarios.map((sc) => {
                const c = computeBreakdown(sc);
                return (
                  <tr key={sc.id} className="hover:bg-slate-100/60 dark:hover:bg-white/[0.02]">
                    <td className="py-3 px-5 text-slate-900 dark:text-white font-medium">{sc.name}</td>
                    <td className="py-3 px-3 text-slate-500 dark:text-slate-400">{sc.structure} · {sc.monthlyDeals} deals</td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-emerald-600 dark:text-emerald-400">{formatMoney(Math.round(c.monthlyTotal), sc.currency)}</td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-800 dark:text-slate-200">{formatMoney(Math.round(c.annualTotal), sc.currency)}</td>
                    <td className="py-3 px-5 text-right whitespace-nowrap">
                      <button type="button" onClick={() => setForm(sc)} className="text-blue-600 dark:text-blue-400 hover:underline mr-3 cursor-pointer">Load</button>
                      <button type="button" onClick={() => onDeleteScenario(sc.id)} className="text-rose-500 hover:opacity-80 cursor-pointer" aria-label="Delete scenario">
                        <Trash2 className="w-3.5 h-3.5 inline" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </GlassCard>
      )}
    </div>
  );
};
