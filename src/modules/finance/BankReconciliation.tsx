import { useState } from 'react';
import { invoke } from '@tauri-apps/api/tauri';
import { CheckCircle, AlertTriangle, XCircle, RefreshCw, Download } from 'lucide-react';
import { toast } from 'react-toastify';

interface ReconciliationReport {
  report_id: string;
  account_id: string;
  period_start: string;
  period_end: string;
  internal_balance: number;
  bank_balance: number;
  difference: number;
  matched_transactions: number;
  unmatched_internal: UnmatchedTransaction[];
  unmatched_bank: UnmatchedTransaction[];
  status: 'matched' | 'discrepancy' | 'critical';
  created_at: string;
}

interface UnmatchedTransaction {
  transaction_id: string;
  reference: string;
  amount: number;
  date: string;
  description: string | null;
  source: 'internal' | 'bank';
}

export default function BankReconciliation() {
  const [report, setReport] = useState<ReconciliationReport | null>(null);
  const [loading, setLoading] = useState(false);
  const [accountId, setAccountId] = useState('default-checking');
  const [startDate, setStartDate] = useState(() => {
    const date = new Date();
    date.setDate(1); // First day of current month
    return date.toISOString().split('T')[0];
  });
  const [endDate, setEndDate] = useState(() => {
    return new Date().toISOString().split('T')[0];
  });

  const runReconciliation = async () => {
    if (!accountId || !startDate || !endDate) {
      toast.error('Please fill in all fields');
      return;
    }

    setLoading(true);
    try {
      const token = localStorage.getItem('session_token');
      const result = await invoke<ReconciliationReport>('reconciliation_run', {
        accountId,
        startDate: startDate + 'T00:00:00Z',
        endDate: endDate + 'T23:59:59Z',
        token,
      });
      setReport(result);

      if (result.status === 'matched') {
        toast.success('Reconciliation complete - all transactions matched!');
      } else if (result.status === 'discrepancy') {
        toast.warning('Reconciliation complete - minor discrepancies found');
      } else {
        toast.error('Reconciliation complete - critical issues found!');
      }
    } catch (error: any) {
      console.error('Reconciliation failed:', error);
      toast.error(`Reconciliation failed: ${error}`);
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(amount);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'matched':
        return <CheckCircle className="w-6 h-6 text-green-600" />;
      case 'discrepancy':
        return <AlertTriangle className="w-6 h-6 text-yellow-600" />;
      case 'critical':
        return <XCircle className="w-6 h-6 text-red-600" />;
      default:
        return null;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'matched':
        return 'bg-green-100 text-green-800 border-green-200';
      case 'discrepancy':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'critical':
        return 'bg-red-100 text-red-800 border-red-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const exportToCSV = () => {
    if (!report) return;

    const csvData = [
      ['Bank Reconciliation Report'],
      ['Generated:', new Date().toLocaleString()],
      [''],
      ['Account ID:', report.account_id],
      ['Period:', `${report.period_start} to ${report.period_end}`],
      ['Status:', report.status.toUpperCase()],
      [''],
      ['Internal Balance:', formatCurrency(report.internal_balance)],
      ['Bank Balance:', formatCurrency(report.bank_balance)],
      ['Difference:', formatCurrency(report.difference)],
      ['Matched Transactions:', report.matched_transactions.toString()],
      [''],
      ['Unmatched Internal Transactions'],
      ['Reference', 'Amount', 'Date', 'Description'],
      ...report.unmatched_internal.map(txn => [
        txn.reference,
        formatCurrency(txn.amount),
        formatDate(txn.date),
        txn.description || ''
      ]),
      [''],
      ['Unmatched Bank Transactions'],
      ['Reference', 'Amount', 'Date', 'Description'],
      ...report.unmatched_bank.map(txn => [
        txn.reference,
        formatCurrency(txn.amount),
        formatDate(txn.date),
        txn.description || ''
      ]),
    ];

    const csv = csvData.map(row => row.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `reconciliation-${report.report_id}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);

    toast.success('Report exported to CSV');
  };

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Bank Reconciliation</h1>
        {report && (
          <button
            onClick={exportToCSV}
            className="btn-secondary flex items-center gap-2"
          >
            <Download className="w-4 h-4" />
            Export Report
          </button>
        )}
      </div>

      {/* Reconciliation Form */}
      <div className="bg-white p-6 rounded-lg shadow mb-6">
        <h2 className="text-lg font-semibold mb-4">Run Reconciliation</h2>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium mb-2">Bank Account</label>
            <select
              value={accountId}
              onChange={(e) => setAccountId(e.target.value)}
              className="input w-full"
            >
              <option value="default-checking">Company Checking Account</option>
              <option value="default-savings">Company Savings Account</option>
              <option value="default-payroll">Payroll Account</option>
              <option value="default-escrow">Escrow Account</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium mb-2">Start Date</label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="input w-full"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-2">End Date</label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="input w-full"
            />
          </div>
        </div>
        
        <button
          onClick={runReconciliation}
          disabled={loading}
          className="btn-primary mt-4 flex items-center gap-2"
        >
          {loading ? (
            <>
              <RefreshCw className="w-4 h-4 animate-spin" />
              Running Reconciliation...
            </>
          ) : (
            <>
              <CheckCircle className="w-4 h-4" />
              Run Reconciliation
            </>
          )}
        </button>
      </div>

      {/* Reconciliation Results */}
      {report && (
        <div className="space-y-6">
          {/* Status Banner */}
          <div className={`p-6 rounded-lg border-2 ${getStatusColor(report.status)}`}>
            <div className="flex items-center gap-4">
              {getStatusIcon(report.status)}
              <div className="flex-1">
                <h2 className="text-xl font-bold mb-1">
                  Reconciliation {report.status === 'matched' ? 'Complete' : 'Issues Found'}
                </h2>
                <p className="text-sm opacity-90">
                  Period: {formatDate(report.period_start)} to {formatDate(report.period_end)}
                </p>
              </div>
              <span className="text-3xl font-bold">
                {report.status === 'matched' ? '✓' : '!'}
              </span>
            </div>
          </div>

          {/* Balance Comparison */}
          <div className="bg-white p-6 rounded-lg shadow">
            <h3 className="text-lg font-semibold mb-4">Balance Comparison</h3>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="p-4 bg-blue-50 rounded-lg">
                <div className="text-sm text-gray-600 mb-1">Internal Balance</div>
                <div className="text-2xl font-bold text-blue-700">
                  {formatCurrency(report.internal_balance)}
                </div>
              </div>
              
              <div className="p-4 bg-green-50 rounded-lg">
                <div className="text-sm text-gray-600 mb-1">Bank Balance</div>
                <div className="text-2xl font-bold text-green-700">
                  {formatCurrency(report.bank_balance)}
                </div>
              </div>
              
              <div className={`p-4 rounded-lg ${
                Math.abs(report.difference) < 0.01
                  ? 'bg-green-50'
                  : Math.abs(report.difference) < 100
                  ? 'bg-yellow-50'
                  : 'bg-red-50'
              }`}>
                <div className="text-sm text-gray-600 mb-1">Difference</div>
                <div className={`text-2xl font-bold ${
                  Math.abs(report.difference) < 0.01
                    ? 'text-green-700'
                    : Math.abs(report.difference) < 100
                    ? 'text-yellow-700'
                    : 'text-red-700'
                }`}>
                  {formatCurrency(report.difference)}
                </div>
              </div>
            </div>

            <div className="mt-6 pt-6 border-t">
              <div className="flex items-center justify-between">
                <span className="text-gray-600">Matched Transactions</span>
                <span className="text-2xl font-bold text-green-600">
                  {report.matched_transactions}
                </span>
              </div>
            </div>
          </div>

          {/* Unmatched Transactions */}
          {(report.unmatched_internal.length > 0 || report.unmatched_bank.length > 0) && (
            <div className="bg-white p-6 rounded-lg shadow">
              <h3 className="text-lg font-semibold mb-4 text-red-600">
                Unmatched Transactions ({report.unmatched_internal.length + report.unmatched_bank.length})
              </h3>

              {report.unmatched_internal.length > 0 && (
                <div className="mb-6">
                  <h4 className="font-medium text-red-600 mb-3 flex items-center gap-2">
                    <XCircle className="w-5 h-5" />
                    In System, Not in Bank ({report.unmatched_internal.length})
                  </h4>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead className="bg-red-50">
                        <tr>
                          <th className="text-left p-3 font-medium">Reference</th>
                          <th className="text-right p-3 font-medium">Amount</th>
                          <th className="text-left p-3 font-medium">Date</th>
                          <th className="text-left p-3 font-medium">Description</th>
                        </tr>
                      </thead>
                      <tbody>
                        {report.unmatched_internal.map((txn, idx) => (
                          <tr key={idx} className="border-t border-red-100">
                            <td className="p-3 font-mono text-xs">{txn.reference}</td>
                            <td className="p-3 text-right font-semibold">
                              {formatCurrency(txn.amount)}
                            </td>
                            <td className="p-3">{formatDate(txn.date)}</td>
                            <td className="p-3 text-gray-600">{txn.description || '-'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {report.unmatched_bank.length > 0 && (
                <div>
                  <h4 className="font-medium text-orange-600 mb-3 flex items-center gap-2">
                    <AlertTriangle className="w-5 h-5" />
                    In Bank, Not in System ({report.unmatched_bank.length})
                  </h4>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead className="bg-orange-50">
                        <tr>
                          <th className="text-left p-3 font-medium">Reference</th>
                          <th className="text-right p-3 font-medium">Amount</th>
                          <th className="text-left p-3 font-medium">Date</th>
                          <th className="text-left p-3 font-medium">Description</th>
                        </tr>
                      </thead>
                      <tbody>
                        {report.unmatched_bank.map((txn, idx) => (
                          <tr key={idx} className="border-t border-orange-100">
                            <td className="p-3 font-mono text-xs">{txn.reference}</td>
                            <td className="p-3 text-right font-semibold">
                              {formatCurrency(txn.amount)}
                            </td>
                            <td className="p-3">{formatDate(txn.date)}</td>
                            <td className="p-3 text-gray-600">{txn.description || '-'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              <div className="mt-6 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                <h4 className="font-medium text-yellow-800 mb-2">Action Required</h4>
                <ul className="text-sm text-yellow-700 space-y-1">
                  <li>• Investigate unmatched transactions</li>
                  <li>• Verify transaction references and dates</li>
                  <li>• Contact accounting team if discrepancies persist</li>
                  <li>• Run reconciliation again after corrections</li>
                </ul>
              </div>
            </div>
          )}

          {/* Perfect Match Message */}
          {report.status === 'matched' && (
            <div className="bg-green-50 border border-green-200 rounded-lg p-6 text-center">
              <CheckCircle className="w-12 h-12 text-green-600 mx-auto mb-3" />
              <h3 className="text-lg font-semibold text-green-800 mb-2">
                Perfect Match!
              </h3>
              <p className="text-green-700">
                All transactions matched successfully. Your records are in sync with the bank.
              </p>
            </div>
          )}
        </div>
      )}

      {/* No Report Yet */}
      {!report && !loading && (
        <div className="bg-gray-50 rounded-lg p-12 text-center">
          <CheckCircle className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-gray-700 mb-2">
            Ready to Reconcile
          </h3>
          <p className="text-gray-600">
            Select an account and date range, then click "Run Reconciliation" to begin.
          </p>
        </div>
      )}
    </div>
  );
}
