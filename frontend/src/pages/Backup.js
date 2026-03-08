import React, { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import axios from 'axios';
import { Download, Database, Calendar, FileDown, CheckCircle, Upload, AlertTriangle } from 'lucide-react';
import { toast } from 'sonner';

const Backup = () => {
  const { API_URL, getAuthHeader, user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [lastBackup, setLastBackup] = useState(null);
  const [importing, setImporting] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);

  const exportBackup = async () => {
    setLoading(true);
    try {
      const response = await axios.get(`${API_URL}/backup/export`, { headers: getAuthHeader() });

      // Create download
      const dataStr = JSON.stringify(response.data, null, 2);
      const dataBlob = new Blob([dataStr], { type: 'application/json' });
      const url = URL.createObjectURL(dataBlob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `backup_${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      setLastBackup(new Date());
      toast.success('تم تصدير النسخة الاحتياطية بنجاح');
    } catch (error) {
      toast.error('فشل في تصدير النسخة الاحتياطية');
    } finally {
      setLoading(false);
    }
  };

  const importBackup = async (file) => {
    setImporting(true);
    try {
      const text = await file.text();
      const data = JSON.parse(text);

      const response = await axios.post(`${API_URL}/backup/import`, data, { headers: getAuthHeader() });

      if (response.data.success) {
        toast.success('تم استيراد النسخة الاحتياطية بنجاح');
        setShowImportModal(false);
        // Reload page to show new data
        setTimeout(() => window.location.reload(), 1500);
      }
    } catch (error) {
      toast.error(error.response?.data?.detail || 'فشل في استيراد النسخة الاحتياطية');
    } finally {
      setImporting(false);
    }
  };

  if (user?.role !== 'general_manager') {
    return (
      <div className="p-6" dir="rtl">
        <div className="bg-red-50 border border-red-200 rounded-lg p-8 text-center">
          <p className="text-red-800 text-lg">ليس لديك صلاحية للوصول إلى النسخ الاحتياطي</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6" dir="rtl" data-testid="backup-page">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-4xl font-bold text-foreground mb-2" style={{ fontFamily: 'IBM Plex Sans Arabic' }}>
          النسخ الاحتياطي
        </h1>
        <p className="text-muted-foreground">تصدير نسخة احتياطية من بيانات النظام</p>
      </div>

      {/* Main Card */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Export */}
        <div className="bg-card rounded-lg border border-border shadow-sm p-8">
          <div className="flex flex-col items-center justify-center text-center space-y-6">
            <div className="w-24 h-24 bg-amber-500/10 rounded-full flex items-center justify-center">
              <Database className="text-amber-500" size={48} />
            </div>

            <div>
              <h2 className="text-2xl font-bold text-foreground mb-2" style={{ fontFamily: 'IBM Plex Sans Arabic' }}>
                تصدير النسخة الاحتياطية
              </h2>
              <p className="text-muted-foreground">
                قم بتصدير نسخة احتياطية كاملة من جميع بيانات النظام بصيغة JSON
              </p>
            </div>

            <button
              onClick={exportBackup}
              disabled={loading}
              className="flex items-center gap-3 bg-amber-500 text-slate-900 px-8 py-4 rounded-md font-semibold hover:bg-amber-600 transition-colors disabled:opacity-50"
              data-testid="export-backup-btn"
            >
              <Download size={24} />
              <span>{loading ? 'جاري التصدير...' : 'تصدير'}</span>
            </button>

            {lastBackup && (
              <div className="flex items-center gap-2 text-green-500 bg-green-500/10 px-4 py-2 rounded-md">
                <CheckCircle size={20} />
                <span className="text-sm">
                  آخر تصدير: {lastBackup.toLocaleString('ar-SA')}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Import */}
        <div className="bg-card rounded-lg border border-border shadow-sm p-8">
          <div className="flex flex-col items-center justify-center text-center space-y-6">
            <div className="w-24 h-24 bg-blue-500/10 rounded-full flex items-center justify-center">
              <Upload className="text-blue-500" size={48} />
            </div>

            <div>
              <h2 className="text-2xl font-bold text-foreground mb-2" style={{ fontFamily: 'IBM Plex Sans Arabic' }}>
                استيراد نسخة احتياطية
              </h2>
              <p className="text-muted-foreground">
                قم باستيراد نسخة احتياطية سابقة لاستعادة البيانات
              </p>
            </div>

            <button
              onClick={() => setShowImportModal(true)}
              disabled={importing}
              className="flex items-center gap-3 bg-blue-600 text-white px-8 py-4 rounded-md font-semibold hover:bg-blue-700 transition-colors disabled:opacity-50"
              data-testid="import-backup-btn"
            >
              <Upload size={24} />
              <span>{importing ? 'جاري الاستيراد...' : 'استيراد'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Info Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <InfoCard
          icon={FileDown}
          title="التصدير اليدوي"
          description="قم بتصدير نسخة احتياطية يدوياً في أي وقت"
        />
        <InfoCard
          icon={Database}
          title="البيانات المشمولة"
          description="جميع المشاريع، المستخدمين، العمال، المصروفات، والفواتير"
        />
        <InfoCard
          icon={Calendar}
          title="التنسيق"
          description="ملف JSON يمكن استيراده لاحقاً"
        />
      </div>

      {/* Instructions */}
      <div className="bg-blue-500/10 border border-blue-500/20 rounded-lg p-6">
        <h3 className="font-bold text-blue-500 mb-3 text-right">تعليمات هامة:</h3>
        <ul className="space-y-2 text-blue-500/80 text-sm text-right">
          <li>• احفظ النسخة الاحتياطية في مكان آمن</li>
          <li>• يُنصح بعمل نسخة احتياطية أسبوعياً على الأقل</li>
          <li>• الملف يحتوي على جميع البيانات الحساسة، احفظه بشكل آمن</li>
          <li>• يمكن استخدام النسخة لاستعادة البيانات في حالة الحاجة</li>
          <li className="text-red-500 font-semibold">• تحذير: استيراد نسخة احتياطية سيضيف البيانات الموجودة فيها إلى النظام</li>
        </ul>
      </div>

      {/* Import Modal */}
      {showImportModal && (
        <ImportModal
          onClose={() => setShowImportModal(false)}
          onImport={importBackup}
          importing={importing}
        />
      )}
    </div>
  );
};

const ImportModal = ({ onClose, onImport, importing }) => {
  const [selectedFile, setSelectedFile] = useState(null);

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file && file.type === 'application/json') {
      setSelectedFile(file);
    } else {
      toast.error('يرجى اختيار ملف JSON صحيح');
    }
  };

  const handleImport = () => {
    if (selectedFile) {
      onImport(selectedFile);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4" onClick={onClose}>
      <div className="bg-card border border-border rounded-lg shadow-lg max-w-xl w-full" onClick={(e) => e.stopPropagation()} data-testid="import-modal">
        <div className="p-6 border-b border-border">
          <h2 className="text-2xl font-bold text-foreground text-right" style={{ fontFamily: 'IBM Plex Sans Arabic' }}>
            استيراد نسخة احتياطية
          </h2>
        </div>

        <div className="p-6 space-y-4" dir="rtl">
          <div className="bg-amber-500/10 border border-amber-500/20 rounded-lg p-4 flex items-start gap-3">
            <AlertTriangle className="text-amber-500 flex-shrink-0 mt-1" size={24} />
            <div className="text-right">
              <h3 className="font-semibold text-amber-500 mb-1">تحذير مهم</h3>
              <p className="text-sm text-amber-500/80">
                سيتم إضافة البيانات من النسخة الاحتياطية إلى النظام. لن يتم حذف أي بيانات موجودة.
              </p>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-foreground mb-2 text-right">
              اختر ملف النسخة الاحتياطية (JSON)
            </label>
            <input
              type="file"
              accept=".json"
              onChange={handleFileChange}
              className="w-full px-4 py-2 border border-border bg-background text-foreground rounded-md text-right focus:ring-2 focus:ring-amber-500 focus:border-transparent"
              data-testid="backup-file-input"
            />
            {selectedFile && (
              <p className="text-sm text-green-500 mt-2 text-right">
                ملف مختار: {selectedFile.name}
              </p>
            )}
          </div>

          <div className="flex gap-3 pt-4">
            <button
              onClick={handleImport}
              disabled={!selectedFile || importing}
              className="flex-1 bg-blue-600 text-white py-3 rounded-md font-semibold hover:bg-blue-700 transition-colors disabled:opacity-50"
              data-testid="confirm-import-btn"
            >
              {importing ? 'جاري الاستيراد...' : 'استيراد'}
            </button>
            <button
              onClick={onClose}
              disabled={importing}
              className="flex-1 bg-muted text-foreground py-3 rounded-md font-semibold hover:bg-muted/80 transition-colors disabled:opacity-50"
              data-testid="cancel-import-btn"
            >
              إلغاء
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

const InfoCard = ({ icon: Icon, title, description }) => {
  return (
    <div className="bg-card rounded-lg border border-border shadow-sm p-6 text-center">
      <div className="w-12 h-12 bg-muted rounded-lg flex items-center justify-center mx-auto mb-3">
        <Icon className="text-muted-foreground" size={24} />
      </div>
      <h3 className="font-semibold text-foreground mb-2">{title}</h3>
      <p className="text-sm text-muted-foreground">{description}</p>
    </div>
  );
};

export default Backup;
