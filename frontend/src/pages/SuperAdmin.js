import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import {
  Building2, Users, BarChart3, Plus, Calendar, RefreshCw, Shield, X, UserPlus,
  Search, RotateCcw, Lock, Mail, Trash2, LogIn, Copy, AlertTriangle,
  TrendingUp, Activity, DollarSign, FileText, Filter, ChevronDown,
  Clock, CheckCircle, XCircle, Pause, Eye, Settings, History
} from 'lucide-react';
import { toast } from 'sonner';
import { formatDate } from '../lib/utils';

const API_URL = process.env.REACT_APP_BACKEND_URL + '/api';

// ============ Helper Components ============

const StatCard = ({ icon: Icon, title, value, color, subtext }) => (
  <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 hover:shadow-md transition-shadow">
    <div className="flex items-center justify-between mb-3">
      <div className={`${color} p-3 rounded-xl`}>
        <Icon className="text-white" size={22} />
      </div>
      <span className="text-sm text-slate-500 text-left">{title}</span>
    </div>
    <p className="text-3xl font-bold text-[#0F172A] font-number text-right">{value?.toLocaleString() || 0}</p>
    {subtext && <p className="text-xs text-slate-400 mt-1 text-right">{subtext}</p>}
  </div>
);

const StatusBadge = ({ status }) => {
  const styles = {
    active: 'bg-green-100 text-green-800',
    suspended: 'bg-yellow-100 text-yellow-800',
    expired: 'bg-red-100 text-red-800',
    trial: 'bg-blue-100 text-blue-800'
  };
  const labels = {
    active: 'نشط',
    suspended: 'معلق',
    expired: 'منتهي',
    trial: 'تجريبي'
  };
  return (
    <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${styles[status] || 'bg-gray-100 text-gray-800'}`}>
      {labels[status] || status}
    </span>
  );
};

const PlanBadge = ({ plan }) => {
  const styles = {
    basic: 'bg-slate-100 text-slate-700',
    pro: 'bg-purple-100 text-purple-700',
    enterprise: 'bg-amber-100 text-amber-700',
    trial: 'bg-blue-100 text-blue-700',
    monthly: 'bg-green-100 text-green-700',
    yearly: 'bg-indigo-100 text-indigo-700'
  };
  const labels = {
    basic: 'أساسي',
    pro: 'احترافي',
    enterprise: 'مؤسسي',
    trial: 'تجريبي',
    monthly: 'شهري',
    yearly: 'سنوي'
  };
  return (
    <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${styles[plan] || 'bg-gray-100 text-gray-700'}`}>
      {labels[plan] || plan}
    </span>
  );
};

// ============ Main Component ============

const SuperAdmin = () => {
  const [superKey, setSuperKey] = useState(localStorage.getItem('super_admin_key') || '');
  const [authenticated, setAuthenticated] = useState(false);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('dashboard');

  // Reset flow states
  const [loginView, setLoginView] = useState('login'); // 'login' | 'forgot' | 'reset'
  const [verificationCode, setVerificationCode] = useState('');
  const [newKey, setNewKey] = useState('');
  const [confirmNewKey, setConfirmNewKey] = useState('');
  const [devCode, setDevCode] = useState(''); // shown when email not configured

  // Data states
  const [dashboardData, setDashboardData] = useState(null);
  const [companies, setCompanies] = useState([]);
  const [companiesTotal, setCompaniesTotal] = useState(0);
  const [subscriptions, setSubscriptions] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [auditLogsTotal, setAuditLogsTotal] = useState(0);
  const [subscriptionPlans, setSubscriptionPlans] = useState([]);
  const [subscriptionHistory, setSubscriptionHistory] = useState([]);

  // Filter states
  const [companyFilter, setCompanyFilter] = useState('all');
  const [companySearch, setCompanySearch] = useState('');
  const [auditFilter, setAuditFilter] = useState({ company: '', action: '', startDate: '', endDate: '' });
  const [auditActionTypes, setAuditActionTypes] = useState([]);

  // Modal states
  const [showAddCompanyModal, setShowAddCompanyModal] = useState(false);
  const [showSubscriptionModal, setShowSubscriptionModal] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(null);
  const [showSupportAccess, setShowSupportAccess] = useState(null);
  const [selectedCompany, setSelectedCompany] = useState(null);

  // Form states
  const [newCompany, setNewCompany] = useState({
    company_name: '', admin_email: '', admin_password: '', admin_full_name: '',
    subscription_type: 'trial', duration_days: null
  });
  const [subscriptionUpdate, setSubscriptionUpdate] = useState({
    plan_name: 'monthly', duration_days: null, expiration_date: ''
  });
  const [submitting, setSubmitting] = useState(false);

  // ============ Authentication ============

  const authenticate = async () => {
    if (!superKey) {
      toast.error('يرجى إدخال مفتاح Super Admin');
      return;
    }
    setLoading(true);
    try {
      const response = await axios.get(`${API_URL}/admin/dashboard/summary?super_key=${superKey}`);
      setDashboardData(response.data);
      setAuthenticated(true);
      localStorage.setItem('super_admin_key', superKey);
      toast.success('تم التحقق بنجاح');
    } catch (error) {
      toast.error('مفتاح غير صحيح');
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    setAuthenticated(false);
    localStorage.removeItem('super_admin_key');
    setSuperKey('');
  };

  // ============ Forgot / Reset Key ============

  const handleForgotKey = async () => {
    setLoading(true);
    setDevCode('');
    try {
      const response = await axios.post(`${API_URL}/super-admin/forgot-key`);
      const data = response.data;
      if (data.verification_code) {
        // Email not configured - show code directly for dev use
        setDevCode(data.verification_code);
        toast.success('تم إنشاء رمز الاستعادة (البريد غير مفعل)');
      } else {
        toast.success(data.message || 'تم إرسال رمز الاستعادة إلى بريدك الإلكتروني');
      }
      setLoginView('reset');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'فشل في إرسال رمز الاستعادة');
    } finally {
      setLoading(false);
    }
  };

  const handleResetKey = async () => {
    if (!verificationCode) {
      toast.error('يرجى إدخال رمز التحقق');
      return;
    }
    if (!newKey || newKey.length < 8) {
      toast.error('المفتاح الجديد يجب أن يكون 8 أحرف على الأقل');
      return;
    }
    if (newKey !== confirmNewKey) {
      toast.error('كلمة المرور الجديدة غير متطابقة');
      return;
    }
    setLoading(true);
    try {
      await axios.post(`${API_URL}/super-admin/reset-key`, {
        verification_code: verificationCode,
        new_key: newKey
      });
      toast.success('تم تغيير المفتاح بنجاح! يمكنك الآن تسجيل الدخول.');
      setSuperKey(newKey);
      setVerificationCode('');
      setNewKey('');
      setConfirmNewKey('');
      setDevCode('');
      setLoginView('login');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'فشل في إعادة تعيين المفتاح');
    } finally {
      setLoading(false);
    }
  };

  // ============ Data Fetching ============

  const fetchDashboard = useCallback(async () => {
    try {
      const response = await axios.get(`${API_URL}/admin/dashboard/summary?super_key=${superKey}`);
      setDashboardData(response.data);
    } catch (error) {
      console.error('Error fetching dashboard:', error);
    }
  }, [superKey]);

  const fetchCompanies = useCallback(async () => {
    try {
      const params = new URLSearchParams({ super_key: superKey, limit: '100' });
      if (companyFilter !== 'all') params.append('status', companyFilter);
      if (companySearch) params.append('search', companySearch);

      const response = await axios.get(`${API_URL}/admin/companies?${params}`);
      setCompanies(response.data.companies);
      setCompaniesTotal(response.data.total);
    } catch (error) {
      console.error('Error fetching companies:', error);
    }
  }, [superKey, companyFilter, companySearch]);

  const fetchSubscriptions = useCallback(async () => {
    try {
      const [subsRes, plansRes, historyRes] = await Promise.all([
        axios.get(`${API_URL}/admin/subscriptions?super_key=${superKey}&limit=100`),
        axios.get(`${API_URL}/admin/subscriptions/plans?super_key=${superKey}`),
        axios.get(`${API_URL}/admin/subscriptions/history?super_key=${superKey}&limit=50`)
      ]);
      setSubscriptions(subsRes.data.subscriptions);
      setSubscriptionPlans(plansRes.data.plans || []);
      setSubscriptionHistory(historyRes.data.history || []);
    } catch (error) {
      console.error('Error fetching subscriptions:', error);
    }
  }, [superKey]);

  const fetchAuditLogs = useCallback(async () => {
    try {
      const params = new URLSearchParams({ super_key: superKey, limit: '100' });
      if (auditFilter.company) params.append('company_id', auditFilter.company);
      if (auditFilter.action) params.append('action_type', auditFilter.action);
      if (auditFilter.startDate) params.append('start_date', auditFilter.startDate);
      if (auditFilter.endDate) params.append('end_date', auditFilter.endDate);

      const [logsRes, typesRes] = await Promise.all([
        axios.get(`${API_URL}/admin/audit-logs?${params}`),
        axios.get(`${API_URL}/admin/audit-logs/action-types?super_key=${superKey}`)
      ]);
      setAuditLogs(logsRes.data.logs);
      setAuditLogsTotal(logsRes.data.total);
      setAuditActionTypes(typesRes.data.action_types || []);
    } catch (error) {
      console.error('Error fetching audit logs:', error);
    }
  }, [superKey, auditFilter]);

  useEffect(() => {
    if (authenticated) {
      fetchDashboard();
      if (activeTab === 'companies') fetchCompanies();
      if (activeTab === 'subscriptions') fetchSubscriptions();
      if (activeTab === 'audit') fetchAuditLogs();
    }
  }, [authenticated, activeTab, fetchDashboard, fetchCompanies, fetchSubscriptions, fetchAuditLogs]);

  useEffect(() => {
    if (authenticated && activeTab === 'companies') {
      const timer = setTimeout(() => fetchCompanies(), 300);
      return () => clearTimeout(timer);
    }
  }, [companySearch, companyFilter]);

  // ============ Actions ============

  const updateCompanyStatus = async (companyId, newStatus) => {
    try {
      await axios.put(`${API_URL}/admin/company/${companyId}/status?super_key=${superKey}`, { status: newStatus });
      toast.success(`تم تحديث حالة الشركة إلى "${newStatus === 'active' ? 'نشط' : 'معلق'}"`);
      fetchCompanies();
      fetchDashboard();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'فشل في تحديث الحالة');
    }
  };

  const deleteCompany = async (company) => {
    try {
      await axios.delete(`${API_URL}/admin/company/${company.id}?super_key=${superKey}&confirm=true`);
      toast.success(`تم حذف الشركة "${company.company_name}" بنجاح`);
      setShowDeleteConfirm(null);
      fetchCompanies();
      fetchDashboard();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'فشل في حذف الشركة');
    }
  };

  const handleSupportAccess = async (company) => {
    setSubmitting(true);
    try {
      const response = await axios.post(`${API_URL}/super-admin/support-access?super_key=${encodeURIComponent(superKey)}`, {
        super_key: superKey,
        company_id: company.id
      });
      localStorage.setItem('token', response.data.access_token);
      localStorage.setItem('user', JSON.stringify(response.data.user));
      toast.success(`تم الدخول كدعم للشركة: ${response.data.company_name}`);
      window.location.href = '/dashboard';
    } catch (error) {
      toast.error(error.response?.data?.detail || 'فشل في الدخول');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddCompany = async (e) => {
    e.preventDefault();
    if (!newCompany.company_name || !newCompany.admin_email || !newCompany.admin_password || !newCompany.admin_full_name) {
      toast.error('يرجى ملء جميع الحقول المطلوبة');
      return;
    }
    setSubmitting(true);
    try {
      await axios.post(`${API_URL}/super-admin/companies?super_key=${superKey}`, newCompany);
      toast.success(`تم إنشاء الشركة: ${newCompany.company_name}`);
      setShowAddCompanyModal(false);
      setNewCompany({ company_name: '', admin_email: '', admin_password: '', admin_full_name: '', subscription_type: 'trial', duration_days: null });
      fetchCompanies();
      fetchDashboard();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'فشل في إنشاء الشركة');
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateSubscription = async (e) => {
    e.preventDefault();
    if (!selectedCompany) return;
    setSubmitting(true);
    try {
      await axios.put(`${API_URL}/admin/company/${selectedCompany.id}/subscription?super_key=${superKey}`, subscriptionUpdate);
      toast.success(`تم تحديث اشتراك "${selectedCompany.company_name}"`);
      setShowSubscriptionModal(false);
      setSelectedCompany(null);
      fetchSubscriptions();
      fetchCompanies();
      fetchDashboard();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'فشل في تحديث الاشتراك');
    } finally {
      setSubmitting(false);
    }
  };

  // ============ Login Screen ============

  if (!authenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900" dir="rtl">
        <div className="bg-white rounded-2xl shadow-2xl p-8 max-w-md w-full mx-4">
          <div className="text-center mb-8">
            <div className={`w-20 h-20 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg ${loginView === 'forgot' || loginView === 'reset'
              ? 'bg-gradient-to-br from-red-400 to-red-600'
              : 'bg-gradient-to-br from-amber-400 to-amber-600'
              }`}>
              {loginView === 'forgot' || loginView === 'reset' ? (
                <Mail className="text-white" size={40} />
              ) : (
                <Shield className="text-white" size={40} />
              )}
            </div>
            <h1 className="text-3xl font-bold text-[#0F172A] mb-2">
              {loginView === 'login' && 'Super Admin'}
              {loginView === 'forgot' && 'استعادة المفتاح'}
              {loginView === 'reset' && 'إعادة تعيين المفتاح'}
            </h1>
            <p className="text-slate-500">
              {loginView === 'login' && 'مركز التحكم الرئيسي للمنصة'}
              {loginView === 'forgot' && 'سيتم إرسال رمز التحقق إلى البريد الإلكتروني المدرج في النظام'}
              {loginView === 'reset' && 'أدخل رمز التحقق والمفتاح الجديد'}
            </p>
          </div>

          {/* ===== Login View ===== */}
          {loginView === 'login' && (
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">مفتاح Super Admin</label>
                <input
                  type="password"
                  value={superKey}
                  onChange={(e) => setSuperKey(e.target.value)}
                  className="w-full px-4 py-3 border border-slate-300 rounded-xl text-right focus:ring-2 focus:ring-amber-500 focus:border-transparent transition-all"
                  placeholder="أدخل المفتاح"
                  onKeyPress={(e) => e.key === 'Enter' && authenticate()}
                  data-testid="super-admin-key-input"
                />
              </div>
              <button
                onClick={authenticate}
                disabled={loading}
                className="w-full bg-gradient-to-r from-amber-500 to-amber-600 text-white py-3 rounded-xl font-semibold hover:from-amber-600 hover:to-amber-700 transition-all disabled:opacity-50 shadow-lg"
                data-testid="super-admin-login-btn"
              >
                {loading ? 'جاري التحقق...' : 'دخول'}
              </button>
              <div className="text-center">
                <button
                  onClick={() => setLoginView('forgot')}
                  className="text-sm text-slate-500 hover:text-red-600 transition-colors underline-offset-2 hover:underline"
                  data-testid="forgot-key-link"
                >
                  نسيت المفتاح؟
                </button>
              </div>
            </div>
          )}

          {/* ===== Forgot View ===== */}
          {loginView === 'forgot' && (
            <div className="space-y-4">
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-sm text-amber-800 text-right">
                سيتم إرسال رمز التحقق المكون من 6 أرقام إلى البريد الإلكتروني المسجل في النظام. الرمز صالح لمدة 10 دقائق.
              </div>
              <button
                onClick={handleForgotKey}
                disabled={loading}
                className="w-full bg-gradient-to-r from-red-500 to-red-600 text-white py-3 rounded-xl font-semibold hover:from-red-600 hover:to-red-700 transition-all disabled:opacity-50 shadow-lg"
                data-testid="send-reset-code-btn"
              >
                {loading ? 'جاري الإرسال...' : 'إرسال رمز الاستعادة'}
              </button>
              <div className="text-center">
                <button
                  onClick={() => setLoginView('login')}
                  className="text-sm text-slate-500 hover:text-slate-700 transition-colors"
                >
                  ← العودة لتسجيل الدخول
                </button>
              </div>
            </div>
          )}

          {/* ===== Reset View ===== */}
          {loginView === 'reset' && (
            <div className="space-y-4">
              {devCode && (
                <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 text-center">
                  <p className="text-xs text-blue-600 mb-2">رمز التحقق (البريد غير مفعل - للاختبار فقط)</p>
                  <p className="text-2xl font-bold tracking-widest text-blue-800">{devCode}</p>
                </div>
              )}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">رمز التحقق (6 أرقام)</label>
                <input
                  type="text"
                  maxLength={6}
                  value={verificationCode}
                  onChange={(e) => setVerificationCode(e.target.value.replace(/\D/g, ''))}
                  className="w-full px-4 py-3 border border-slate-300 rounded-xl text-center tracking-widest text-xl focus:ring-2 focus:ring-red-500 focus:border-transparent transition-all"
                  placeholder="_ _ _ _ _ _"
                  data-testid="verification-code-input"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">المفتاح الجديد (8 أحرف على الأقل)</label>
                <input
                  type="password"
                  value={newKey}
                  onChange={(e) => setNewKey(e.target.value)}
                  className="w-full px-4 py-3 border border-slate-300 rounded-xl text-right focus:ring-2 focus:ring-red-500 focus:border-transparent transition-all"
                  placeholder="أدخل المفتاح الجديد"
                  data-testid="new-key-input"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">تأكيد المفتاح الجديد</label>
                <input
                  type="password"
                  value={confirmNewKey}
                  onChange={(e) => setConfirmNewKey(e.target.value)}
                  className={`w-full px-4 py-3 border rounded-xl text-right focus:outline-none transition-all ${confirmNewKey && newKey !== confirmNewKey
                    ? 'border-red-400 focus:ring-2 focus:ring-red-300'
                    : 'border-slate-300 focus:ring-2 focus:ring-red-500 focus:border-transparent'
                    }`}
                  placeholder="أعد إدخال المفتاح الجديد"
                  data-testid="confirm-new-key-input"
                />
                {confirmNewKey && newKey !== confirmNewKey && (
                  <p className="text-xs text-red-500 mt-1">المفتاحان غير متطابقان</p>
                )}
              </div>
              <button
                onClick={handleResetKey}
                disabled={loading}
                className="w-full bg-gradient-to-r from-red-500 to-red-600 text-white py-3 rounded-xl font-semibold hover:from-red-600 hover:to-red-700 transition-all disabled:opacity-50 shadow-lg"
                data-testid="reset-key-btn"
              >
                {loading ? 'جاري التحديث...' : 'إعادة تعيين المفتاح'}
              </button>
              <div className="text-center">
                <button
                  onClick={() => { setLoginView('login'); setDevCode(''); setVerificationCode(''); setNewKey(''); setConfirmNewKey(''); }}
                  className="text-sm text-slate-500 hover:text-slate-700 transition-colors"
                >
                  ← العودة لتسجيل الدخول
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // ============ Main Dashboard ============

  return (
    <div className="min-h-screen bg-slate-50" dir="rtl">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="bg-gradient-to-br from-amber-400 to-amber-600 p-2.5 rounded-xl">
                <Shield className="text-white" size={24} />
              </div>
              <div>
                <h1 className="text-xl font-bold text-[#0F172A]">لوحة Super Admin</h1>
                <p className="text-sm text-slate-500">مركز التحكم العام</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={() => setShowAddCompanyModal(true)}
                className="flex items-center gap-2 bg-green-500 text-white px-4 py-2 rounded-lg hover:bg-green-600 transition-colors text-sm"
                data-testid="add-company-btn"
              >
                <Plus size={18} />
                إضافة شركة
              </button>
              <button
                onClick={logout}
                className="flex items-center gap-2 bg-red-500 text-white px-4 py-2 rounded-lg hover:bg-red-600 transition-colors text-sm"
              >
                تسجيل الخروج
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Navigation Tabs */}
      <nav className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex gap-1">
            {[
              { id: 'dashboard', label: 'لوحة المعلومات', icon: BarChart3 },
              { id: 'companies', label: 'إدارة الشركات', icon: Building2 },
              { id: 'subscriptions', label: 'الاشتراكات', icon: Calendar },
              { id: 'audit', label: 'سجلات التدقيق', icon: FileText }
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-5 py-4 font-medium transition-colors border-b-2 ${activeTab === tab.id
                  ? 'text-amber-600 border-amber-500'
                  : 'text-slate-600 border-transparent hover:text-slate-900 hover:border-slate-300'
                  }`}
                data-testid={`tab-${tab.id}`}
              >
                <tab.icon size={18} />
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </nav>

      {/* Content */}
      <main className="max-w-7xl mx-auto px-6 py-6">

        {/* Dashboard Tab */}
        {activeTab === 'dashboard' && dashboardData && (
          <div className="space-y-6">
            {/* KPI Cards */}
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
              <StatCard icon={Building2} title="إجمالي الشركات" value={dashboardData.total_companies} color="bg-blue-500" />
              <StatCard icon={Activity} title="الاشتراكات النشطة" value={dashboardData.total_active_subscriptions} color="bg-green-500" />
              <StatCard icon={Users} title="إجمالي المستخدمين" value={dashboardData.total_users} color="bg-purple-500" />
              <StatCard icon={TrendingUp} title="إجمالي المشاريع" value={dashboardData.total_projects} color="bg-indigo-500" />
              <StatCard icon={AlertTriangle} title="المخاطر المفتوحة" value={dashboardData.total_open_risks} color="bg-red-500" />
              <StatCard icon={DollarSign} title="التعرض المالي" value={dashboardData.total_financial_exposure} color="bg-amber-500" subtext="من المخاطر المفتوحة" />
            </div>

            {/* Additional Stats */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white rounded-xl border border-slate-200 p-5">
                <h3 className="text-sm font-semibold text-slate-600 mb-4">توزيع الاشتراكات</h3>
                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-slate-500">تجريبي</span>
                    <span className="font-bold text-blue-600">{dashboardData.trial_companies}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-slate-500">نشط</span>
                    <span className="font-bold text-green-600">{dashboardData.total_active_subscriptions}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-slate-500">معلق</span>
                    <span className="font-bold text-yellow-600">{dashboardData.suspended_companies}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-slate-500">منتهي</span>
                    <span className="font-bold text-red-600">{dashboardData.expired_companies}</span>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-xl border border-slate-200 p-5">
                <h3 className="text-sm font-semibold text-slate-600 mb-4">حالة المشاريع</h3>
                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-slate-500">نشط</span>
                    <span className="font-bold text-green-600">{dashboardData.active_projects}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-slate-500">مكتمل</span>
                    <span className="font-bold text-blue-600">{dashboardData.completed_projects}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-slate-500">متأخر</span>
                    <span className="font-bold text-red-600">{dashboardData.delayed_projects}</span>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-xl border border-slate-200 p-5">
                <h3 className="text-sm font-semibold text-slate-600 mb-4">المخاطر</h3>
                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-slate-500">إجمالي المخاطر</span>
                    <span className="font-bold text-slate-700">{dashboardData.total_risks}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-slate-500">مخاطر مفتوحة</span>
                    <span className="font-bold text-red-600">{dashboardData.total_open_risks}</span>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-xl border border-slate-200 p-5">
                <h3 className="text-sm font-semibold text-slate-600 mb-4">النشاط الأخير</h3>
                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-slate-500">تسجيلات الدخول (24 ساعة)</span>
                    <span className="font-bold text-purple-600">{dashboardData.recent_logins_24h}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Companies Tab */}
        {activeTab === 'companies' && (
          <div className="space-y-4">
            {/* Filters */}
            <div className="bg-white rounded-xl border border-slate-200 p-4">
              <div className="flex flex-wrap items-center gap-4">
                <div className="flex-1 min-w-[200px]">
                  <div className="relative">
                    <Search className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                    <input
                      type="text"
                      placeholder="بحث عن شركة..."
                      value={companySearch}
                      onChange={(e) => setCompanySearch(e.target.value)}
                      className="w-full pr-10 pl-4 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-transparent"
                      data-testid="company-search-input"
                    />
                  </div>
                </div>
                <select
                  value={companyFilter}
                  onChange={(e) => setCompanyFilter(e.target.value)}
                  className="px-4 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-amber-500"
                  data-testid="company-status-filter"
                >
                  <option value="all">جميع الحالات</option>
                  <option value="active">نشط</option>
                  <option value="suspended">معلق</option>
                  <option value="expired">منتهي</option>
                </select>
                <span className="text-sm text-slate-500">
                  إجمالي: <strong>{companiesTotal}</strong> شركة
                </span>
              </div>
            </div>

            {/* Companies Table */}
            <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-slate-50 border-b border-slate-200">
                    <tr>
                      <th className="px-4 py-3 text-right text-sm font-semibold text-slate-600">اسم الشركة</th>
                      <th className="px-4 py-3 text-right text-sm font-semibold text-slate-600">كود الدعم</th>
                      <th className="px-4 py-3 text-right text-sm font-semibold text-slate-600">الحالة</th>
                      <th className="px-4 py-3 text-right text-sm font-semibold text-slate-600">الخطة</th>
                      <th className="px-4 py-3 text-right text-sm font-semibold text-slate-600">المشاريع</th>
                      <th className="px-4 py-3 text-right text-sm font-semibold text-slate-600">المستخدمين</th>
                      <th className="px-4 py-3 text-right text-sm font-semibold text-slate-600">المخاطر</th>
                      <th className="px-4 py-3 text-right text-sm font-semibold text-slate-600">المتبقي</th>
                      <th className="px-4 py-3 text-right text-sm font-semibold text-slate-600">تاريخ الإنشاء</th>
                      <th className="px-4 py-3 text-right text-sm font-semibold text-slate-600">الإجراءات</th>
                    </tr>
                  </thead>
                  <tbody>
                    {companies.map((company) => (
                      <tr key={company.id} className="border-b border-slate-100 hover:bg-slate-50" data-testid={`company-row-${company.id}`}>
                        <td className="px-4 py-3">
                          <div className="font-medium text-slate-800">{company.company_name}</div>
                        </td>
                        <td className="px-4 py-3">
                          <code className="text-xs bg-purple-50 text-purple-700 px-2 py-1 rounded font-mono">
                            {company.support_code || '-'}
                          </code>
                        </td>
                        <td className="px-4 py-3">
                          <StatusBadge status={company.subscription_status} />
                        </td>
                        <td className="px-4 py-3">
                          <PlanBadge plan={company.subscription_type} />
                        </td>
                        <td className="px-4 py-3 text-center font-medium">{company.project_count}</td>
                        <td className="px-4 py-3 text-center font-medium">{company.user_count}</td>
                        <td className="px-4 py-3 text-center">
                          {company.risk_count > 0 ? (
                            <span className="text-red-600 font-medium">{company.risk_count}</span>
                          ) : (
                            <span className="text-slate-400">0</span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <span className={`font-medium ${company.days_remaining <= 0 ? 'text-red-600' :
                            company.days_remaining <= 7 ? 'text-yellow-600' : 'text-green-600'
                            }`}>
                            {company.days_remaining <= 0 ? 'منتهي' : `${company.days_remaining} يوم`}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-sm text-slate-500">
                          {company.created_at ? formatDate(company.created_at) : '-'}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-1">
                            <button
                              onClick={() => setShowSupportAccess(company)}
                              className="p-1.5 text-purple-600 hover:bg-purple-50 rounded-lg transition-colors"
                              title="دخول كدعم"
                            >
                              <LogIn size={16} />
                            </button>
                            <button
                              onClick={() => {
                                setSelectedCompany(company);
                                setSubscriptionUpdate({ plan_name: company.subscription_type || 'monthly', duration_days: null, expiration_date: '' });
                                setShowSubscriptionModal(true);
                              }}
                              className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                              title="تحديث الاشتراك"
                            >
                              <RefreshCw size={16} />
                            </button>
                            {company.subscription_status === 'active' ? (
                              <button
                                onClick={() => updateCompanyStatus(company.id, 'suspended')}
                                className="p-1.5 text-yellow-600 hover:bg-yellow-50 rounded-lg transition-colors"
                                title="تعليق"
                              >
                                <Pause size={16} />
                              </button>
                            ) : (
                              <button
                                onClick={() => updateCompanyStatus(company.id, 'active')}
                                className="p-1.5 text-green-600 hover:bg-green-50 rounded-lg transition-colors"
                                title="تفعيل"
                              >
                                <CheckCircle size={16} />
                              </button>
                            )}
                            <button
                              onClick={() => setShowDeleteConfirm(company)}
                              className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                              title="حذف"
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Subscriptions Tab */}
        {activeTab === 'subscriptions' && (
          <div className="space-y-6">
            {/* Subscription Plans */}
            <div className="bg-white rounded-xl border border-slate-200 p-6">
              <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
                <Settings size={20} />
                خطط الاشتراك المتاحة
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {subscriptionPlans.map((plan) => (
                  <div key={plan.id || plan.name} className="border border-slate-200 rounded-xl p-5 hover:border-amber-300 transition-colors">
                    <div className="flex items-center justify-between mb-3">
                      <h4 className="font-bold text-lg text-slate-800">{plan.display_name_ar}</h4>
                      <PlanBadge plan={plan.name} />
                    </div>
                    <div className="space-y-2 text-sm text-slate-600 mb-4">
                      <div className="flex justify-between">
                        <span>الحد الأقصى للمشاريع</span>
                        <span className="font-medium">{plan.max_projects === -1 ? 'غير محدود' : plan.max_projects}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>الحد الأقصى للمستخدمين</span>
                        <span className="font-medium">{plan.max_users === -1 ? 'غير محدود' : plan.max_users}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>إدارة المخاطر</span>
                        <span className={plan.risk_module_enabled ? 'text-green-600' : 'text-red-600'}>
                          {plan.risk_module_enabled ? '✓' : '✗'}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span>تحليلات متقدمة</span>
                        <span className={plan.advanced_analytics_enabled ? 'text-green-600' : 'text-red-600'}>
                          {plan.advanced_analytics_enabled ? '✓' : '✗'}
                        </span>
                      </div>
                    </div>
                    <div className="border-t border-slate-200 pt-3">
                      <div className="text-center">
                        <span className="text-2xl font-bold text-amber-600">${plan.price_monthly}</span>
                        <span className="text-sm text-slate-500">/شهر</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Subscription History */}
            <div className="bg-white rounded-xl border border-slate-200 p-6">
              <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
                <History size={20} />
                سجل الاشتراكات
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-slate-50 border-b border-slate-200">
                    <tr>
                      <th className="px-4 py-3 text-right text-sm font-semibold text-slate-600">الشركة</th>
                      <th className="px-4 py-3 text-right text-sm font-semibold text-slate-600">الإجراء</th>
                      <th className="px-4 py-3 text-right text-sm font-semibold text-slate-600">الخطة السابقة</th>
                      <th className="px-4 py-3 text-right text-sm font-semibold text-slate-600">الخطة الجديدة</th>
                      <th className="px-4 py-3 text-right text-sm font-semibold text-slate-600">التاريخ</th>
                    </tr>
                  </thead>
                  <tbody>
                    {subscriptionHistory.slice(0, 10).map((record) => (
                      <tr key={record.id} className="border-b border-slate-100">
                        <td className="px-4 py-3 font-medium">{record.company_name}</td>
                        <td className="px-4 py-3">
                          <span className={`px-2 py-1 rounded text-xs font-medium ${record.action === 'upgraded' ? 'bg-green-100 text-green-700' :
                            record.action === 'downgraded' ? 'bg-red-100 text-red-700' :
                              record.action === 'renewed' ? 'bg-blue-100 text-blue-700' :
                                'bg-slate-100 text-slate-700'
                            }`}>
                            {record.action === 'upgraded' ? 'ترقية' :
                              record.action === 'downgraded' ? 'تخفيض' :
                                record.action === 'renewed' ? 'تجديد' :
                                  record.action === 'created' ? 'إنشاء' : record.action}
                          </span>
                        </td>
                        <td className="px-4 py-3">{record.previous_plan || '-'}</td>
                        <td className="px-4 py-3"><PlanBadge plan={record.plan_name} /></td>
                        <td className="px-4 py-3 text-sm text-slate-500">
                          {record.created_at ? formatDate(record.created_at) : '-'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Audit Logs Tab */}
        {activeTab === 'audit' && (
          <div className="space-y-4">
            {/* Filters */}
            <div className="bg-white rounded-xl border border-slate-200 p-4">
              <div className="flex flex-wrap items-center gap-4">
                <select
                  value={auditFilter.action}
                  onChange={(e) => setAuditFilter({ ...auditFilter, action: e.target.value })}
                  className="px-4 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-amber-500 min-w-[200px]"
                  data-testid="audit-action-filter"
                >
                  <option value="">جميع الإجراءات</option>
                  {auditActionTypes.map((type) => (
                    <option key={type.key} value={type.key}>{type.label_ar}</option>
                  ))}
                </select>
                <input
                  type="date"
                  value={auditFilter.startDate}
                  onChange={(e) => setAuditFilter({ ...auditFilter, startDate: e.target.value })}
                  className="px-4 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-amber-500"
                  placeholder="من تاريخ"
                />
                <input
                  type="date"
                  value={auditFilter.endDate}
                  onChange={(e) => setAuditFilter({ ...auditFilter, endDate: e.target.value })}
                  className="px-4 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-amber-500"
                  placeholder="إلى تاريخ"
                />
                <button
                  onClick={() => setAuditFilter({ company: '', action: '', startDate: '', endDate: '' })}
                  className="px-4 py-2.5 text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
                >
                  مسح الفلترة
                </button>
                <span className="text-sm text-slate-500 mr-auto">
                  إجمالي: <strong>{auditLogsTotal}</strong> سجل
                </span>
              </div>
            </div>

            {/* Audit Logs Table */}
            <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-slate-50 border-b border-slate-200">
                    <tr>
                      <th className="px-4 py-3 text-right text-sm font-semibold text-slate-600">الإجراء</th>
                      <th className="px-4 py-3 text-right text-sm font-semibold text-slate-600">المستخدم</th>
                      <th className="px-4 py-3 text-right text-sm font-semibold text-slate-600">الشركة</th>
                      <th className="px-4 py-3 text-right text-sm font-semibold text-slate-600">الحالة</th>
                      <th className="px-4 py-3 text-right text-sm font-semibold text-slate-600">IP</th>
                      <th className="px-4 py-3 text-right text-sm font-semibold text-slate-600">التاريخ</th>
                    </tr>
                  </thead>
                  <tbody>
                    {auditLogs.map((log) => (
                      <tr key={log.id} className="border-b border-slate-100 hover:bg-slate-50">
                        <td className="px-4 py-3">
                          <span className="font-medium text-slate-800">{log.action_type_ar || log.action_type}</span>
                        </td>
                        <td className="px-4 py-3 text-sm text-slate-600">{log.user_email || log.user_id || '-'}</td>
                        <td className="px-4 py-3 text-sm text-slate-600">{log.company_name || '-'}</td>
                        <td className="px-4 py-3">
                          <span className={`px-2 py-1 rounded-full text-xs font-medium ${log.status === 'success' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                            }`}>
                            {log.status === 'success' ? 'نجاح' : 'فشل'}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-500 font-mono">{log.ip_address || '-'}</td>
                        <td className="px-4 py-3 text-sm text-slate-500">
                          {log.created_at ? formatDate(log.created_at) : '-'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Add Company Modal */}
      {showAddCompanyModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" data-testid="add-company-modal">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto" dir="rtl">
            <div className="flex items-center justify-between p-6 border-b border-slate-200 sticky top-0 bg-white rounded-t-2xl">
              <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
                <Building2 size={24} className="text-green-500" />
                إضافة شركة جديدة
              </h2>
              <button onClick={() => setShowAddCompanyModal(false)} className="text-slate-400 hover:text-slate-600">
                <X size={24} />
              </button>
            </div>
            <form onSubmit={handleAddCompany} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">اسم الشركة *</label>
                <input
                  type="text"
                  value={newCompany.company_name}
                  onChange={(e) => setNewCompany({ ...newCompany, company_name: e.target.value })}
                  className="w-full px-4 py-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-transparent"
                  placeholder="أدخل اسم الشركة"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">اسم المدير *</label>
                <input
                  type="text"
                  value={newCompany.admin_full_name}
                  onChange={(e) => setNewCompany({ ...newCompany, admin_full_name: e.target.value })}
                  className="w-full px-4 py-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-transparent"
                  placeholder="أدخل اسم المدير"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">البريد الإلكتروني *</label>
                <input
                  type="email"
                  value={newCompany.admin_email}
                  onChange={(e) => setNewCompany({ ...newCompany, admin_email: e.target.value })}
                  className="w-full px-4 py-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-transparent"
                  placeholder="admin@company.com"
                  dir="ltr"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">كلمة المرور *</label>
                <input
                  type="password"
                  value={newCompany.admin_password}
                  onChange={(e) => setNewCompany({ ...newCompany, admin_password: e.target.value })}
                  className="w-full px-4 py-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-transparent"
                  placeholder="أدخل كلمة المرور"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">نوع الاشتراك</label>
                <div className="grid grid-cols-3 gap-3">
                  {[
                    { value: 'trial', label: 'تجريبي', days: '7 أيام' },
                    { value: 'monthly', label: 'شهري', days: '30 يوم' },
                    { value: 'yearly', label: 'سنوي', days: '365 يوم' }
                  ].map((type) => (
                    <button
                      key={type.value}
                      type="button"
                      onClick={() => setNewCompany({ ...newCompany, subscription_type: type.value })}
                      className={`p-3 rounded-xl border-2 transition-all ${newCompany.subscription_type === type.value ? 'border-green-500 bg-green-50' : 'border-slate-200 hover:border-slate-300'
                        }`}
                    >
                      <div className="font-semibold text-slate-800">{type.label}</div>
                      <div className="text-xs text-slate-500">{type.days}</div>
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex gap-3 pt-4">
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 bg-green-500 text-white py-3 rounded-xl font-semibold hover:bg-green-600 transition-colors disabled:opacity-50"
                >
                  {submitting ? 'جاري الإنشاء...' : 'إنشاء الشركة'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowAddCompanyModal(false)}
                  className="flex-1 bg-slate-200 text-slate-700 py-3 rounded-xl font-semibold hover:bg-slate-300 transition-colors"
                >
                  إلغاء
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Subscription Update Modal */}
      {showSubscriptionModal && selectedCompany && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" data-testid="subscription-modal">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md" dir="rtl">
            <div className="flex items-center justify-between p-6 border-b border-slate-200">
              <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
                <RefreshCw size={24} className="text-blue-500" />
                تحديث الاشتراك
              </h2>
              <button onClick={() => { setShowSubscriptionModal(false); setSelectedCompany(null); }} className="text-slate-400 hover:text-slate-600">
                <X size={24} />
              </button>
            </div>
            <form onSubmit={handleUpdateSubscription} className="p-6 space-y-4">
              <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
                <div className="font-semibold text-blue-800">{selectedCompany.company_name}</div>
                <div className="text-sm text-blue-600">الخطة الحالية: {selectedCompany.subscription_type}</div>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">الخطة الجديدة</label>
                <div className="grid grid-cols-3 gap-3">
                  {[
                    { value: 'trial', label: 'تجريبي', days: 7, icon: '🎯', color: 'amber' },
                    { value: 'monthly', label: 'شهري', days: 30, icon: '📅', color: 'blue' },
                    { value: 'yearly', label: 'سنوي', days: 365, icon: '👑', color: 'green' }
                  ].map((plan) => (
                    <button
                      key={plan.value}
                      type="button"
                      onClick={() => setSubscriptionUpdate({
                        ...subscriptionUpdate,
                        plan_name: plan.value,
                        duration_days: plan.days
                      })}
                      className={`p-3 rounded-xl border-2 transition-all text-center ${subscriptionUpdate.plan_name === plan.value
                        ? plan.color === 'amber' ? 'border-amber-500 bg-amber-50'
                          : plan.color === 'blue' ? 'border-blue-500 bg-blue-50'
                            : 'border-green-500 bg-green-50'
                        : 'border-slate-200 hover:border-slate-300 bg-white'
                        }`}
                    >
                      <div className="text-2xl mb-1">{plan.icon}</div>
                      <div className="font-semibold text-slate-800 text-sm">{plan.label}</div>
                      <div className={`text-xs font-medium mt-1 ${subscriptionUpdate.plan_name === plan.value
                        ? plan.color === 'amber' ? 'text-amber-600'
                          : plan.color === 'blue' ? 'text-blue-600'
                            : 'text-green-600'
                        : 'text-slate-500'
                        }`}>{plan.days} يوم</div>
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  مدة مخصصة (بالأيام)
                  <span className="text-xs text-slate-400 mr-2">- يمكن تعديل الأيام يدوياً</span>
                </label>
                <input
                  type="number"
                  min="1"
                  max="1825"
                  value={subscriptionUpdate.duration_days || ''}
                  onChange={(e) => setSubscriptionUpdate({ ...subscriptionUpdate, duration_days: e.target.value ? parseInt(e.target.value) : null })}
                  className="w-full px-4 py-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500"
                  placeholder="أدخل عدد الأيام"
                  dir="ltr"
                />
                {subscriptionUpdate.duration_days && (
                  <p className="text-xs text-slate-500 mt-1">
                    سينتهي الاشتراك في: {formatDate(new Date(Date.now() + subscriptionUpdate.duration_days * 86400000))}
                  </p>
                )}
              </div>
              <div className="flex gap-3 pt-4">
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 bg-blue-500 text-white py-3 rounded-xl font-semibold hover:bg-blue-600 transition-colors disabled:opacity-50"
                >
                  {submitting ? 'جاري التحديث...' : 'تحديث الاشتراك'}
                </button>
                <button
                  type="button"
                  onClick={() => { setShowSubscriptionModal(false); setSelectedCompany(null); }}
                  className="flex-1 bg-slate-200 text-slate-700 py-3 rounded-xl font-semibold hover:bg-slate-300 transition-colors"
                >
                  إلغاء
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" data-testid="delete-confirm-modal">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md" dir="rtl">
            <div className="p-6">
              <div className="flex items-center gap-4 mb-4">
                <div className="bg-red-100 p-3 rounded-full">
                  <AlertTriangle className="text-red-600" size={24} />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-800">تأكيد الحذف</h3>
                  <p className="text-sm text-slate-500">هذا الإجراء لا يمكن التراجع عنه</p>
                </div>
              </div>
              <p className="text-slate-600 mb-4">
                هل أنت متأكد من حذف الشركة <strong>"{showDeleteConfirm.company_name}"</strong>؟
              </p>
              <div className="bg-red-50 border border-red-200 rounded-xl p-3 text-sm text-red-700">
                سيتم حذف جميع البيانات المرتبطة بهذه الشركة بما في ذلك المستخدمين والمشاريع والملفات.
              </div>
              <div className="flex gap-3 mt-6">
                <button
                  onClick={() => deleteCompany(showDeleteConfirm)}
                  className="flex-1 bg-red-500 text-white py-3 rounded-xl font-semibold hover:bg-red-600 transition-colors"
                >
                  نعم، حذف الشركة
                </button>
                <button
                  onClick={() => setShowDeleteConfirm(null)}
                  className="flex-1 bg-slate-200 text-slate-700 py-3 rounded-xl font-semibold hover:bg-slate-300 transition-colors"
                >
                  إلغاء
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Support Access Modal */}
      {showSupportAccess && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" data-testid="support-access-modal">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md" dir="rtl">
            <div className="p-6">
              <div className="flex items-center gap-4 mb-4">
                <div className="bg-purple-100 p-3 rounded-full">
                  <LogIn className="text-purple-600" size={24} />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-800">دخول كدعم فني</h3>
                  <p className="text-sm text-slate-500">{showSupportAccess.company_name}</p>
                </div>
              </div>
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-sm text-amber-700 mb-4">
                ستدخل بصلاحيات مدير عام ولن تظهر في قائمة مستخدمي الشركة.
              </div>
              <div className="flex gap-3">
                <button
                  onClick={() => handleSupportAccess(showSupportAccess)}
                  disabled={submitting}
                  className="flex-1 bg-purple-500 text-white py-3 rounded-xl font-semibold hover:bg-purple-600 transition-colors disabled:opacity-50"
                >
                  {submitting ? 'جاري الدخول...' : 'دخول الآن'}
                </button>
                <button
                  onClick={() => setShowSupportAccess(null)}
                  className="flex-1 bg-slate-200 text-slate-700 py-3 rounded-xl font-semibold hover:bg-slate-300 transition-colors"
                >
                  إلغاء
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SuperAdmin;
