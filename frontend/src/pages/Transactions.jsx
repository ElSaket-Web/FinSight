import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Plus, Trash2, ArrowRightLeft } from 'lucide-react';

const CATEGORY_COLORS = {
  Transport: '#6366f1', Dining: '#f59e0b', Entertainment: '#a78bfa', Groceries: '#10b981',
  Bills: '#f43f5e', Income: '#22d3ee', Health: '#f97316', Shopping: '#ec4899', Other: '#6b7280'
};

const Transactions = ({ token }) => {
  const [transactions, setTransactions] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [newTx, setNewTx] = useState({ accountId: '', amount: '', description: '', type: 'debit', date: new Date().toISOString().split('T')[0] });

  const fetchData = async () => {
    try {
      const [txRes, accRes] = await Promise.all([
        axios.get('http://localhost:5000/api/transactions', { headers: { Authorization: `Bearer ${token}` } }),
        axios.get('http://localhost:5000/api/accounts', { headers: { Authorization: `Bearer ${token}` } })
      ]);
      setTransactions(txRes.data);
      setAccounts(accRes.data);
      if (accRes.data.length > 0 && !newTx.accountId) setNewTx(prev => ({ ...prev, accountId: accRes.data[0].id }));
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchData(); }, [token]);

  const handleAddTx = async (e) => {
    e.preventDefault();
    try {
      await axios.post('http://localhost:5000/api/transactions', { ...newTx, amount: parseFloat(newTx.amount) }, { headers: { Authorization: `Bearer ${token}` } });
      setShowModal(false);
      setNewTx({ accountId: accounts[0]?.id || '', amount: '', description: '', type: 'debit', date: new Date().toISOString().split('T')[0] });
      fetchData();
    } catch (err) { console.error(err); }
  };

  const handleDelete = async (id) => {
    try {
      await axios.delete(`http://localhost:5000/api/transactions/${id}`, { headers: { Authorization: `Bearer ${token}` } });
      fetchData();
    } catch (err) { console.error(err); }
  };

  if (loading) return <div className="loading-container"><div className="spinner"></div></div>;

  const filtered = filter === 'all' ? transactions : transactions.filter(t => t.type === filter);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Transactions</h1>
          <p className="subtitle">View and manage your recent activity.</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>
          <Plus size={16} /> Add Transaction
        </button>
      </div>

      {transactions.length === 0 ? (
        <div className="glass-panel empty-state animate-fade-up">
          <div className="empty-icon"><ArrowRightLeft size={28} /></div>
          <h3>No transactions yet</h3>
          <p>Start adding transactions or load demo data from the dashboard.</p>
        </div>
      ) : (
        <div className="glass-panel data-table-wrap animate-fade-up">
          <div className="data-table-header">
            <h2>{filtered.length} transaction{filtered.length !== 1 ? 's' : ''}</h2>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              {['all', 'debit', 'credit'].map(f => (
                <button key={f} className={`btn ${filter === f ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setFilter(f)} style={{ padding: '0.4rem 0.875rem', fontSize: '0.8rem', textTransform: 'capitalize' }}>
                  {f === 'all' ? 'All' : f === 'debit' ? 'Expenses' : 'Income'}
                </button>
              ))}
            </div>
          </div>
          <div style={{ overflowX: 'auto' }}>
            <table>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Description</th>
                  <th>Category</th>
                  <th>Account</th>
                  <th style={{ textAlign: 'right' }}>Amount</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(tx => (
                  <tr key={tx.id}>
                    <td style={{ color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>{new Date(tx.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</td>
                    <td style={{ fontWeight: 500 }}>{tx.description}</td>
                    <td>
                      <span className="tag" style={{ color: CATEGORY_COLORS[tx.category] || '#6b7280', background: `${CATEGORY_COLORS[tx.category] || '#6b7280'}15` }}>
                        {tx.category}
                      </span>
                    </td>
                    <td style={{ color: 'var(--text-muted)' }}>{tx.Account?.bankName || accounts.find(a => a.id === tx.accountId)?.bankName || '—'}</td>
                    <td style={{ textAlign: 'right', fontWeight: 700, color: tx.type === 'credit' ? 'var(--success)' : 'var(--text-primary)', whiteSpace: 'nowrap' }}>
                      {tx.type === 'credit' ? '+' : '−'}{tx.amount.toLocaleString()} EGP
                    </td>
                    <td style={{ width: 40 }}>
                      <button onClick={() => handleDelete(tx.id)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', padding: '4px' }} title="Delete">
                        <Trash2 size={14} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {showModal && (
        <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && setShowModal(false)}>
          <div className="modal-card animate-fade-up">
            <h2>New Transaction</h2>
            {accounts.length === 0 ? (
              <div className="alert-error">Please link a bank account first.</div>
            ) : (
              <form onSubmit={handleAddTx}>
                <div className="type-toggle">
                  <button type="button" className={`type-btn ${newTx.type === 'debit' ? 'active-debit' : ''}`} onClick={() => setNewTx({...newTx, type: 'debit'})}>Expense</button>
                  <button type="button" className={`type-btn ${newTx.type === 'credit' ? 'active-credit' : ''}`} onClick={() => setNewTx({...newTx, type: 'credit'})}>Income</button>
                </div>
                <div className="form-group">
                  <label>Account</label>
                  <select required className="form-input" value={newTx.accountId} onChange={e => setNewTx({...newTx, accountId: e.target.value})}>
                    {accounts.map(acc => <option key={acc.id} value={acc.id}>{acc.bankName} (•••• {acc.accountNumber.slice(-4)})</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label>Description</label>
                  <input required className="form-input" value={newTx.description} onChange={e => setNewTx({...newTx, description: e.target.value})} placeholder="e.g. Uber Ride to Zamalek" />
                </div>
                <div style={{ display: 'flex', gap: '1rem' }}>
                  <div className="form-group" style={{ flex: 1 }}>
                    <label>Amount (EGP)</label>
                    <input required type="number" step="0.01" className="form-input" value={newTx.amount} onChange={e => setNewTx({...newTx, amount: e.target.value})} placeholder="0.00" />
                  </div>
                  <div className="form-group" style={{ flex: 1 }}>
                    <label>Date</label>
                    <input required type="date" className="form-input" value={newTx.date} onChange={e => setNewTx({...newTx, date: e.target.value})} />
                  </div>
                </div>
                <div className="modal-actions">
                  <button type="button" className="btn btn-ghost" onClick={() => setShowModal(false)}>Cancel</button>
                  <button type="submit" className="btn btn-primary">Save Transaction</button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default Transactions;
