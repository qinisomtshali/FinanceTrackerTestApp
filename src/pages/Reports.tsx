import React, { useEffect, useState } from 'react';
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
  Legend,
  CartesianGrid
} from 'recharts';
import { api } from '../services/api';
import { MonthlySummary, CategoryBreakdown, BudgetVsActual } from '../types';
import { Card, Skeleton } from '../components/UI';
import { formatCurrency, cn } from '../lib/utils';

const COLORS = ['#10b981', '#3b82f6', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#06b6d4', '#f97316'];

export function ReportsPage() {
  const [summary, setSummary] = useState<MonthlySummary | null>(null);
  const [categoryBreakdown, setCategoryBreakdown] = useState<CategoryBreakdown[]>([]);
  const [budgetVsActual, setBudgetVsActual] = useState<BudgetVsActual[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());

  useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true);
      try {
        const [summaryData, breakdownData, budgetData] = await Promise.all([
          api.get<MonthlySummary>(`/api/reports/monthly-summary?month=${month}&year=${year}`),
          api.get<CategoryBreakdown[]>(`/api/reports/category-breakdown?month=${month}&year=${year}`),
          api.get<BudgetVsActual[]>(`/api/reports/budget-vs-actual?month=${month}&year=${year}`),
        ]);

        setSummary(summaryData);
        setCategoryBreakdown(breakdownData);
        setBudgetVsActual(budgetData);
      } catch (error) {
        console.error('Failed to fetch report data', error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, [month, year]);

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white tracking-tight">Financial Reports</h1>
          <p className="text-zinc-500">Detailed insights into your spending habits</p>
        </div>
        <div className="flex items-center gap-2">
          <select 
            className="bg-white/5 border border-white/10 rounded-lg px-3 py-1.5 text-sm text-white focus:outline-none"
            value={month}
            onChange={(e) => setMonth(parseInt(e.target.value))}
          >
            {Array.from({ length: 12 }, (_, i) => (
              <option key={i + 1} value={i + 1}>{new Date(0, i).toLocaleString('default', { month: 'long' })}</option>
            ))}
          </select>
          <select 
            className="bg-white/5 border border-white/10 rounded-lg px-3 py-1.5 text-sm text-white focus:outline-none"
            value={year}
            onChange={(e) => setYear(parseInt(e.target.value))}
          >
            {[2024, 2025, 2026].map(y => (
              <option key={y} value={y}>{y}</option>
            ))}
          </select>
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-8">
          <Skeleton className="h-32" />
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Skeleton className="h-[400px]" />
            <Skeleton className="h-[400px]" />
          </div>
        </div>
      ) : (
        <>
          {/* Monthly Summary */}
          <Card title="Monthly Summary" description={`Overview for ${new Date(year, month - 1).toLocaleString('default', { month: 'long' })} ${year}`}>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mt-4">
              <div className="space-y-1">
                <p className="text-sm text-zinc-500">Total Income</p>
                <p className="text-2xl font-bold text-emerald-500">{formatCurrency(summary?.totalIncome || 0)}</p>
              </div>
              <div className="space-y-1">
                <p className="text-sm text-zinc-500">Total Expenses</p>
                <p className="text-2xl font-bold text-red-500">{formatCurrency(summary?.totalExpenses || 0)}</p>
              </div>
              <div className="space-y-1">
                <p className="text-sm text-zinc-500">Net Amount</p>
                <p className={cn(
                  "text-2xl font-bold",
                  (summary?.netAmount || 0) >= 0 ? "text-emerald-500" : "text-red-500"
                )}>
                  {formatCurrency(summary?.netAmount || 0)}
                </p>
              </div>
            </div>
          </Card>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Category Breakdown */}
            <Card title="Category Breakdown" description="Spending distribution by category">
              <div className="h-[300px] w-full mt-4">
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
                  <div className="h-full flex items-center justify-center text-zinc-500">No data available</div>
                )}
              </div>
              
              <div className="mt-6 overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="text-zinc-500 border-b border-white/5">
                      <th className="pb-2 font-medium">Category</th>
                      <th className="pb-2 font-medium text-right">Amount</th>
                      <th className="pb-2 font-medium text-right">%</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {categoryBreakdown.map((item, index) => (
                      <tr key={item.categoryId}>
                        <td className="py-2 flex items-center gap-2">
                          <div className="w-2 h-2 rounded-full" style={{ backgroundColor: COLORS[index % COLORS.length] }} />
                          <span className="text-white">{item.categoryName}</span>
                        </td>
                        <td className="py-2 text-right text-zinc-300">{formatCurrency(item.amount)}</td>
                        <td className="py-2 text-right text-zinc-500">{item.percentage.toFixed(1)}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>

            {/* Budget vs Actual */}
            <Card title="Budget vs Actual" description="Comparison of planned vs actual spending">
              <div className="h-[400px] w-full mt-4">
                {budgetVsActual.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={budgetVsActual} layout="vertical">
                      <CartesianGrid strokeDasharray="3 3" stroke="#27272a" horizontal={false} />
                      <XAxis type="number" stroke="#71717a" fontSize={12} />
                      <YAxis dataKey="categoryName" type="category" stroke="#71717a" fontSize={12} width={100} />
                      <Tooltip 
                        contentStyle={{ backgroundColor: '#111', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px' }}
                        itemStyle={{ color: '#fff' }}
                      />
                      <Legend />
                      <Bar dataKey="budgetAmount" name="Budget" fill="#3b82f6" radius={[0, 4, 4, 0]} />
                      <Bar dataKey="actualAmount" name="Actual" fill="#10b981" radius={[0, 4, 4, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full flex items-center justify-center text-zinc-500">No budget data available</div>
                )}
              </div>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
