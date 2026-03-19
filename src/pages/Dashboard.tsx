import React, { useEffect, useState } from 'react';
import { 
  TrendingUp, 
  TrendingDown, 
  DollarSign, 
  ArrowRight,
  Plus
} from 'lucide-react';
import { 
  PieChart, 
  Pie, 
  Cell, 
  ResponsiveContainer, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip, 
  Legend 
} from 'recharts';
import { api } from '../services/api';
import { MonthlySummary, CategoryBreakdown, BudgetVsActual, Transaction, PaginatedResponse } from '../types';
import { Card, Button, Skeleton } from '../components/UI';
import { formatCurrency, formatDate, cn } from '../lib/utils';
import { Link } from 'react-router-dom';

const COLORS = ['#10b981', '#3b82f6', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];

export function DashboardPage() {
  const [summary, setSummary] = useState<MonthlySummary | null>(null);
  const [categoryBreakdown, setCategoryBreakdown] = useState<CategoryBreakdown[]>([]);
  const [budgetVsActual, setBudgetVsActual] = useState<BudgetVsActual[]>([]);
  const [recentTransactions, setRecentTransactions] = useState<Transaction[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const now = new Date();
  const month = now.getMonth() + 1;
  const year = now.getFullYear();

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [summaryData, breakdownData, budgetData, transactionsData] = await Promise.all([
          api.get<MonthlySummary>(`/api/reports/monthly-summary?month=${month}&year=${year}`),
          api.get<CategoryBreakdown[]>(`/api/reports/category-breakdown?month=${month}&year=${year}`),
          api.get<BudgetVsActual[]>(`/api/reports/budget-vs-actual?month=${month}&year=${year}`),
          api.get<PaginatedResponse<Transaction>>(`/api/transactions?page=1&pageSize=5`),
        ]);

        setSummary(summaryData);
        setCategoryBreakdown(breakdownData);
        setBudgetVsActual(budgetData);
        setRecentTransactions(transactionsData.items);
      } catch (error) {
        console.error('Failed to fetch dashboard data', error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, [month, year]);

  if (isLoading) {
    return (
      <div className="space-y-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => <Skeleton key={i} className="h-32" />)}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Skeleton className="h-[400px]" />
          <Skeleton className="h-[400px]" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white tracking-tight">Dashboard</h1>
          <p className="text-zinc-500">Your financial overview for this month</p>
        </div>
        <Link to="/transactions">
          <Button className="gap-2">
            <Plus className="w-4 h-4" />
            Add Transaction
          </Button>
        </Link>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="relative overflow-hidden">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-emerald-500/10 rounded-xl flex items-center justify-center">
              <TrendingUp className="w-6 h-6 text-emerald-500" />
            </div>
            <div>
              <p className="text-sm font-medium text-zinc-500">Total Income</p>
              <p className="text-2xl font-bold text-white">{formatCurrency(summary?.totalIncome || 0)}</p>
            </div>
          </div>
        </Card>
        <Card>
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-red-500/10 rounded-xl flex items-center justify-center">
              <TrendingDown className="w-6 h-6 text-red-500" />
            </div>
            <div>
              <p className="text-sm font-medium text-zinc-500">Total Expenses</p>
              <p className="text-2xl font-bold text-white">{formatCurrency(summary?.totalExpenses || 0)}</p>
            </div>
          </div>
        </Card>
        <Card>
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-blue-500/10 rounded-xl flex items-center justify-center">
              <DollarSign className="w-6 h-6 text-blue-500" />
            </div>
            <div>
              <p className="text-sm font-medium text-zinc-500">Net Balance</p>
              <p className={cn(
                "text-2xl font-bold",
                (summary?.netAmount || 0) >= 0 ? "text-emerald-500" : "text-red-500"
              )}>
                {formatCurrency(summary?.netAmount || 0)}
              </p>
            </div>
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Spending Breakdown */}
        <Card title="Spending Breakdown" description="Expenses by category">
          <div className="h-[300px] w-full">
            {categoryBreakdown.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryBreakdown}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="amount"
                    nameKey="categoryName"
                  >
                    {categoryBreakdown.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#111', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px' }}
                    itemStyle={{ color: '#fff' }}
                  />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-zinc-500">
                No data available for this month
              </div>
            )}
          </div>
        </Card>

        {/* Budget vs Actual */}
        <Card title="Budget vs Actual" description="Spending compared to your budgets">
          <div className="h-[300px] w-full">
            {budgetVsActual.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={budgetVsActual}>
                  <XAxis dataKey="categoryName" stroke="#71717a" fontSize={12} />
                  <YAxis stroke="#71717a" fontSize={12} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#111', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px' }}
                    itemStyle={{ color: '#fff' }}
                  />
                  <Legend />
                  <Bar dataKey="budgetAmount" name="Budget" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="actualAmount" name="Actual" fill="#10b981" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-zinc-500">
                No budgets set for this month
              </div>
            )}
          </div>
        </Card>
      </div>

      {/* Recent Transactions */}
      <Card title="Recent Transactions" description="Your last 5 activities">
        <div className="space-y-4 mt-4">
          {recentTransactions.length > 0 ? (
            recentTransactions.map((tx) => (
              <div key={tx.id} className="flex items-center justify-between p-3 rounded-lg hover:bg-white/5 transition-colors group">
                <div className="flex items-center gap-4">
                  <div className={cn(
                    "w-10 h-10 rounded-full flex items-center justify-center",
                    tx.type === 1 ? "bg-emerald-500/10 text-emerald-500" : "bg-red-500/10 text-red-500"
                  )}>
                    {tx.type === 1 ? <TrendingUp className="w-5 h-5" /> : <TrendingDown className="w-5 h-5" />}
                  </div>
                  <div>
                    <p className="font-medium text-white">{tx.description}</p>
                    <p className="text-xs text-zinc-500">{tx.categoryName} • {formatDate(tx.date)}</p>
                  </div>
                </div>
                <p className={cn(
                  "font-bold",
                  tx.type === 1 ? "text-emerald-500" : "text-white"
                )}>
                  {tx.type === 1 ? '+' : '-'}{formatCurrency(tx.amount)}
                </p>
              </div>
            ))
          ) : (
            <div className="text-center py-8 text-zinc-500">
              No transactions yet
            </div>
          )}
          <Link to="/transactions" className="flex items-center justify-center gap-2 text-sm text-emerald-500 hover:text-emerald-400 font-medium pt-2">
            View all transactions
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </Card>
    </div>
  );
}
