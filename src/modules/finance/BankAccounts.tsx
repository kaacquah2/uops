import { useState, useEffect } from 'react';
import { invoke } from '@tauri-apps/api/tauri';
import { DollarSign, TrendingUp, Building2, RefreshCw, ArrowRight } from 'lucide-react';
import { toast } from 'react-toastify';

interface BankAccount {
  account_id: string;
  account_number: string;
  account_name: string;
  account_type: string;
  balance: number;
  available_balance: number;
  currency: string;
  status: string;
  created_at: string;
}

interface BankTransaction {
  transaction_id: string;
  from_account: string | null;
  to_account: string | null;
  amount: number;
  currency: string;
  transaction_type: string;
  status: string;
  reference: string | null;
  description: string | null;
  initiated_at: string;
  completed_at: string | null;
}

export default function BankAccounts() {
  const [accounts, setAccounts] = useState<BankAccount[]>([]);
  const [selectedAccount, setSelectedAccount] = useState<string | null>(null);
  const [transactions, setTransactions] = useState<BankTransaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingTransactions, setLoadingTransactions] = useState(false);
  const [showTransferModal, setShowTransferModal] = useState(false);
  
  // Transfer form state
  const [fromAccount, setFromAccount] = useState('');
  const [toAccount, setToAccount] = useState('');
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [transferring, setTransferring] = useState(false);

  useEffect(() => {
    loadAccounts();
  }, []);

  const loadAccounts = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('session_token');
      const result = await invoke<BankAccount[]>('banking_get_all_accounts', { token });
      setAccounts(result);
    } catch (error) {
      console.error('Failed to load accounts:', error);
      toast.error('Failed to load bank accounts');
    } finally {
      setLoading(false);
    }
  };

  const loadTransactions = async (accountId: string) => {
    try {
      setLoadingTransactions(true);
      setSelectedAccount(accountId);
      const token = localStorage.getItem('session_token');
      const result = await invoke<BankTransaction[]>('banking_get_transactions', {
        accountId,
        limit: 50,
        token,
      });
      setTransactions(result);
    } catch (error) {
      console.error('Failed to load transactions:', error);
      toast.error('Failed to load transactions');
    } finally {
      setLoadingTransactions(false);
    }
  };

  const handleTransfer = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!fromAccount || !toAccount || !amount) {
      toast.error('Please fill in all required fields');
      return;
    }

    if (fromAccount === toAccount) {
      toast.error('Cannot transfer to the same account');
      return;
    }

    try {
      setTransferring(true);
      const token = localStorage.getItem('session_token');
      
      await invoke('banking_transfer', {
        fromAccount,
        toAccount,
        amount: parseFloat(amount),
        currency: 'USD',
        reference: null,
        description: description || null,
        token,
      });

      toast.success('Transfer completed successfully');
      setShowTransferModal(false);
      setFromAccount('');
      setToAccount('');
      setAmount('');
      setDescription('');
      
      // Reload accounts to get updated balances
      await loadAccounts();
      
      // Reload transactions if an account is selected
      if (selectedAccount) {
        await loadTransactions(selectedAccount);
      }
    } catch (error: any) {
      console.error('Transfer failed:', error);
      toast.error(`Transfer failed: ${error}`);
    } finally {
      setTransferring(false);
    }
  };

  const formatCurrency = (amount: number, currency: string) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency,
    }).format(amount);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getAccountTypeIcon = (type: string) => {
    switch (type) {
      case 'business':
        return <Building2 className="w-5 h-5" />;
      case 'savings':
        return <TrendingUp className="w-5 h-5" />;
      default:
        return <DollarSign className="w-5 h-5" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return 'bg-green-100 text-green-800';
      case 'frozen':
        return 'bg-yellow-100 text-yellow-800';
      case 'closed':
        return 'bg-gray-100 text-gray-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getTransactionTypeColor = (type: string) => {
    switch (type) {
      case 'deposit':
        return 'text-green-600';
      case 'withdrawal':
        return 'text-red-600';
      case 'transfer':
        return 'text-blue-600';
      default:
        return 'text-gray-600';
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <RefreshCw className="w-8 h-8 animate-spin text-blue-500" />
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Bank Accounts</h1>
        <button
          onClick={() => setShowTransferModal(true)}
          className="btn-primary flex items-center gap-2"
        >
          <ArrowRight className="w-4 h-4" />
          Transfer Funds
        </button>
      </div>

      {/* Bank Accounts Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
        {accounts.map((account) => (
          <div
            key={account.account_id}
            className={`bg-white p-6 rounded-lg shadow hover:shadow-md transition-shadow cursor-pointer ${
              selectedAccount === account.account_id ? 'ring-2 ring-blue-500' : ''
            }`}
            onClick={() => loadTransactions(account.account_id)}
          >
            <div className="flex justify-between items-start mb-4">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-blue-100 rounded-lg">
                  {getAccountTypeIcon(account.account_type)}
                </div>
                <div>
                  <h3 className="text-lg font-semibold">{account.account_name}</h3>
                  <p className="text-sm text-gray-600">{account.account_number}</p>
                </div>
              </div>
              <span className={`px-2 py-1 text-xs rounded ${getStatusColor(account.status)}`}>
                {account.status}
              </span>
            </div>

            <div className="space-y-2">
              <div>
                <div className="text-sm text-gray-600">Balance</div>
                <div className="text-2xl font-bold text-gray-900">
                  {formatCurrency(account.balance, account.currency)}
                </div>
              </div>
              <div>
                <div className="text-sm text-gray-600">Available</div>
                <div className="text-lg font-semibold text-green-600">
                  {formatCurrency(account.available_balance, account.currency)}
                </div>
              </div>
            </div>

            <div className="mt-4 pt-4 border-t">
              <span className="text-xs text-gray-500 uppercase tracking-wide">
                {account.account_type}
              </span>
            </div>
          </div>
        ))}
      </div>

      {accounts.length === 0 && (
        <div className="text-center py-12 bg-gray-50 rounded-lg">
          <DollarSign className="w-12 h-12 mx-auto text-gray-400 mb-4" />
          <p className="text-gray-600">No bank accounts found</p>
        </div>
      )}

      {/* Transactions Section */}
      {selectedAccount && (
        <div className="bg-white rounded-lg shadow">
          <div className="p-6 border-b">
            <h2 className="text-xl font-semibold">Recent Transactions</h2>
          </div>

          {loadingTransactions ? (
            <div className="flex justify-center items-center p-12">
              <RefreshCw className="w-8 h-8 animate-spin text-blue-500" />
            </div>
          ) : transactions.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="text-left p-4 text-sm font-medium text-gray-700">Date</th>
                    <th className="text-left p-4 text-sm font-medium text-gray-700">Type</th>
                    <th className="text-left p-4 text-sm font-medium text-gray-700">Description</th>
                    <th className="text-left p-4 text-sm font-medium text-gray-700">Reference</th>
                    <th className="text-right p-4 text-sm font-medium text-gray-700">Amount</th>
                    <th className="text-left p-4 text-sm font-medium text-gray-700">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {transactions.map((txn) => {
                    const isCredit = txn.to_account === selectedAccount;
                    const isDebit = txn.from_account === selectedAccount;

                    return (
                      <tr key={txn.transaction_id} className="border-t hover:bg-gray-50">
                        <td className="p-4 text-sm">
                          {formatDate(txn.initiated_at)}
                        </td>
                        <td className="p-4">
                          <span className={`text-sm font-medium capitalize ${getTransactionTypeColor(txn.transaction_type)}`}>
                            {txn.transaction_type}
                          </span>
                        </td>
                        <td className="p-4 text-sm text-gray-700">
                          {txn.description || '-'}
                        </td>
                        <td className="p-4 text-sm text-gray-600 font-mono">
                          {txn.reference || '-'}
                        </td>
                        <td className={`p-4 text-sm text-right font-semibold ${
                          isCredit ? 'text-green-600' : isDebit ? 'text-red-600' : 'text-gray-700'
                        }`}>
                          {isCredit && '+'}
                          {isDebit && '-'}
                          {formatCurrency(txn.amount, txn.currency)}
                        </td>
                        <td className="p-4">
                          <span className={`px-2 py-1 text-xs rounded ${
                            txn.status === 'completed' ? 'bg-green-100 text-green-800' :
                            txn.status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                            txn.status === 'failed' ? 'bg-red-100 text-red-800' :
                            'bg-gray-100 text-gray-800'
                          }`}>
                            {txn.status}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="text-center py-12 text-gray-600">
              No transactions found for this account
            </div>
          )}
        </div>
      )}

      {/* Transfer Modal */}
      {showTransferModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h2 className="text-xl font-bold mb-4">Transfer Funds</h2>

            <form onSubmit={handleTransfer} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">From Account</label>
                <select
                  value={fromAccount}
                  onChange={(e) => setFromAccount(e.target.value)}
                  className="input w-full"
                  required
                >
                  <option value="">Select account...</option>
                  {accounts.filter(a => a.status === 'active').map((account) => (
                    <option key={account.account_id} value={account.account_id}>
                      {account.account_name} ({formatCurrency(account.available_balance, account.currency)})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">To Account</label>
                <select
                  value={toAccount}
                  onChange={(e) => setToAccount(e.target.value)}
                  className="input w-full"
                  required
                >
                  <option value="">Select account...</option>
                  {accounts.filter(a => a.status === 'active').map((account) => (
                    <option key={account.account_id} value={account.account_id}>
                      {account.account_name} - {account.account_number}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Amount</label>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="input w-full"
                  placeholder="0.00"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Description (Optional)</label>
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="input w-full"
                  placeholder="Transfer description"
                />
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowTransferModal(false)}
                  className="btn-secondary flex-1"
                  disabled={transferring}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn-primary flex-1"
                  disabled={transferring}
                >
                  {transferring ? 'Processing...' : 'Transfer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
