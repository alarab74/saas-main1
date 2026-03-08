import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import axios from 'axios';
import { ArrowRight, Edit, Upload, Download, FileText, Image, File, Trash2, Calendar, DollarSign, TrendingUp, Users as UsersIcon, Activity, Users, Eye } from 'lucide-react';
import { toast } from 'sonner';
import { formatDate } from '../lib/utils';

const ProjectDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { API_URL, getAuthHeader } = useAuth();
  const [project, setProject] = useState(null);
  const [workers, setWorkers] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [files, setFiles] = useState([]);
  const [activities, setActivities] = useState([]);
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');

  useEffect(() => {
    fetchProjectData();
  }, [id]);

  const fetchProjectData = async () => {
    try {
      const [projectRes, workersRes, expensesRes, invoicesRes, filesRes, activitiesRes, groupsRes] = await Promise.all([
        axios.get(`${API_URL}/projects/${id}`, { headers: getAuthHeader() }),
        axios.get(`${API_URL}/workers?project_id=${id}`, { headers: getAuthHeader() }),
        axios.get(`${API_URL}/expenses?project_id=${id}`, { headers: getAuthHeader() }),
        axios.get(`${API_URL}/invoices?project_id=${id}`, { headers: getAuthHeader() }),
        axios.get(`${API_URL}/files/${id}`, { headers: getAuthHeader() }),
        axios.get(`${API_URL}/activities?project_id=${id}`, { headers: getAuthHeader() }),
        axios.get(`${API_URL}/groups?project_id=${id}`, { headers: getAuthHeader() })
      ]);

      setProject(projectRes.data);
      setWorkers(workersRes.data);
      setExpenses(expensesRes.data);
      setInvoices(invoicesRes.data);
      setFiles(filesRes.data);
      setActivities(activitiesRes.data);
      setGroups(groupsRes.data);
    } catch (error) {
      toast.error('فشل في تحميل بيانات المشروع');
    } finally {
      setLoading(false);
    }
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('file', file);
    formData.append('project_id', id);

    try {
      await axios.post(`${API_URL}/files/upload?project_id=${id}`, formData, {
        headers: { ...getAuthHeader(), 'Content-Type': 'multipart/form-data' }
      });
      toast.success('تم رفع الملف بنجاح');
      fetchProjectData();
    } catch (error) {
      toast.error('فشل في رفع الملف');
    }
  };

  const deleteFile = async (fileId) => {
    if (!window.confirm('هل أنت متأكد من حذف الملف؟')) return;

    try {
      await axios.delete(`${API_URL}/files/${fileId}`, { headers: getAuthHeader() });
      toast.success('تم حذف الملف بنجاح');
      fetchProjectData();
    } catch (error) {
      toast.error('فشل في حذف الملف');
    }
  };

  if (loading || !project) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#F59E0B]"></div>
      </div>
    );
  }

  const activeWorkers = workers.filter(w => w.status === 'active');
  const totalExpenses = expenses.reduce((sum, exp) => sum + exp.amount, 0);

  return (
    <div className="p-6 space-y-6" dir="rtl" data-testid="project-details-page">
      {/* Header */}
      <div className="flex items-center gap-4 mb-6">
        <button
          onClick={() => navigate('/projects')}
          className="p-2 hover:bg-slate-100 rounded-md transition-colors"
          data-testid="back-btn"
        >
          <ArrowRight size={24} className="text-slate-600" />
        </button>
        <div className="flex-1">
          <h1 className="text-4xl font-bold text-[#0F172A] mb-2" style={{ fontFamily: 'IBM Plex Sans Arabic' }}>
            {project.name}
          </h1>
          <p className="text-slate-600">{project.description}</p>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="bg-white rounded-lg border border-slate-200 shadow-sm p-6" data-testid="project-progress">
        <div className="flex items-center justify-between mb-3">
          <span className="font-number text-2xl font-bold text-[#0F172A]">{project.progress}%</span>
          <span className="text-slate-600">نسبة الإنجاز</span>
        </div>
        <div className="w-full h-4 bg-slate-200 rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-[#10B981] to-[#059669] rounded-full transition-all"
            style={{ width: `${project.progress}%` }}
          ></div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <StatCard
          icon={DollarSign}
          title="الميزانية"
          value={`${project.budget.toLocaleString('ar-SA')} د.ع`}
          color="text-green-600"
        />
        <StatCard
          icon={TrendingUp}
          title="المصروف"
          value={`${project.spent.toLocaleString('ar-SA')} د.ع`}
          color="text-red-600"
        />
        <StatCard
          icon={UsersIcon}
          title="عدد العمال"
          value={activeWorkers.length}
          color="text-blue-600"
        />
        <StatCard
          icon={Users}
          title="الكروبات"
          value={groups.length}
          color="text-green-600"
        />
        <StatCard
          icon={FileText}
          title="الفواتير"
          value={invoices.length}
          color="text-purple-600"
        />
      </div>

      {/* Contract Info Section */}
      {(project.contract_type || project.contract_status || project.contract_number) && (
        <div className="bg-white rounded-lg border border-slate-200 shadow-sm p-5">
          <h3 className="text-lg font-bold text-slate-900 mb-4 flex items-center gap-2">
            <FileText size={20} className="text-purple-600" />
            بيانات التعاقد
          </h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {project.contract_type && (
              <div className="bg-slate-50 rounded-lg p-4 text-center">
                <p className="text-xs text-slate-500 mb-1">نوع العقد</p>
                <p className="font-bold text-purple-700">
                  {project.contract_type === 'rent' ? 'تأجير' :
                    project.contract_type === 'residential' ? 'سكني' :
                      project.contract_type === 'contracting' ? 'مقاولة' :
                        project.contract_type === 'ownership' ? 'تمليك' : project.contract_type}
                </p>
              </div>
            )}
            {project.contract_status && (
              <div className="bg-slate-50 rounded-lg p-4 text-center">
                <p className="text-xs text-slate-500 mb-1">حالة العقد</p>
                <span className={'px-3 py-1 rounded-full text-sm font-semibold ' +
                  (project.contract_status === 'active' ? 'bg-green-100 text-green-800' :
                    project.contract_status === 'cancelled' ? 'bg-red-100 text-red-800' :
                      'bg-amber-100 text-amber-800')}>
                  {project.contract_status === 'active' ? 'ساري' :
                    project.contract_status === 'cancelled' ? 'لاغي' : 'غير ساري'}
                </span>
              </div>
            )}
            {project.contract_number && (
              <div className="bg-slate-50 rounded-lg p-4 text-center">
                <p className="text-xs text-slate-500 mb-1">رقم العقد</p>
                <p className="font-bold text-slate-800 font-mono">{project.contract_number}</p>
              </div>
            )}
            {project.contract_date && (
              <div className="bg-slate-50 rounded-lg p-4 text-center">
                <p className="text-xs text-slate-500 mb-1">تاريخ العقد</p>
                <p className="font-bold text-slate-800">{formatDate(project.contract_date)}</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Groups Quick Access */}
      <div className="bg-gradient-to-l from-green-500 to-green-600 rounded-lg p-4 flex items-center justify-between">
        <button
          onClick={() => navigate(`/projects/${id}/groups`)}
          className="bg-white text-green-600 px-6 py-2 rounded-lg font-semibold hover:bg-green-50 transition-colors flex items-center gap-2"
          data-testid="view-groups-btn"
        >
          <Users size={20} />
          إدارة الكروبات
        </button>
        <div className="text-white text-right">
          <h3 className="text-xl font-bold">كروبات العمل</h3>
          <p className="text-green-100">{groups.length} كروب - {groups.reduce((sum, g) => sum + (g.member_count || 0), 0)} عامل</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white rounded-lg border border-slate-200 shadow-sm">
        <div className="border-b border-slate-200 flex overflow-x-auto">
          {[
            { id: 'overview', label: 'نظرة عامة' },
            { id: 'workers', label: 'العمال' },
            { id: 'expenses', label: 'المصروفات' },
            { id: 'invoices', label: 'الفواتير' },
            { id: 'files', label: 'الملفات' },
            { id: 'activities', label: 'النشاطات' }
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-6 py-4 font-medium transition-colors ${activeTab === tab.id
                  ? 'text-[#F59E0B] border-b-2 border-[#F59E0B]'
                  : 'text-slate-600 hover:text-slate-900'
                }`}
              data-testid={`tab-${tab.id}`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="p-6">
          {activeTab === 'overview' && (
            <div className="space-y-4">
              <InfoRow label="تاريخ البدء" value={formatDate(project.start_date)} />
              {project.end_date && (
                <InfoRow label="تاريخ الانتهاء" value={formatDate(project.end_date)} />
              )}
              <InfoRow label="الحالة" value={
                <span className={`px-3 py-1 rounded-full text-xs font-semibold ${project.status === 'active' ? 'bg-green-100 text-green-800' :
                    project.status === 'delayed' ? 'bg-red-100 text-red-800' :
                      project.status === 'on_hold' ? 'bg-yellow-100 text-yellow-800' :
                        'bg-blue-100 text-blue-800'
                  }`}>
                  {project.status === 'active' ? 'نشط' :
                    project.status === 'delayed' ? 'متأخر' :
                      project.status === 'on_hold' ? 'متوقف' : 'مكتمل'}
                </span>
              } />
              <InfoRow label="المتبقي من الميزانية" value={`${(project.budget - project.spent).toLocaleString('ar-SA')} د.ع`} />
            </div>
          )}

          {activeTab === 'workers' && (
            <div className="space-y-3">
              {activeWorkers.length === 0 ? (
                <p className="text-center text-slate-500 py-8">لا يوجد عمال في هذا المشروع</p>
              ) : (
                activeWorkers.map((worker) => (
                  <div key={worker.id} className="flex items-center justify-between p-4 bg-slate-50 rounded-md" data-testid={`worker-${worker.id}`}>
                    <div className="text-right flex-1">
                      <h3 className="font-semibold text-[#0F172A]">{worker.name}</h3>
                      <p className="text-sm text-slate-600">{worker.role}</p>
                    </div>
                    <div className="text-left">
                      <p className="font-number text-sm font-semibold text-[#F59E0B]">{worker.daily_rate} د.ع/يوم</p>
                      <p className="text-xs text-slate-500">منذ {formatDate(worker.joined_date)}</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {activeTab === 'expenses' && (
            <div className="space-y-3">
              {expenses.length === 0 ? (
                <p className="text-center text-slate-500 py-8">لا توجد مصروفات</p>
              ) : (
                expenses.map((expense) => (
                  <div key={expense.id} className="flex items-center justify-between p-4 bg-slate-50 rounded-md" data-testid={`expense-${expense.id}`}>
                    <div className="text-right flex-1">
                      <h3 className="font-semibold text-[#0F172A]">{expense.description}</h3>
                      <p className="text-sm text-slate-600">{expense.category}</p>
                    </div>
                    <div className="text-left">
                      <p className="font-number text-sm font-semibold text-red-600">{expense.amount.toLocaleString('ar-SA')} د.ع</p>
                      <p className="text-xs text-slate-500">{formatDate(expense.date)}</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {activeTab === 'invoices' && (
            <div className="space-y-3">
              {invoices.length === 0 ? (
                <p className="text-center text-slate-500 py-8">لا توجد فواتير</p>
              ) : (
                invoices.map((invoice) => (
                  <div key={invoice.id} className="flex items-center justify-between p-4 bg-slate-50 rounded-md" data-testid={`invoice-${invoice.id}`}>
                    <div className="text-right flex-1">
                      <h3 className="font-semibold text-[#0F172A]">فاتورة #{invoice.invoice_number}</h3>
                      <p className="text-sm text-slate-600">{invoice.description}</p>
                    </div>
                    <div className="text-left">
                      <p className="font-number text-sm font-semibold text-green-600">{invoice.amount.toLocaleString('ar-SA')} د.ع</p>
                      <span className={`text-xs px-2 py-1 rounded-full ${invoice.status === 'paid' ? 'bg-green-100 text-green-800' :
                          invoice.status === 'overdue' ? 'bg-red-100 text-red-800' :
                            'bg-yellow-100 text-yellow-800'
                        }`}>
                        {invoice.status === 'paid' ? 'مدفوعة' :
                          invoice.status === 'overdue' ? 'متأخرة' : 'معلقة'}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {activeTab === 'files' && (
            <div className="space-y-4">
              <div>
                <label className="flex items-center justify-center gap-2 bg-[#F59E0B] text-[#0F172A] px-6 py-3 rounded-md font-semibold hover:bg-[#F59E0B]/90 transition-colors cursor-pointer" data-testid="upload-file-btn">
                  <Upload size={20} />
                  <span>رفع ملف</span>
                  <input type="file" className="hidden" onChange={handleFileUpload} />
                </label>
              </div>

              {/* Images Grid */}
              {files.filter(f => f.file_type && f.file_type.includes('image')).length > 0 && (
                <div>
                  <h4 className="text-lg font-semibold text-slate-900 mb-3 flex items-center gap-2">
                    <Image size={20} className="text-blue-500" />
                    الصور
                  </h4>
                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                    {files.filter(f => f.file_type && f.file_type.includes('image')).map((file) => (
                      <div key={file.id} className="relative group rounded-lg overflow-hidden border border-slate-200 shadow-sm" data-testid={`image-${file.id}`}>
                        <div className="aspect-square bg-slate-100 flex items-center justify-center">
                          {file.file_data ? (
                            <img
                              src={`data:${file.file_type};base64,${file.file_data}`}
                              alt={file.filename}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <Image size={48} className="text-slate-300" />
                          )}
                        </div>
                        <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                          <button
                            onClick={() => {
                              // فتح الصورة في نافذة جديدة
                              if (file.file_data) {
                                const win = window.open();
                                win.document.write(`<img src="data:${file.file_type};base64,${file.file_data}" style="max-width:100%;"/>`);
                              }
                            }}
                            className="p-2 bg-white text-blue-600 rounded-full hover:bg-blue-50"
                            title="عرض"
                          >
                            <Eye size={16} />
                          </button>
                          <button
                            onClick={() => deleteFile(file.id)}
                            className="p-2 bg-white text-red-600 rounded-full hover:bg-red-50"
                            title="حذف"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                        <div className="p-2 bg-white">
                          <p className="text-xs text-slate-600 truncate" title={file.filename}>{file.filename}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Documents List */}
              {files.filter(f => !f.file_type || !f.file_type.includes('image')).length > 0 && (
                <div>
                  <h4 className="text-lg font-semibold text-slate-900 mb-3 flex items-center gap-2">
                    <FileText size={20} className="text-slate-500" />
                    المستندات
                  </h4>
                  <div className="space-y-2">
                    {files.filter(f => !f.file_type || !f.file_type.includes('image')).map((file) => (
                      <div key={file.id} className="flex items-center justify-between p-4 bg-slate-50 rounded-lg border border-slate-200" data-testid={`file-${file.id}`}>
                        <div className="flex items-center gap-3 flex-1">
                          <div className="p-2 bg-slate-200 rounded-lg">
                            <File size={24} className="text-slate-600" />
                          </div>
                          <div className="text-right flex-1">
                            <h3 className="font-semibold text-[#0F172A]">{file.filename}</h3>
                            <p className="text-xs text-slate-500">{formatDate(file.created_at)}</p>
                          </div>
                        </div>
                        <button
                          onClick={() => deleteFile(file.id)}
                          className="p-2 text-red-600 hover:bg-red-100 rounded-lg transition-colors"
                          data-testid={`delete-file-${file.id}`}
                        >
                          <Trash2 size={18} />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {files.length === 0 && (
                <div className="text-center py-12 bg-slate-50 rounded-lg">
                  <File size={48} className="mx-auto text-slate-300 mb-3" />
                  <p className="text-slate-500">لا توجد ملفات مرفوعة</p>
                </div>
              )}
            </div>
          )}

          {activeTab === 'activities' && (
            <div className="space-y-3">
              {activities.length === 0 ? (
                <p className="text-center text-slate-500 py-8">لا توجد نشاطات</p>
              ) : (
                activities.map((activity) => (
                  <div key={activity.id} className="flex items-start gap-3 p-4 bg-slate-50 rounded-md" data-testid={`activity-${activity.id}`}>
                    <div className="flex-shrink-0 w-2 h-2 bg-[#F59E0B] rounded-full mt-2"></div>
                    <div className="flex-1 text-right">
                      <p className="text-sm text-[#0F172A]">{activity.description}</p>
                      <p className="text-xs text-slate-500 mt-1 font-number">
                        {formatDate(activity.created_at)}
                      </p>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const StatCard = ({ icon: Icon, title, value, color }) => {
  return (
    <div className="bg-white rounded-lg border border-slate-200 shadow-sm p-6">
      <div className="flex items-center justify-between mb-2">
        <Icon className={color} size={24} />
        <span className="text-sm text-slate-600">{title}</span>
      </div>
      <p className={`text-2xl font-bold ${color} font-number text-right`}>{value}</p>
    </div>
  );
};

const InfoRow = ({ label, value }) => {
  return (
    <div className="flex items-center justify-between py-2 border-b border-slate-200 last:border-0">
      <div className="text-right flex-1">{typeof value === 'string' ? <span className="font-number text-[#0F172A]">{value}</span> : value}</div>
      <span className="text-slate-600 font-medium">{label}</span>
    </div>
  );
};

export default ProjectDetails;
