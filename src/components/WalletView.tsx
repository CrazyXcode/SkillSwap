import { Download } from 'lucide-react';
import { buildLedgerCsv, STARTING_CREDITS } from '../engine/skillswapEngine';
import { LedgerEntry, Member, SkillSwapState } from '../types/skillswap';
import { formatDateTime } from '../utils/formatters';

interface WalletViewProps {
  state: SkillSwapState;
  activeMember: Member;
  balance: number;
  ledgerSum: number;
  entries: LedgerEntry[];
  onGoToMarketplace: () => void;
}

export function WalletView({
  state,
  activeMember,
  balance,
  ledgerSum,
  entries,
  onGoToMarketplace,
}: WalletViewProps) {
  const sortedEntries = [...entries].sort((a, b) => b.timestamp - a.timestamp);

  const totalSpent = entries
    .filter((e) => e.type === 'booking')
    .reduce((sum, e) => sum + Math.abs(e.amount), 0);
  const totalRefunded = entries
    .filter((e) => e.type === 'refund')
    .reduce((sum, e) => sum + e.amount, 0);
  const totalEarned = entries
    .filter((e) => e.type === 'earning')
    .reduce((sum, e) => sum + e.amount, 0);

  const handleExportCsv = () => {
    const csv = buildLedgerCsv(state, activeMember.id);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const safeName = activeMember.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    link.href = url;
    link.setAttribute('download', `skillswap-ledger-${safeName}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const typeLabel = (type: LedgerEntry['type']) => {
    if (type === 'booking') return 'Booking';
    if (type === 'refund') return 'Refund';
    return 'Earning';
  };

  const typeClass = (type: LedgerEntry['type']) => {
    if (type === 'booking') return 'text-red-700';
    if (type === 'refund') return 'text-amber-700';
    return 'text-emerald-700';
  };

  return (
    <div className="space-y-6">
      {/* Balance Reconciliation Strip */}
      <section aria-label="Credit wallet balance summary" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500">Current Balance</div>
          <div className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-slate-900">
            {balance} <span className="text-sm font-medium text-slate-500">credits</span>
          </div>
          <div className="mt-1.5 text-xs text-slate-500 font-mono tabular-nums">
            {STARTING_CREDITS} start {ledgerSum >= 0 ? `+ ${ledgerSum}` : `- ${Math.abs(ledgerSum)}`} net = {balance}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500">Starting Allocation</div>
          <div className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-slate-900">
            {STARTING_CREDITS} <span className="text-sm font-medium text-slate-500">credits</span>
          </div>
          <div className="mt-1.5 text-xs text-slate-500">Initial member grant</div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500">Total Earned (Teaching)</div>
          <div className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-emerald-700">
            +{totalEarned} <span className="text-sm font-medium text-slate-500">credits</span>
          </div>
          <div className="mt-1.5 text-xs text-slate-500">Credited upon completion</div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500">Booked &amp; Refunded</div>
          <div className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-slate-900">
            -{totalSpent} <span className="text-sm font-medium text-amber-700">/ +{totalRefunded}</span>
          </div>
          <div className="mt-1.5 text-xs text-slate-500">
            {entries.length} total ledger {entries.length === 1 ? 'entry' : 'entries'}
          </div>
        </div>
      </section>

      {/* Transaction Ledger Table */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Transaction Ledger · {activeMember.name}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Every booking deduction, cancellation refund, and mentor earning is recorded atomically.
            </p>
          </div>
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={sortedEntries.length === 0}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            Export CSV
          </button>
        </div>

        {sortedEntries.length === 0 ? (
          <div className="p-10 text-center space-y-3">
            <h3 className="text-base font-semibold text-slate-900">No ledger transactions yet</h3>
            <p className="text-sm text-slate-600 max-w-md mx-auto">
              {activeMember.name} still has all {STARTING_CREDITS} starting credits. Book a session in the Marketplace or complete a mentored session to record your first entry.
            </p>
            <button
              type="button"
              onClick={onGoToMarketplace}
              className="px-4 py-2 text-sm font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors"
            >
              Browse Skill Marketplace
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="py-2.5 px-5">Entry ID</th>
                  <th className="py-2.5 px-4">Date &amp; Time</th>
                  <th className="py-2.5 px-4">Type</th>
                  <th className="py-2.5 px-4">Related Session</th>
                  <th className="py-2.5 px-4">Details</th>
                  <th className="py-2.5 px-5 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {sortedEntries.map((entry) => (
                  <tr key={entry.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 px-5 font-mono tabular-nums text-xs text-slate-500 whitespace-nowrap">
                      {entry.id}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600 tabular-nums whitespace-nowrap">
                      {formatDateTime(entry.timestamp)}
                    </td>
                    <td className={`py-3 px-4 text-xs font-semibold whitespace-nowrap ${typeClass(entry.type)}`}>
                      {typeLabel(entry.type)}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-medium text-slate-900">{entry.skillTitle}</div>
                      <div className="text-xs text-slate-500 font-mono tabular-nums">
                        {entry.sessionId} · {entry.counterpartyName}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600">{entry.note}</td>
                    <td
                      className={`py-3 px-5 text-right font-mono tabular-nums font-semibold whitespace-nowrap ${
                        entry.amount > 0
                          ? 'text-emerald-700'
                          : entry.amount < 0
                            ? 'text-red-700'
                            : 'text-slate-600'
                      }`}
                    >
                      {entry.amount > 0 ? `+${entry.amount}` : entry.amount} cr
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
