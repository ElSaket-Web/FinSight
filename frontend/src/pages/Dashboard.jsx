import React, { useState, useEffect } from 'react';
import axios from 'axios';
import {
  Chart as ChartJS, CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend, ArcElement, PointElement, LineElement, Filler
} from 'chart.js';
import { Bar, Doughnut, Line } from 'react-chartjs-2';
import { Wallet, TrendingUp, TrendingDown, CreditCard, ArrowUpRight, ArrowDownRight, Sparkles, Database } from 'lucide-react';

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend, ArcElement, PointElement, LineElement, Filler);

const CATEGORY_COLORS = {
  Transport: '#6366f1', Dining: '#f59e0b', Entertainment: '#a78bfa', Groceries: '#10b981',
  Bills: '#f43f5e', Income: '#22d3ee', Health: '#f97316', Shopping: '#ec4899', Other: '#6b7280'
};
const CATEGORY_ICONS = {
  Transport: '🚗', Dining: '🍽️', Entertainment: '🎬', Groceries: '🛒',
  Bills: '📄', Income: '💰', Health: '💊', Shopping: '🛍️', Other: '📦'
};

const Dashboard = ({ token, user }) => {
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [seeding, setSeeding] = useState(false);

  const fetchAnalytics = async () => {
    try {
      const res = await axios.get('http://localhost:5000/api/analytics', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setAnalytics(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchAnalytics(); }, [token]);

  const handleSeed = async () => {
    setSeeding(true);
    try {
      await axios.post('http://localhost:5000/api/seed', {}, { headers: { Authorization: `Bearer ${token}` } });
      await fetchAnalytics();
    } catch (err) {
      console.error(err);
    } finally {
      setSeeding(false);
    }
  };

  if (loading) return <div className="loading-container"><div className="spinner"></div></div>;

  const isEmpty = !analytics || analytics.transactionCount === 0;

  const barData = {
    labels: Object.keys(analytics?.monthlySpending || {}),
    datasets: [
      { label: 'Expenses', data: Object.values(analytics?.monthlySpending || {}), backgroundColor: 'rgba(244, 63, 94, 0.7)', borderRadius: 6, barPercentage: 0.6 },
      { label: 'Income', data: Object.keys(analytics?.monthlySpending || {}).map(k => analytics?.monthlyIncome?.[k] || 0), backgroundColor: 'rgba(16, 185, 129, 0.7)', borderRadius: 6, barPercentage: 0.6 }
    ]
  };

  const doughnutData = {
    labels: Object.keys(analytics?.categorySpending || {}),
    datasets: [{
      data: Object.values(analytics?.categorySpending || {}),
      backgroundColor: Object.keys(analytics?.categorySpending || {}).map(c => CATEGORY_COLORS[c] || '#6b7280'),
      borderWidth: 0, hoverOffset: 8
    }]
  };

  const chartOpts = {
    responsive: true, maintainAspectRatio: true,
    plugins: { legend: { position: 'bottom', labels: { color: '#6b7280', padding: 16, usePointStyle: true, pointStyleWidth: 10, font: { size: 11 } } } },
    scales: {
      y: { grid: { color: 'rgba(255,255,255,0.04)' }, ticks: { color: '#4b5563', font: { size: 11 } }, border: { display: false } },
      x: { grid: { display: false }, ticks: { color: '#4b5563', font: { size: 11 } }, border: { display: false } }
    }
  };
  const doughnutOpts = {
    responsive: true, maintainAspectRatio: true, cutout: '72%',
    plugins: { legend: { position: 'bottom', labels: { color: '#6b7280', padding: 12, usePointStyle: true, pointStyleWidth: 10, font: { size: 11 } } } }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Good {new Date().getHours() < 12 ? 'morning' : new Date().getHours() < 18 ? 'afternoon' : 'evening'}{user ? `, ${user.name.split(' ')[0]}` : ''} 👋</h1>
          <p className="subtitle">Here's what's happening with your finances.</p>
        </div>
        {isEmpty && (
          <button className="btn btn-seed" onClick={handleSeed} disabled={seeding}>
            <Database size={16} />
            {seeding ? 'Loading...' : 'Load Demo Data'}
          </button>
        )}
      </div>

      <div className="stats-grid">
        <div className="stat-card glass-panel blue animate-fade-up delay-1">
          <div className="stat-icon blue"><Wallet size={20} /></div>
          <div><div className="stat-label">Total Balance</div><div className="stat-value">{(analytics?.totalBalance || 0).toLocaleString()}<span className="currency">EGP</span></div></div>
        </div>
        <div className="stat-card glass-panel green animate-fade-up delay-2">
          <div className="stat-icon green"><TrendingUp size={20} /></div>
          <div><div className="stat-label">Total Income</div><div className="stat-value">{(analytics?.totalIncome || 0).toLocaleString()}<span className="currency">EGP</span></div></div>
        </div>
        <div className="stat-card glass-panel red animate-fade-up delay-3">
          <div className="stat-icon red"><TrendingDown size={20} /></div>
          <div><div className="stat-label">Total Expenses</div><div className="stat-value">{(analytics?.totalExpenses || 0).toLocaleString()}<span className="currency">EGP</span></div></div>
        </div>
        <div className="stat-card glass-panel purple animate-fade-up delay-4">
          <div className="stat-icon purple"><CreditCard size={20} /></div>
          <div><div className="stat-label">Accounts</div><div className="stat-value">{analytics?.accountCount || 0}</div></div>
        </div>
      </div>

      {isEmpty ? (
        <div className="glass-panel empty-state animate-fade-up delay-5">
          <div className="empty-icon"><Sparkles size={28} /></div>
          <h3>No data yet</h3>
          <p>Add an account and some transactions, or click "Load Demo Data" above to explore the dashboard.</p>
        </div>
      ) : (
        <>
          <div className="charts-row">
            <div className="chart-card glass-panel animate-fade-up delay-4">
              <h2>Income vs Expenses</h2>
              <Bar data={barData} options={chartOpts} />
            </div>
            <div className="chart-card glass-panel animate-fade-up delay-5">
              <h2>Spending Breakdown</h2>
              <Doughnut data={doughnutData} options={doughnutOpts} />
            </div>
          </div>

          <div className="glass-panel animate-fade-up delay-5" style={{ padding: '1.5rem' }}>
            <h2 style={{ color: 'var(--text-primary)', marginBottom: '1rem' }}>Recent Transactions</h2>
            <div className="recent-tx-list">
              {(analytics?.recentTransactions || []).map(tx => (
                <div key={tx.id} className="recent-tx-item">
                  <div className="recent-tx-left">
                    <div className="recent-tx-icon" style={{ background: `${CATEGORY_COLORS[tx.category] || '#6b7280'}18` }}>
                      {CATEGORY_ICONS[tx.category] || '📦'}
                    </div>
                    <div>
                      <div className="recent-tx-desc">{tx.description}</div>
                      <div className="recent-tx-cat">{tx.category} · {new Date(tx.date).toLocaleDateString()}</div>
                    </div>
                  </div>
                  <div className={`recent-tx-amount ${tx.type}`}>
                    {tx.type === 'credit' ? '+' : '−'}{tx.amount.toLocaleString()} EGP
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default Dashboard;
