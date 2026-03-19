import React, { useEffect, useState } from 'react';
import { Plus, Edit2, Trash2, Wallet } from 'lucide-react';
import { api } from '../services/api';
import { Budget, Category } from '../types';
import { Card, Button, Input, Modal, Skeleton } from '../components/UI';
import { formatCurrency, cn } from '../lib/utils';
import { toast } from 'sonner';

export function BudgetsPage() {
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingBudget, setEditingBudget] = useState<Budget | null>(null);

  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());

  const [formData, setFormData] = useState({
    amount: 0,
    month: now.getMonth() + 1,
    year: now.getFullYear(),
    categoryId: '',
  });

  const fetchBudgets = async () => {
    setIsLoading(true);
    try {
      const data = await api.get<Budget[]>(`/api/budgets?month=${month}&year=${year}`);
      setBudgets(data);
    } catch (error) {
      toast.error('Failed to fetch budgets');
    } finally {
      setIsLoading(false);
    }
  };

  const fetchCategories = async () => {
    try {
      const data = await api.get<Category[]>('/api/categories');
      setCategories(data.filter(c => c.type === 0)); // Only expense categories
    } catch (error) {
      console.error('Failed to fetch categories');
    }
  };

  useEffect(() => {
    fetchBudgets();
  }, [month, year]);

  useEffect(() => {
    fetchCategories();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingBudget) {
        await api.put(`/api/budgets/${editingBudget.id}`, formData);
        toast.success('Budget updated');
      } else {
        await api.post('/api/budgets', formData);
        toast.success('Budget created');
      }
      setIsModalOpen(false);
      setEditingBudget(null);
      setFormData({ amount: 0, month, year, categoryId: '' });
      fetchBudgets();
    } catch (error: any) {
      toast.error(error.message || 'Failed to save budget');
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this budget?')) return;
    try {
      await api.delete(`/api/budgets/${id}`);
      toast.success('Budget deleted');
      fetchBudgets();
    } catch (error) {
      toast.error('Failed to delete budget');
    }
  };

  const openEditModal = (budget: Budget) => {
    setEditingBudget(budget);
    setFormData({
      amount: budget.amount,
      month: budget.month,
      year: budget.year,
      categoryId: budget.categoryId,
    });
    setIsModalOpen(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white tracking-tight">Budgets</h1>
          <p className="text-zinc-500">Plan your spending for {new Date(year, month - 1).toLocaleString('default', { month: 'long' })} {year}</p>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <select 
              className="bg-white/5 border border-white/10 rounded-lg px-3 py-1.5 text-sm text-white focus:outline-none"
              value={month}
              onChange={(e) => setMonth(parseInt(e.target.value))}
            >
              {Array.from({ length: 12 }, (_, i) => (
                <option key={i + 1} value={i + 1}>{new Date(0, i).toLocaleString('default', { month: 'short' })}</option>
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
          <Button className="gap-2" onClick={() => setIsModalOpen(true)}>
            <Plus className="w-4 h-4" />
            Set Budget
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {isLoading ? (
          [1, 2].map(i => <Skeleton key={i} className="h-48" />)
        ) : budgets.length > 0 ? (
          budgets.map((budget) => {
            const percentage = Math.min((budget.spentAmount / budget.amount) * 100, 100);
            const isOver = budget.spentAmount > budget.amount;
            const isClose = percentage > 75;

            return (
              <Card key={budget.id} className="relative group">
                <div className="flex items-start justify-between mb-6">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-blue-500/10 rounded-xl flex items-center justify-center">
                      <Wallet className="w-6 h-6 text-blue-500" />
                    </div>
                    <div>
                      <h3 className="font-bold text-white text-lg">{budget.categoryName}</h3>
                      <p className="text-sm text-zinc-500">{formatCurrency(budget.amount)} monthly budget</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button onClick={() => openEditModal(budget)} className="p-2 text-zinc-500 hover:text-white transition-colors">
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button onClick={() => handleDelete(budget.id)} className="p-2 text-zinc-500 hover:text-red-500 transition-colors">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-zinc-400">Spent: <span className="text-white font-medium">{formatCurrency(budget.spentAmount)}</span></span>
                    <span className={cn(
                      "font-medium",
                      isOver ? "text-red-500" : isClose ? "text-yellow-500" : "text-emerald-500"
                    )}>
                      {percentage.toFixed(0)}% used
                    </span>
                  </div>
                  
                  <div className="h-2 w-full bg-white/5 rounded-full overflow-hidden">
                    <div 
                      className={cn(
                        "h-full transition-all duration-500",
                        isOver ? "bg-red-500" : isClose ? "bg-yellow-500" : "bg-emerald-500"
                      )}
                      style={{ width: `${percentage}%` }}
                    />
                  </div>

                  <div className="flex items-center justify-between text-xs">
                    <span className="text-zinc-500">Remaining</span>
                    <span className={cn(
                      "font-bold",
                      budget.remainingAmount < 0 ? "text-red-500" : "text-zinc-300"
                    )}>
                      {formatCurrency(budget.remainingAmount)}
                    </span>
                  </div>
                </div>
              </Card>
            );
          })
        ) : (
          <div className="col-span-full py-12 text-center text-zinc-500">
            No budgets set for this period.
          </div>
        )}
      </div>

      <Modal 
        isOpen={isModalOpen} 
        onClose={() => {
          setIsModalOpen(false);
          setEditingBudget(null);
        }} 
        title={editingBudget ? 'Edit Budget' : 'Set Budget'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="space-y-2">
            <label className="text-sm font-medium text-zinc-400">Monthly Amount</label>
            <Input 
              type="number" 
              required 
              value={formData.amount}
              onChange={(e) => setFormData({ ...formData, amount: parseFloat(e.target.value) })}
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium text-zinc-400">Month</label>
              <select 
                className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                value={formData.month}
                onChange={(e) => setFormData({ ...formData, month: parseInt(e.target.value) })}
              >
                {Array.from({ length: 12 }, (_, i) => (
                  <option key={i + 1} value={i + 1}>{new Date(0, i).toLocaleString('default', { month: 'long' })}</option>
                ))}
              </select>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-zinc-400">Year</label>
              <select 
                className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                value={formData.year}
                onChange={(e) => setFormData({ ...formData, year: parseInt(e.target.value) })}
              >
                {[2024, 2025, 2026].map(y => (
                  <option key={y} value={y}>{y}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium text-zinc-400">Category</label>
            <select 
              className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
              required
              value={formData.categoryId}
              onChange={(e) => setFormData({ ...formData, categoryId: e.target.value })}
            >
              <option value="">Select a category</option>
              {categories.map(c => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>
          <Button type="submit" className="w-full mt-4">
            {editingBudget ? 'Save Changes' : 'Set Budget'}
          </Button>
        </form>
      </Modal>
    </div>
  );
}
