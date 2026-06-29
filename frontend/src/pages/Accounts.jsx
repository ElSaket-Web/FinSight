import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Plus, Building, Trash2, Wallet } from 'lucide-react';

const Accounts = ({ token }) => {
  const [accounts, setAccounts] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [loading, setLoading] = useState(true);
  const [newAccount, setNewAccount] = useState({ bankName: '', accountNumber: '', balance: '' });

  const fetchAccounts = async () => {
    try {
      const res = await axios.get('http://localhost:5000/api/accounts', { headers: { Authorization: `Bearer ${token}` } });
      setAccounts(res.data);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchAccounts(); }, [token]);

  const handleAddAccount = async (e) => {
    e.preventDefault();
    try {
      await axios.post('http://localhost:5000/api/accounts', { ...newAccount, balance: parseFloat(newAccount.balance) }, { headers: { Authorization: `Bearer ${token}` } });
      setShowModal(false);
      setNewAccount({ bankName: '', accountNumber: '', balance: '' });
      fetchAccounts();
    } catch (err) { console.error(err); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this account and all its transactions?')) return;
    try {
      await axios.delete(`http://localhost:5000/api/accounts/${id}`, { headers: { Authorization: `Bearer ${token}` } });
      fetchAccounts();
    } catch (err) { console.error(err); }
  };

  if (loading) return <div className="loading-container"><div className="spinner"></div></div>;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Connected Accounts</h1>
          <p className="subtitle">Manage your linked bank accounts and wallets.</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>
          <Plus size={16} /> Link Account
        </button>
      </div>

      {accounts.length === 0 ? (
        <div className="glass-panel empty-state animate-fade-up">
          <div className="empty-icon"><Wallet size={28} /></div>
          <h3>No accounts linked</h3>
          <p>Connect your first bank account to start tracking your finances.</p>
          <button className="btn btn-primary" onClick={() => setShowModal(true)} style={{ marginTop: '0.5rem' }}>
            <Plus size={16} /> Link Account
          </button>
        </div>
      ) : (
        <div className="accounts-grid">
          {accounts.map((acc, i) => (
            <div key={acc.id} className={`account-card glass-panel animate-fade-up delay-${i + 1}`}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                  <div className="account-bank">{acc.bankName}</div>
                  <div className="account-number">•••• •••• •••• {acc.accountNumber.slice(-4)}</div>
                </div>
                <Building size={24} color="var(--accent-light)" style={{ opacity: 0.6 }} />
              </div>
              <div className="account-balance-label">Available Balance</div>
              <div className="account-balance">{acc.balance.toLocaleString()} <span className="currency">EGP</span></div>
              <div className="account-actions">
                <button className="btn btn-danger" onClick={() => handleDelete(acc.id)} style={{ fontSize: '0.75rem', padding: '0.4rem 0.75rem' }}>
                  <Trash2 size={14} /> Remove
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {showModal && (
        <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && setShowModal(false)}>
          <div className="modal-card animate-fade-up">
            <h2>Link New Account</h2>
            <form onSubmit={handleAddAccount}>
              <div className="form-group">
                <label>Bank Name</label>
                <input required className="form-input" placeholder="e.g. National Bank of Egypt" value={newAccount.bankName} onChange={e => setNewAccount({...newAccount, bankName: e.target.value})} />
              </div>
              <div className="form-group">
                <label>Account Number</label>
                <input required className="form-input" placeholder="e.g. 4521876390" value={newAccount.accountNumber} onChange={e => setNewAccount({...newAccount, accountNumber: e.target.value})} />
              </div>
              <div className="form-group">
                <label>Current Balance (EGP)</label>
                <input required type="number" step="0.01" className="form-input" placeholder="0.00" value={newAccount.balance} onChange={e => setNewAccount({...newAccount, balance: e.target.value})} />
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-ghost" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Connect</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Accounts;
