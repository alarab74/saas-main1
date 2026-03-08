import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import axios from 'axios';
import { Users, Plus, UserPlus, UserMinus, Shield, ArrowRight, Trash2, X, Search } from 'lucide-react';
import { toast } from 'sonner';

const WorkerGroups = () => {
  const { projectId } = useParams();
  const navigate = useNavigate();
  const { API_URL, getAuthHeader, user } = useAuth();
  const [groups, setGroups] = useState([]);
  const [workers, setWorkers] = useState([]);
  const [users, setUsers] = useState([]);
  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showAddMemberModal, setShowAddMemberModal] = useState(false);
  const [selectedGroup, setSelectedGroup] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [newGroup, setNewGroup] = useState({ name: '', description: '', supervisor_id: '' });
  const [submitting, setSubmitting] = useState(false);

  const canManageGroups = user && ['general_manager', 'project_supervisor', 'work_supervisor'].includes(user.role);

  const fetchData = useCallback(async () => {
    try {
      const headers = getAuthHeader();
      const groupsRes = await axios.get(`${API_URL}/groups?project_id=${projectId}`, { headers });
      const workersRes = await axios.get(`${API_URL}/workers?project_id=${projectId}`, { headers });
      const usersRes = await axios.get(`${API_URL}/users/list`, { headers });
      const projectRes = await axios.get(`${API_URL}/projects/${projectId}`, { headers });

      setGroups(groupsRes.data || []);
      setWorkers(workersRes.data || []);
      setUsers(usersRes.data || []);
      setProject(projectRes.data);
    } catch (error) {
      toast.error('فشل في تحميل البيانات');
    } finally {
      setLoading(false);
    }
  }, [API_URL, getAuthHeader, projectId]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const createGroup = async (e) => {
    e.preventDefault();
    if (!newGroup.name) {
      toast.error('يرجى إدخال اسم الكروب');
      return;
    }

    setSubmitting(true);
    try {
      await axios.post(`${API_URL}/groups`, {
        project_id: projectId,
        ...newGroup
      }, { headers: getAuthHeader() });
      toast.success('تم إنشاء الكروب بنجاح');
      setShowCreateModal(false);
      setNewGroup({ name: '', description: '', supervisor_id: '' });
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'فشل في إنشاء الكروب');
    } finally {
      setSubmitting(false);
    }
  };

  const deleteGroup = async (groupId) => {
    if (!window.confirm('هل أنت متأكد من حذف هذا الكروب؟')) return;

    try {
      await axios.delete(`${API_URL}/groups/${groupId}`, { headers: getAuthHeader() });
      toast.success('تم حذف الكروب بنجاح');
      fetchData();
    } catch (error) {
      toast.error('فشل في حذف الكروب');
    }
  };

  const removeMember = async (groupId, workerId) => {
    try {
      await axios.delete(`${API_URL}/groups/${groupId}/members/${workerId}`, { headers: getAuthHeader() });
      toast.success('تم إزالة العامل من الكروب');
      fetchData();
    } catch (error) {
      toast.error('فشل في إزالة العامل');
    }
  };

  const addMember = async (groupId, workerId) => {
    try {
      await axios.post(`${API_URL}/groups/${groupId}/members/${workerId}`, {}, { headers: getAuthHeader() });
      toast.success('تم إضافة العامل للكروب');
      fetchData();
      setShowAddMemberModal(false);
    } catch (error) {
      toast.error('فشل في إضافة العامل');
    }
  };

  const getAvailableWorkers = () => {
    if (!selectedGroup) return [];
    const memberIds = selectedGroup.members || [];

    // Site workers
    const availableWorkers = workers.filter(w => !memberIds.includes(w.id)).map(w => ({
      ...w,
      type: 'worker'
    }));

    // Office employees (Users)
    const availableUsers = users.filter(u =>
      u && u.id && !memberIds.includes(u.id) && u.role !== 'super_admin'
    ).map(u => ({
      id: u.id,
      name: u.full_name,
      role: u.role,
      type: 'user'
    }));

    return [...availableWorkers, ...availableUsers];
  };

  const getFilteredWorkers = () => {
    const available = getAvailableWorkers();
    if (!searchTerm) return available;
    const term = searchTerm.toLowerCase();
    return available.filter(w =>
      (w.name && w.name.toLowerCase().includes(term)) ||
      (w.role && w.role.toLowerCase().includes(term)) ||
      (w.specialty && w.specialty.toLowerCase().includes(term)) ||
      (w.phone && w.phone.toLowerCase().includes(term))
    );
  };

  const supervisors = users.filter(u =>
    u && u.role && ['general_manager', 'project_supervisor', 'work_supervisor'].includes(u.role)
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#F59E0B]"></div>
      </div>
    );
  }

  const totalMembers = groups.reduce((sum, g) => sum + (g.member_count || 0), 0);

  return (
    <div className="p-6 space-y-6" dir="rtl" data-testid="worker-groups-page">
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center gap-4">
          <button
            onClick={() => navigate(`/projects/${projectId}`)}
            className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
            data-testid="back-btn"
          >
            <ArrowRight size={24} />
          </button>
          <div>
            <h1 className="text-4xl font-bold text-[#0F172A] mb-2" style={{ fontFamily: 'IBM Plex Sans Arabic' }}>
              كروبات العمل
            </h1>
            <p className="text-slate-600">مشروع: {project?.name || ''}</p>
          </div>
        </div>
        {canManageGroups && (
          <button
            onClick={() => setShowCreateModal(true)}
            className="flex items-center gap-2 bg-[#F59E0B] text-[#0F172A] px-6 py-3 rounded-lg font-semibold hover:bg-[#F59E0B]/90 transition-colors shadow-sm focus:ring-2 focus:ring-[#0F172A] focus:ring-offset-2"
            data-testid="create-group-btn"
          >
            <Plus size={20} />
            إنشاء كروب
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-card rounded-lg border border-border shadow-sm p-6 relative overflow-hidden">
          <div className="absolute top-0 left-0 w-1 h-full bg-blue-500"></div>
          <div className="flex items-start justify-between">
            <div className="text-right flex-1">
              <p className="text-sm text-muted-foreground mb-1">عدد الكروبات</p>
              <h3 className="text-2xl font-bold text-foreground mb-1 font-number">{groups.length}</h3>
              <p className="text-xs text-muted-foreground">كروب عمل نشط</p>
            </div>
            <div className="bg-blue-50 text-blue-600 p-3 rounded-lg">
              <Users size={24} />
            </div>
          </div>
        </div>

        <div className="bg-card rounded-lg border border-border shadow-sm p-6 relative overflow-hidden">
          <div className="absolute top-0 left-0 w-1 h-full bg-green-500"></div>
          <div className="flex items-start justify-between">
            <div className="text-right flex-1">
              <p className="text-sm text-muted-foreground mb-1">إجمالي العمال</p>
              <h3 className="text-2xl font-bold text-foreground mb-1 font-number">{workers.length}</h3>
              <p className="text-xs text-muted-foreground">على مستوى المشروع</p>
            </div>
            <div className="bg-green-50 text-green-600 p-3 rounded-lg">
              <UserPlus size={24} />
            </div>
          </div>
        </div>

        <div className="bg-card rounded-lg border border-border shadow-sm p-6 relative overflow-hidden">
          <div className="absolute top-0 left-0 w-1 h-full bg-purple-500"></div>
          <div className="flex items-start justify-between">
            <div className="text-right flex-1">
              <p className="text-sm text-muted-foreground mb-1">عمال في كروبات</p>
              <h3 className="text-2xl font-bold text-foreground mb-1 font-number">{totalMembers}</h3>
              <p className="text-xs text-muted-foreground">عامل منظم</p>
            </div>
            <div className="bg-purple-50 text-purple-600 p-3 rounded-lg">
              <Shield size={24} />
            </div>
          </div>
        </div>
      </div>

      <div className="space-y-6">
        {groups.length === 0 ? (
          <div className="bg-white rounded-lg border border-slate-200 shadow-sm p-12 text-center">
            <Users className="mx-auto text-slate-300 mb-4" size={64} />
            <h3 className="text-xl font-semibold text-slate-600 mb-2">لا توجد كروبات</h3>
            <p className="text-slate-500 mb-4">قم بإنشاء كروب جديد لتنظيم العمال</p>
            {canManageGroups && (
              <button
                onClick={() => setShowCreateModal(true)}
                className="bg-[#F59E0B] text-[#0F172A] px-6 py-2 rounded-lg font-semibold hover:bg-[#F59E0B]/90 transition-colors"
              >
                إنشاء كروب
              </button>
            )}
          </div>
        ) : (
          <GroupsList
            groups={groups}
            canManageGroups={canManageGroups}
            onDeleteGroup={deleteGroup}
            onAddMember={(group) => {
              setSelectedGroup(group);
              setShowAddMemberModal(true);
            }}
            onRemoveMember={removeMember}
          />
        )}
      </div>

      {showCreateModal && (
        <CreateGroupModal
          newGroup={newGroup}
          setNewGroup={setNewGroup}
          supervisors={supervisors}
          submitting={submitting}
          onSubmit={createGroup}
          onClose={() => setShowCreateModal(false)}
        />
      )}

      {showAddMemberModal && selectedGroup && (
        <AddMemberModal
          selectedGroup={selectedGroup}
          searchTerm={searchTerm}
          setSearchTerm={setSearchTerm}
          filteredWorkers={getFilteredWorkers()}
          availableCount={getAvailableWorkers().length}
          onAddMember={addMember}
          onClose={() => {
            setShowAddMemberModal(false);
            setSearchTerm('');
          }}
        />
      )}
    </div>
  );
};

const GroupsList = ({ groups, canManageGroups, onDeleteGroup, onAddMember, onRemoveMember }) => {
  return (
    <>
      {groups.map((group) => (
        <GroupCard
          key={group.id}
          group={group}
          canManageGroups={canManageGroups}
          onDelete={() => onDeleteGroup(group.id)}
          onAddMember={() => onAddMember(group)}
          onRemoveMember={onRemoveMember}
        />
      ))}
    </>
  );
};

const GroupCard = ({ group, canManageGroups, onDelete, onAddMember, onRemoveMember }) => {
  const members = group.member_details || [];

  return (
    <div className="bg-card rounded-lg border border-border shadow-sm overflow-hidden transition-all hover:shadow-md" data-testid={`group-${group.id}`}>
      <div className="p-6 border-b border-border flex items-start justify-between bg-white dark:bg-slate-900">
        <div className="flex items-start gap-4">
          <div className="bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 p-3 rounded-xl">
            <Users size={24} />
          </div>
          <div>
            <div className="flex items-center gap-3 mb-1">
              <h3 className="text-xl font-bold text-foreground">{group.name}</h3>
              <span className="bg-amber-100 text-amber-800 text-xs font-semibold px-2.5 py-0.5 rounded-full font-number">
                {group.member_count || 0} أعضاء
              </span>
            </div>
            {group.description && <p className="text-slate-500 dark:text-slate-400 text-sm mb-2 max-w-lg">{group.description}</p>}
            {group.supervisor && (
              <div className="flex items-center gap-1.5 text-sm text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/20 px-3 py-1 rounded-full w-fit">
                <Shield size={14} />
                <span>المشرف: <span className="font-semibold">{group.supervisor.full_name}</span></span>
              </div>
            )}
          </div>
        </div>

        {canManageGroups && (
          <div className="flex gap-2">
            <button
              onClick={onAddMember}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-green-50 text-green-600 border border-green-200 rounded-md hover:bg-green-100 transition-colors text-sm font-medium"
              title="إضافة عضو"
              data-testid={`add-member-${group.id}`}
            >
              <UserPlus size={16} />
              <span className="hidden sm:inline">إضافة عضو</span>
            </button>
            <button
              onClick={onDelete}
              className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-md transition-colors"
              title="حذف الكروب"
              data-testid={`delete-group-${group.id}`}
            >
              <Trash2 size={18} />
            </button>
          </div>
        )}
      </div>

      <div className="p-4">
        {members.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {members.map((member) => (
              <MemberCard
                key={member.id}
                member={member}
                groupId={group.id}
                canManageGroups={canManageGroups}
                onRemove={() => onRemoveMember(group.id, member.id)}
              />
            ))}
          </div>
        ) : (
          <p className="text-center text-slate-500 py-4">لا يوجد أعضاء في هذا الكروب</p>
        )}
      </div>
    </div>
  );
};

const MemberCard = ({ member, canManageGroups, onRemove }) => {
  const initial = member.name ? member.name.charAt(0) : '?';

  return (
    <div className="flex items-center justify-between p-3 border border-border bg-card rounded-lg hover:border-amber-200 hover:bg-amber-50/30 transition-colors group">
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-full flex items-center justify-center font-bold text-sm shadow-sm">
          {initial}
        </div>
        <div>
          <p className="font-semibold text-foreground text-sm">{member.name}</p>
          <p className="text-xs text-muted-foreground">{member.role}</p>
        </div>
      </div>
      {canManageGroups && (
        <button
          onClick={onRemove}
          className="p-1.5 text-slate-400 opacity-0 group-hover:opacity-100 hover:text-red-500 hover:bg-red-50 rounded-md transition-all"
          title="إزالة من الكروب"
        >
          <UserMinus size={16} />
        </button>
      )}
    </div>
  );
};

const CreateGroupModal = ({ newGroup, setNewGroup, supervisors, submitting, onSubmit, onClose }) => {
  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-in fade-in duration-200" onClick={onClose}>
      <div className="bg-card rounded-xl shadow-xl max-w-md w-full border border-border animate-in zoom-in-95 duration-200" onClick={(e) => e.stopPropagation()} dir="rtl">
        <div className="p-6 border-b border-border flex items-center justify-between bg-slate-50/50 dark:bg-slate-900/50 rounded-t-xl">
          <h2 className="text-xl font-bold text-foreground">إنشاء كروب جديد</h2>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground transition-colors p-1 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={onSubmit} className="p-6 space-y-5">
          <div>
            <label className="block text-sm font-semibold text-foreground mb-2 text-right">اسم الكروب *</label>
            <input
              type="text"
              value={newGroup.name}
              onChange={(e) => setNewGroup({ ...newGroup, name: e.target.value })}
              className="w-full px-4 py-2.5 bg-background border border-input rounded-lg text-right focus:ring-2 focus:ring-amber-500 focus:border-transparent transition-all"
              placeholder="مثال: كروب البناء"
              data-testid="group-name-input"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-foreground mb-2 text-right">الوصف</label>
            <textarea
              value={newGroup.description}
              onChange={(e) => setNewGroup({ ...newGroup, description: e.target.value })}
              className="w-full px-4 py-2.5 bg-background border border-input rounded-lg text-right focus:ring-2 focus:ring-amber-500 focus:border-transparent transition-all"
              rows="2"
              placeholder="وصف اختياري للكروب"
              data-testid="group-description-input"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-foreground mb-2 text-right">مشرف الكروب</label>
            <select
              value={newGroup.supervisor_id}
              onChange={(e) => setNewGroup({ ...newGroup, supervisor_id: e.target.value })}
              className="w-full px-4 py-2.5 bg-background border border-input rounded-lg text-right focus:ring-2 focus:ring-amber-500 focus:border-transparent transition-all"
              data-testid="group-supervisor-select"
            >
              <option value="">بدون مشرف</option>
              {supervisors.map((u) => (
                <option key={u.id} value={u.id}>{u.full_name}</option>
              ))}
            </select>
          </div>

          <div className="flex gap-3 pt-2">
            <button
              type="submit"
              disabled={submitting}
              className="flex-1 bg-[#F59E0B] text-slate-900 py-2.5 rounded-lg font-bold hover:bg-[#F59E0B]/90 transition-colors disabled:opacity-50 shadow-sm"
              data-testid="submit-group-btn"
            >
              {submitting ? 'جاري الإنشاء...' : 'إنشاء الكروب'}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="flex-1 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 py-2.5 rounded-lg font-semibold hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
            >
              إلغاء
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

const AddMemberModal = ({ selectedGroup, searchTerm, setSearchTerm, filteredWorkers, availableCount, onAddMember, onClose }) => {
  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-in fade-in duration-200" onClick={onClose}>
      <div className="bg-card rounded-xl shadow-xl max-w-lg w-full border border-border animate-in zoom-in-95 duration-200" onClick={(e) => e.stopPropagation()} dir="rtl">
        <div className="p-5 border-b border-border flex items-center justify-between bg-slate-50/50 dark:bg-slate-900/50 rounded-t-xl">
          <div>
            <h2 className="text-xl font-bold text-foreground">إضافة عامل</h2>
            <p className="text-sm text-muted-foreground mt-0.5">إلى كروب <strong>{selectedGroup.name}</strong></p>
          </div>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground transition-colors p-1.5 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800">
            <X size={20} />
          </button>
        </div>
        <div className="p-5">
          {/* Search Bar */}
          <div className="relative mb-4">
            <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 text-slate-400" size={18} />
            <input
              type="text"
              placeholder="ابحث بالاسم أو الدور أو التخصص أو الهاتف..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              autoFocus
              className="w-full pr-10 pl-4 py-2.5 bg-background border border-input rounded-lg text-right focus:ring-2 focus:ring-amber-500 focus:border-transparent transition-all text-sm"
              data-testid="search-worker-input"
            />
          </div>

          {/* Count indicator */}
          <div className="flex justify-between items-center mb-3">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 px-2.5 py-1 rounded-full">
              {searchTerm
                ? `${filteredWorkers.length} نتيجة مطابقة`
                : `${availableCount} عامل متاح للإضافة`}
            </span>
            {searchTerm && (
              <button
                onClick={() => setSearchTerm('')}
                className="text-xs font-medium text-red-500 hover:text-red-600 transition-colors"
              >
                مسح البحث ✕
              </button>
            )}
          </div>

          {/* Worker List */}
          <div className="max-h-72 overflow-y-auto space-y-2 pr-1 custom-scrollbar">
            {filteredWorkers.length > 0 ? (
              filteredWorkers.map((worker) => (
                <WorkerItem
                  key={worker.id}
                  worker={worker}
                  searchTerm={searchTerm}
                  onAdd={() => onAddMember(selectedGroup.id, worker.id)}
                />
              ))
            ) : (
              <div className="text-center py-10 bg-slate-50/50 dark:bg-slate-900/20 rounded-lg border border-dashed border-border mt-2">
                <Users className="mx-auto text-slate-300 dark:text-slate-600 mb-3" size={40} />
                <p className="text-slate-500 font-medium">
                  {searchTerm ? 'لا توجد نتائج مطابقة لبحثك' : 'لا يوجد عمال متاحين للإضافة'}
                </p>
                <p className="text-xs text-slate-400 mt-1">
                  {searchTerm ? 'حاول استخدام كلمات بحث مختلفة' : 'جميع عمال المشروع تمت إضافتهم'}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

const WorkerItem = ({ worker, searchTerm, onAdd }) => {
  const initial = worker.name ? worker.name.charAt(0) : '?';

  // Highlight matched text
  const highlight = (text) => {
    if (!searchTerm || !text) return text;
    const idx = text.toLowerCase().indexOf(searchTerm.toLowerCase());
    if (idx === -1) return text;
    return (
      <>
        {text.slice(0, idx)}
        <mark className="bg-amber-200 text-amber-900 rounded px-0.5">{text.slice(idx, idx + searchTerm.length)}</mark>
        {text.slice(idx + searchTerm.length)}
      </>
    );
  };

  return (
    <div
      className="flex items-center justify-between p-3 bg-card border border-border rounded-lg hover:border-amber-300 hover:bg-amber-50/50 dark:hover:bg-amber-900/10 cursor-pointer transition-all group"
      onClick={onAdd}
    >
      <button className="flex items-center gap-1.5 px-3 py-1.5 bg-green-50 text-green-600 border border-transparent rounded-md group-hover:bg-green-100 group-hover:border-green-200 transition-colors text-sm font-medium flex-shrink-0">
        <UserPlus size={16} />
        <span className="hidden sm:inline">إضافة</span>
      </button>
      <div className="flex items-center gap-3">
        <div className="text-right">
          <div className="flex items-center justify-end gap-2 mb-0.5">
            <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded uppercase ${worker.type === 'user' ? 'bg-blue-100 text-blue-700' : 'bg-green-100 text-green-700'}`}>
              {worker.type === 'user' ? 'موظف' : 'عامل'}
            </span>
            <p className="font-semibold text-foreground text-sm">{highlight(worker.name)}</p>
          </div>
          <p className="text-xs text-muted-foreground">{highlight(worker.role)}{worker.specialty ? ` • ${highlight(worker.specialty)}` : ''}</p>
        </div>
        <div className="w-9 h-9 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 rounded-full flex items-center justify-center font-bold text-sm shadow-sm flex-shrink-0">
          {initial}
        </div>
      </div>
    </div>
  );
};

export default WorkerGroups;
