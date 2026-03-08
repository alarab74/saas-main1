import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import axios from 'axios';
import { Users, Shield, UserPlus, Search, X, Trash2, UserX, UserCheck, Key, Edit2 } from 'lucide-react';
import { formatDate } from '../lib/utils';
import { toast } from 'sonner';

const UsersManagement = () => {
  const { API_URL, getAuthHeader, user } = useAuth();
  const [users, setUsers] = useState([]);
  const [filteredUsers, setFilteredUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [editForm, setEditForm] = useState({ full_name: '', role: '' });
  const [newUser, setNewUser] = useState({
    email: '',
    password: '',
    full_name: '',
    role: 'employee'
  });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (user?.role !== 'general_manager') {
      toast.error('ليس لديك صلاحية للوصول');
      return;
    }
    fetchUsers();
  }, []);

  useEffect(() => {
    filterUsers();
  }, [searchTerm, users]);

  const fetchUsers = async () => {
    try {
      const response = await axios.get(`${API_URL}/users`, { headers: getAuthHeader() });
      setUsers(response.data);
    } catch (error) {
      toast.error('فشل في تحميل المستخدمين');
    } finally {
      setLoading(false);
    }
  };

  const filterUsers = () => {
    if (!searchTerm) {
      setFilteredUsers(users);
      return;
    }

    const filtered = users.filter(u =>
      u.full_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      u.email.toLowerCase().includes(searchTerm.toLowerCase())
    );
    setFilteredUsers(filtered);
  };

  const updateUserRole = async (userId, newRole) => {
    try {
      await axios.put(`${API_URL}/users/${userId}/role?role=${newRole}`, {}, { headers: getAuthHeader() });
      toast.success('تم تحديث الصلاحيات بنجاح');
      fetchUsers();
    } catch (error) {
      toast.error('فشل في تحديث الصلاحيات');
    }
  };

  const suspendUser = async (userId, userName) => {
    try {
      const response = await axios.put(`${API_URL}/users/${userId}/suspend`, {}, { headers: getAuthHeader() });
      const newStatus = response.data.status;
      toast.success(newStatus === 'suspended' ? `تم تعليق حساب ${userName}` : `تم تفعيل حساب ${userName}`);
      fetchUsers();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'فشل في تحديث حالة المستخدم');
    }
  };

  const deleteUser = async (userId, userName) => {
    try {
      await axios.delete(`${API_URL}/users/${userId}`, { headers: getAuthHeader() });
      toast.success(`تم حذف المستخدم ${userName} بنجاح`);
      fetchUsers();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'فشل في حذف المستخدم');
    }
  };

  const changeUserPassword = async (userId, userName, newPassword) => {
    try {
      await axios.put(`${API_URL}/users/${userId}/change-password`, { new_password: newPassword }, { headers: getAuthHeader() });
      toast.success(`تم تغيير كلمة مرور ${userName} بنجاح`);
      return true;
    } catch (error) {
      toast.error(error.response?.data?.detail || 'فشل في تغيير كلمة المرور');
      return false;
    }
  };

  const updateUser = async (e) => {
    e.preventDefault();
    if (!editingUser) return;
    try {
      await axios.put(`${API_URL}/users/${editingUser.id}`, editForm, { headers: getAuthHeader() });
      toast.success(`تم تعديل بيانات ${editForm.full_name} بنجاح`);
      setShowEditModal(false);
      setEditingUser(null);
      fetchUsers();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'فشل في تعديل المستخدم');
    }
  };

  const [showConfirmModal, setShowConfirmModal] = useState(null);
  const [confirmAction, setConfirmAction] = useState(null);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [selectedUserForPassword, setSelectedUserForPassword] = useState(null);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [changingPassword, setChangingPassword] = useState(false);

  const handleAddUser = async (e) => {
    e.preventDefault();

    if (!newUser.email || !newUser.password || !newUser.full_name) {
      toast.error('يرجى ملء جميع الحقول');
      return;
    }

    setSubmitting(true);
    try {
      await axios.post(`${API_URL}/auth/register`, newUser, { headers: getAuthHeader() });
      toast.success('تم إضافة المستخدم بنجاح');
      setShowAddModal(false);
      setNewUser({ email: '', password: '', full_name: '', role: 'employee' });
      fetchUsers();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'فشل في إضافة المستخدم');
    } finally {
      setSubmitting(false);
    }
  };

  const getRoleName = (role) => {
    const roles = {
      general_manager: 'مدير عام',
      project_supervisor: 'مشرف مشروع',
      work_supervisor: 'مشرف عمل',
      employee: 'موظف'
    };
    return roles[role] || role;
  };

  const getRoleBadge = (role) => {
    const badges = {
      general_manager: 'bg-purple-100 text-purple-800',
      project_supervisor: 'bg-blue-100 text-blue-800',
      work_supervisor: 'bg-green-100 text-green-800',
      employee: 'bg-gray-100 text-gray-800'
    };
    return badges[role] || badges.employee;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#F59E0B]"></div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6" dir="rtl" data-testid="users-page">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-4xl font-bold text-foreground mb-2" style={{ fontFamily: 'IBM Plex Sans Arabic' }}>
            إدارة المستخدمين
          </h1>
          <p className="text-muted-foreground">إدارة المستخدمين والصلاحيات</p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="flex items-center gap-2 bg-amber-500 text-slate-900 px-6 py-3 rounded-lg font-semibold hover:bg-amber-600 transition-colors shadow-sm"
          data-testid="add-user-btn"
        >
          <UserPlus size={20} />
          إضافة مستخدم
        </button>
      </div>

      {/* Search */}
      <div className="bg-card rounded-lg border border-border shadow-sm p-4">
        <div className="relative">
          <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 text-muted-foreground" size={20} />
          <input
            type="text"
            placeholder="بحث في المستخدمين..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pr-10 pl-4 py-2 border border-border bg-background text-foreground rounded-md text-right focus:ring-2 focus:ring-amber-500 focus:border-transparent"
            data-testid="search-users-input"
          />
        </div>
      </div>

      {/* Users Table */}
      <div className="bg-card rounded-lg border border-border shadow-sm overflow-hidden">
        <table className="w-full" dir="rtl">
          <thead className="bg-muted border-b border-border">
            <tr>
              <th className="px-6 py-4 text-right text-sm font-semibold text-muted-foreground">الاسم</th>
              <th className="px-6 py-4 text-right text-sm font-semibold text-muted-foreground">البريد الإلكتروني</th>
              <th className="px-6 py-4 text-right text-sm font-semibold text-muted-foreground">الصلاحية</th>
              <th className="px-6 py-4 text-right text-sm font-semibold text-muted-foreground">الحالة</th>
              <th className="px-6 py-4 text-right text-sm font-semibold text-muted-foreground">تاريخ التسجيل</th>
              <th className="px-6 py-4 text-right text-sm font-semibold text-muted-foreground">الإجراءات</th>
            </tr>
          </thead>
          <tbody>
            {filteredUsers.length === 0 ? (
              <tr>
                <td colSpan="6" className="px-6 py-12 text-center text-muted-foreground">
                  لا توجد نتائج
                </td>
              </tr>
            ) : (
              filteredUsers.map((u) => (
                <tr key={u.id} className={`border-b border-border hover:bg-muted/50 transition-colors ${u.status === 'suspended' ? 'bg-red-500/10' : ''}`} data-testid={`user-row-${u.id}`}>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className={`w-10 h-10 ${u.status === 'suspended' ? 'bg-red-500' : 'bg-slate-900 dark:bg-slate-100 dark:text-slate-900'} text-white rounded-full flex items-center justify-center font-semibold`}>
                        {u.full_name.charAt(0)}
                      </div>
                      <span className={`font-medium ${u.status === 'suspended' ? 'text-red-500' : 'text-foreground'}`}>{u.full_name}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-muted-foreground font-number">{u.email}</td>
                  <td className="px-6 py-4">
                    <span className={`px-3 py-1 rounded-full text-xs font-semibold ${getRoleBadge(u.role)}`}>
                      {getRoleName(u.role)}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <span className={`px-3 py-1 rounded-full text-xs font-semibold ${u.status === 'suspended' ? 'bg-red-500/20 text-red-500' : 'bg-green-500/20 text-green-500'}`}>
                      {u.status === 'suspended' ? 'معلق' : 'نشط'}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-muted-foreground font-number text-sm">
                    {formatDate(u.created_at)}
                  </td>
                  <td className="px-6 py-4">
                    {u.id !== user?.id && (
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {/* زر تعديل */}
                        <button
                          onClick={() => {
                            setEditingUser(u);
                            setEditForm({ full_name: u.full_name, role: u.role });
                            setShowEditModal(true);
                          }}
                          className="p-2 bg-blue-500/10 text-blue-500 rounded-md hover:bg-blue-500/20 transition-colors"
                          title="تعديل بيانات المستخدم"
                        >
                          <Edit2 size={16} />
                        </button>
                        {user?.role === 'general_manager' && (
                          <button
                            onClick={() => {
                              setSelectedUserForPassword({ id: u.id, name: u.full_name });
                              setNewPassword('');
                              setConfirmPassword('');
                              setShowPasswordModal(true);
                            }}
                            className="p-2 bg-purple-500/10 text-purple-500 rounded-md hover:bg-purple-500/20 transition-colors"
                            title="تغيير كلمة المرور"
                            data-testid={`change-password-${u.id}`}
                          >
                            <Key size={16} />
                          </button>
                        )}
                        <button
                          onClick={() => {
                            setConfirmAction({ type: 'suspend', userId: u.id, userName: u.full_name, currentStatus: u.status });
                            setShowConfirmModal(true);
                          }}
                          className={`p-2 rounded-md transition-colors ${u.status === 'suspended' ? 'bg-green-500/10 text-green-500 hover:bg-green-500/20' : 'bg-amber-500/10 text-amber-500 hover:bg-amber-500/20'}`}
                          title={u.status === 'suspended' ? 'تفعيل الحساب' : 'تعليق الحساب'}
                          data-testid={`suspend-user-${u.id}`}
                        >
                          {u.status === 'suspended' ? <UserCheck size={16} /> : <UserX size={16} />}
                        </button>
                        <button
                          onClick={() => {
                            setConfirmAction({ type: 'delete', userId: u.id, userName: u.full_name });
                            setShowConfirmModal(true);
                          }}
                          className="p-2 bg-red-500/10 text-red-500 rounded-md hover:bg-red-500/20 transition-colors"
                          title="حذف المستخدم"
                          data-testid={`delete-user-${u.id}`}
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <StatCard
          icon={Users}
          title="إجمالي المستخدمين"
          value={users.length}
          color="bg-blue-500"
        />
        <StatCard
          icon={Shield}
          title="مدراء عامون"
          value={users.filter(u => u.role === 'general_manager').length}
          color="bg-purple-500"
        />
        <StatCard
          icon={Shield}
          title="مشرفو مشاريع"
          value={users.filter(u => u.role === 'project_supervisor').length}
          color="bg-blue-500"
        />
        <StatCard
          icon={Shield}
          title="موظفون"
          value={users.filter(u => u.role === 'employee').length}
          color="bg-gray-500"
        />
      </div>

      {/* Edit User Modal */}
      {showEditModal && editingUser && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50">
          <div className="bg-card rounded-lg border border-border shadow-xl w-full max-w-md mx-4" dir="rtl">
            <div className="flex items-center justify-between p-6 border-b border-border">
              <h2 className="text-xl font-bold text-foreground flex items-center gap-2">
                <Edit2 size={22} className="text-blue-500" />
                تعديل بيانات المستخدم
              </h2>
              <button onClick={() => { setShowEditModal(false); setEditingUser(null); }} className="text-muted-foreground hover:text-foreground">
                <X size={24} />
              </button>
            </div>
            <form onSubmit={updateUser} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">الاسم الكامل</label>
                <input
                  type="text"
                  value={editForm.full_name}
                  onChange={(e) => setEditForm({ ...editForm, full_name: e.target.value })}
                  className="w-full px-4 py-2 border border-border bg-background text-foreground rounded-md text-right focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="أدخل الاسم الكامل"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">الصلاحية</label>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { value: 'employee', label: 'موظف', color: 'gray' },
                    { value: 'work_supervisor', label: 'مشرف عمل', color: 'green' },
                    { value: 'project_supervisor', label: 'مشرف مشروع', color: 'blue' },
                    { value: 'general_manager', label: 'مدير عام', color: 'purple' }
                  ].map((r) => (
                    <button
                      key={r.value}
                      type="button"
                      onClick={() => setEditForm({ ...editForm, role: r.value })}
                      className={`py-2 px-3 rounded-lg border-2 text-sm font-medium transition-all ${editForm.role === r.value
                        ? r.color === 'purple' ? 'border-purple-500 bg-purple-50 text-purple-700'
                          : r.color === 'blue' ? 'border-blue-500 bg-blue-50 text-blue-700'
                            : r.color === 'green' ? 'border-green-500 bg-green-50 text-green-700'
                              : 'border-gray-400 bg-gray-50 text-gray-700'
                        : 'border-slate-200 text-slate-600 hover:border-slate-300'
                        }`}
                    >
                      {r.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex gap-3 pt-2">
                <button type="submit" className="flex-1 bg-blue-600 text-white py-3 rounded-md font-semibold hover:bg-blue-700 transition-colors">
                  حفظ التعديلات
                </button>
                <button type="button" onClick={() => { setShowEditModal(false); setEditingUser(null); }} className="flex-1 bg-muted text-foreground py-3 rounded-md font-semibold hover:bg-muted/80">
                  إلغاء
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add User Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50" data-testid="add-user-modal">
          <div className="bg-card rounded-lg border border-border shadow-xl w-full max-w-md mx-4" dir="rtl">
            <div className="flex items-center justify-between p-6 border-b border-border">
              <h2 className="text-xl font-bold text-foreground">إضافة مستخدم جديد</h2>
              <button
                onClick={() => setShowAddModal(false)}
                className="text-muted-foreground hover:text-foreground"
              >
                <X size={24} />
              </button>
            </div>

            <form onSubmit={handleAddUser} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">
                  الاسم الكامل
                </label>
                <input
                  type="text"
                  value={newUser.full_name}
                  onChange={(e) => setNewUser({ ...newUser, full_name: e.target.value })}
                  className="w-full px-4 py-2 border border-border bg-background text-foreground rounded-md text-right focus:ring-2 focus:ring-amber-500 focus:border-transparent"
                  placeholder="أدخل الاسم الكامل"
                  data-testid="new-user-name"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-foreground mb-2">
                  البريد الإلكتروني
                </label>
                <input
                  type="email"
                  value={newUser.email}
                  onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
                  className="w-full px-4 py-2 border border-border bg-background text-foreground rounded-md text-right focus:ring-2 focus:ring-amber-500 focus:border-transparent"
                  placeholder="example@company.com"
                  dir="ltr"
                  data-testid="new-user-email"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-foreground mb-2">
                  كلمة المرور
                </label>
                <input
                  type="password"
                  value={newUser.password}
                  onChange={(e) => setNewUser({ ...newUser, password: e.target.value })}
                  className="w-full px-4 py-2 border border-border bg-background text-foreground rounded-md text-right focus:ring-2 focus:ring-amber-500 focus:border-transparent"
                  placeholder="أدخل كلمة المرور"
                  data-testid="new-user-password"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-foreground mb-2">
                  الصلاحية
                </label>
                <select
                  value={newUser.role}
                  onChange={(e) => setNewUser({ ...newUser, role: e.target.value })}
                  className="w-full px-4 py-2 border border-border bg-background text-foreground rounded-md text-right focus:ring-2 focus:ring-amber-500 focus:border-transparent"
                  data-testid="new-user-role"
                >
                  <option value="employee">موظف</option>
                  <option value="work_supervisor">مشرف عمل</option>
                  <option value="project_supervisor">مشرف مشروع</option>
                  <option value="general_manager">مدير عام</option>
                </select>
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 bg-amber-500 text-slate-900 py-3 rounded-md font-semibold hover:bg-amber-600 transition-colors disabled:opacity-50"
                  data-testid="submit-add-user"
                >
                  {submitting ? 'جاري الإضافة...' : 'إضافة المستخدم'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="flex-1 bg-muted text-foreground py-3 rounded-md font-semibold hover:bg-muted/80 transition-colors"
                >
                  إلغاء
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Confirm Modal */}
      {showConfirmModal && confirmAction && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50" data-testid="confirm-modal">
          <div className="bg-card rounded-lg border border-border shadow-xl w-full max-w-md mx-4" dir="rtl">
            <div className="flex items-center justify-between p-6 border-b border-border">
              <h2 className="text-xl font-bold text-foreground">
                {confirmAction.type === 'delete' ? 'تأكيد الحذف' : (confirmAction.currentStatus === 'suspended' ? 'تأكيد التفعيل' : 'تأكيد التعليق')}
              </h2>
              <button
                onClick={() => { setShowConfirmModal(false); setConfirmAction(null); }}
                className="text-muted-foreground hover:text-foreground"
              >
                <X size={24} />
              </button>
            </div>

            <div className="p-6">
              <div className={`p-4 rounded-lg mb-6 ${confirmAction.type === 'delete' ? 'bg-red-50' : 'bg-amber-50'}`}>
                <p className={`text-center text-lg ${confirmAction.type === 'delete' ? 'text-red-700' : 'text-amber-700'}`}>
                  {confirmAction.type === 'delete'
                    ? `هل أنت متأكد من حذف المستخدم "${confirmAction.userName}"؟`
                    : confirmAction.currentStatus === 'suspended'
                      ? `هل أنت متأكد من تفعيل حساب "${confirmAction.userName}"؟`
                      : `هل أنت متأكد من تعليق حساب "${confirmAction.userName}"؟`
                  }
                </p>
                {confirmAction.type === 'delete' && (
                  <p className="text-center text-sm text-red-600 mt-2">هذا الإجراء لا يمكن التراجع عنه!</p>
                )}
              </div>

              <div className="flex gap-3">
                <button
                  onClick={() => {
                    if (confirmAction.type === 'delete') {
                      deleteUser(confirmAction.userId, confirmAction.userName);
                    } else {
                      suspendUser(confirmAction.userId, confirmAction.userName);
                    }
                    setShowConfirmModal(false);
                    setConfirmAction(null);
                  }}
                  className={`flex-1 py-3 rounded-md font-semibold transition-colors ${confirmAction.type === 'delete'
                    ? 'bg-red-600 text-white hover:bg-red-700'
                    : confirmAction.currentStatus === 'suspended'
                      ? 'bg-green-600 text-white hover:bg-green-700'
                      : 'bg-amber-500 text-slate-900 hover:bg-amber-600'
                    }`}
                  data-testid="confirm-action-btn"
                >
                  {confirmAction.type === 'delete' ? 'نعم، احذف' : (confirmAction.currentStatus === 'suspended' ? 'نعم، فعّل' : 'نعم، علّق')}
                </button>
                <button
                  onClick={() => { setShowConfirmModal(false); setConfirmAction(null); }}
                  className="flex-1 bg-muted text-foreground py-3 rounded-md font-semibold hover:bg-muted/80 transition-colors"
                  data-testid="cancel-action-btn"
                >
                  لا، إلغاء
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Password Change Modal */}
      {showPasswordModal && selectedUserForPassword && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50" data-testid="password-modal">
          <div className="bg-card rounded-lg border border-border shadow-xl w-full max-w-md mx-4" dir="rtl">
            <div className="flex items-center justify-between p-6 border-b border-border">
              <h2 className="text-xl font-bold text-foreground flex items-center gap-2">
                <Key size={22} className="text-purple-500" />
                تغيير كلمة المرور
              </h2>
              <button
                onClick={() => { setShowPasswordModal(false); setSelectedUserForPassword(null); }}
                className="text-muted-foreground hover:text-foreground"
              >
                <X size={24} />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div className="bg-purple-500/10 p-4 rounded-lg">
                <p className="text-purple-500 text-center">
                  تغيير كلمة مرور: <span className="font-bold">{selectedUserForPassword.name}</span>
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-foreground mb-2">كلمة المرور الجديدة</label>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full px-4 py-3 border border-border bg-background text-foreground rounded-lg text-right focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                  placeholder="أدخل كلمة المرور الجديدة"
                  data-testid="new-password-input"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-foreground mb-2">تأكيد كلمة المرور</label>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full px-4 py-3 border border-border bg-background text-foreground rounded-lg text-right focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                  placeholder="أعد كتابة كلمة المرور"
                  data-testid="confirm-password-input"
                />
              </div>

              {newPassword && confirmPassword && newPassword !== confirmPassword && (
                <p className="text-red-600 text-sm">كلمتا المرور غير متطابقتين</p>
              )}

              {newPassword && newPassword.length < 6 && (
                <p className="text-amber-600 text-sm">كلمة المرور يجب أن تكون 6 أحرف على الأقل</p>
              )}

              <div className="flex gap-3 pt-2">
                <button
                  onClick={async () => {
                    if (newPassword !== confirmPassword) {
                      toast.error('كلمتا المرور غير متطابقتين');
                      return;
                    }
                    if (newPassword.length < 6) {
                      toast.error('كلمة المرور يجب أن تكون 6 أحرف على الأقل');
                      return;
                    }
                    setChangingPassword(true);
                    const success = await changeUserPassword(selectedUserForPassword.id, selectedUserForPassword.name, newPassword);
                    setChangingPassword(false);
                    if (success) {
                      setShowPasswordModal(false);
                      setSelectedUserForPassword(null);
                      setNewPassword('');
                      setConfirmPassword('');
                    }
                  }}
                  disabled={changingPassword || !newPassword || !confirmPassword || newPassword !== confirmPassword || newPassword.length < 6}
                  className="flex-1 bg-purple-600 text-white py-3 rounded-lg font-semibold hover:bg-purple-700 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                  data-testid="save-password-btn"
                >
                  {changingPassword ? (
                    <>
                      <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                      جاري الحفظ...
                    </>
                  ) : (
                    <>
                      <Key size={18} />
                      حفظ كلمة المرور
                    </>
                  )}
                </button>
                <button
                  onClick={() => { setShowPasswordModal(false); setSelectedUserForPassword(null); setNewPassword(''); setConfirmPassword(''); }}
                  className="flex-1 bg-muted text-foreground py-3 rounded-lg font-semibold hover:bg-muted/80 transition-colors"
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

const StatCard = ({ icon: Icon, title, value, color }) => {
  return (
    <div className="bg-card rounded-lg border border-border shadow-sm p-6">
      <div className="flex items-center justify-between mb-2">
        <div className={`${color} p-3 rounded-lg`}>
          <Icon className="text-white" size={24} />
        </div>
        <span className="text-sm text-muted-foreground">{title}</span>
      </div>
      <p className="text-2xl font-bold text-foreground font-number text-right">{value}</p>
    </div>
  );
};

export default UsersManagement;
