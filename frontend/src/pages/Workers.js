import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Users, Plus, Search, DollarSign, UserCheck, UserX, Edit, Trash2, Eye, X, Phone, MapPin, Flag, CreditCard, Star, Calendar, Upload, FileText, Download, UsersRound, UserPlus, UserMinus, Shield } from 'lucide-react';
import { toast } from 'sonner';
import { formatDate } from '../lib/utils';

function Workers() {
  const { API_URL, getAuthHeader, user } = useAuth();
  const navigate = useNavigate();
  const [workers, setWorkers] = useState([]);
  const [projects, setProjects] = useState([]);
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [projectFilter, setProjectFilter] = useState('all');
  const [showModal, setShowModal] = useState(null);
  const [selectedWorker, setSelectedWorker] = useState(null);
  const [activeTab, setActiveTab] = useState('workers');
  const [selectedProjectForGroups, setSelectedProjectForGroups] = useState('');
  const [showGroupModal, setShowGroupModal] = useState(false);
  const [showAddMemberModal, setShowAddMemberModal] = useState(false);
  const [showEditGroupModal, setShowEditGroupModal] = useState(false);
  const [selectedGroup, setSelectedGroup] = useState(null);
  const [newGroup, setNewGroup] = useState({ name: '', description: '', supervisor_id: '', start_date: '', estimated_end_date: '', project_id: '' });
  const [users, setUsers] = useState([]);
  const [memberSearchTerm, setMemberSearchTerm] = useState('');

  useEffect(() => {
    fetchData();
  }, []);

  async function fetchData() {
    try {
      const [workersRes, projectsRes, usersRes] = await Promise.all([
        axios.get(API_URL + '/workers', { headers: getAuthHeader() }),
        axios.get(API_URL + '/projects', { headers: getAuthHeader() }),
        axios.get(API_URL + '/users/list', { headers: getAuthHeader() })
      ]);
      setWorkers(workersRes.data);
      setProjects(projectsRes.data);
      setUsers(usersRes.data);

      // إذا كان هناك مشاريع، اختر الأول تلقائياً
      if (projectsRes.data.length > 0 && !selectedProjectForGroups) {
        setSelectedProjectForGroups(projectsRes.data[0].id);
        fetchGroups(projectsRes.data[0].id);
      }
    } catch (error) {
      toast.error('فشل في تحميل البيانات');
    } finally {
      setLoading(false);
    }
  }

  async function fetchGroups(projectId) {
    if (!projectId) {
      setGroups([]);
      return;
    }
    try {
      const res = await axios.get(`${API_URL}/groups?project_id=${projectId}`, { headers: getAuthHeader() });
      if (Array.isArray(res.data)) {
        setGroups(res.data);
      } else {
        setGroups([]);
      }
    } catch (error) {
      console.error('Fetch groups error:', error);
      setGroups([]);
      if (projectId) toast.error('فشل في تحميل الكروبات');
    }
  }

  // تحديث الكروبات عند تغيير المشروع المختار أو التويب
  useEffect(function () {
    if (activeTab === 'groups') {
      fetchGroups(selectedProjectForGroups);
    } else {
      setGroups([]); // تفريغ حالة الكروبات عند مغادرة التبويب لضمان العزل التام
    }
  }, [selectedProjectForGroups, activeTab]);

  async function deleteWorker(workerId, workerName) {
    if (!window.confirm('هل أنت متأكد من حذف "' + workerName + '"؟')) return;
    try {
      await axios.delete(API_URL + '/workers/' + workerId, { headers: getAuthHeader() });
      toast.success('تم الحذف بنجاح');
      fetchData();
    } catch (error) {
      toast.error('فشل في الحذف');
    }
  }

  async function toggleWorkerWage(workerId, currentState) {
    // تحديث فوري قبل الـ API (Optimistic Update)
    const newState = !currentState;
    setWorkers(function (prev) {
      return prev.map(function (w) {
        return w.id === workerId ? Object.assign({}, w, { wage_active: newState }) : w;
      });
    });
    try {
      const res = await axios.patch(API_URL + '/workers/' + workerId + '/toggle-wage', {}, { headers: getAuthHeader() });
      toast.success(res.data.message || (newState ? 'تم تفعيل احتساب الأجر' : 'تم إيقاف احتساب الأجر'));
    } catch (error) {
      // إرجاع الحالة السابقة عند الفشل
      setWorkers(function (prev) {
        return prev.map(function (w) {
          return w.id === workerId ? Object.assign({}, w, { wage_active: currentState }) : w;
        });
      });
      toast.error('فشل في تغيير حالة احتساب الأجر - تأكد من تشغيل السيرفر');
    }
  }

  async function createGroup(e) {
    e.preventDefault();
    const targetProjectId = newGroup.project_id || selectedProjectForGroups;
    if (!newGroup.name || !targetProjectId) {
      toast.error('يرجى إدخال اسم الكروب واختيار المشروع');
      return;
    }
    try {
      await axios.post(API_URL + '/groups', {
        project_id: targetProjectId,
        name: newGroup.name,
        description: newGroup.description,
        supervisor_id: newGroup.supervisor_id || null,
        start_date: newGroup.start_date || null,
        estimated_end_date: newGroup.estimated_end_date || null
      }, { headers: getAuthHeader() });
      toast.success('تم إنشاء الكروب بنجاح');
      setShowGroupModal(false);
      setNewGroup({ name: '', description: '', supervisor_id: '', start_date: '', estimated_end_date: '', project_id: '' });
      fetchGroups(selectedProjectForGroups);
    } catch (error) {
      toast.error('فشل في إنشاء الكروب');
    }
  }

  async function updateGroupProgress(groupId, progress) {
    try {
      await axios.put(API_URL + '/groups/' + groupId + '/progress?progress=' + progress, {}, { headers: getAuthHeader() });
      // تحديث محلي
      setGroups(groups.map(function (g) {
        if (g.id === groupId) {
          return Object.assign({}, g, { progress: progress, status: progress === 100 ? 'completed' : g.status });
        }
        return g;
      }));
    } catch (error) {
      toast.error(error.response?.data?.detail || 'فشل في تحديث نسبة الإنجاز');
    }
  }

  async function updateGroup(e) {
    e.preventDefault();
    if (!selectedGroup) return;
    try {
      await axios.put(API_URL + '/groups/' + selectedGroup.id, {
        name: selectedGroup.name,
        description: selectedGroup.description,
        supervisor_id: selectedGroup.supervisor_id,
        start_date: selectedGroup.start_date,
        estimated_end_date: selectedGroup.estimated_end_date,
        status: selectedGroup.status
      }, { headers: getAuthHeader() });
      toast.success('تم تحديث الكروب بنجاح');
      setShowEditGroupModal(false);
      setSelectedGroup(null);
      fetchGroups(selectedProjectForGroups);
    } catch (error) {
      toast.error('فشل في تحديث الكروب');
    }
  }

  async function deleteGroup(groupId, groupName) {
    if (!window.confirm('هل أنت متأكد من حذف كروب "' + groupName + '"؟')) return;
    try {
      await axios.delete(API_URL + '/groups/' + groupId, { headers: getAuthHeader() });
      toast.success('تم حذف الكروب');
      fetchGroups(selectedProjectForGroups);
    } catch (error) {
      toast.error('فشل في حذف الكروب');
    }
  }

  async function addMemberToGroup(memberId) {
    if (!selectedGroup) return;
    try {
      await axios.post(API_URL + '/groups/' + selectedGroup.id + '/members/' + memberId, {}, { headers: getAuthHeader() });
      toast.success('تم إضافة العضو للكروب');
      fetchData(); // تحديث الكل لضمان تحديث بيانات العامل (المشروع)
      fetchGroups(selectedProjectForGroups);
    } catch (error) {
      toast.error(error.response?.data?.detail || 'فشل في إضافة العضو');
    }
  }

  async function removeMemberFromGroup(groupId, workerId, workerName) {
    if (!window.confirm('هل تريد إزالة "' + workerName + '" من الكروب؟')) return;
    try {
      await axios.delete(API_URL + '/groups/' + groupId + '/members/' + workerId, { headers: getAuthHeader() });
      toast.success('تم إزالة العامل من الكروب');
      fetchGroups(selectedProjectForGroups);
    } catch (error) {
      toast.error('فشل في إزالة العامل');
    }
  }

  function getWorkerName(workerId) {
    const worker = workers.find(w => w.id === workerId);
    return worker ? worker.name : 'غير معروف';
  }

  function getSkillLabel(skill) {
    if (skill === 'excellent_plus') return 'ممتاز جداً';
    if (skill === 'excellent') return 'ممتاز';
    return 'عادي';
  }

  function getSkillColor(skill) {
    if (skill === 'excellent_plus') return 'bg-green-100 text-green-800';
    if (skill === 'excellent') return 'bg-blue-100 text-blue-800';
    return 'bg-slate-100 text-slate-800';
  }

  function getProjectName(projectId) {
    const proj = projects.find(function (p) { return p.id === projectId; });
    return proj ? proj.name : '-';
  }

  const filteredWorkers = workers.filter(function (w) {
    const matchSearch = !searchTerm ||
      (w.name && w.name.toLowerCase().indexOf(searchTerm.toLowerCase()) !== -1) ||
      (w.phone && w.phone.indexOf(searchTerm) !== -1);
    const matchProject = projectFilter === 'all' || w.project_id === projectFilter;
    return matchSearch && matchProject;
  });

  // الموظفين المتاحين للإضافة للكروب
  const getAvailableMembersForGroup = () => {
    if (!selectedGroup) return [];

    // العمال (جميع عمال الشركة)
    const availableWorkers = workers.filter(function (w) {
      return !selectedGroup.members?.includes(w.id);
    }).map(w => Object.assign({}, w, { group_member_type: 'worker' }));

    // الموظفين الإداريين (Users)
    const availableUsers = users.filter(function (u) {
      return u && u.id && u.role !== 'super_admin' && !selectedGroup.members?.includes(u.id);
    }).map(u => ({
      id: u.id,
      name: u.full_name,
      role: u.role,
      phone: u.phone || '',
      project_id: null,
      group_member_type: 'user'
    }));

    return [...availableWorkers, ...availableUsers];
  };

  const availableMembersForGroup = getAvailableMembersForGroup();

  // تصفية الموظفين المتاحين بناءً على مصطلح البحث
  const filteredAvailableWorkers = memberSearchTerm
    ? availableMembersForGroup.filter(function (w) {
      const term = memberSearchTerm.toLowerCase();
      return (
        (w.name && w.name.toLowerCase().includes(term)) ||
        (w.role && w.role.toLowerCase().includes(term)) ||
        (w.phone && w.phone.includes(term))
      );
    })
    : availableMembersForGroup;

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-amber-500"></div>
      </div>
    );
  }

  const activeWorkers = workers.filter(function (w) { return w.status === 'active'; });
  const wageEnabledWorkers = workers.filter(function (w) { return w.wage_active !== false; });
  const totalDailyRate = wageEnabledWorkers.reduce(function (sum, w) { return sum + (w.daily_rate || 0); }, 0);
  const canManageGroups = user && ['general_manager', 'project_supervisor', 'work_supervisor'].includes(user.role);

  return (
    <div className="p-6 space-y-6" dir="rtl" data-testid="workers-page">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-4xl font-bold text-foreground mb-2">إدارة الموظفين</h1>
          <p className="text-muted-foreground">إدارة جميع الموظفين والعمال والكروبات</p>
        </div>
        {activeTab === 'workers' ? (
          <button
            onClick={function () { setShowModal('add'); setSelectedWorker(null); }}
            className="flex items-center gap-2 bg-amber-500 text-slate-900 px-6 py-3 rounded-md font-semibold hover:bg-amber-400"
          >
            <Plus size={20} />
            <span>إضافة موظف</span>
          </button>
        ) : canManageGroups && (
          <button
            onClick={function () { setShowGroupModal(true); }}
            className="flex items-center gap-2 bg-purple-600 text-white px-6 py-3 rounded-md font-semibold hover:bg-purple-700"
          >
            <Plus size={20} />
            <span>إنشاء كروب</span>
          </button>
        )}
      </div>

      {/* Tabs */}
      <div className="bg-card rounded-lg border border-border shadow-sm">
        <div className="border-b border-border flex">
          <button
            onClick={function () { setActiveTab('workers'); }}
            className={'px-6 py-4 font-semibold transition-colors flex items-center gap-2 ' + (activeTab === 'workers' ? 'text-amber-600 border-b-2 border-amber-500' : 'text-muted-foreground hover:text-foreground')}
          >
            <Users size={20} />
            الموظفين
          </button>
          <button
            onClick={function () { setActiveTab('groups'); }}
            className={'px-6 py-4 font-semibold transition-colors flex items-center gap-2 ' + (activeTab === 'groups' ? 'text-purple-600 border-b-2 border-purple-500' : 'text-muted-foreground hover:text-foreground')}
          >
            <UsersRound size={20} />
            الكروبات
          </button>
        </div>
      </div>

      {activeTab === 'workers' && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <div className="bg-card rounded-lg border border-border shadow-sm p-6">
              <div className="flex items-center justify-between mb-2">
                <div className="bg-blue-500 p-3 rounded-lg"><Users className="text-white" size={24} /></div>
                <span className="text-sm text-muted-foreground">إجمالي الموظفين</span>
              </div>
              <p className="text-2xl font-bold text-foreground text-right">{workers.length}</p>
            </div>
            <div className="bg-card rounded-lg border border-border shadow-sm p-6">
              <div className="flex items-center justify-between mb-2">
                <div className="bg-green-500 p-3 rounded-lg"><UserCheck className="text-white" size={24} /></div>
                <span className="text-sm text-muted-foreground">النشطون</span>
              </div>
              <p className="text-2xl font-bold text-foreground text-right">{activeWorkers.length}</p>
            </div>
            <div className="bg-card rounded-lg border border-border shadow-sm p-6">
              <div className="flex items-center justify-between mb-2">
                <div className="bg-red-500 p-3 rounded-lg"><UserX className="text-white" size={24} /></div>
                <span className="text-sm text-muted-foreground">غير نشط</span>
              </div>
              <p className="text-2xl font-bold text-foreground text-right">{workers.length - activeWorkers.length}</p>
            </div>
            <div className="bg-card rounded-lg border border-border shadow-sm p-6">
              <div className="flex items-center justify-between mb-2">
                <div className="bg-amber-500 p-3 rounded-lg"><DollarSign className="text-white" size={24} /></div>
                <span className="text-sm text-muted-foreground">الأجور اليومية</span>
              </div>
              <p className="text-2xl font-bold text-foreground text-right">{totalDailyRate.toLocaleString()} د.ع</p>
            </div>
          </div>

          <div className="bg-card rounded-lg border border-border shadow-sm p-4">
            <div className="flex flex-col md:flex-row gap-4">
              <div className="flex-1 relative">
                <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 text-muted-foreground" size={20} />
                <input
                  type="text"
                  placeholder="بحث بالاسم أو الهاتف..."
                  value={searchTerm}
                  onChange={function (e) { setSearchTerm(e.target.value); }}
                  className="w-full pr-10 pl-4 py-2 border border-border rounded-md text-right bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>
              <select
                value={projectFilter}
                onChange={function (e) { setProjectFilter(e.target.value); }}
                className="px-4 py-2 border border-border rounded-md text-right bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-amber-500"
              >
                <option value="all">جميع المشاريع</option>
                {projects.map(function (p) {
                  return <option key={p.id} value={p.id}>{p.name}</option>;
                })}
              </select>
            </div>
          </div>

          <div className="bg-card rounded-lg border border-border shadow-sm overflow-hidden">
            <table className="w-full">
              <thead className="bg-muted border-b border-border text-foreground">
                <tr>
                  <th className="px-4 py-3 text-right text-sm font-semibold">الاسم</th>
                  <th className="px-4 py-3 text-right text-sm font-semibold">المهنة</th>
                  <th className="px-4 py-3 text-right text-sm font-semibold">المشروع</th>
                  <th className="px-4 py-3 text-right text-sm font-semibold">الهاتف</th>
                  <th className="px-4 py-3 text-right text-sm font-semibold">المهارة</th>
                  <th className="px-4 py-3 text-right text-sm font-semibold">الأجر</th>
                  <th className="px-4 py-3 text-right text-sm font-semibold">الحالة</th>
                  <th className="px-4 py-3 text-right text-sm font-semibold">احتساب الأجر</th>
                  <th className="px-4 py-3 text-right text-sm font-semibold">الإجراءات</th>
                </tr>
              </thead>
              <tbody>
                {filteredWorkers.length === 0 ? (
                  <tr>
                    <td colSpan="8" className="px-6 py-12 text-center text-muted-foreground">لا توجد نتائج</td>
                  </tr>
                ) : (
                  filteredWorkers.map(function (worker) {
                    return (
                      <tr key={worker.id} className="border-b border-border hover:bg-muted/50 transition-colors">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-slate-900 dark:bg-slate-700 text-white rounded-full flex items-center justify-center font-semibold">
                              {worker.name ? worker.name.charAt(0) : '?'}
                            </div>
                            <span className="font-medium text-foreground">{worker.name}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-muted-foreground">{worker.role}</td>
                        <td className="px-4 py-3 text-muted-foreground">{getProjectName(worker.project_id)}</td>
                        <td className="px-4 py-3 text-muted-foreground">{worker.phone || '-'}</td>
                        <td className="px-4 py-3">
                          <span className={'px-2 py-1 rounded-full text-xs font-semibold ' + getSkillColor(worker.skill_level)}>
                            {getSkillLabel(worker.skill_level)}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-amber-600 font-semibold">{(worker.daily_rate || 0).toLocaleString()} د.ع</td>
                        <td className="px-4 py-3">
                          <span className={'px-2 py-1 rounded-full text-xs font-semibold ' + (worker.status === 'active' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800')}>
                            {worker.status === 'active' ? 'نشط' : 'غير نشط'}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}>
                            {/* Toggle Switch */}
                            <label style={{ position: 'relative', display: 'inline-block', width: '46px', height: '26px', cursor: 'pointer', flexShrink: 0 }}>
                              <input
                                type="checkbox"
                                checked={worker.wage_active !== false}
                                onChange={function () { toggleWorkerWage(worker.id, worker.wage_active !== false); }}
                                style={{ opacity: 0, width: 0, height: 0, position: 'absolute' }}
                              />
                              {/* Track */}
                              <span style={{
                                position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
                                borderRadius: '13px',
                                backgroundColor: worker.wage_active !== false ? '#22c55e' : '#ef4444',
                                transition: 'background-color 0.25s ease',
                                boxShadow: 'inset 0 1px 3px rgba(0,0,0,0.2)'
                              }}>
                                {/* Thumb */}
                                <span style={{
                                  position: 'absolute',
                                  top: '3px',
                                  left: worker.wage_active !== false ? '23px' : '3px',
                                  width: '20px', height: '20px',
                                  borderRadius: '50%',
                                  backgroundColor: 'white',
                                  boxShadow: '0 2px 4px rgba(0,0,0,0.3)',
                                  transition: 'left 0.25s ease'
                                }} />
                              </span>
                            </label>
                            <span style={{ fontSize: '11px', fontWeight: '700', color: worker.wage_active !== false ? '#16a34a' : '#dc2626' }}>
                              {worker.wage_active !== false ? 'مفعّل' : 'موقوف'}
                            </span>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex gap-1">
                            <button onClick={function () { setSelectedWorker(worker); setShowModal('view'); }} className="p-2 bg-blue-50 text-blue-600 rounded hover:bg-blue-100">
                              <Eye size={16} />
                            </button>
                            <button onClick={function () { setSelectedWorker(worker); setShowModal('edit'); }} className="p-2 bg-amber-50 text-amber-600 rounded hover:bg-amber-100">
                              <Edit size={16} />
                            </button>
                            <button onClick={function () { deleteWorker(worker.id, worker.name); }} className="p-2 bg-red-50 text-red-600 rounded hover:bg-red-100">
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </>
      )}

      {/* Groups Tab */}
      {activeTab === 'groups' && (
        <div className="space-y-6">
          {/* Project Selector */}
          <div className="bg-white rounded-lg border border-slate-200 shadow-sm p-4">
            <div className="flex items-center gap-4">
              <label className="font-semibold text-slate-700">اختر المشروع:</label>
              <select
                value={selectedProjectForGroups}
                onChange={function (e) {
                  setSelectedProjectForGroups(e.target.value);
                }}
                className="flex-1 max-w-md px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500"
              >
                <option value="">-- اختر مشروع --</option>
                {projects.map(function (p) {
                  return <option key={p.id} value={p.id}>{p.name}</option>;
                })}
              </select>
            </div>
          </div>

          {/* Groups Grid */}
          {selectedProjectForGroups ? (
            groups.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {groups.map(function (group) {
                  const groupWorkers = workers.filter(function (w) {
                    return group.members && group.members.includes(w.id);
                  });
                  const isSupervisor = user && group.supervisor_id === user.id;
                  const canEditProgress = canManageGroups || isSupervisor;
                  const project = projects.find(p => p.id === group.project_id);
                  return (
                    <div key={group.id} className="bg-white rounded-lg border border-slate-200 shadow-sm overflow-hidden">
                      <div className="bg-gradient-to-l from-purple-600 to-purple-700 p-4 text-white">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <UsersRound size={24} />
                            <div>
                              <h3 className="font-bold text-lg">{group.name}</h3>
                              <div className="flex items-center gap-2 mt-1">
                                <span className="text-xs font-semibold px-2 py-0.5 bg-white/20 text-white rounded">
                                  {project ? project.name : 'مشروع غير معروف'}
                                </span>
                                {group.description && <p className="text-sm opacity-80">{group.description}</p>}
                              </div>
                            </div>
                          </div>
                          {canManageGroups && (
                            <div className="flex gap-2">
                              <button
                                onClick={function () { setSelectedGroup(group); setShowAddMemberModal(true); }}
                                className="p-2 bg-white/20 rounded-lg hover:bg-white/30"
                                title="إضافة عضو"
                              >
                                <UserPlus size={18} />
                              </button>
                              <button
                                onClick={function () { setSelectedGroup(group); setShowEditGroupModal(true); }}
                                className="p-2 bg-white/20 rounded-lg hover:bg-white/30"
                                title="تعديل الكروب"
                              >
                                <Edit size={18} />
                              </button>
                              <button
                                onClick={function () { deleteGroup(group.id, group.name); }}
                                className="p-2 bg-white/20 rounded-lg hover:bg-red-500"
                                title="حذف الكروب"
                              >
                                <Trash2 size={18} />
                              </button>
                            </div>
                          )}
                        </div>

                        {/* Progress Bar */}
                        <div className="mt-3">
                          <div className="flex items-center justify-between text-sm mb-1">
                            <span className="opacity-80">نسبة الإنجاز</span>
                            <span className="font-bold">{group.progress || 0}%</span>
                          </div>
                          <div className="w-full h-2 bg-white/30 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-white rounded-full transition-all duration-300"
                              style={{ width: (group.progress || 0) + '%' }}
                            ></div>
                          </div>
                        </div>
                      </div>

                      <div className="p-4">
                        {/* Group Info */}
                        <div className="grid grid-cols-2 gap-2 mb-3 text-xs">
                          <div className="flex items-center gap-1 text-slate-500">
                            <Calendar size={12} />
                            <span>أُنشئ: {group.created_at ? formatDate(group.created_at) : '-'}</span>
                          </div>
                          {group.start_date && (
                            <div className="flex items-center gap-1 text-green-600">
                              <Calendar size={12} />
                              <span>البدء: {group.start_date}</span>
                            </div>
                          )}
                          {group.estimated_end_date && (
                            <div className="flex items-center gap-1 text-amber-600">
                              <Calendar size={12} />
                              <span>الانتهاء: {group.estimated_end_date}</span>
                            </div>
                          )}
                          <div className="flex items-center gap-1">
                            <span className={'px-2 py-0.5 rounded-full text-xs font-semibold ' + (group.status === 'completed' ? 'bg-green-100 text-green-800' : group.status === 'paused' ? 'bg-amber-100 text-amber-800' : 'bg-blue-100 text-blue-800')}>
                              {group.status === 'completed' ? 'مكتمل' : group.status === 'paused' ? 'متوقف' : 'نشط'}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center justify-between mb-3 text-sm text-slate-600">
                          <span>{groupWorkers.length} أعضاء</span>
                          {group.supervisor_id && (
                            <span className="flex items-center gap-1 text-purple-600">
                              <Shield size={14} />
                              {users.find(function (u) { return u.id === group.supervisor_id; })?.full_name || '-'}
                            </span>
                          )}
                        </div>

                        {/* Progress Control for Supervisor */}
                        {canEditProgress && (
                          <div className="mb-3 p-3 bg-purple-50 rounded-lg">
                            <label className="text-xs font-semibold text-purple-700 mb-2 block">تحديث نسبة الإنجاز:</label>
                            <div className="flex items-center gap-2">
                              <input
                                type="range"
                                min="0"
                                max="100"
                                value={group.progress || 0}
                                onChange={function (e) { updateGroupProgress(group.id, parseInt(e.target.value)); }}
                                className="flex-1 h-2 accent-purple-600"
                              />
                              <span className="text-sm font-bold text-purple-700 w-12 text-center">{group.progress || 0}%</span>
                            </div>
                          </div>
                        )}

                        {groupWorkers.length > 0 ? (
                          <div className="space-y-2 max-h-40 overflow-y-auto">
                            {groupWorkers.map(function (w) {
                              return (
                                <div key={w.id} className="flex items-center justify-between p-2 bg-slate-50 rounded-lg">
                                  <div className="flex items-center gap-2">
                                    <div className="w-8 h-8 bg-purple-100 text-purple-700 rounded-full flex items-center justify-center font-semibold text-sm">
                                      {w.name.charAt(0)}
                                    </div>
                                    <span className="text-sm font-medium">{w.name}</span>
                                  </div>
                                  {canManageGroups && (
                                    <button
                                      onClick={function () { removeMemberFromGroup(group.id, w.id, w.name); }}
                                      className="p-1 text-red-500 hover:bg-red-50 rounded"
                                      title="إزالة من الكروب"
                                    >
                                      <UserMinus size={16} />
                                    </button>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        ) : (
                          <div className="text-center py-4 text-slate-400">
                            <Users size={32} className="mx-auto mb-2 opacity-50" />
                            <p className="text-sm">لا يوجد أعضاء</p>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="bg-white rounded-lg border border-slate-200 shadow-sm p-12 text-center">
                <UsersRound size={64} className="mx-auto text-slate-300 mb-4" />
                <h3 className="text-xl font-semibold text-slate-700 mb-2">لا توجد كروبات</h3>
                <p className="text-slate-500 mb-4">لم يتم إنشاء كروبات لهذا المشروع بعد</p>
                {canManageGroups && (
                  <button
                    onClick={function () { setShowGroupModal(true); }}
                    className="bg-purple-600 text-white px-6 py-3 rounded-lg font-semibold hover:bg-purple-700"
                  >
                    <Plus size={20} className="inline ml-2" />
                    إنشاء كروب جديد
                  </button>
                )}
              </div>
            )
          ) : (
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-8 text-center">
              <p className="text-amber-700">يرجى اختيار مشروع لعرض الكروبات</p>
            </div>
          )}
        </div >
      )}

      {/* Create Group Modal */}
      {
        showGroupModal && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" onClick={function () { setShowGroupModal(false); }}>
            <div className="bg-white rounded-lg shadow-xl w-full max-w-md mx-4" onClick={function (e) { e.stopPropagation(); }} dir="rtl">
              <div className="p-5 border-b border-slate-200 flex items-center justify-between">
                <h3 className="text-xl font-bold text-slate-900">إنشاء كروب جديد</h3>
                <button onClick={function () { setShowGroupModal(false); }} className="text-slate-400 hover:text-slate-600">
                  <X size={24} />
                </button>
              </div>
              <form onSubmit={createGroup} className="p-5 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">اختر المشروع *</label>
                  <select
                    value={newGroup.project_id || selectedProjectForGroups}
                    onChange={function (e) { setNewGroup(Object.assign({}, newGroup, { project_id: e.target.value })); }}
                    className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500"
                    required
                  >
                    <option value="">-- اختر المشروع --</option>
                    {projects.map(function (p) {
                      return <option key={p.id} value={p.id}>{p.name}</option>;
                    })}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">اسم الكروب *</label>
                  <input
                    type="text"
                    value={newGroup.name}
                    onChange={function (e) { setNewGroup(Object.assign({}, newGroup, { name: e.target.value })); }}
                    className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500"
                    placeholder="مثال: فريق البناء"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">الوصف</label>
                  <textarea
                    value={newGroup.description}
                    onChange={function (e) { setNewGroup(Object.assign({}, newGroup, { description: e.target.value })); }}
                    className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500"
                    rows="2"
                    placeholder="وصف الكروب..."
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">المشرف</label>
                  <select
                    value={newGroup.supervisor_id}
                    onChange={function (e) { setNewGroup(Object.assign({}, newGroup, { supervisor_id: e.target.value })); }}
                    className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500"
                  >
                    <option value="">-- بدون مشرف --</option>
                    {users.map(function (u) {
                      return <option key={u.id} value={u.id}>{u.full_name}</option>;
                    })}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">تاريخ البدء</label>
                    <input
                      type="date"
                      value={newGroup.start_date}
                      onChange={function (e) { setNewGroup(Object.assign({}, newGroup, { start_date: e.target.value })); }}
                      className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">تاريخ الانتهاء المتوقع</label>
                    <input
                      type="date"
                      value={newGroup.estimated_end_date}
                      onChange={function (e) { setNewGroup(Object.assign({}, newGroup, { estimated_end_date: e.target.value })); }}
                      className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500"
                    />
                  </div>
                </div>
                <div className="flex gap-3 pt-2">
                  <button type="submit" className="flex-1 bg-purple-600 text-white py-3 rounded-lg font-semibold hover:bg-purple-700">
                    إنشاء الكروب
                  </button>
                  <button type="button" onClick={function () { setShowGroupModal(false); }} className="flex-1 bg-slate-100 text-slate-700 py-3 rounded-lg font-semibold hover:bg-slate-200">
                    إلغاء
                  </button>
                </div>
              </form>
            </div>
          </div>
        )
      }

      {/* Edit Group Modal */}
      {
        showEditGroupModal && selectedGroup && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" onClick={function () { setShowEditGroupModal(false); setSelectedGroup(null); }}>
            <div className="bg-white rounded-lg shadow-xl w-full max-w-md mx-4" onClick={function (e) { e.stopPropagation(); }} dir="rtl">
              <div className="p-5 border-b border-slate-200 flex items-center justify-between">
                <h3 className="text-xl font-bold text-slate-900">تعديل الكروب</h3>
                <button onClick={function () { setShowEditGroupModal(false); setSelectedGroup(null); }} className="text-slate-400 hover:text-slate-600">
                  <X size={24} />
                </button>
              </div>
              <form onSubmit={updateGroup} className="p-5 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">اسم الكروب *</label>
                  <input
                    type="text"
                    value={selectedGroup.name}
                    onChange={function (e) { setSelectedGroup(Object.assign({}, selectedGroup, { name: e.target.value })); }}
                    className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">الوصف</label>
                  <textarea
                    value={selectedGroup.description || ''}
                    onChange={function (e) { setSelectedGroup(Object.assign({}, selectedGroup, { description: e.target.value })); }}
                    className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500"
                    rows="2"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">المشرف</label>
                  <select
                    value={selectedGroup.supervisor_id || ''}
                    onChange={function (e) { setSelectedGroup(Object.assign({}, selectedGroup, { supervisor_id: e.target.value })); }}
                    className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500"
                  >
                    <option value="">-- بدون مشرف --</option>
                    {users.map(function (u) {
                      return <option key={u.id} value={u.id}>{u.full_name}</option>;
                    })}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">تاريخ البدء</label>
                    <input
                      type="date"
                      value={selectedGroup.start_date || ''}
                      onChange={function (e) { setSelectedGroup(Object.assign({}, selectedGroup, { start_date: e.target.value })); }}
                      className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">الانتهاء المتوقع</label>
                    <input
                      type="date"
                      value={selectedGroup.estimated_end_date || ''}
                      onChange={function (e) { setSelectedGroup(Object.assign({}, selectedGroup, { estimated_end_date: e.target.value })); }}
                      className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">الحالة</label>
                  <select
                    value={selectedGroup.status || 'active'}
                    onChange={function (e) { setSelectedGroup(Object.assign({}, selectedGroup, { status: e.target.value })); }}
                    className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500"
                  >
                    <option value="active">نشط</option>
                    <option value="paused">متوقف</option>
                    <option value="completed">مكتمل</option>
                  </select>
                </div>
                <div className="flex gap-3 pt-2">
                  <button type="submit" className="flex-1 bg-purple-600 text-white py-3 rounded-lg font-semibold hover:bg-purple-700">
                    حفظ التغييرات
                  </button>
                  <button type="button" onClick={function () { setShowEditGroupModal(false); setSelectedGroup(null); }} className="flex-1 bg-slate-100 text-slate-700 py-3 rounded-lg font-semibold hover:bg-slate-200">
                    إلغاء
                  </button>
                </div>
              </form>
            </div>
          </div>
        )
      }

      {/* Add Member Modal */}
      {
        showAddMemberModal && selectedGroup && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" onClick={function () { setShowAddMemberModal(false); setSelectedGroup(null); setMemberSearchTerm(''); }}>
            <div className="bg-white rounded-lg shadow-xl w-full max-w-md mx-4" onClick={function (e) { e.stopPropagation(); }} dir="rtl">
              <div className="p-5 border-b border-slate-200 flex items-center justify-between">
                <div>
                  <h3 className="text-xl font-bold text-slate-900">إضافة عضو لـ "{selectedGroup.name}"</h3>
                  <p className="text-sm text-slate-500 mt-0.5">{availableMembersForGroup.length} موظف متاح</p>
                </div>
                <button onClick={function () { setShowAddMemberModal(false); setSelectedGroup(null); setMemberSearchTerm(''); }} className="text-slate-400 hover:text-slate-600">
                  <X size={24} />
                </button>
              </div>
              <div className="p-5">
                {/* Search Bar */}
                <div className="relative mb-3">
                  <Search className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                  <input
                    type="text"
                    placeholder="ابحث بالاسم أو المهنة أو الهاتف..."
                    value={memberSearchTerm}
                    onChange={function (e) { setMemberSearchTerm(e.target.value); }}
                    autoFocus
                    className="w-full pr-9 pl-4 py-2.5 border border-slate-300 rounded-lg text-right focus:ring-2 focus:ring-purple-500 focus:border-transparent text-sm"
                  />
                </div>

                {/* Count + Clear */}
                <div className="flex justify-between items-center mb-3">
                  <span className="text-xs text-slate-400">
                    {memberSearchTerm
                      ? `${filteredAvailableWorkers.length} نتيجة من ${availableMembersForGroup.length}`
                      : `${availableMembersForGroup.length} موظف متاح للإضافة`}
                  </span>
                  {memberSearchTerm && (
                    <button
                      onClick={function () { setMemberSearchTerm(''); }}
                      className="text-xs text-red-500 hover:text-red-700"
                    >
                      مسح البحث ✕
                    </button>
                  )}
                </div>

                {/* Workers List */}
                {filteredAvailableWorkers.length > 0 ? (
                  <div className="space-y-2 max-h-72 overflow-y-auto">
                    {filteredAvailableWorkers.map(function (w) {
                      const highlight = function (text) {
                        if (!memberSearchTerm || !text) return text;
                        const idx = text.toLowerCase().indexOf(memberSearchTerm.toLowerCase());
                        if (idx === -1) return text;
                        return React.createElement(
                          React.Fragment, null,
                          text.slice(0, idx),
                          React.createElement('mark', { className: 'bg-yellow-200 text-yellow-900 rounded px-0.5' }, text.slice(idx, idx + memberSearchTerm.length)),
                          text.slice(idx + memberSearchTerm.length)
                        );
                      };
                      return (
                        <div key={w.id} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg hover:bg-purple-50 border border-transparent hover:border-purple-200 transition-all">
                          <button
                            onClick={function () { addMemberToGroup(w.id); }}
                            className="bg-purple-600 text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-purple-700 flex items-center gap-1"
                          >
                            <UserPlus size={15} />
                            إضافة
                          </button>
                          <div className="flex items-center gap-3">
                            <div className="text-right">
                              <div className="flex items-center justify-end gap-2 mb-0.5">
                                <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded uppercase ${w.group_member_type === 'user' ? 'bg-blue-100 text-blue-700' : 'bg-green-100 text-green-700'}`}>
                                  {w.group_member_type === 'user' ? 'موظف' : 'عامل'}
                                </span>
                                <p className="font-medium text-slate-900">{highlight(w.name)}</p>
                              </div>
                              <p className="text-xs text-slate-500">
                                {highlight(w.role || 'عامل')}
                                {w.group_member_type === 'worker' && w.project_id && (
                                  <span className="text-purple-600 bg-purple-50 px-1.5 py-0.5 rounded mr-1">
                                    {getProjectName(w.project_id)}
                                  </span>
                                )}
                                {w.phone ? ' • ' + highlight(w.phone) : ''}
                              </p>
                            </div>
                            <div className={`w-10 h-10 ${w.group_member_type === 'user' ? 'bg-blue-100 text-blue-700' : 'bg-purple-100 text-purple-700'} rounded-full flex items-center justify-center font-semibold`}>
                              {w.name ? w.name.charAt(0) : '?'}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="text-center py-8 text-slate-500">
                    <Users size={40} className="mx-auto mb-3 opacity-40" />
                    <p>{memberSearchTerm ? 'لا توجد نتائج مطابقة للبحث' : 'جميع موظفي المشروع مضافين بالفعل'}</p>
                    {memberSearchTerm && <p className="text-sm text-slate-400 mt-1">جرب كلمة بحث مختلفة</p>}
                  </div>
                )}
              </div>
            </div>
          </div>
        )
      }

      {
        showModal === 'add' && (
          <WorkerFormModal mode="add" onClose={function () { setShowModal(null); }} onSuccess={function () { setShowModal(null); fetchData(); }} projects={projects} />
        )
      }
      {
        showModal === 'edit' && selectedWorker && (
          <WorkerFormModal mode="edit" worker={selectedWorker} onClose={function () { setShowModal(null); setSelectedWorker(null); }} onSuccess={function () { setShowModal(null); setSelectedWorker(null); fetchData(); }} projects={projects} />
        )
      }
      {
        showModal === 'view' && selectedWorker && (
          <WorkerViewModal worker={selectedWorker} projectName={getProjectName(selectedWorker.project_id)} onClose={function () { setShowModal(null); setSelectedWorker(null); }} onRefresh={fetchData} />
        )
      }
    </div >
  );
}

function WorkerFormModal(props) {
  const { API_URL, getAuthHeader } = useAuth();
  const mode = props.mode;
  const worker = props.worker;
  const onClose = props.onClose;
  const onSuccess = props.onSuccess;
  const projects = props.projects;

  const [projectId, setProjectId] = useState(worker ? worker.project_id : '');
  const [name, setName] = useState(worker ? worker.name : '');
  const [role, setRole] = useState(worker ? worker.role : '');
  const [dailyRate, setDailyRate] = useState(worker ? worker.daily_rate : '');
  const [joinedDate, setJoinedDate] = useState(worker ? worker.joined_date : new Date().toISOString().split('T')[0]);
  const [phone, setPhone] = useState(worker ? worker.phone || '' : '');
  const [address, setAddress] = useState(worker ? worker.address || '' : '');
  const [birthDate, setBirthDate] = useState(worker ? worker.birth_date || '' : '');
  const [nationality, setNationality] = useState(worker ? worker.nationality || '' : '');
  const [idNumber, setIdNumber] = useState(worker ? worker.id_number || '' : '');
  const [skillLevel, setSkillLevel] = useState(worker ? worker.skill_level || 'normal' : 'normal');
  const [status, setStatus] = useState(worker ? worker.status : 'active');
  const [employeeType, setEmployeeType] = useState(worker ? worker.employee_type || 'daily_wage' : 'daily_wage');
  const [monthlySalary, setMonthlySalary] = useState(worker ? worker.monthly_salary || '' : '');
  const [contractStartDate, setContractStartDate] = useState(worker ? worker.contract_start_date || '' : '');
  const [contractEndDate, setContractEndDate] = useState(worker ? worker.contract_end_date || '' : '');
  const [wageActive, setWageActive] = useState(worker ? (worker.wage_active !== undefined ? worker.wage_active : true) : true);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    try {
      var payload = {
        project_id: projectId,
        name: name,
        role: role,
        daily_rate: parseFloat(dailyRate) || 0,
        joined_date: joinedDate,
        phone: phone,
        address: address,
        birth_date: birthDate,
        nationality: nationality,
        id_number: idNumber,
        skill_level: skillLevel,
        status: status,
        employee_type: employeeType,
        monthly_salary: parseFloat(monthlySalary) || 0,
        contract_start_date: contractStartDate || null,
        contract_end_date: contractEndDate || null,
        wage_active: wageActive
      };
      if (mode === 'add') {
        await axios.post(API_URL + '/workers', payload, { headers: getAuthHeader() });
        toast.success('تم إضافة الموظف بنجاح');
      } else {
        await axios.put(API_URL + '/workers/' + worker.id, payload, { headers: getAuthHeader() });
        toast.success('تم تحديث البيانات بنجاح');
      }
      onSuccess();
    } catch (error) {
      toast.error(error.response && error.response.data ? error.response.data.detail : 'حدث خطأ');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" onClick={onClose}>
      <div className="bg-white rounded-lg shadow-lg max-w-3xl w-full max-h-[90vh] overflow-y-auto" onClick={function (e) { e.stopPropagation(); }}>
        <div className="p-6 border-b flex items-center justify-between sticky top-0 bg-white">
          <h2 className="text-2xl font-bold text-slate-900">{mode === 'add' ? 'إضافة موظف جديد' : 'تعديل بيانات الموظف'}</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600"><X size={24} /></button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4" dir="rtl">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-2">المشروع *</label>
              <select value={projectId} onChange={function (e) { setProjectId(e.target.value); }} className="w-full px-4 py-2 border rounded-md text-right" required>
                <option value="">اختر المشروع</option>
                {projects.map(function (p) { return <option key={p.id} value={p.id}>{p.name}</option>; })}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">الاسم الكامل *</label>
              <input type="text" value={name} onChange={function (e) { setName(e.target.value); }} className="w-full px-4 py-2 border rounded-md text-right" required />
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">المهنة *</label>
              <input type="text" value={role} onChange={function (e) { setRole(e.target.value); }} className="w-full px-4 py-2 border rounded-md text-right" required />
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">مستوى المهارة</label>
              <select value={skillLevel} onChange={function (e) { setSkillLevel(e.target.value); }} className="w-full px-4 py-2 border rounded-md text-right">
                <option value="excellent_plus">ممتاز جداً</option>
                <option value="excellent">ممتاز</option>
                <option value="normal">عادي</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">رقم الهاتف</label>
              <input type="tel" value={phone} onChange={function (e) { setPhone(e.target.value); }} className="w-full px-4 py-2 border rounded-md text-right" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">الجنسية</label>
              <input type="text" value={nationality} onChange={function (e) { setNationality(e.target.value); }} className="w-full px-4 py-2 border rounded-md text-right" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">رقم الهوية</label>
              <input type="text" value={idNumber} onChange={function (e) { setIdNumber(e.target.value); }} className="w-full px-4 py-2 border rounded-md text-right" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">تاريخ الميلاد</label>
              <input type="date" value={birthDate} onChange={function (e) { setBirthDate(e.target.value); }} className="w-full px-4 py-2 border rounded-md text-right" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">نوع الموظف *</label>
              <select value={employeeType} onChange={function (e) { setEmployeeType(e.target.value); }} className="w-full px-4 py-2 border rounded-md text-right">
                <option value="daily_wage">أجر يومي</option>
                <option value="contract">عقد زمني</option>
              </select>
            </div>

            {employeeType === 'daily_wage' && (
              <div>
                <label className="block text-sm font-medium mb-2">الأجر اليومي (د.ع) *</label>
                <input type="number" value={dailyRate} onChange={function (e) { setDailyRate(e.target.value); }} className="w-full px-4 py-2 border rounded-md text-right" required min="0" />
              </div>
            )}

            {employeeType === 'contract' && (
              <>
                <div>
                  <label className="block text-sm font-medium mb-2">الراتب الشهري (د.ع) *</label>
                  <input type="number" value={monthlySalary} onChange={function (e) { setMonthlySalary(e.target.value); }} className="w-full px-4 py-2 border rounded-md text-right" required min="0" />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2">بداية العقد</label>
                  <input type="date" value={contractStartDate} onChange={function (e) { setContractStartDate(e.target.value); }} className="w-full px-4 py-2 border rounded-md text-right" />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2">نهاية العقد</label>
                  <input type="date" value={contractEndDate} onChange={function (e) { setContractEndDate(e.target.value); }} className="w-full px-4 py-2 border rounded-md text-right" />
                </div>
              </>
            )}

            <div>
              <label className="block text-sm font-medium mb-2">تاريخ الانضمام *</label>
              <input type="date" value={joinedDate} onChange={function (e) { setJoinedDate(e.target.value); }} className="w-full px-4 py-2 border rounded-md text-right" required />
            </div>
            <div className="md:col-span-2">
              <label className="block text-sm font-medium mb-2">العنوان</label>
              <textarea value={address} onChange={function (e) { setAddress(e.target.value); }} className="w-full px-4 py-2 border rounded-md text-right" rows="2" />
            </div>
            {mode === 'edit' && (
              <div>
                <label className="block text-sm font-medium mb-2">الحالة</label>
                <select value={status} onChange={function (e) { setStatus(e.target.value); }} className="w-full px-4 py-2 border rounded-md text-right">
                  <option value="active">نشط</option>
                  <option value="inactive">غير نشط</option>
                </select>
              </div>
            )}
            {/* خانة تفعيل احتساب الأجر */}
            <div className="md:col-span-2">
              <div className="flex items-center justify-between p-4 rounded-lg border" style={{ backgroundColor: wageActive ? '#f0fdf4' : '#fff1f2', borderColor: wageActive ? '#86efac' : '#fca5a5' }}>
                <div className="flex-1">
                  <p className="font-semibold text-slate-800">احتساب الأجر اليومي في المالية</p>
                  <p className="text-sm text-slate-500 mt-0.5">عند التفعيل، يُحتسب أجر هذا العامل تلقائياً في قسم رواتب العمال بقسم المالية</p>
                </div>
                <div className="flex flex-col items-center gap-1 mr-4">
                  <button
                    type="button"
                    onClick={function () { setWageActive(!wageActive); }}
                    style={{
                      position: 'relative',
                      display: 'inline-flex',
                      height: '28px',
                      width: '52px',
                      alignItems: 'center',
                      borderRadius: '9999px',
                      border: 'none',
                      cursor: 'pointer',
                      transition: 'background-color 0.3s ease',
                      backgroundColor: wageActive ? '#22c55e' : '#ef4444',
                      flexShrink: 0
                    }}
                  >
                    <span style={{
                      display: 'inline-block',
                      height: '22px',
                      width: '22px',
                      borderRadius: '9999px',
                      backgroundColor: 'white',
                      boxShadow: '0 1px 4px rgba(0,0,0,0.3)',
                      transition: 'transform 0.3s ease',
                      transform: wageActive ? 'translateX(27px)' : 'translateX(3px)'
                    }} />
                  </button>
                  <span style={{ fontSize: '11px', fontWeight: '700', color: wageActive ? '#16a34a' : '#dc2626' }}>
                    {wageActive ? 'مفعّل' : 'موقوف'}
                  </span>
                </div>
              </div>
            </div>
          </div>
          <div className="flex gap-3 pt-4">
            <button type="submit" disabled={loading} className="flex-1 bg-amber-500 text-slate-900 py-3 rounded-md font-semibold hover:bg-amber-400 disabled:opacity-50">
              {loading ? 'جاري الحفظ...' : (mode === 'add' ? 'إضافة الموظف' : 'حفظ التغييرات')}
            </button>
            <button type="button" onClick={onClose} className="flex-1 bg-slate-100 text-slate-700 py-3 rounded-md font-semibold hover:bg-slate-200">إلغاء</button>
          </div>
        </form>
      </div>
    </div>
  );
}

function WorkerViewModal(props) {
  var worker = props.worker;
  var projectName = props.projectName;
  var onClose = props.onClose;
  var onRefresh = props.onRefresh;
  var { API_URL, getAuthHeader } = useAuth();

  var [uploading, setUploading] = useState(false);
  var [documents, setDocuments] = useState(worker.documents || []);
  var [showUploadModal, setShowUploadModal] = useState(false);
  var [selectedDocType, setSelectedDocType] = useState('id_card');
  var [selectedFile, setSelectedFile] = useState(null);

  async function uploadDoc() {
    if (!selectedFile) {
      toast.error('يرجى اختيار ملف');
      return;
    }
    setUploading(true);
    var formData = new FormData();
    formData.append('file', selectedFile);
    try {
      var res = await axios.post(
        API_URL + '/workers/' + worker.id + '/upload-document?document_type=' + selectedDocType,
        formData,
        { headers: Object.assign({}, getAuthHeader(), { 'Content-Type': 'multipart/form-data' }) }
      );
      toast.success('تم رفع الوثيقة بنجاح');
      // تحديث قائمة الوثائق محلياً
      setDocuments([...documents, res.data.document]);
      setShowUploadModal(false);
      setSelectedFile(null);
      onRefresh();
    } catch (e) {
      toast.error(e.response && e.response.data ? e.response.data.detail : 'فشل في رفع الوثيقة');
    } finally {
      setUploading(false);
    }
  }

  async function deleteDoc(docId) {
    if (!window.confirm('هل أنت متأكد من حذف هذه الوثيقة؟')) return;
    try {
      await axios.delete(API_URL + '/workers/' + worker.id + '/documents/' + docId + '/remove', { headers: getAuthHeader() });
      toast.success('تم حذف الوثيقة');
      setDocuments(documents.filter(function (d) { return d.id !== docId; }));
      onRefresh();
    } catch (e) {
      toast.error('فشل في حذف الوثيقة');
    }
  }

  async function downloadDoc(doc) {
    try {
      var res = await axios.get(API_URL + '/workers/' + worker.id + '/documents/' + doc.id + '/download', { headers: getAuthHeader() });
      // تحويل Base64 إلى ملف وتحميله
      var link = document.createElement('a');
      link.href = 'data:' + res.data.file_type + ';base64,' + res.data.file_data;
      link.download = res.data.filename;
      link.click();
    } catch (e) {
      // إذا كان الملف على Drive، افتح الرابط
      if (doc.link) {
        window.open(doc.link, '_blank');
      } else {
        toast.error('فشل في تحميل الوثيقة');
      }
    }
  }

  function getDocTypeLabel(type) {
    var types = {
      'id_card': 'بطاقة الهوية',
      'passport': 'جواز السفر',
      'certificate': 'شهادة',
      'contract': 'عقد عمل',
      'other': 'أخرى'
    };
    return types[type] || type;
  }

  function getDocTypeIcon(type) {
    if (type === 'id_card' || type === 'passport') return '🪪';
    if (type === 'certificate') return '📜';
    if (type === 'contract') return '📋';
    return '📄';
  }

  function getAge(birth) {
    if (!birth) return null;
    var today = new Date();
    var b = new Date(birth);
    var age = today.getFullYear() - b.getFullYear();
    var m = today.getMonth() - b.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < b.getDate())) age--;
    return age;
  }

  function getSkillLabel(s) {
    if (s === 'excellent_plus') return 'ممتاز جداً';
    if (s === 'excellent') return 'ممتاز';
    return 'عادي';
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" onClick={onClose}>
      <div className="bg-white rounded-lg shadow-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto" onClick={function (e) { e.stopPropagation(); }}>
        <div className="p-6 border-b flex items-center justify-between sticky top-0 bg-white">
          <h2 className="text-2xl font-bold text-slate-900">تفاصيل الموظف</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600"><X size={24} /></button>
        </div>
        <div className="p-6 space-y-6" dir="rtl">
          <div className="flex items-center gap-4">
            <div className="w-20 h-20 bg-slate-900 text-white rounded-full flex items-center justify-center text-3xl font-bold">
              {worker.name ? worker.name.charAt(0) : '?'}
            </div>
            <div>
              <h3 className="text-2xl font-bold">{worker.name}</h3>
              <p className="text-slate-600">{worker.role}</p>
              <div className="flex gap-2 mt-1">
                <span className={'px-2 py-1 rounded-full text-xs font-semibold ' + (worker.status === 'active' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800')}>
                  {worker.status === 'active' ? 'نشط' : 'غير نشط'}
                </span>
                <span className="px-2 py-1 rounded-full text-xs font-semibold bg-blue-100 text-blue-800">
                  <Star size={12} className="inline ml-1" />{getSkillLabel(worker.skill_level)}
                </span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 bg-slate-50 rounded-lg p-4 text-sm">
            <div><span className="text-slate-500">المشروع:</span> <span className="font-medium">{projectName}</span></div>
            <div><span className="text-slate-500">الأجر اليومي:</span> <span className="font-medium text-amber-600">{(worker.daily_rate || 0).toLocaleString()} د.ع</span></div>
            <div><span className="text-slate-500">الهاتف:</span> <span className="font-medium">{worker.phone || '-'}</span></div>
            <div><span className="text-slate-500">الجنسية:</span> <span className="font-medium">{worker.nationality || '-'}</span></div>
            <div><span className="text-slate-500">رقم الهوية:</span> <span className="font-medium">{worker.id_number || '-'}</span></div>
            <div><span className="text-slate-500">تاريخ الميلاد:</span> <span className="font-medium">{worker.birth_date ? worker.birth_date + ' (' + getAge(worker.birth_date) + ' سنة)' : '-'}</span></div>
            <div className="col-span-2"><span className="text-slate-500">العنوان:</span> <span className="font-medium">{worker.address || '-'}</span></div>
          </div>

          {/* قسم الوثائق */}
          <div className="space-y-4 border-t border-slate-200 pt-4">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold flex items-center gap-2 text-lg">
                <FileText size={22} className="text-amber-500" />
                وثائق الموظف
              </h3>
              <button
                onClick={function () { setShowUploadModal(true); }}
                className="flex items-center gap-2 bg-amber-500 text-slate-900 px-4 py-2 rounded-md font-semibold hover:bg-amber-400 transition-colors"
                data-testid="upload-document-btn"
              >
                <Upload size={16} />
                رفع وثيقة
              </button>
            </div>

            {documents.length > 0 ? (
              <div className="grid grid-cols-1 gap-3">
                {documents.map(function (doc, i) {
                  return (
                    <div key={doc.id || i} className="flex items-center justify-between p-4 bg-gradient-to-l from-slate-50 to-white border border-slate-200 rounded-lg hover:shadow-sm transition-shadow">
                      <div className="flex items-center gap-3">
                        <span className="text-2xl">{getDocTypeIcon(doc.type)}</span>
                        <div>
                          <p className="font-semibold text-slate-900">{doc.name}</p>
                          <p className="text-xs text-slate-500">
                            {getDocTypeLabel(doc.type)} • {doc.uploaded_at ? formatDate(doc.uploaded_at) : ''}
                          </p>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <button
                          onClick={function () { downloadDoc(doc); }}
                          className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                          title="تحميل/عرض"
                        >
                          <Eye size={18} />
                        </button>
                        <button
                          onClick={function () { deleteDoc(doc.id); }}
                          className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                          title="حذف"
                        >
                          <Trash2 size={18} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="text-center py-10 bg-slate-50 rounded-lg border-2 border-dashed border-slate-200">
                <FileText className="mx-auto text-slate-300 mb-3" size={48} />
                <p className="text-slate-500 mb-2">لا توجد وثائق مرفوعة</p>
                <p className="text-xs text-slate-400">اضغط على رفع وثيقة لإضافة وثائق الموظف</p>
              </div>
            )}
          </div>

          {/* نافذة رفع الوثيقة */}
          {showUploadModal && (
            <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[60]" onClick={function () { setShowUploadModal(false); }}>
              <div className="bg-white rounded-lg shadow-xl w-full max-w-md mx-4" onClick={function (e) { e.stopPropagation(); }} dir="rtl">
                <div className="p-5 border-b border-slate-200 flex items-center justify-between">
                  <h3 className="text-xl font-bold text-slate-900">رفع وثيقة جديدة</h3>
                  <button onClick={function () { setShowUploadModal(false); }} className="text-slate-400 hover:text-slate-600">
                    <X size={24} />
                  </button>
                </div>
                <div className="p-5 space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">نوع الوثيقة</label>
                    <select
                      value={selectedDocType}
                      onChange={function (e) { setSelectedDocType(e.target.value); }}
                      className="w-full px-4 py-3 border border-slate-300 rounded-lg text-right focus:ring-2 focus:ring-amber-500"
                    >
                      <option value="id_card">🪪 بطاقة الهوية</option>
                      <option value="passport">🪪 جواز السفر</option>
                      <option value="certificate">📜 شهادة</option>
                      <option value="contract">📋 عقد عمل</option>
                      <option value="other">📄 أخرى</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">الملف</label>
                    {selectedFile ? (
                      <div className="flex items-center justify-between p-3 bg-green-50 border border-green-200 rounded-lg">
                        <div className="flex items-center gap-2">
                          <FileText className="text-green-600" size={20} />
                          <span className="text-sm font-medium text-green-800">{selectedFile.name}</span>
                        </div>
                        <button
                          type="button"
                          onClick={function () { setSelectedFile(null); }}
                          className="text-red-500 hover:text-red-700"
                        >
                          <X size={18} />
                        </button>
                      </div>
                    ) : (
                      <label className="flex flex-col items-center justify-center gap-2 px-6 py-8 bg-slate-50 border-2 border-dashed border-slate-300 rounded-lg cursor-pointer hover:bg-slate-100 transition-colors">
                        <Upload size={32} className="text-slate-400" />
                        <span className="text-sm text-slate-600">اضغط لاختيار ملف</span>
                        <span className="text-xs text-slate-400">PDF, صور</span>
                        <input
                          type="file"
                          className="hidden"
                          accept="image/*,.pdf,.doc,.docx"
                          onChange={function (e) {
                            if (e.target.files && e.target.files[0]) {
                              setSelectedFile(e.target.files[0]);
                            }
                          }}
                        />
                      </label>
                    )}
                  </div>
                  <div className="flex gap-3 pt-2">
                    <button
                      type="button"
                      onClick={uploadDoc}
                      disabled={uploading || !selectedFile}
                      className="flex-1 bg-amber-500 text-slate-900 py-3 rounded-lg font-semibold hover:bg-amber-400 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                    >
                      {uploading ? (
                        <>
                          <div className="w-5 h-5 border-2 border-slate-900 border-t-transparent rounded-full animate-spin"></div>
                          جاري الرفع...
                        </>
                      ) : (
                        <>
                          <Upload size={18} />
                          رفع الوثيقة
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={function () { setShowUploadModal(false); setSelectedFile(null); }}
                      className="flex-1 bg-slate-100 text-slate-700 py-3 rounded-lg font-semibold hover:bg-slate-200 transition-colors"
                    >
                      إلغاء
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default Workers;
