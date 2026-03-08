import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Plus, Search, Filter, Eye, Edit, Trash2, Calendar, DollarSign, TrendingUp, Upload, FileText, Image, X, Percent } from 'lucide-react';
import { formatDate } from '../lib/utils';
import { toast } from 'sonner';

function Projects() {
  var { API_URL, getAuthHeader, user } = useAuth();
  var navigate = useNavigate();
  var [projects, setProjects] = useState([]);
  var [filteredProjects, setFilteredProjects] = useState([]);
  var [loading, setLoading] = useState(true);
  var [searchTerm, setSearchTerm] = useState('');
  var [statusFilter, setStatusFilter] = useState('all');
  var [showCreateModal, setShowCreateModal] = useState(false);
  var [showEditModal, setShowEditModal] = useState(false);
  var [selectedProject, setSelectedProject] = useState(null);

  function getCurrencySymbol(currency) {
    return currency === 'USD' ? '$' : 'د.ع';
  }

  function formatCurrency(amount, currency) {
    return (amount || 0).toLocaleString('ar-SA') + ' ' + getCurrencySymbol(currency);
  }

  useEffect(function () {
    fetchProjects();
  }, []);

  useEffect(function () {
    filterProjects();
  }, [searchTerm, statusFilter, projects]);

  async function fetchProjects() {
    try {
      var response = await axios.get(API_URL + '/projects', { headers: getAuthHeader() });
      setProjects(response.data);
    } catch (error) {
      toast.error('فشل في تحميل المشاريع');
    } finally {
      setLoading(false);
    }
  }

  function filterProjects() {
    var filtered = projects;

    if (searchTerm) {
      filtered = filtered.filter(function (p) {
        return p.name.toLowerCase().indexOf(searchTerm.toLowerCase()) !== -1 ||
          (p.description && p.description.toLowerCase().indexOf(searchTerm.toLowerCase()) !== -1);
      });
    }

    if (statusFilter !== 'all') {
      filtered = filtered.filter(function (p) { return p.status === statusFilter; });
    }

    setFilteredProjects(filtered);
  }

  async function deleteProject(projectId) {
    if (!window.confirm('هل أنت متأكد من حذف المشروع؟')) return;

    try {
      await axios.delete(API_URL + '/projects/' + projectId, { headers: getAuthHeader() });
      toast.success('تم حذف المشروع بنجاح');
      fetchProjects();
    } catch (error) {
      toast.error('فشل في حذف المشروع');
    }
  }

  function getStatusBadge(status) {
    var badges = {
      active: { label: 'نشط', className: 'bg-green-100 text-green-800' },
      delayed: { label: 'متأخر', className: 'bg-red-100 text-red-800' },
      on_hold: { label: 'متوقف', className: 'bg-yellow-100 text-yellow-800' },
      completed: { label: 'مكتمل', className: 'bg-blue-100 text-blue-800' }
    };
    var badge = badges[status] || badges.active;
    return <span className={'px-3 py-1 rounded-full text-xs font-semibold ' + badge.className}>{badge.label}</span>;
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  var canCreateProject = user && (user.role === 'general_manager' || user.role === 'project_supervisor');

  return (
    <div className="p-6 space-y-6" dir="rtl" data-testid="projects-page">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-4xl font-bold text-foreground mb-2">المشاريع</h1>
          <p className="text-muted-foreground">إدارة ومتابعة جميع المشاريع</p>
        </div>
        {canCreateProject && (
          <button
            onClick={function () { setShowCreateModal(true); }}
            className="flex items-center gap-2 bg-blue-600 text-white px-6 py-3 rounded-lg font-semibold hover:bg-blue-700 transition-colors"
            data-testid="create-project-btn"
          >
            <Plus size={20} />
            <span>مشروع جديد</span>
          </button>
        )}
      </div>

      <div className="bg-card rounded-lg border border-border shadow-sm p-4">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 text-muted-foreground" size={20} />
            <input
              type="text"
              placeholder="بحث في المشاريع..."
              value={searchTerm}
              onChange={function (e) { setSearchTerm(e.target.value); }}
              className="w-full pr-10 pl-4 py-2 bg-background text-foreground border border-border rounded-lg text-right focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
              data-testid="search-projects-input"
            />
          </div>
          <select
            value={statusFilter}
            onChange={function (e) { setStatusFilter(e.target.value); }}
            className="px-4 py-2 bg-background text-foreground border border-border rounded-lg text-right focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
            data-testid="status-filter"
          >
            <option value="all">جميع الحالات</option>
            <option value="active">نشط</option>
            <option value="delayed">متأخر</option>
            <option value="on_hold">متوقف</option>
            <option value="completed">مكتمل</option>
          </select>
        </div>
      </div>

      {filteredProjects.length === 0 ? (
        <div className="bg-card rounded-lg border border-border shadow-sm p-12 text-center">
          <p className="text-muted-foreground text-lg">لا توجد مشاريع</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredProjects.map(function (project) {
            return (
              <div key={project.id} className="bg-card rounded-lg border border-border shadow-sm overflow-hidden hover:shadow-md hover:border-blue-500/50 transition-all" data-testid={'project-card-' + project.id}>
                <div className="p-6">
                  <div className="flex items-center justify-between mb-4">
                    {getStatusBadge(project.status)}
                    <div className="flex items-center gap-2 text-muted-foreground text-sm">
                      <Calendar size={14} />
                      <span>{project.start_date ? formatDate(project.start_date) : '-'}</span>
                    </div>
                  </div>
                  <h3 className="text-xl font-bold text-foreground mb-2 text-right">{project.name}</h3>
                  <p className="text-muted-foreground text-sm mb-4 text-right line-clamp-2">{project.description || 'لا يوجد وصف'}</p>

                  {/* Contract Info */}
                  {(project.contract_type || project.contract_status) && (
                    <div className="flex items-center gap-2 mb-4 text-xs">
                      {project.contract_type && (
                        <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded-full">
                          {project.contract_type === 'rent' ? 'تأجير' :
                            project.contract_type === 'residential' ? 'سكني' :
                              project.contract_type === 'contracting' ? 'مقاولة' :
                                project.contract_type === 'ownership' ? 'تمليك' : project.contract_type}
                        </span>
                      )}
                      {project.contract_status && (
                        <span className={'px-2 py-1 rounded-full ' +
                          (project.contract_status === 'active' ? 'bg-green-100 text-green-800' :
                            project.contract_status === 'cancelled' ? 'bg-red-100 text-red-800' :
                              'bg-amber-100 text-amber-800')}>
                          {project.contract_status === 'active' ? 'عقد ساري' :
                            project.contract_status === 'cancelled' ? 'عقد لاغي' : 'عقد غير ساري'}
                        </span>
                      )}
                    </div>
                  )}

                  <div className="space-y-2 mb-4">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-foreground font-semibold">{project.progress || 0}%</span>
                      <span className="text-muted-foreground">نسبة الإنجاز</span>
                    </div>
                    <div className="w-full h-2 bg-muted rounded-full overflow-hidden">
                      <div className="h-full bg-green-500 rounded-full transition-all" style={{ width: (project.progress || 0) + '%' }}></div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between mb-4 pb-4 border-b border-border">
                    <div className="text-left">
                      <div className="flex items-center gap-1 text-green-500">
                        <DollarSign size={16} />
                        <span className="text-sm font-semibold">{formatCurrency(project.budget, project.currency || 'IQD')}</span>
                      </div>
                      <p className="text-xs text-muted-foreground">الميزانية</p>
                    </div>
                    <div className="text-right">
                      <div className="flex items-center gap-1 text-red-500">
                        <TrendingUp size={16} />
                        <span className="text-sm font-semibold">{formatCurrency(project.spent, project.currency || 'IQD')}</span>
                      </div>
                      <p className="text-xs text-muted-foreground">المصروف</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={function () { navigate('/projects/' + project.id); }}
                      className="flex-1 flex items-center justify-center gap-2 bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 px-4 py-2 rounded-lg hover:opacity-90 transition-colors"
                    >
                      <Eye size={16} />
                      <span className="text-sm">عرض</span>
                    </button>
                    {user && (user.role === 'general_manager' || user.role === 'project_supervisor') && (
                      <button
                        onClick={function () { setSelectedProject(project); setShowEditModal(true); }}
                        className="p-2 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 transition-colors"
                        data-testid={'edit-project-' + project.id}
                      >
                        <Edit size={16} />
                      </button>
                    )}
                    {user && user.role === 'general_manager' && (
                      <button
                        onClick={function () { deleteProject(project.id); }}
                        className="p-2 bg-red-50 text-red-600 rounded-lg hover:bg-red-100 transition-colors"
                      >
                        <Trash2 size={16} />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {showCreateModal && (
        <CreateProjectModal onClose={function () { setShowCreateModal(false); }} onSuccess={fetchProjects} />
      )}

      {showEditModal && selectedProject && (
        <EditProjectModal
          project={selectedProject}
          onClose={function () { setShowEditModal(false); setSelectedProject(null); }}
          onSuccess={function () { setShowEditModal(false); setSelectedProject(null); fetchProjects(); }}
        />
      )}
    </div>
  );
}

function CreateProjectModal(props) {
  var onClose = props.onClose;
  var onSuccess = props.onSuccess;
  var { API_URL, getAuthHeader, user } = useAuth();

  var [name, setName] = useState('');
  var [description, setDescription] = useState('');
  var [startDate, setStartDate] = useState('');
  var [endDate, setEndDate] = useState('');
  var [budget, setBudget] = useState('');
  var [currency, setCurrency] = useState('IQD');
  var [loading, setLoading] = useState(false);

  // Contract Info
  var [contractStatus, setContractStatus] = useState('');
  var [contractType, setContractType] = useState('');
  var [contractNumber, setContractNumber] = useState('');
  var [contractDate, setContractDate] = useState('');

  // Files
  var [contractFile, setContractFile] = useState(null);
  var [projectFiles, setProjectFiles] = useState([]);
  var [projectImages, setProjectImages] = useState([]);
  var [driveConnected, setDriveConnected] = useState(false);

  useEffect(function () {
    checkDrive();
  }, []);

  async function checkDrive() {
    try {
      var res = await axios.get(API_URL + '/drive/status', { headers: getAuthHeader() });
      setDriveConnected(res.data.connected);
    } catch (e) {
      setDriveConnected(false);
    }
  }

  function handleContractChange(e) {
    var file = e.target.files && e.target.files[0];
    if (file) {
      setContractFile(file);
    }
  }

  function handleFilesChange(e) {
    var files = e.target.files;
    if (files) {
      setProjectFiles(Array.from(files));
    }
  }

  function handleImagesChange(e) {
    var files = e.target.files;
    if (files) {
      setProjectImages(Array.from(files));
    }
  }

  function removeContract() {
    setContractFile(null);
  }

  function removeFile(index) {
    var newFiles = projectFiles.filter(function (f, i) { return i !== index; });
    setProjectFiles(newFiles);
  }

  function removeImage(index) {
    var newImages = projectImages.filter(function (f, i) { return i !== index; });
    setProjectImages(newImages);
  }

  async function handleSubmit(e) {
    e.preventDefault();

    // Validate required fields before submitting
    if (!name || !name.trim()) {
      toast.error('يرجى إدخال اسم المشروع');
      return;
    }
    if (!startDate) {
      toast.error('يرجى تحديد تاريخ البدء');
      return;
    }
    if (!budget || isNaN(parseFloat(budget)) || parseFloat(budget) <= 0) {
      toast.error('يرجى إدخال ميزانية صحيحة');
      return;
    }
    if (!user || !user.id) {
      toast.error('خطأ في جلسة المستخدم، يرجى إعادة تسجيل الدخول');
      return;
    }

    setLoading(true);

    try {
      var projectData = {
        name: name.trim(),
        description: description || null,
        start_date: startDate,
        end_date: endDate || null,
        budget: parseFloat(budget),
        currency: currency,
        manager_id: user.id,
        contract_status: contractStatus || null,
        contract_type: contractType || null,
        contract_number: contractNumber || null,
        contract_date: contractDate || null
      };

      var response = await axios.post(API_URL + '/projects', projectData, { headers: getAuthHeader() });
      var projectId = response.data.id;

      // If drive is connected and there are files, upload them
      if (driveConnected && (contractFile || projectFiles.length > 0 || projectImages.length > 0)) {
        if (contractFile) {
          var contractForm = new FormData();
          contractForm.append('file', contractFile);
          try {
            await axios.post(
              API_URL + '/projects/' + projectId + '/files?file_type=contract',
              contractForm,
              { headers: Object.assign({}, getAuthHeader(), { 'Content-Type': 'multipart/form-data' }) }
            );
          } catch (err) {
            console.log('Contract upload failed');
          }
        }

        for (var i = 0; i < projectFiles.length; i++) {
          var fileForm = new FormData();
          fileForm.append('file', projectFiles[i]);
          try {
            await axios.post(
              API_URL + '/projects/' + projectId + '/files?file_type=document',
              fileForm,
              { headers: Object.assign({}, getAuthHeader(), { 'Content-Type': 'multipart/form-data' }) }
            );
          } catch (err) {
            console.log('File upload failed');
          }
        }

        for (var j = 0; j < projectImages.length; j++) {
          var imageForm = new FormData();
          imageForm.append('file', projectImages[j]);
          try {
            await axios.post(
              API_URL + '/projects/' + projectId + '/files?file_type=image',
              imageForm,
              { headers: Object.assign({}, getAuthHeader(), { 'Content-Type': 'multipart/form-data' }) }
            );
          } catch (err) {
            console.log('Image upload failed');
          }
        }
      }

      toast.success('تم إنشاء المشروع بنجاح');
      onSuccess();
      onClose();
    } catch (error) {
      console.error('Create project error:', error.response?.data);
      var detail = 'فشل في إنشاء المشروع';
      if (error.response && error.response.data) {
        var errData = error.response.data;
        if (typeof errData.detail === 'string') {
          detail = errData.detail;
        } else if (Array.isArray(errData.detail)) {
          // Pydantic validation errors - array of error objects
          detail = errData.detail.map(function (err) {
            var field = err.loc ? err.loc[err.loc.length - 1] : '';
            return field ? (field + ': ' + err.msg) : err.msg;
          }).join(' | ');
        } else if (errData.errors && typeof errData.errors === 'object') {
          // .NET validation errors: { "FieldName": ["error msg", ...] }
          var msgs = Object.values(errData.errors).flat();
          detail = msgs.length > 0 ? msgs.join(' | ') : (errData.title || detail);
        } else if (errData.title) {
          detail = errData.title;
        } else if (typeof errData === 'string') {
          detail = errData;
        }
      } else if (error.message) {
        detail = error.message;
      }
      toast.error(detail);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" onClick={onClose}>
      <div className="bg-white rounded-lg shadow-lg max-w-3xl w-full max-h-[90vh] overflow-y-auto" onClick={function (e) { e.stopPropagation(); }}>
        <div className="p-6 border-b border-slate-200 flex items-center justify-between sticky top-0 bg-white">
          <h2 className="text-2xl font-bold text-slate-900">مشروع جديد</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600"><X size={24} /></button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5" dir="rtl">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">اسم المشروع *</label>
            <input
              type="text"
              value={name}
              onChange={function (e) { setName(e.target.value); }}
              className="w-full px-4 py-3 border border-slate-300 rounded-lg text-right focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">الوصف</label>
            <textarea
              value={description}
              onChange={function (e) { setDescription(e.target.value); }}
              className="w-full px-4 py-3 border border-slate-300 rounded-lg text-right focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
              rows="3"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">تاريخ البدء *</label>
              <input
                type="date"
                value={startDate}
                onChange={function (e) { setStartDate(e.target.value); }}
                className="w-full px-4 py-3 border border-slate-300 rounded-lg text-right focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">تاريخ الانتهاء</label>
              <input
                type="date"
                value={endDate}
                onChange={function (e) { setEndDate(e.target.value); }}
                className="w-full px-4 py-3 border border-slate-300 rounded-lg text-right focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">الميزانية *</label>
              <input
                type="number"
                value={budget}
                onChange={function (e) { setBudget(e.target.value); }}
                className="w-full px-4 py-3 border border-slate-300 rounded-lg text-right focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                required
                min="0"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">العملة *</label>
              <select
                value={currency}
                onChange={function (e) { setCurrency(e.target.value); }}
                className="w-full px-4 py-3 border border-slate-300 rounded-lg text-right focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
              >
                <option value="IQD">دينار عراقي (IQD)</option>
                <option value="USD">دولار أمريكي (USD)</option>
              </select>
            </div>
          </div>

          {/* Contract Info Section */}
          <div className="border-t border-slate-200 pt-5 mt-5">
            <h3 className="text-lg font-semibold text-slate-900 mb-4 flex items-center gap-2">
              <FileText size={20} className="text-purple-600" />
              بيانات التعاقد (اختياري)
            </h3>

            <div className="grid grid-cols-2 gap-4 mb-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">نوع العقد</label>
                <select
                  value={contractType}
                  onChange={function (e) { setContractType(e.target.value); }}
                  className="w-full px-4 py-3 border border-slate-300 rounded-lg text-right focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-colors"
                >
                  <option value="">-- اختر نوع العقد --</option>
                  <option value="rent">تأجير</option>
                  <option value="residential">سكني</option>
                  <option value="contracting">مقاولة</option>
                  <option value="ownership">تمليك</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">حالة العقد</label>
                <select
                  value={contractStatus}
                  onChange={function (e) { setContractStatus(e.target.value); }}
                  className="w-full px-4 py-3 border border-slate-300 rounded-lg text-right focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-colors"
                >
                  <option value="">-- اختر حالة العقد --</option>
                  <option value="active">ساري</option>
                  <option value="cancelled">لاغي</option>
                  <option value="expired">غير ساري</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">رقم العقد</label>
                <input
                  type="text"
                  value={contractNumber}
                  onChange={function (e) { setContractNumber(e.target.value); }}
                  className="w-full px-4 py-3 border border-slate-300 rounded-lg text-right focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-colors"
                  placeholder="مثال: 2024/001"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">تاريخ العقد</label>
                <input
                  type="date"
                  value={contractDate}
                  onChange={function (e) { setContractDate(e.target.value); }}
                  className="w-full px-4 py-3 border border-slate-300 rounded-lg text-right focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-colors"
                />
              </div>
            </div>
          </div>

          {/* Files Section */}
          <div className="border-t border-slate-200 pt-5 mt-5">
            <h3 className="text-lg font-semibold text-slate-900 mb-4 flex items-center gap-2">
              <Upload size={20} className="text-blue-600" />
              ملفات المشروع
            </h3>

            {!driveConnected && (
              <div className="p-4 bg-amber-50 border border-amber-200 rounded-lg mb-4">
                <p className="text-sm text-amber-800">
                  <strong>ملاحظة:</strong> لرفع الملفات، يجب ربط Google Drive من إعدادات الشركة أولاً.
                </p>
              </div>
            )}

            {/* Contract Upload */}
            <div className="mb-4">
              <label className="block text-sm font-medium text-slate-700 mb-2">ملف العقد (PDF)</label>
              {contractFile ? (
                <div className="flex items-center justify-between p-3 bg-green-50 border border-green-200 rounded-lg">
                  <div className="flex items-center gap-2">
                    <FileText className="text-green-600" size={20} />
                    <span className="text-sm font-medium text-green-800">{contractFile.name}</span>
                  </div>
                  <button type="button" onClick={removeContract} className="text-red-500 hover:text-red-700">
                    <X size={18} />
                  </button>
                </div>
              ) : (
                <label className={'flex items-center justify-center gap-2 px-6 py-3 rounded-lg font-semibold cursor-pointer transition-colors ' + (driveConnected ? 'bg-blue-50 text-blue-700 border-2 border-dashed border-blue-300 hover:bg-blue-100' : 'bg-slate-100 text-slate-400 border-2 border-dashed border-slate-300 cursor-not-allowed')}>
                  <Upload size={20} />
                  <span>اختر ملف العقد</span>
                  <input type="file" className="hidden" accept=".pdf" onChange={handleContractChange} disabled={!driveConnected} />
                </label>
              )}
            </div>

            {/* Project Files Upload */}
            <div className="mb-4">
              <label className="block text-sm font-medium text-slate-700 mb-2">ملفات المشروع (PDF, Word, Excel)</label>
              <label className={'flex items-center justify-center gap-2 px-6 py-3 rounded-lg font-semibold cursor-pointer transition-colors ' + (driveConnected ? 'bg-slate-50 text-slate-700 border-2 border-dashed border-slate-300 hover:bg-slate-100' : 'bg-slate-100 text-slate-400 border-2 border-dashed border-slate-300 cursor-not-allowed')}>
                <FileText size={20} />
                <span>إضافة ملفات</span>
                <input type="file" className="hidden" accept=".pdf,.doc,.docx,.xls,.xlsx" multiple onChange={handleFilesChange} disabled={!driveConnected} />
              </label>
              {projectFiles.length > 0 && (
                <div className="mt-2 space-y-2">
                  {projectFiles.map(function (file, index) {
                    return (
                      <div key={index} className="flex items-center justify-between p-2 bg-slate-50 rounded">
                        <span className="text-sm">{file.name}</span>
                        <button type="button" onClick={function () { removeFile(index); }} className="text-red-500 hover:text-red-700">
                          <X size={16} />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Project Images Upload */}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">صور المشروع</label>
              <label className={'flex items-center justify-center gap-2 px-6 py-3 rounded-lg font-semibold cursor-pointer transition-colors ' + (driveConnected ? 'bg-purple-50 text-purple-700 border-2 border-dashed border-purple-300 hover:bg-purple-100' : 'bg-slate-100 text-slate-400 border-2 border-dashed border-slate-300 cursor-not-allowed')}>
                <Image size={20} />
                <span>إضافة صور</span>
                <input type="file" className="hidden" accept="image/*" multiple onChange={handleImagesChange} disabled={!driveConnected} />
              </label>
              {projectImages.length > 0 && (
                <div className="mt-2 grid grid-cols-3 gap-2">
                  {projectImages.map(function (file, index) {
                    return (
                      <div key={index} className="relative">
                        <img src={URL.createObjectURL(file)} alt="" className="w-full h-20 object-cover rounded" />
                        <button type="button" onClick={function () { removeImage(index); }} className="absolute top-1 right-1 bg-red-500 text-white rounded-full p-1">
                          <X size={12} />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          <div className="flex gap-3 pt-4">
            <button
              type="submit"
              disabled={loading}
              className="flex-1 bg-blue-600 text-white py-3 rounded-lg font-semibold hover:bg-blue-700 transition-colors disabled:opacity-50"
            >
              {loading ? 'جاري الإنشاء...' : 'إنشاء المشروع'}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="flex-1 bg-slate-100 text-slate-700 py-3 rounded-lg font-semibold hover:bg-slate-200 transition-colors"
            >
              إلغاء
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default Projects;

function EditProjectModal(props) {
  var project = props.project;
  var onClose = props.onClose;
  var onSuccess = props.onSuccess;
  var { API_URL, getAuthHeader, user } = useAuth();

  var [name, setName] = useState(project.name || '');
  var [description, setDescription] = useState(project.description || '');
  var [startDate, setStartDate] = useState(project.start_date || '');
  var [endDate, setEndDate] = useState(project.end_date || '');
  var [budget, setBudget] = useState(project.budget || '');
  var [spent, setSpent] = useState(project.spent || 0);
  var [progress, setProgress] = useState(project.progress || 0);
  var [status, setStatus] = useState(project.status || 'active');
  var [loading, setLoading] = useState(false);

  var isGeneralManager = user && user.role === 'general_manager';

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);

    try {
      var updateData = {
        name: name,
        description: description,
        end_date: endDate || null,
        budget: parseFloat(budget),
        spent: parseFloat(spent),
        status: status
      };

      await axios.put(API_URL + '/projects/' + project.id, updateData, { headers: getAuthHeader() });
      toast.success('تم تحديث المشروع بنجاح');
      onSuccess();
    } catch (error) {
      var detail = error.response && error.response.data ? error.response.data.detail : 'فشل في تحديث المشروع';
      toast.error(detail);
    } finally {
      setLoading(false);
    }
  }

  async function updateProgress(newProgress) {
    try {
      await axios.put(API_URL + '/projects/' + project.id + '/progress?progress=' + newProgress, {}, { headers: getAuthHeader() });
      setProgress(newProgress);
      toast.success('تم تحديث نسبة الإنجاز');
    } catch (error) {
      toast.error(error.response && error.response.data ? error.response.data.detail : 'فشل في تحديث نسبة الإنجاز');
    }
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" onClick={onClose}>
      <div className="bg-white rounded-lg shadow-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto" onClick={function (e) { e.stopPropagation(); }}>
        <div className="p-6 border-b border-slate-200 flex items-center justify-between sticky top-0 bg-white">
          <h2 className="text-2xl font-bold text-slate-900">تعديل المشروع</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600"><X size={24} /></button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5" dir="rtl">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">اسم المشروع *</label>
            <input
              type="text"
              value={name}
              onChange={function (e) { setName(e.target.value); }}
              className="w-full px-4 py-3 border border-slate-300 rounded-lg text-right focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">الوصف</label>
            <textarea
              value={description}
              onChange={function (e) { setDescription(e.target.value); }}
              className="w-full px-4 py-3 border border-slate-300 rounded-lg text-right focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
              rows="3"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">تاريخ البدء</label>
              <input
                type="date"
                value={startDate}
                disabled
                className="w-full px-4 py-3 border border-slate-300 rounded-lg text-right bg-slate-100"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">تاريخ الانتهاء</label>
              <input
                type="date"
                value={endDate}
                onChange={function (e) { setEndDate(e.target.value); }}
                className="w-full px-4 py-3 border border-slate-300 rounded-lg text-right focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">الميزانية *</label>
              <input
                type="number"
                value={budget}
                onChange={function (e) { setBudget(e.target.value); }}
                className="w-full px-4 py-3 border border-slate-300 rounded-lg text-right focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                required
                min="0"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">المصروف</label>
              <input
                type="number"
                value={spent}
                onChange={function (e) { setSpent(e.target.value); }}
                className="w-full px-4 py-3 border border-slate-300 rounded-lg text-right focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                min="0"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">حالة المشروع</label>
            <select
              value={status}
              onChange={function (e) { setStatus(e.target.value); }}
              className="w-full px-4 py-3 border border-slate-300 rounded-lg text-right focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
            >
              <option value="active">نشط</option>
              <option value="delayed">متأخر</option>
              <option value="on_hold">متوقف</option>
              <option value="completed">مكتمل</option>
            </select>
          </div>

          {/* Progress Section - Only for General Manager */}
          {isGeneralManager && (
            <div className="border-t border-slate-200 pt-5 mt-5">
              <label className="block text-sm font-medium text-slate-700 mb-3 flex items-center gap-2">
                <Percent size={18} className="text-green-600" />
                نسبة الإنجاز (فقط للمدير العام)
              </label>
              <div className="flex items-center gap-4">
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={progress}
                  onChange={function (e) { setProgress(parseInt(e.target.value)); }}
                  className="flex-1 h-3 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-green-500"
                />
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={progress}
                    onChange={function (e) {
                      var val = parseInt(e.target.value) || 0;
                      if (val > 100) val = 100;
                      if (val < 0) val = 0;
                      setProgress(val);
                    }}
                    className="w-20 px-3 py-2 border border-slate-300 rounded-lg text-center focus:ring-2 focus:ring-green-500"
                  />
                  <span className="text-slate-600 font-semibold">%</span>
                </div>
              </div>
              <div className="mt-3 w-full h-4 bg-slate-200 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-green-500 to-green-600 rounded-full transition-all duration-300"
                  style={{ width: progress + '%' }}
                ></div>
              </div>
              <button
                type="button"
                onClick={function () { updateProgress(progress); }}
                className="mt-3 w-full bg-green-600 text-white py-2 rounded-lg font-semibold hover:bg-green-700 transition-colors"
              >
                حفظ نسبة الإنجاز
              </button>
            </div>
          )}

          <div className="flex gap-3 pt-4">
            <button
              type="submit"
              disabled={loading}
              className="flex-1 bg-blue-600 text-white py-3 rounded-lg font-semibold hover:bg-blue-700 transition-colors disabled:opacity-50"
            >
              {loading ? 'جاري الحفظ...' : 'حفظ التغييرات'}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="flex-1 bg-slate-100 text-slate-700 py-3 rounded-lg font-semibold hover:bg-slate-200 transition-colors"
            >
              إلغاء
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
