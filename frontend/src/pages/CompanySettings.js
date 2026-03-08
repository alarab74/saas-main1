import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import axios from 'axios';
import { Building2, Save, Upload, HardDrive, Link, CheckCircle, XCircle, ExternalLink, X, Copy, Shield } from 'lucide-react';
import { toast } from 'sonner';

function CompanySettings() {
  var { API_URL, getAuthHeader, user } = useAuth();
  var [settings, setSettings] = useState({
    company_name: '',
    company_logo: '',
    company_slogan: ''
  });
  var [companyInfo, setCompanyInfo] = useState({
    support_code: '',
    subscription_status: '',
    subscription_end: ''
  });
  var [driveSettings, setDriveSettings] = useState({
    folder_url: '',
    folder_id: '',
    connected: false
  });
  var [loading, setLoading] = useState(true);
  var [saving, setSaving] = useState(false);
  var [uploading, setUploading] = useState(false);
  var [savingDrive, setSavingDrive] = useState(false);
  var [driveFolderUrl, setDriveFolderUrl] = useState('');

  useEffect(function () {
    if (user && user.role !== 'general_manager') {
      toast.error('ليس لديك صلاحية للوصول');
      return;
    }
    fetchSettings();
    fetchCompanyInfo();
    fetchDriveSettings();
  }, []);

  async function fetchSettings() {
    try {
      var response = await axios.get(API_URL + '/settings/company', { headers: getAuthHeader() });
      setSettings({
        company_name: response.data.company_name || '',
        company_logo: response.data.company_logo || '',
        company_slogan: response.data.company_slogan || ''
      });
    } catch (error) {
      toast.error('فشل في تحميل الإعدادات');
    } finally {
      setLoading(false);
    }
  }

  async function fetchCompanyInfo() {
    try {
      var response = await axios.get(API_URL + '/company/info', { headers: getAuthHeader() });
      setCompanyInfo({
        support_code: response.data.support_code || '',
        subscription_status: response.data.subscription_status || '',
        subscription_end: response.data.subscription_end || ''
      });
    } catch (error) {
      console.error('Failed to fetch company info');
    }
  }

  async function fetchDriveSettings() {
    try {
      var response = await axios.get(API_URL + '/drive/settings', { headers: getAuthHeader() });
      setDriveSettings(response.data);
      if (response.data.folder_url) {
        setDriveFolderUrl(response.data.folder_url);
      }
    } catch (error) {
      setDriveSettings({ folder_url: '', folder_id: '', connected: false });
    }
  }

  function copyToClipboard(text) {
    navigator.clipboard.writeText(text);
    toast.success('تم نسخ الكود');
  }

  async function handleSave() {
    setSaving(true);
    try {
      await axios.put(API_URL + '/settings/company', settings, { headers: getAuthHeader() });
      toast.success('تم حفظ الإعدادات بنجاح');
    } catch (error) {
      toast.error('فشل في حفظ الإعدادات');
    } finally {
      setSaving(false);
    }
  }

  async function handleLogoUpload(e) {
    var file = e.target.files && e.target.files[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toast.error('يرجى اختيار صورة');
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      toast.error('حجم الصورة يجب أن يكون أقل من 2 ميجابايت');
      return;
    }

    setUploading(true);
    var formData = new FormData();
    formData.append('file', file);

    try {
      var response = await axios.post(API_URL + '/settings/company/logo', formData, {
        headers: Object.assign({}, getAuthHeader(), { 'Content-Type': 'multipart/form-data' })
      });

      setSettings(Object.assign({}, settings, { company_logo: response.data.logo_url }));
      toast.success('تم رفع الشعار بنجاح');
      fetchSettings();
    } catch (error) {
      toast.error('فشل في رفع الشعار');
    } finally {
      setUploading(false);
    }
  }

  function extractFolderId(url) {
    // Extract folder ID from Google Drive URL
    // Formats:
    // https://drive.google.com/drive/folders/FOLDER_ID
    // https://drive.google.com/drive/u/0/folders/FOLDER_ID
    var match = url.match(/folders\/([a-zA-Z0-9_-]+)/);
    if (match) {
      return match[1];
    }
    return null;
  }

  async function saveDriveLink() {
    if (!driveFolderUrl.trim()) {
      toast.error('يرجى إدخال رابط المجلد');
      return;
    }

    var folderId = extractFolderId(driveFolderUrl);
    if (!folderId) {
      toast.error('رابط غير صحيح. يرجى نسخ رابط المجلد من Google Drive');
      return;
    }

    setSavingDrive(true);
    try {
      await axios.post(API_URL + '/drive/settings', {
        folder_url: driveFolderUrl,
        folder_id: folderId
      }, { headers: getAuthHeader() });

      toast.success('تم ربط Google Drive بنجاح!');
      fetchDriveSettings();
    } catch (error) {
      var detail = error.response && error.response.data ? error.response.data.detail : 'فشل في حفظ الإعدادات';
      toast.error(detail);
    } finally {
      setSavingDrive(false);
    }
  }

  async function disconnectDrive() {
    if (!window.confirm('هل تريد إلغاء ربط Google Drive؟')) return;

    try {
      await axios.delete(API_URL + '/drive/settings', { headers: getAuthHeader() });
      toast.success('تم إلغاء الربط');
      setDriveSettings({ folder_url: '', folder_id: '', connected: false });
      setDriveFolderUrl('');
    } catch (error) {
      toast.error('فشل في إلغاء الربط');
    }
  }

  if (user && user.role !== 'general_manager') {
    return (
      <div className="p-6" dir="rtl">
        <div className="bg-red-500/10 border border-red-500/20 rounded-lg p-8 text-center">
          <p className="text-red-500 text-lg">ليس لديك صلاحية للوصول إلى الإعدادات</p>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6" dir="rtl" data-testid="company-settings-page">
      <div className="mb-8">
        <h1 className="text-4xl font-bold text-foreground mb-2">إعدادات الشركة</h1>
        <p className="text-muted-foreground">تخصيص معلومات وشعار الشركة وربط الخدمات</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Company Info Section */}
        <div className="bg-card rounded-lg border border-border shadow-sm p-6">
          <h2 className="text-xl font-bold text-foreground mb-6 flex items-center gap-2">
            <Building2 size={24} className="text-blue-500" />
            معلومات الشركة
          </h2>

          <div className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-foreground mb-2">اسم الشركة</label>
              <input
                type="text"
                value={settings.company_name}
                onChange={function (e) { setSettings(Object.assign({}, settings, { company_name: e.target.value })); }}
                className="w-full px-4 py-3 border border-border bg-background text-foreground rounded-lg text-right focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors"
                placeholder="أدخل اسم الشركة"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-foreground mb-2">شعار الشركة (Slogan)</label>
              <input
                type="text"
                value={settings.company_slogan}
                onChange={function (e) { setSettings(Object.assign({}, settings, { company_slogan: e.target.value })); }}
                className="w-full px-4 py-3 border border-border bg-background text-foreground rounded-lg text-right focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors"
                placeholder="أدخل شعار الشركة"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-foreground mb-2">شعار الشركة (Logo)</label>
              <div className="space-y-3">
                <label className="flex items-center justify-center gap-2 bg-blue-600 text-white px-6 py-3 rounded-lg font-semibold hover:bg-blue-700 transition-colors cursor-pointer">
                  <Upload size={20} />
                  <span>{uploading ? 'جاري الرفع...' : 'اختر صورة الشعار'}</span>
                  <input type="file" className="hidden" accept="image/*" onChange={handleLogoUpload} disabled={uploading} />
                </label>
                <p className="text-xs text-muted-foreground">PNG أو JPG، الحد الأقصى: 2 ميجابايت</p>

                {settings.company_logo && (
                  <div className="p-4 bg-muted rounded-lg">
                    <p className="text-sm text-muted-foreground mb-2">معاينة:</p>
                    <div className="flex justify-center">
                      <img src={settings.company_logo} alt="Logo" className="max-h-24 object-contain" />
                    </div>
                  </div>
                )}
              </div>
            </div>

            <button
              onClick={handleSave}
              disabled={saving}
              className="w-full flex items-center justify-center gap-2 bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 px-6 py-3 rounded-lg font-semibold hover:bg-slate-800 dark:hover:bg-slate-200 transition-colors disabled:opacity-50"
            >
              <Save size={20} />
              <span>{saving ? 'جاري الحفظ...' : 'حفظ الإعدادات'}</span>
            </button>
          </div>
        </div>

        {/* Google Drive Section */}
        <div className="bg-card rounded-lg border border-border shadow-sm p-6">
          <h2 className="text-xl font-bold text-foreground mb-6 flex items-center gap-2">
            <HardDrive size={24} className="text-green-500" />
            ربط Google Drive
          </h2>

          <div className="space-y-4">
            <p className="text-muted-foreground text-sm">
              أضف رابط مجلد Google Drive لتخزين ملفات الشركة ووثائق الموظفين.
            </p>

            {/* Status */}
            <div className={'p-4 rounded-lg ' + (driveSettings.connected ? 'bg-green-500/10 border border-green-500/20' : 'bg-muted border border-border')}>
              <div className="flex items-center gap-3">
                {driveSettings.connected ? (
                  <CheckCircle className="text-green-500" size={24} />
                ) : (
                  <XCircle className="text-slate-400" size={24} />
                )}
                <div className="flex-1">
                  <p className={'font-semibold ' + (driveSettings.connected ? 'text-green-500' : 'text-muted-foreground')}>
                    {driveSettings.connected ? 'مربوط بنجاح' : 'غير مربوط'}
                  </p>
                </div>
                {driveSettings.connected && (
                  <button
                    onClick={disconnectDrive}
                    className="text-red-500 hover:text-red-600 text-sm"
                  >
                    إلغاء الربط
                  </button>
                )}
              </div>
            </div>

            {driveSettings.connected ? (
              <div className="space-y-3">
                <div className="p-3 bg-blue-500/10 rounded-lg">
                  <p className="text-sm text-blue-500 mb-2"><strong>الميزات المتاحة:</strong></p>
                  <ul className="text-sm text-blue-500/80 space-y-1 list-disc list-inside">
                    <li>رفع وثائق الموظفين</li>
                    <li>تخزين ملفات المشاريع</li>
                    <li>حفظ العقود والفواتير</li>
                  </ul>
                </div>
                <a
                  href={driveSettings.folder_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-2 bg-blue-600 text-white px-6 py-3 rounded-lg font-semibold hover:bg-blue-700 transition-colors"
                >
                  <ExternalLink size={20} />
                  فتح المجلد في Drive
                </a>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Instructions */}
                <div className="p-4 bg-amber-500/10 border border-amber-500/20 rounded-lg">
                  <p className="text-sm text-amber-500 font-semibold mb-2">كيفية الربط:</p>
                  <ol className="text-sm text-amber-500/80 space-y-1 list-decimal list-inside">
                    <li>افتح Google Drive</li>
                    <li>أنشئ مجلد جديد للشركة</li>
                    <li>انقر بزر الماوس الأيمن على المجلد</li>
                    <li>اختر "مشاركة" ثم "نسخ الرابط"</li>
                    <li>الصق الرابط في الخانة أدناه</li>
                  </ol>
                </div>

                {/* Input */}
                <div>
                  <label className="block text-sm font-medium text-foreground mb-2">
                    <Link size={14} className="inline ml-1" />
                    رابط مجلد Google Drive
                  </label>
                  <input
                    type="url"
                    value={driveFolderUrl}
                    onChange={function (e) { setDriveFolderUrl(e.target.value); }}
                    className="w-full px-4 py-3 border border-border bg-background text-foreground rounded-lg text-right focus:ring-2 focus:ring-green-500 focus:border-transparent transition-colors"
                    placeholder="https://drive.google.com/drive/folders/..."
                    dir="ltr"
                  />
                </div>

                <button
                  onClick={saveDriveLink}
                  disabled={savingDrive || !driveFolderUrl.trim()}
                  className="w-full flex items-center justify-center gap-2 bg-green-600 text-white px-6 py-3 rounded-lg font-semibold hover:bg-green-700 transition-colors disabled:opacity-50"
                >
                  <Link size={20} />
                  <span>{savingDrive ? 'جاري الربط...' : 'ربط المجلد'}</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Support Code - Small at bottom */}
      {companyInfo.support_code && (
        <div className="bg-muted rounded-lg p-4 flex items-center justify-between border border-border">
          <div className="flex items-center gap-3">
            <Shield size={18} className="text-purple-500" />
            <span className="text-sm text-muted-foreground">كود الدعم الفني:</span>
            <span className="font-mono font-bold text-purple-600 bg-purple-500/10 px-3 py-1 rounded" data-testid="support-code">
              {companyInfo.support_code}
            </span>
          </div>
          <button
            onClick={function () { copyToClipboard(companyInfo.support_code); }}
            className="text-muted-foreground hover:text-purple-500 p-2 hover:bg-purple-500/10 rounded transition-colors"
            title="نسخ الكود"
          >
            <Copy size={16} />
          </button>
        </div>
      )}
    </div>
  );
}

export default CompanySettings;
