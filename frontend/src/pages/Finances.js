import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../contexts/AuthContext';
import axios from 'axios';
import { DollarSign, TrendingUp, TrendingDown, Receipt, Plus, Calendar, Edit, Trash2, Filter, PieChart, Image, X, Eye, Users } from 'lucide-react';
import { toast } from 'sonner';
import { PieChart as RechartsPie, Pie, Cell, ResponsiveContainer, Legend, Tooltip } from 'recharts';
import { formatDate } from '../lib/utils';

const Finances = () => {
  const { API_URL, getAuthHeader, user } = useAuth();
  const [expenses, setExpenses] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [projects, setProjects] = useState([]);
  const [workerWages, setWorkerWages] = useState({ wages: [], total_wages: 0 });
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');
  const [projectFilter, setProjectFilter] = useState('all');
  const [showExpenseModal, setShowExpenseModal] = useState(false);
  const [showInvoiceModal, setShowInvoiceModal] = useState(false);
  const [editingExpense, setEditingExpense] = useState(null);
  const [viewingImage, setViewingImage] = useState(null);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [expensesRes, invoicesRes, projectsRes, wagesRes] = await Promise.all([
        axios.get(`${API_URL}/expenses`, { headers: getAuthHeader() }),
        axios.get(`${API_URL}/invoices`, { headers: getAuthHeader() }),
        axios.get(`${API_URL}/projects`, { headers: getAuthHeader() }),
        axios.get(`${API_URL}/worker-wages`, { headers: getAuthHeader() })
      ]);
      setExpenses(expensesRes.data);
      setInvoices(invoicesRes.data);
      setProjects(projectsRes.data);
      setWorkerWages(wagesRes.data || { wages: [], total_wages: 0 });
    } catch (error) {
      toast.error('فشل في تحميل البيانات');
    } finally {
      setLoading(false);
    }
  };

  const deleteExpense = async (expenseId) => {
    if (!window.confirm('هل أنت متأكد من حذف المصروف؟')) return;

    try {
      await axios.delete(`${API_URL}/expenses/${expenseId}`, { headers: getAuthHeader() });
      toast.success('تم حذف المصروف بنجاح');
      fetchData();
    } catch (error) {
      toast.error('فشل في حذف المصروف');
    }
  };

  const deleteInvoice = async (invoiceId) => {
    if (!window.confirm('هل أنت متأكد من حذف الفاتورة؟')) return;

    try {
      await axios.delete(`${API_URL}/invoices/${invoiceId}`, { headers: getAuthHeader() });
      toast.success('تم حذف الفاتورة بنجاح');
      fetchData();
    } catch (error) {
      toast.error('فشل في حذف الفاتورة');
    }
  };

  const updateInvoiceStatus = async (invoiceId, newStatus) => {
    try {
      await axios.put(`${API_URL}/invoices/${invoiceId}/status?status=${newStatus}`, {}, { headers: getAuthHeader() });
      toast.success('تم تحديث حالة الفاتورة');
      fetchData();
    } catch (error) {
      toast.error('فشل في تحديث الفاتورة');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#F59E0B]"></div>
      </div>
    );
  }

  const filteredExpenses = projectFilter === 'all' ? expenses : expenses.filter(e => e.project_id === projectFilter);
  const filteredInvoices = projectFilter === 'all' ? invoices : invoices.filter(i => i.project_id === projectFilter);

  const totalExpenses = filteredExpenses.reduce((sum, e) => sum + e.amount, 0);
  const totalInvoices = filteredInvoices.reduce((sum, i) => sum + i.amount, 0);
  const paidInvoices = filteredInvoices.filter(i => i.status === 'paid').reduce((sum, i) => sum + i.amount, 0);
  const pendingInvoices = filteredInvoices.filter(i => i.status === 'pending').reduce((sum, i) => sum + i.amount, 0);

  // Expense categories data
  const allCategories = [
    { key: 'salary', label: 'رواتب', color: '#6366F1', bg: 'bg-indigo-50', text: 'text-indigo-700', border: 'border-indigo-200' },
    { key: 'licenses', label: 'تراخيص', color: '#F59E0B', bg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-200' },
    { key: 'hardware', label: 'أجهزة', color: '#10B981', bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200' },
    { key: 'consulting', label: 'استشارات', color: '#3B82F6', bg: 'bg-blue-50', text: 'text-blue-700', border: 'border-blue-200' },
    { key: 'materials', label: 'مواد', color: '#EF4444', bg: 'bg-red-50', text: 'text-red-700', border: 'border-red-200' },
    { key: 'labor', label: 'عمالة', color: '#8B5CF6', bg: 'bg-violet-50', text: 'text-violet-700', border: 'border-violet-200' },
    { key: 'equipment', label: 'معدات', color: '#14B8A6', bg: 'bg-teal-50', text: 'text-teal-700', border: 'border-teal-200' },
    { key: 'invoices', label: 'فواتير الموردين', color: '#0EA5E9', bg: 'bg-sky-50', text: 'text-sky-700', border: 'border-sky-200' },
    { key: 'other', label: 'أخرى', color: '#94A3B8', bg: 'bg-slate-50', text: 'text-slate-600', border: 'border-slate-200' },
  ];

  const categoryData = allCategories
    .map(cat => ({
      ...cat,
      name: cat.label,
      value: cat.key === 'invoices'
        ? totalInvoices
        : filteredExpenses.filter(e => e.category === cat.key).reduce((sum, e) => sum + e.amount, 0)
    }))
    .filter(item => item.value > 0);

  const getCurrencySymbol = (currency) => currency === 'USD' ? '$' : 'د.ع';

  const totalCombinedExpenses = totalExpenses + totalInvoices;

  return (
    <div className="p-6 space-y-6" dir="rtl" data-testid="finances-page">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-4xl font-bold text-foreground mb-2" style={{ fontFamily: 'IBM Plex Sans Arabic' }}>
            المالية
          </h1>
          <p className="text-muted-foreground">إدارة المصروفات والفواتير</p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={() => setShowExpenseModal(true)}
            className="flex items-center gap-2 bg-amber-500 text-slate-900 px-6 py-3 rounded-md font-semibold hover:bg-amber-600 transition-colors"
            data-testid="add-expense-btn"
          >
            <Plus size={20} />
            <span>مصروف جديد</span>
          </button>
          <button
            onClick={() => setShowInvoiceModal(true)}
            className="flex items-center gap-2 bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 px-6 py-3 rounded-md font-semibold hover:opacity-90 transition-colors"
            data-testid="add-invoice-btn"
          >
            <Plus size={20} />
            <span>فاتورة جديدة</span>
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <StatCard
          icon={TrendingDown}
          title="إجمالي المصروفات"
          value={`${totalExpenses.toLocaleString('ar-SA')} د.ع`}
          color="bg-red-500"
        />
        <StatCard
          icon={TrendingUp}
          title="إجمالي الفواتير"
          value={`${totalInvoices.toLocaleString('ar-SA')} د.ع`}
          color="bg-blue-500"
        />
        <StatCard
          icon={DollarSign}
          title="فواتير مدفوعة"
          value={`${paidInvoices.toLocaleString('ar-SA')} د.ع`}
          color="bg-green-500"
        />
        <StatCard
          icon={Users}
          title="رواتب العمال الفعالين"
          value={`${(workerWages.total_wages || 0).toLocaleString('ar-SA')} د.ع`}
          color="bg-amber-500"
        />
      </div>

      {/* Filter */}
      <div className="bg-card rounded-lg border border-border shadow-sm p-4">
        <div className="flex items-center gap-3">
          <Filter size={20} className="text-muted-foreground" />
          <select
            value={projectFilter}
            onChange={(e) => setProjectFilter(e.target.value)}
            className="flex-1 px-4 py-2 border border-border bg-background text-foreground rounded-md text-right focus:ring-2 focus:ring-amber-500 focus:border-transparent"
            data-testid="project-filter"
          >
            <option value="all">جميع المشاريع</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-card rounded-lg border border-border shadow-sm">
        <div className="border-b border-border flex overflow-x-auto">
          {[
            { id: 'overview', label: 'نظرة عامة', icon: PieChart },
            { id: 'expenses', label: 'المصروفات', icon: TrendingDown },
            { id: 'invoices', label: 'الفواتير', icon: Receipt },
            { id: 'wages', label: 'رواتب العمال', icon: Users }
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-6 py-4 font-medium transition-colors ${activeTab === tab.id
                ? 'text-amber-500 border-b-2 border-amber-500'
                : 'text-muted-foreground hover:text-foreground'
                }`}
              data-testid={`tab-${tab.id}`}
            >
              <tab.icon size={20} />
              <span>{tab.label}</span>
            </button>
          ))}
        </div>

        <div className="p-6">
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div>
                  <h3 className="text-lg font-semibold text-[#0F172A] mb-4 text-right">توزيع المصروفات حسب الفئة</h3>
                  {categoryData.length === 0 ? (
                    <p className="text-center text-slate-500 py-8">لا توجد بيانات</p>
                  ) : (
                    <ResponsiveContainer width="100%" height={320}>
                      <RechartsPie>
                        <Pie
                          data={categoryData}
                          cx="50%"
                          cy="50%"
                          innerRadius={85}
                          outerRadius={110}
                          paddingAngle={4}
                          dataKey="value"
                          stroke="none"
                          cornerRadius={6}
                        >
                          {categoryData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip
                          contentStyle={{
                            borderRadius: '12px',
                            border: '1px solid #E2E8F0',
                            boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1)',
                            fontFamily: 'inherit',
                            backgroundColor: 'white',
                            textAlign: 'right',
                            direction: 'rtl'
                          }}
                          itemStyle={{ color: '#0F172A', fontWeight: '600' }}
                          formatter={(value) => [`${value.toLocaleString('ar-SA')} د.ع`, 'المبلغ']}
                        />
                        <Legend
                          verticalAlign="bottom"
                          height={36}
                          iconType="circle"
                          wrapperStyle={{ paddingTop: '20px' }}
                          formatter={(value, entry, index) => <span className="text-sm text-slate-700 font-medium mr-2">{value}</span>}
                        />
                      </RechartsPie>
                    </ResponsiveContainer>
                  )}
                </div>

                <div>
                  <h3 className="text-lg font-semibold text-[#0F172A] mb-4 text-right">حالة الفواتير</h3>
                  <div className="space-y-4">
                    <div className="flex items-center justify-between p-4 bg-green-50 rounded-md">
                      <span className="font-number text-green-700 font-semibold">{filteredInvoices.filter(i => i.status === 'paid').length}</span>
                      <span className="text-green-800">مدفوعة</span>
                    </div>
                    <div className="flex items-center justify-between p-4 bg-yellow-50 rounded-md">
                      <span className="font-number text-yellow-700 font-semibold">{filteredInvoices.filter(i => i.status === 'pending').length}</span>
                      <span className="text-yellow-800">معلقة</span>
                    </div>
                    <div className="flex items-center justify-between p-4 bg-red-50 rounded-md">
                      <span className="font-number text-red-700 font-semibold">{filteredInvoices.filter(i => i.status === 'overdue').length}</span>
                      <span className="text-red-800">متأخرة</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Tax Category Breakdown */}
              <div>
                <h3 className="text-lg font-semibold text-[#0F172A] mb-1 text-right">تصنيف النفقات للتقارير الضريبية</h3>
                <p className="text-xs text-slate-500 text-right mb-4">تقسيم مفصل لجميع فئات النفقات</p>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  {allCategories.map(cat => {
                    const amount = cat.key === 'invoices'
                      ? totalInvoices
                      : filteredExpenses
                        .filter(e => e.category === cat.key)
                        .reduce((sum, e) => sum + e.amount, 0);
                    const percentage = totalCombinedExpenses > 0 ? ((amount / totalCombinedExpenses) * 100).toFixed(1) : 0;
                    return (
                      <div key={cat.key} className={`${cat.bg} border ${cat.border} rounded-lg p-4 text-right`}>
                        <div className="flex items-center justify-between mb-2">
                          <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${cat.bg} ${cat.text} border ${cat.border}`}>
                            {percentage}%
                          </span>
                          <span className={`font-bold text-sm ${cat.text}`}>{cat.label}</span>
                        </div>
                        <p className={`text-xl font-bold font-number ${cat.text}`}>
                          {amount.toLocaleString('ar-SA')}
                        </p>
                        <p className={`text-xs ${cat.text} opacity-70`}>د.ع</p>
                        <div className="mt-2 h-1.5 bg-white/60 rounded-full overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all duration-500"
                            style={{ width: `${percentage}%`, backgroundColor: cat.color }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'expenses' && (
            <div className="space-y-3">
              {filteredExpenses.length === 0 ? (
                <p className="text-center text-muted-foreground py-8">لا توجد مصروفات</p>
              ) : (
                filteredExpenses.map((expense) => {
                  const project = projects.find(p => p.id === expense.project_id);
                  return (
                    <div key={expense.id} className="flex items-center justify-between p-4 bg-muted border border-border rounded-md hover:bg-muted/80 transition-colors" data-testid={`expense-${expense.id}`}>
                      <div className="flex items-center gap-3">
                        <div className="flex gap-2">
                          <button
                            onClick={() => deleteExpense(expense.id)}
                            className="p-2 text-red-600 hover:bg-red-500/10 rounded-md transition-colors"
                            data-testid={`delete-expense-${expense.id}`}
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                        <div className="text-left">
                          <p className="font-number text-lg font-semibold text-red-500">{expense.amount.toLocaleString('ar-SA')} {getCurrencySymbol(project?.currency || 'IQD')}</p>
                          <p className="text-xs text-muted-foreground font-number">{formatDate(expense.date)}</p>
                        </div>
                      </div>
                      <div className="text-right flex-1">
                        <h3 className="font-semibold text-foreground">{expense.description}</h3>
                        <p className="text-sm text-muted-foreground">{project?.name || 'غير محدد'}</p>
                        <span className={`inline-block mt-1 px-2 py-1 rounded-full text-xs font-semibold ${expense.category === 'materials' ? 'bg-yellow-500/20 text-yellow-600' :
                          expense.category === 'labor' ? 'bg-blue-500/20 text-blue-600' :
                            expense.category === 'equipment' ? 'bg-green-500/20 text-green-600' :
                              'bg-gray-500/20 text-gray-400'
                          }`}>
                          {expense.category === 'materials' ? 'مواد' :
                            expense.category === 'labor' ? 'عمالة' :
                              expense.category === 'equipment' ? 'معدات' : 'أخرى'}
                        </span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {activeTab === 'invoices' && (
            <div className="space-y-3">
              {filteredInvoices.length === 0 ? (
                <p className="text-center text-muted-foreground py-8">لا توجد فواتير</p>
              ) : (
                filteredInvoices.map((invoice) => {
                  const project = projects.find(p => p.id === invoice.project_id);
                  return (
                    <div key={invoice.id} className="flex items-center justify-between p-4 bg-muted border border-border rounded-md hover:bg-muted/80 transition-colors" data-testid={`invoice-${invoice.id}`}>
                      <div className="flex items-center gap-3">
                        <div className="flex gap-2">
                          <select
                            value={invoice.status}
                            onChange={(e) => updateInvoiceStatus(invoice.id, e.target.value)}
                            className="px-2 py-1 border border-border bg-background text-foreground rounded-md text-xs focus:ring-2 focus:ring-amber-500 focus:border-transparent"
                            data-testid={`invoice-status-${invoice.id}`}
                          >
                            <option value="pending">معلقة</option>
                            <option value="paid">مدفوعة</option>
                            <option value="overdue">متأخرة</option>
                          </select>
                          {invoice.image_base64 && (
                            <button
                              onClick={() => setViewingImage(invoice.image_base64)}
                              className="p-2 text-blue-500 hover:bg-blue-500/10 rounded-md transition-colors"
                              title="عرض صورة الفاتورة"
                            >
                              <Eye size={16} />
                            </button>
                          )}
                          <button
                            onClick={() => deleteInvoice(invoice.id)}
                            className="p-2 text-red-500 hover:bg-red-500/10 rounded-md transition-colors"
                            data-testid={`delete-invoice-${invoice.id}`}
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                        <div className="text-left">
                          <p className="font-number text-lg font-semibold text-green-500">{invoice.amount.toLocaleString('ar-SA')} {getCurrencySymbol(project?.currency || 'IQD')}</p>
                          <p className="text-xs text-muted-foreground font-number">{formatDate(invoice.date)}</p>
                        </div>
                      </div>
                      <div className="text-right flex-1">
                        <div className="flex items-center justify-end gap-2">
                          <h3 className="font-semibold text-foreground">فاتورة #{invoice.invoice_number}</h3>
                          {invoice.image_base64 && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-blue-500/20 text-blue-500 rounded-full text-xs">
                              <Image size={10} /> صورة
                            </span>
                          )}
                        </div>
                        <p className="text-sm text-foreground">{invoice.description}</p>
                        <p className="text-xs text-muted-foreground mt-1">{project?.name || 'غير محدد'}</p>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {activeTab === 'wages' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 text-right">
                  <p className="text-sm text-amber-700 font-medium">إجمالي الرواتب المحتسبة</p>
                  <p className="text-2xl font-bold text-amber-800 font-number">{
                    (projectFilter === 'all'
                      ? workerWages.total_wages
                      : (workerWages.wages || []).filter(w => w.project_id === projectFilter).reduce((s, w) => s + w.total_wage, 0)
                    ).toLocaleString('ar-SA')
                  } د.ع</p>
                </div>
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 text-right">
                  <p className="text-sm text-blue-700 font-medium">عدد العمال الفعالين</p>
                  <p className="text-2xl font-bold text-blue-800 font-number">{
                    (projectFilter === 'all'
                      ? workerWages.wages
                      : (workerWages.wages || []).filter(w => w.project_id === projectFilter)
                    )?.length || 0
                  }</p>
                </div>
                <div className="bg-green-50 border border-green-200 rounded-lg p-4 text-right">
                  <p className="text-sm text-green-700 font-medium">متوسط الأجر اليومي</p>
                  <p className="text-2xl font-bold text-green-800 font-number">{
                    (() => {
                      const filtered = projectFilter === 'all'
                        ? workerWages.wages
                        : (workerWages.wages || []).filter(w => w.project_id === projectFilter);
                      const count = filtered?.length || 0;
                      const total = filtered?.reduce((s, w) => s + w.daily_rate, 0) || 0;
                      return count > 0 ? Math.round(total / count).toLocaleString('ar-SA') : '0';
                    })()
                  } د.ع</p>
                </div>
              </div>

              {(workerWages.wages || []).length === 0 ? (
                <div className="text-center py-12">
                  <Users size={48} className="mx-auto text-slate-300 mb-3" />
                  <p className="text-slate-500">لا يوجد عمال مفعّل احتساب أجرهم</p>
                  <p className="text-sm text-slate-400 mt-1">يمكنك تفعيل احتساب الأجر لكل عامل من قسم الموظفين</p>
                </div>
              ) : (
                <div className="overflow-x-auto rounded-lg border border-slate-200">
                  <table className="w-full">
                    <thead className="bg-slate-50 border-b">
                      <tr>
                        <th className="px-4 py-3 text-right text-sm font-semibold text-slate-700">اسم العامل</th>
                        <th className="px-4 py-3 text-right text-sm font-semibold text-slate-700">المهنة</th>
                        <th className="px-4 py-3 text-right text-sm font-semibold text-slate-700">المشروع</th>
                        <th className="px-4 py-3 text-right text-sm font-semibold text-slate-700">تاريخ الانضمام</th>
                        <th className="px-4 py-3 text-right text-sm font-semibold text-slate-700">الأجر اليومي</th>
                        <th className="px-4 py-3 text-center text-sm font-semibold text-slate-700">عدد الأيام</th>
                        <th className="px-4 py-3 text-right text-sm font-semibold text-slate-700">إجمالي الراتب</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(projectFilter === 'all'
                        ? workerWages.wages
                        : (workerWages.wages || []).filter(w => w.project_id === projectFilter)
                      ).map((wage, idx) => (
                        <tr key={wage.worker_id} className={'border-b ' + (idx % 2 === 0 ? 'bg-white' : 'bg-slate-50') + ' hover:bg-amber-50 transition-colors'}>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2">
                              <div className="w-8 h-8 bg-amber-100 text-amber-700 rounded-full flex items-center justify-center font-semibold text-sm">
                                {wage.worker_name ? wage.worker_name.charAt(0) : '?'}
                              </div>
                              <span className="font-medium text-slate-900">{wage.worker_name}</span>
                            </div>
                          </td>
                          <td className="px-4 py-3 text-slate-600 text-sm">{wage.role}</td>
                          <td className="px-4 py-3">
                            <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded-full text-xs font-medium">{wage.project_name}</span>
                          </td>
                          <td className="px-4 py-3 text-slate-600 text-sm font-number">{formatDate(wage.joined_date)}</td>
                          <td className="px-4 py-3 text-amber-700 font-semibold font-number">{(wage.daily_rate || 0).toLocaleString('ar-SA')} د.ع</td>
                          <td className="px-4 py-3 text-center">
                            <span className="px-2 py-1 bg-slate-100 text-slate-700 rounded-full text-sm font-number font-semibold">{wage.days_worked}</span>
                          </td>
                          <td className="px-4 py-3">
                            <span className="text-lg font-bold text-green-700 font-number">{(wage.total_wage || 0).toLocaleString('ar-SA')} د.ع</span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot className="bg-amber-50 border-t-2 border-amber-200">
                      <tr>
                        <td colSpan="6" className="px-4 py-3 text-right font-bold text-slate-800">إجمالي رواتب العمال الفعالين</td>
                        <td className="px-4 py-3">
                          <span className="text-xl font-bold text-amber-700 font-number">{
                            (projectFilter === 'all'
                              ? workerWages.total_wages
                              : (workerWages.wages || []).filter(w => w.project_id === projectFilter).reduce((s, w) => s + w.total_wage, 0)
                            ).toLocaleString('ar-SA')
                          } د.ع</span>
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Modals */}
      {showExpenseModal && (
        <ExpenseModal
          onClose={() => {
            setShowExpenseModal(false);
            setEditingExpense(null);
          }}
          onSuccess={() => {
            setShowExpenseModal(false);
            setEditingExpense(null);
            fetchData();
          }}
          projects={projects}
        />
      )}

      {showInvoiceModal && (
        <InvoiceModal
          onClose={() => setShowInvoiceModal(false)}
          onSuccess={() => {
            setShowInvoiceModal(false);
            fetchData();
          }}
          projects={projects}
        />
      )}

      {/* Image Viewer Modal */}
      {viewingImage && (
        <div
          className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4"
          onClick={() => setViewingImage(null)}
        >
          <div className="relative max-w-3xl max-h-[90vh] w-full" onClick={(e) => e.stopPropagation()}>
            <button
              onClick={() => setViewingImage(null)}
              className="absolute -top-10 left-0 text-white hover:text-gray-300 transition-colors"
            >
              <X size={28} />
            </button>
            <img
              src={viewingImage}
              alt="صورة الفاتورة"
              className="w-full h-auto max-h-[85vh] object-contain rounded-lg shadow-2xl"
            />
          </div>
        </div>
      )}
    </div>
  );
};

const StatCard = ({ icon: Icon, title, value, color }) => {
  return (
    <div className="bg-card rounded-lg border border-border shadow-sm p-6 flex flex-col items-center justify-center">
      <div className="flex items-center justify-between w-full mb-2">
        <div className={`${color} p-3 rounded-lg flex items-center justify-center`}>
          <Icon className="text-white" size={24} />
        </div>
        <span className="text-sm text-muted-foreground">{title}</span>
      </div>
      <p className="text-xl font-bold text-foreground font-number text-right w-full">{value}</p>
    </div>
  );
};

const ExpenseModal = ({ onClose, onSuccess, projects }) => {
  const { API_URL, getAuthHeader } = useAuth();
  const [formData, setFormData] = useState({
    project_id: '',
    category: 'materials',
    amount: '',
    description: '',
    date: new Date().toISOString().split('T')[0]
  });
  const [loading, setLoading] = useState(false);

  const selectedProject = projects.find(p => p.id === formData.project_id);
  const currency = selectedProject?.currency || 'IQD';
  const currencyLabel = currency === 'USD' ? 'دولار ($)' : 'دينار عراقي (د.ع)';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      await axios.post(
        `${API_URL}/expenses`,
        { ...formData, amount: parseFloat(formData.amount) },
        { headers: getAuthHeader() }
      );
      toast.success('تم إضافة المصروف بنجاح');
      onSuccess();
    } catch (error) {
      toast.error('فشل في إضافة المصروف');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" onClick={onClose}>
      <div className="bg-white rounded-lg shadow-lg max-w-2xl w-full" onClick={(e) => e.stopPropagation()} data-testid="expense-modal">
        <div className="p-6 border-b border-slate-200">
          <h2 className="text-2xl font-bold text-[#0F172A] text-right" style={{ fontFamily: 'IBM Plex Sans Arabic' }}>
            مصروف جديد
          </h2>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4" dir="rtl">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2 text-right">المشروع *</label>
            <select
              value={formData.project_id}
              onChange={(e) => setFormData({ ...formData, project_id: e.target.value })}
              className="w-full px-4 py-2 border border-slate-300 rounded-md text-right focus:ring-2 focus:ring-[#0F172A] focus:border-transparent"
              required
              data-testid="expense-project-select"
            >
              <option value="">اختر المشروع</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>{p.name} ({p.currency === 'USD' ? '$' : 'د.ع'})</option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2 text-right">الفئة *</label>
              <select
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                className="w-full px-4 py-2 border border-slate-300 rounded-md text-right focus:ring-2 focus:ring-[#0F172A] focus:border-transparent"
                data-testid="expense-category-select"
              >
                <optgroup label="تصنيفات ضريبية">
                  <option value="salary">رواتب</option>
                  <option value="licenses">تراخيص</option>
                  <option value="hardware">أجهزة</option>
                  <option value="consulting">استشارات</option>
                </optgroup>
                <optgroup label="تصنيفات عامة">
                  <option value="materials">مواد</option>
                  <option value="labor">عمالة</option>
                  <option value="equipment">معدات</option>
                  <option value="other">أخرى</option>
                </optgroup>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2 text-right">التاريخ *</label>
              <input
                type="date"
                value={formData.date}
                onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                className="w-full px-4 py-2 border border-slate-300 rounded-md text-right focus:ring-2 focus:ring-[#0F172A] focus:border-transparent"
                required
                data-testid="expense-date-input"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2 text-right">
              المبلغ * {selectedProject && <span className="text-[#F59E0B]">({currencyLabel})</span>}
            </label>
            <div className="relative">
              <input
                type="number"
                value={formData.amount}
                onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                className="w-full px-4 py-2 border border-slate-300 rounded-md text-right focus:ring-2 focus:ring-[#0F172A] focus:border-transparent pl-16"
                required
                min="0"
                step="0.01"
                data-testid="expense-amount-input"
              />
              <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-500 font-semibold">
                {currency === 'USD' ? '$' : 'د.ع'}
              </span>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2 text-right">الوصف *</label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className="w-full px-4 py-2 border border-slate-300 rounded-md text-right focus:ring-2 focus:ring-[#0F172A] focus:border-transparent"
              rows="3"
              required
              data-testid="expense-description-input"
            />
          </div>

          <div className="flex gap-3 pt-4">
            <button
              type="submit"
              disabled={loading}
              className="flex-1 bg-[#F59E0B] text-[#0F172A] py-3 rounded-md font-semibold hover:bg-[#F59E0B]/90 transition-colors disabled:opacity-50"
              data-testid="submit-expense-btn"
            >
              {loading ? 'جاري الإضافة...' : 'إضافة المصروف'}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="flex-1 bg-slate-100 text-slate-700 py-3 rounded-md font-semibold hover:bg-slate-200 transition-colors"
              data-testid="cancel-expense-btn"
            >
              إلغاء
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

const InvoiceModal = ({ onClose, onSuccess, projects }) => {
  const { API_URL, getAuthHeader } = useAuth();
  const [formData, setFormData] = useState({
    project_id: '',
    invoice_number: '',
    amount: '',
    description: '',
    date: new Date().toISOString().split('T')[0],
    status: 'pending'
  });
  const [loading, setLoading] = useState(false);
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const fileInputRef = useRef(null);

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      toast.error('حجم الصورة يجب أن يكون أقل من 5 ميجابايت');
      return;
    }
    const reader = new FileReader();
    reader.onloadend = () => {
      setImageFile(file);
      setImagePreview(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const removeImage = () => {
    setImageFile(null);
    setImagePreview(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const selectedProject = projects.find(p => p.id === formData.project_id);
  const currency = selectedProject?.currency || 'IQD';
  const currencyLabel = currency === 'USD' ? 'دولار ($)' : 'دينار عراقي (د.ع)';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      await axios.post(
        `${API_URL}/invoices`,
        { ...formData, amount: parseFloat(formData.amount), image_base64: imagePreview || null },
        { headers: getAuthHeader() }
      );
      toast.success('تم إضافة الفاتورة بنجاح');
      onSuccess();
    } catch (error) {
      toast.error('فشل في إضافة الفاتورة');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" onClick={onClose}>
      <div className="bg-white rounded-lg shadow-lg max-w-2xl w-full" onClick={(e) => e.stopPropagation()} data-testid="invoice-modal">
        <div className="p-6 border-b border-slate-200">
          <h2 className="text-2xl font-bold text-[#0F172A] text-right" style={{ fontFamily: 'IBM Plex Sans Arabic' }}>
            فاتورة جديدة
          </h2>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4" dir="rtl">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2 text-right">المشروع *</label>
            <select
              value={formData.project_id}
              onChange={(e) => setFormData({ ...formData, project_id: e.target.value })}
              className="w-full px-4 py-2 border border-slate-300 rounded-md text-right focus:ring-2 focus:ring-[#0F172A] focus:border-transparent"
              required
              data-testid="invoice-project-select"
            >
              <option value="">اختر المشروع</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>{p.name} ({p.currency === 'USD' ? '$' : 'د.ع'})</option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2 text-right">رقم الفاتورة *</label>
              <input
                type="text"
                value={formData.invoice_number}
                onChange={(e) => setFormData({ ...formData, invoice_number: e.target.value })}
                className="w-full px-4 py-2 border border-slate-300 rounded-md text-right focus:ring-2 focus:ring-[#0F172A] focus:border-transparent"
                required
                data-testid="invoice-number-input"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2 text-right">التاريخ *</label>
              <input
                type="date"
                value={formData.date}
                onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                className="w-full px-4 py-2 border border-slate-300 rounded-md text-right focus:ring-2 focus:ring-[#0F172A] focus:border-transparent"
                required
                data-testid="invoice-date-input"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2 text-right">
                المبلغ * {selectedProject && <span className="text-[#F59E0B]">({currencyLabel})</span>}
              </label>
              <div className="relative">
                <input
                  type="number"
                  value={formData.amount}
                  onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                  className="w-full px-4 py-2 border border-slate-300 rounded-md text-right focus:ring-2 focus:ring-[#0F172A] focus:border-transparent pl-16"
                  required
                  min="0"
                  step="0.01"
                  data-testid="invoice-amount-input"
                />
                <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-500 font-semibold">
                  {currency === 'USD' ? '$' : 'د.ع'}
                </span>
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2 text-right">الحالة *</label>
              <select
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                className="w-full px-4 py-2 border border-slate-300 rounded-md text-right focus:ring-2 focus:ring-[#0F172A] focus:border-transparent"
                data-testid="invoice-status-select"
              >
                <option value="pending">معلقة</option>
                <option value="paid">مدفوعة</option>
                <option value="overdue">متأخرة</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2 text-right">الوصف *</label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className="w-full px-4 py-2 border border-slate-300 rounded-md text-right focus:ring-2 focus:ring-[#0F172A] focus:border-transparent"
              rows="3"
              required
              data-testid="invoice-description-input"
            />
          </div>

          {/* Image Upload */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2 text-right">صورة الفاتورة (اختياري)</label>
            {imagePreview ? (
              <div className="relative border-2 border-[#F59E0B] rounded-lg overflow-hidden">
                <img
                  src={imagePreview}
                  alt="معاينة الفاتورة"
                  className="w-full h-48 object-contain bg-gray-50"
                />
                <button
                  type="button"
                  onClick={removeImage}
                  className="absolute top-2 left-2 bg-red-500 text-white rounded-full p-1 hover:bg-red-600 transition-colors shadow"
                >
                  <X size={14} />
                </button>
              </div>
            ) : (
              <div
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed border-slate-300 hover:border-[#F59E0B] rounded-lg p-6 text-center cursor-pointer transition-colors group"
              >
                <Image size={32} className="mx-auto mb-2 text-slate-400 group-hover:text-[#F59E0B] transition-colors" />
                <p className="text-sm text-slate-500 group-hover:text-slate-700">اضغط لرفع صورة الفاتورة</p>
                <p className="text-xs text-slate-400 mt-1">PNG, JPG, JPEG — حتى 5 ميجابايت</p>
              </div>
            )}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleImageChange}
              className="hidden"
              data-testid="invoice-image-input"
            />
          </div>

          <div className="flex gap-3 pt-4">
            <button
              type="submit"
              disabled={loading}
              className="flex-1 bg-[#F59E0B] text-[#0F172A] py-3 rounded-md font-semibold hover:bg-[#F59E0B]/90 transition-colors disabled:opacity-50"
              data-testid="submit-invoice-btn"
            >
              {loading ? 'جاري الإضافة...' : 'إضافة الفاتورة'}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="flex-1 bg-slate-100 text-slate-700 py-3 rounded-md font-semibold hover:bg-slate-200 transition-colors"
              data-testid="cancel-invoice-btn"
            >
              إلغاء
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default Finances;
