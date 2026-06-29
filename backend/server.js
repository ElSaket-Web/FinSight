const express = require('express');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { sequelize, User, Account, Transaction } = require('./models');

const app = express();
const PORT = process.env.PORT || 5000;
const JWT_SECRET = 'supersecret_finsight_key_2026';

app.use(cors());
app.use(express.json());

// Middleware to authenticate JWT
const authenticate = (req, res, next) => {
  const token = req.header('Authorization')?.replace('Bearer ', '');
  if (!token) return res.status(401).json({ error: 'Access denied' });
  try {
    const verified = jwt.verify(token, JWT_SECRET);
    req.user = verified;
    next();
  } catch (error) {
    res.status(400).json({ error: 'Invalid token' });
  }
};

// Auth Routes
app.post('/api/auth/register', async (req, res) => {
  try {
    const { name, email, password } = req.body;
    const existingUser = await User.findOne({ where: { email } });
    if (existingUser) return res.status(400).json({ error: 'Email already exists' });
    
    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await User.create({ name, email, password: hashedPassword });
    
    const token = jwt.sign({ id: user.id, role: user.role }, JWT_SECRET, { expiresIn: '7d' });
    res.status(201).json({ token, user: { id: user.id, name: user.name, email: user.email, role: user.role } });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ where: { email } });
    if (!user) return res.status(400).json({ error: 'Invalid credentials' });
    
    const validPassword = await bcrypt.compare(password, user.password);
    if (!validPassword) return res.status(400).json({ error: 'Invalid credentials' });
    
    const token = jwt.sign({ id: user.id, role: user.role }, JWT_SECRET, { expiresIn: '7d' });
    res.json({ token, user: { id: user.id, name: user.name, email: user.email, role: user.role } });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// User Profile
app.get('/api/auth/me', authenticate, async (req, res) => {
  try {
    const user = await User.findByPk(req.user.id, { attributes: ['id', 'name', 'email', 'role'] });
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json(user);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Accounts Routes
app.get('/api/accounts', authenticate, async (req, res) => {
  try {
    const accounts = await Account.findAll({ where: { userId: req.user.id } });
    res.json(accounts);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/accounts', authenticate, async (req, res) => {
  try {
    const { bankName, accountNumber, balance } = req.body;
    const account = await Account.create({ userId: req.user.id, bankName, accountNumber, balance });
    res.status(201).json(account);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.delete('/api/accounts/:id', authenticate, async (req, res) => {
  try {
    const account = await Account.findOne({ where: { id: req.params.id, userId: req.user.id } });
    if (!account) return res.status(404).json({ error: 'Account not found' });
    await Transaction.destroy({ where: { accountId: account.id } });
    await account.destroy();
    res.json({ message: 'Account deleted' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Transactions Routes
app.get('/api/transactions', authenticate, async (req, res) => {
  try {
    const accounts = await Account.findAll({ where: { userId: req.user.id } });
    const accountIds = accounts.map(a => a.id);
    
    const transactions = await Transaction.findAll({
      where: { accountId: accountIds },
      order: [['date', 'DESC']],
      include: [{ model: Account, attributes: ['bankName'] }]
    });
    res.json(transactions);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/transactions', authenticate, async (req, res) => {
  try {
    const { accountId, amount, description, category, type, date } = req.body;
    
    // Auto-categorize if no category provided
    let finalCategory = category;
    if (!finalCategory || finalCategory === 'Uncategorized') {
      const desc = (description || '').toLowerCase();
      if (desc.includes('uber') || desc.includes('careem') || desc.includes('taxi') || desc.includes('fuel') || desc.includes('petrol')) finalCategory = 'Transport';
      else if (desc.includes('restaurant') || desc.includes('kfc') || desc.includes('mcdonalds') || desc.includes('cafe') || desc.includes('coffee')) finalCategory = 'Dining';
      else if (desc.includes('netflix') || desc.includes('spotify') || desc.includes('cinema') || desc.includes('game')) finalCategory = 'Entertainment';
      else if (desc.includes('supermarket') || desc.includes('grocery') || desc.includes('carrefour') || desc.includes('spinneys')) finalCategory = 'Groceries';
      else if (desc.includes('rent') || desc.includes('electricity') || desc.includes('water') || desc.includes('internet') || desc.includes('phone')) finalCategory = 'Bills';
      else if (desc.includes('salary') || desc.includes('freelance') || desc.includes('payment received')) finalCategory = 'Income';
      else if (desc.includes('gym') || desc.includes('pharmacy') || desc.includes('doctor') || desc.includes('hospital')) finalCategory = 'Health';
      else if (desc.includes('zara') || desc.includes('h&m') || desc.includes('clothes') || desc.includes('shoes')) finalCategory = 'Shopping';
      else finalCategory = 'Other';
    }

    const transaction = await Transaction.create({ accountId, amount, description, category: finalCategory, type, date: date || new Date() });
    
    // Update account balance
    const account = await Account.findByPk(accountId);
    if (account) {
      account.balance = type === 'credit' ? account.balance + amount : account.balance - amount;
      await account.save();
    }
    
    res.status(201).json(transaction);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.delete('/api/transactions/:id', authenticate, async (req, res) => {
  try {
    const accounts = await Account.findAll({ where: { userId: req.user.id } });
    const accountIds = accounts.map(a => a.id);
    const tx = await Transaction.findOne({ where: { id: req.params.id, accountId: accountIds } });
    if (!tx) return res.status(404).json({ error: 'Transaction not found' });
    
    // Revert balance
    const account = await Account.findByPk(tx.accountId);
    if (account) {
      account.balance = tx.type === 'credit' ? account.balance - tx.amount : account.balance + tx.amount;
      await account.save();
    }
    await tx.destroy();
    res.json({ message: 'Transaction deleted' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Analytics Route
app.get('/api/analytics', authenticate, async (req, res) => {
  try {
    const accounts = await Account.findAll({ where: { userId: req.user.id } });
    const accountIds = accounts.map(a => a.id);
    
    const transactions = await Transaction.findAll({
      where: { accountId: accountIds },
      order: [['date', 'DESC']]
    });
    
    // Total balance
    const totalBalance = accounts.reduce((sum, acc) => sum + acc.balance, 0);
    
    // Total income
    const totalIncome = transactions.filter(t => t.type === 'credit').reduce((sum, t) => sum + t.amount, 0);
    
    // Total expenses
    const totalExpenses = transactions.filter(t => t.type === 'debit').reduce((sum, t) => sum + t.amount, 0);
    
    // Spending by category (only debits)
    const categorySpending = {};
    transactions.forEach(t => {
      if (t.type === 'debit') {
        categorySpending[t.category] = (categorySpending[t.category] || 0) + t.amount;
      }
    });
    
    // Spending by month (last 6 months)
    const monthlySpending = {};
    const monthlyIncome = {};
    transactions.forEach(t => {
      const month = new Date(t.date).toLocaleString('default', { month: 'short', year: 'numeric' });
      if (t.type === 'debit') {
        monthlySpending[month] = (monthlySpending[month] || 0) + t.amount;
      } else {
        monthlyIncome[month] = (monthlyIncome[month] || 0) + t.amount;
      }
    });
    
    // Recent transactions (last 5)
    const recentTransactions = transactions.slice(0, 5).map(t => ({
      id: t.id,
      description: t.description,
      amount: t.amount,
      type: t.type,
      category: t.category,
      date: t.date
    }));
    
    // Account count
    const accountCount = accounts.length;
    
    // Transaction count
    const transactionCount = transactions.length;
    
    res.json({
      totalBalance,
      totalIncome,
      totalExpenses,
      categorySpending,
      monthlySpending,
      monthlyIncome,
      recentTransactions,
      accountCount,
      transactionCount
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Seed demo data route
app.post('/api/seed', authenticate, async (req, res) => {
  try {
    // Create demo accounts
    const acc1 = await Account.create({ userId: req.user.id, bankName: 'National Bank of Egypt', accountNumber: '4521876390', balance: 45230 });
    const acc2 = await Account.create({ userId: req.user.id, bankName: 'CIB Egypt', accountNumber: '7823451690', balance: 12750 });

    const demoTransactions = [
      { accountId: acc1.id, amount: 25000, description: 'Salary - June 2026', category: 'Income', type: 'credit', date: '2026-06-28' },
      { accountId: acc1.id, amount: 3500, description: 'Rent Payment', category: 'Bills', type: 'debit', date: '2026-06-25' },
      { accountId: acc1.id, amount: 450, description: 'Carrefour Groceries', category: 'Groceries', type: 'debit', date: '2026-06-24' },
      { accountId: acc1.id, amount: 120, description: 'Uber Ride to Downtown', category: 'Transport', type: 'debit', date: '2026-06-23' },
      { accountId: acc1.id, amount: 85, description: 'Netflix Subscription', category: 'Entertainment', type: 'debit', date: '2026-06-22' },
      { accountId: acc2.id, amount: 750, description: 'Restaurant dinner', category: 'Dining', type: 'debit', date: '2026-06-21' },
      { accountId: acc2.id, amount: 2200, description: 'Zara Summer Collection', category: 'Shopping', type: 'debit', date: '2026-06-20' },
      { accountId: acc1.id, amount: 1200, description: 'Electricity & Water Bill', category: 'Bills', type: 'debit', date: '2026-06-19' },
      { accountId: acc1.id, amount: 350, description: 'Pharmacy Medicine', category: 'Health', type: 'debit', date: '2026-06-18' },
      { accountId: acc2.id, amount: 5000, description: 'Freelance Payment Received', category: 'Income', type: 'credit', date: '2026-06-17' },
      { accountId: acc1.id, amount: 180, description: 'Coffee Shop Meeting', category: 'Dining', type: 'debit', date: '2026-06-16' },
      { accountId: acc1.id, amount: 600, description: 'Gym Membership', category: 'Health', type: 'debit', date: '2026-06-15' },
      { accountId: acc2.id, amount: 320, description: 'Petrol Station Fill-up', category: 'Transport', type: 'debit', date: '2026-06-14' },
      { accountId: acc1.id, amount: 22000, description: 'Salary - May 2026', category: 'Income', type: 'credit', date: '2026-05-28' },
      { accountId: acc1.id, amount: 3500, description: 'Rent Payment', category: 'Bills', type: 'debit', date: '2026-05-25' },
      { accountId: acc1.id, amount: 520, description: 'Spinneys Weekly Shop', category: 'Groceries', type: 'debit', date: '2026-05-22' },
      { accountId: acc2.id, amount: 950, description: 'Cinema & Dinner Out', category: 'Entertainment', type: 'debit', date: '2026-05-20' },
      { accountId: acc1.id, amount: 1100, description: 'Internet & Phone Bill', category: 'Bills', type: 'debit', date: '2026-05-18' },
      { accountId: acc1.id, amount: 22000, description: 'Salary - April 2026', category: 'Income', type: 'credit', date: '2026-04-28' },
      { accountId: acc1.id, amount: 3500, description: 'Rent Payment', category: 'Bills', type: 'debit', date: '2026-04-25' },
      { accountId: acc2.id, amount: 1800, description: 'H&M Shopping Haul', category: 'Shopping', type: 'debit', date: '2026-04-22' },
      { accountId: acc1.id, amount: 400, description: 'Careem Rides Weekly', category: 'Transport', type: 'debit', date: '2026-04-20' },
    ];

    for (const tx of demoTransactions) {
      await Transaction.create(tx);
    }

    res.json({ message: 'Demo data seeded successfully', accounts: 2, transactions: demoTransactions.length });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Sync DB and Start Server
sequelize.sync({ alter: true }).then(() => {
  app.listen(PORT, () => {
    console.log(`FinSight Backend running on http://localhost:${PORT}`);
  });
}).catch(err => console.error('DB Sync Error:', err));
