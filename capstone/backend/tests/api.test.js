import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { connectDB, disconnectDB } from '../config/db.js';
import { createApp } from '../app.js';
import { seedDemoDatabase } from '../utils/seedData.js';

let app;
let userToken;
let adminToken;
let createdTxId;
let createdBudgetId;
let createdGoalId;
let createdRecurringId;

describe('Monetra Full-Stack REST API Suite', () => {
  before(async () => {
    process.env.NODE_ENV = 'test';
    await connectDB({ ephemeral: true });
    await seedDemoDatabase({ forceReset: true });
    app = createApp();
  });

  after(async () => {
    await disconnectDB();
  });

  it('GET /api/health returns service ok', async () => {
    const res = await request(app).get('/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.status, 'ok');
    assert.equal(res.body.success, true);
    assert.equal(res.body.service, 'monetra-api');
  });

  it('POST /api/auth/register validates input and registers a new user', async () => {
    const bad = await request(app).post('/api/auth/register').send({
      name: 'A',
      email: 'not-an-email',
      password: '123',
    });
    assert.equal(bad.status, 422);

    const res = await request(app).post('/api/auth/register').send({
      name: 'Priya Verma',
      email: 'priya@example.com',
      password: 'password123',
      currency: 'INR',
    });
    assert.equal(res.status, 201);
    assert.ok(res.body.token);
    assert.equal(res.body.user.role, 'user');
    userToken = res.body.token;
  });

  it('POST /api/auth/login authenticates valid credentials and rejects bad passwords', async () => {
    const bad = await request(app).post('/api/auth/login').send({
      email: 'priya@example.com',
      password: 'wrongpassword',
    });
    assert.equal(bad.status, 401);

    const ok = await request(app).post('/api/auth/login').send({
      email: 'priya@example.com',
      password: 'password123',
    });
    assert.equal(ok.status, 200);
    assert.ok(ok.body.token);
  });

  it('POST /api/auth/demo logs into seeded demo user and admin accounts', async () => {
    const adminRes = await request(app).post('/api/auth/demo').send({ role: 'admin' });
    assert.equal(adminRes.status, 200);
    assert.equal(adminRes.body.user.role, 'admin');
    adminToken = adminRes.body.token;
  });

  it('Transactions CRUD + filtering + CSV export work end to end', async () => {
    const unauth = await request(app).get('/api/transactions');
    assert.equal(unauth.status, 401);

    // Create income + expense
    const inc = await request(app)
      .post('/api/transactions')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        title: 'Monthly Stipend',
        amount: 50000,
        type: 'income',
        category: 'Salary',
        date: new Date().toISOString(),
        paymentMethod: 'Bank Transfer',
      });
    assert.equal(inc.status, 201);

    const exp = await request(app)
      .post('/api/transactions')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        title: 'Specialty Coffee',
        amount: 650,
        type: 'expense',
        category: 'Dining & Coffee',
        date: new Date().toISOString(),
        paymentMethod: 'UPI',
      });
    assert.equal(exp.status, 201);
    createdTxId = exp.body.transaction._id;

    // Update
    const upd = await request(app)
      .put(`/api/transactions/${createdTxId}`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ amount: 720, title: 'Specialty Coffee & Croissant' });
    assert.equal(upd.status, 200);
    assert.equal(upd.body.transaction.amount, 720);

    // Search & filter
    const list = await request(app)
      .get('/api/transactions?search=Croissant&type=expense')
      .set('Authorization', `Bearer ${userToken}`);
    assert.equal(list.status, 200);
    assert.equal(list.body.transactions.length, 1);

    // CSV Export
    const csv = await request(app)
      .get('/api/transactions/export/csv')
      .set('Authorization', `Bearer ${userToken}`);
    assert.equal(csv.status, 200);
    assert.match(csv.text, /Specialty Coffee & Croissant/);
  });

  it('Budgets CRUD computes spent amounts and threshold statuses', async () => {
    const now = new Date();
    const month = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

    const create = await request(app)
      .post('/api/budgets')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ category: 'Dining & Coffee', month, limitAmount: 800, alertThreshold: 80 });
    assert.equal(create.status, 201);
    createdBudgetId = create.body.budget._id;

    const list = await request(app)
      .get(`/api/budgets?month=${month}`)
      .set('Authorization', `Bearer ${userToken}`);
    assert.equal(list.status, 200);
    assert.equal(list.body.budgets[0].spent, 720);
    assert.equal(list.body.budgets[0].status, 'warning'); // 720/800 = 90% >= 80%
  });

  it('Savings Goals CRUD and contribute flow update progress and log transaction', async () => {
    const create = await request(app)
      .post('/api/goals')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        name: 'Emergency Reserve',
        targetAmount: 100000,
        currentAmount: 20000,
        deadline: new Date(Date.now() + 180 * 86400000).toISOString(),
      });
    assert.equal(create.status, 201);
    createdGoalId = create.body.goal._id;

    const contrib = await request(app)
      .post(`/api/goals/${createdGoalId}/contribute`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ amount: 5000, note: 'Weekly top-up', logAsTransaction: true });
    assert.equal(contrib.status, 200);
    assert.equal(contrib.body.goal.currentAmount, 25000);
    assert.ok(contrib.body.transaction);
  });

  it('Recurring Rules CRUD and 1-click record advance nextDueDate', async () => {
    const initialDue = new Date();
    const create = await request(app)
      .post('/api/recurring')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        title: 'Fiber Internet',
        amount: 999,
        type: 'expense',
        category: 'Utilities & Internet',
        frequency: 'monthly',
        nextDueDate: initialDue.toISOString(),
      });
    assert.equal(create.status, 201);
    createdRecurringId = create.body.rule._id;

    const rec = await request(app)
      .post(`/api/recurring/${createdRecurringId}/record`)
      .set('Authorization', `Bearer ${userToken}`);
    assert.equal(rec.status, 201);
    assert.ok(new Date(rec.body.rule.nextDueDate) > initialDue);
  });

  it('Analytics summary returns KPIs, trend, category split, and Financial Health Score', async () => {
    const res = await request(app)
      .get('/api/analytics/summary')
      .set('Authorization', `Bearer ${userToken}`);
    assert.equal(res.status, 200);
    assert.equal(res.body.kpis.monthIncome, 50000);
    assert.ok(res.body.health.score >= 0 && res.body.health.score <= 100);
    assert.equal(res.body.cashflowTrend.length, 6);
    assert.equal(res.body.cashflowTrend[5].income, res.body.kpis.monthIncome);
    assert.equal(res.body.cashflowTrend[5].expense, res.body.kpis.monthExpense);

    // Also verify seeded demo user's Nov chart matches KPIs (timezone regression guard)
    const demoRes = await request(app).post('/api/auth/demo').send({ role: 'user' });
    const demoAnalytics = await request(app)
      .get('/api/analytics/summary')
      .set('Authorization', `Bearer ${demoRes.body.token}`);
    assert.equal(demoAnalytics.status, 200);
    assert.equal(
      demoAnalytics.body.cashflowTrend[5].income,
      demoAnalytics.body.kpis.monthIncome
    );
    assert.equal(
      demoAnalytics.body.cashflowTrend[5].expense,
      demoAnalytics.body.kpis.monthExpense
    );
  });

  it('RBAC blocks standard users from /api/admin and allows admin users', async () => {
    const forbidden = await request(app)
      .get('/api/admin/overview')
      .set('Authorization', `Bearer ${userToken}`);
    assert.equal(forbidden.status, 403);

    const allowed = await request(app)
      .get('/api/admin/overview')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(allowed.status, 200);
    assert.ok(allowed.body.stats.totalUsers >= 3);
  });

  it('Deletes created records cleanly', async () => {
    const [d1, d2, d3, d4] = await Promise.all([
      request(app).delete(`/api/transactions/${createdTxId}`).set('Authorization', `Bearer ${userToken}`),
      request(app).delete(`/api/budgets/${createdBudgetId}`).set('Authorization', `Bearer ${userToken}`),
      request(app).delete(`/api/goals/${createdGoalId}`).set('Authorization', `Bearer ${userToken}`),
      request(app).delete(`/api/recurring/${createdRecurringId}`).set('Authorization', `Bearer ${userToken}`),
    ]);
    assert.equal(d1.status, 200);
    assert.equal(d2.status, 200);
    assert.equal(d3.status, 200);
    assert.equal(d4.status, 200);
  });
});
