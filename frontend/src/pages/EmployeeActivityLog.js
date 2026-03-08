import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import axios from 'axios';
import { Activity, Plus, Edit, Trash2, Eye, Clock, FileText, AlertTriangle } from 'lucide-react';
import { toast } from 'sonner';
import { formatDate } from '../lib/utils';

const EmployeeActivityLog = () => {
  const { API_URL, getAuthHeader, user } = useAuth();
  const [activities, setActivities] = useState([]);
  const [stats, setStats] = useState([]);
  const [loading, setLoading] = useState(true);
  const [targetType, setTargetType] = useState('');
  const [action, setAction] = useState('');
  const [userId, setUserId] = useState('');
  const [users, setUsers] = useState([]);

  useEffect(() => {
    fetchData();
  }, [targetType, action, userId]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (targetType) params.append('target_type', targetType);
      if (action) params.append('action', action);
      if (userId) params.append('user_id', userId);
      params.append('limit', '200');

      const responses = await Promise.all([
        axios.get(`${API_URL}/employee-activities?${params.toString()}`, { headers: getAuthHeader() }),
        axios.get(`${API_URL}/employee-activities/stats`, { headers: getAuthHeader() }),
        axios.get(`${API_URL}/users/list`, { headers: getAuthHeader() })
      ]);

      setActivities(responses[0].data);
      setStats(responses[1].data);
      setUsers(responses[2].data);
    } catch (error) {
      if (error.response?.status === 403) {
        toast.error('ليس لديك صلاحية لعرض سجل المراقبة');
      } else {
        toast.error('فشل في تحميل البيانات');
      }
    } finally {
      setLoading(false);
    }
  };

  const getActionLabel = (act) => {
    if (act === 'add') return 'إضافة';
    if (act === 'update') return 'تعديل';
    if (act === 'delete') return 'حذف';
    return act;
  };

  const getActionColor = (act) => {
    if (act === 'add') return 'bg-green-100 text-green-800';
    if (act === 'update') return 'bg-blue-100 text-blue-800';
    if (act === 'delete') return 'bg-red-100 text-red-800';
    return 'bg-slate-100 text-slate-800';
  };

  const getTargetLabel = (type) => {
    if (type === 'worker') return 'عامل';
    if (type === 'worker_document') return 'وثيقة عامل';
    if (type === 'project') return 'مشروع';
    if (type === 'expense') return 'مصروف';
    return type;
  };

  const getRoleLabel = (role) => {
    if (role === 'general_manager') return 'مدير عام';
    if (role === 'project_supervisor') return 'مشرف مشروع';
    if (role === 'work_supervisor') return 'مشرف عمل';
    return role;
  };


  const resetFilters = () => {
    setTargetType('');
    setAction('');
    setUserId('');
  };

  if (!user || (user.role !== 'general_manager' && user.role !== 'project_supervisor')) {
    return (
      <div className="flex items-center justify-center h-screen" dir="rtl">
        <div className="text-center">
          <AlertTriangle className="mx-auto text-amber-500 mb-4" size={64} />
          <h2 className="text-2xl font-bold text-foreground mb-2">غير مصرح</h2>
          <p className="text-muted-foreground">ليس لديك صلاحية للوصول لهذه الصفحة</p>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#F59E0B]"></div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6" dir="rtl" data-testid="employee-activity-page">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-4xl font-bold text-foreground mb-2" style={{ fontFamily: 'IBM Plex Sans Arabic' }}>
            سجل مراقبة الموظفين
          </h1>
          <p className="text-muted-foreground">تتبع جميع الإجراءات التي يقوم بها الموظفون في النظام</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {stats.slice(0, 4).map((stat, idx) => (
          <div key={idx} className="bg-card rounded-lg border border-border shadow-sm p-4">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 rounded-full flex items-center justify-center font-semibold">
                {stat.user_name ? stat.user_name.charAt(0) : '?'}
              </div>
              <div>
                <p className="font-semibold text-foreground">{stat.user_name}</p>
                <p className="text-xs text-muted-foreground">{stat.total_actions} إجراء</p>
              </div>
            </div>
            <div className="flex gap-2 text-xs">
              <span className="px-2 py-1 bg-green-500/20 text-green-500 rounded">{stat.adds} إضافة</span>
              <span className="px-2 py-1 bg-blue-500/20 text-blue-500 rounded">{stat.updates} تعديل</span>
              <span className="px-2 py-1 bg-red-500/20 text-red-500 rounded">{stat.deletes} حذف</span>
            </div>
          </div>
        ))}
      </div>

      <div className="bg-card rounded-lg border border-border shadow-sm p-4">
        <div className="flex flex-col md:flex-row gap-4">
          <select
            value={userId}
            onChange={(e) => setUserId(e.target.value)}
            className="flex-1 px-4 py-2 border border-border bg-background text-foreground rounded-md text-right focus:ring-2 focus:ring-amber-500 focus:border-transparent"
          >
            <option value="">جميع الموظفين</option>
            {users.map((u) => (
              <option key={u.id} value={u.id}>{u.full_name}</option>
            ))}
          </select>

          <select
            value={targetType}
            onChange={(e) => setTargetType(e.target.value)}
            className="flex-1 px-4 py-2 border border-border bg-background text-foreground rounded-md text-right focus:ring-2 focus:ring-amber-500 focus:border-transparent"
          >
            <option value="">جميع العناصر</option>
            <option value="worker">العمال</option>
            <option value="worker_document">وثائق العمال</option>
            <option value="project">المشاريع</option>
            <option value="expense">المصروفات</option>
          </select>

          <select
            value={action}
            onChange={(e) => setAction(e.target.value)}
            className="flex-1 px-4 py-2 border border-border bg-background text-foreground rounded-md text-right focus:ring-2 focus:ring-amber-500 focus:border-transparent"
          >
            <option value="">جميع الإجراءات</option>
            <option value="add">إضافة</option>
            <option value="update">تعديل</option>
            <option value="delete">حذف</option>
          </select>

          <button
            onClick={resetFilters}
            className="px-4 py-2 bg-muted text-foreground rounded-md hover:bg-muted/80 transition-colors"
          >
            إعادة تعيين
          </button>
        </div>
      </div>

      <div className="bg-card rounded-lg border border-border shadow-sm overflow-hidden">
        <table className="w-full">
          <thead className="bg-muted border-b border-border">
            <tr>
              <th className="px-4 py-3 text-right text-sm font-semibold text-muted-foreground">التاريخ</th>
              <th className="px-4 py-3 text-right text-sm font-semibold text-muted-foreground">الموظف</th>
              <th className="px-4 py-3 text-right text-sm font-semibold text-muted-foreground">الإجراء</th>
              <th className="px-4 py-3 text-right text-sm font-semibold text-muted-foreground">العنصر</th>
              <th className="px-4 py-3 text-right text-sm font-semibold text-muted-foreground">الاسم</th>
            </tr>
          </thead>
          <tbody>
            {activities.length === 0 ? (
              <tr>
                <td colSpan="5" className="px-6 py-12 text-center text-muted-foreground">
                  <Activity className="mx-auto text-muted-foreground mb-2 opacity-50" size={40} />
                  لا توجد سجلات
                </td>
              </tr>
            ) : (
              activities.map((activity) => (
                <tr key={activity.id} className="border-b border-border hover:bg-muted/50">
                  <td className="px-4 py-3 text-sm text-foreground">
                    {formatDate(activity.created_at)}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 rounded-full flex items-center justify-center text-sm">
                        {activity.user_name ? activity.user_name.charAt(0) : '?'}
                      </div>
                      <div>
                        <p className="font-medium text-sm text-foreground">{activity.user_name}</p>
                        <p className="text-xs text-muted-foreground">{getRoleLabel(activity.user_role)}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-1 rounded-full text-xs font-semibold ${activity.action === 'add' ? 'bg-green-500/20 text-green-500' :
                      activity.action === 'update' ? 'bg-blue-500/20 text-blue-500' :
                        activity.action === 'delete' ? 'bg-red-500/20 text-red-500' :
                          'bg-muted text-foreground'
                      }`}>
                      {getActionLabel(activity.action)}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-sm text-foreground">{getTargetLabel(activity.target_type)}</td>
                  <td className="px-4 py-3 text-sm font-medium text-foreground">{activity.target_name}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default EmployeeActivityLog;
