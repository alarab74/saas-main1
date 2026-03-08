import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../contexts/AuthContext';
import { format, startOfMonth, endOfMonth } from 'date-fns';
import { Calculator, Calendar, FileText, Download, ChevronDown, ChevronUp } from 'lucide-react';
import { toast } from 'sonner';

export default function Payroll() {
    const { API_URL, getAuthHeader } = useAuth();

    const [startDate, setStartDate] = useState(format(startOfMonth(new Date()), 'yyyy-MM-dd'));
    const [endDate, setEndDate] = useState(format(endOfMonth(new Date()), 'yyyy-MM-dd'));

    const [loading, setLoading] = useState(false);
    const [processing, setProcessing] = useState(false);
    const [report, setReport] = useState(null);
    const [activeTab, setActiveTab] = useState('daily_wage');
    const [expandedRows, setExpandedRows] = useState({});

    const toggleRow = (id) => {
        setExpandedRows(prev => ({ ...prev, [id]: !prev[id] }));
    };

    const fetchReport = async () => {
        setLoading(true);
        try {
            const response = await axios.get(`${API_URL}/payroll/report`, {
                headers: getAuthHeader(),
                params: { startDate, endDate }
            });
            setReport(response.data);
        } catch (error) {
            console.error("Error fetching payroll:", error);
            toast.error('فشل في تحميل التقرير المالي للرواتب');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchReport();
        // eslint-disable-next-line
    }, []);

    const recordExpenses = async () => {
        if (!window.confirm('هل أنت متأكد من رغبتك في ترحيل واعتماد رواتب هذه الفترة كمصروفات في قسم المالية؟\nملاحظة: سيتم إضافة إجمالي الرواتب لكل مشروع إلى التكلفة الإجمالية (المصروفات).')) {
            return;
        }

        setProcessing(true);
        try {
            const response = await axios.post(`${API_URL}/payroll/record-expenses`,
                { start_date: startDate, end_date: endDate },
                { headers: getAuthHeader() }
            );
            toast.success(response.data.message || 'تم ترحيل الرواتب وتحديث حسابات المشاريع بنجاح');
        } catch (error) {
            console.error("Error recording expenses:", error);
            toast.error(error.response?.data?.message || 'تعذر ترحيل الرواتب إلى المالية');
        } finally {
            setProcessing(false);
        }
    };

    const formatCurrency = (amount) => {
        return new Intl.NumberFormat('ar-SA').format(amount || 0) + ' د.ع';
    };

    return (
        <div className="p-6 max-w-7xl mx-auto min-h-screen bg-background text-foreground" dir="rtl">

            {/* Header */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
                <div>
                    <h1 className="text-3xl font-bold text-foreground">الرواتب والأجور</h1>
                    <p className="text-muted-foreground mt-2">نظام احتساب المستحقات المالية للعقود والأجور اليومية</p>
                </div>
            </div>

            {/* Filters Card */}
            <div className="bg-card rounded-xl border border-border shadow-sm p-6 mb-8">
                <div className="flex flex-col md:flex-row gap-6 items-end">
                    <div className="w-full md:w-1/3">
                        <label className="block text-sm font-medium text-foreground mb-2 flex items-center gap-2">
                            <Calendar size={16} /> من تاريخ
                        </label>
                        <input
                            type="date"
                            value={startDate}
                            onChange={(e) => setStartDate(e.target.value)}
                            className="w-full px-4 py-2 bg-background border border-border rounded-lg text-foreground focus:ring-2 focus:ring-amber-500 focus:border-amber-500"
                        />
                    </div>
                    <div className="w-full md:w-1/3">
                        <label className="block text-sm font-medium text-foreground mb-2 flex items-center gap-2">
                            <Calendar size={16} /> إلى تاريخ
                        </label>
                        <input
                            type="date"
                            value={endDate}
                            onChange={(e) => setEndDate(e.target.value)}
                            className="w-full px-4 py-2 bg-background border border-border rounded-lg text-foreground focus:ring-2 focus:ring-amber-500 focus:border-amber-500"
                        />
                    </div>
                    <div className="w-full md:w-1/3 flex gap-3">
                        <button
                            onClick={fetchReport}
                            className="flex-1 bg-amber-500 hover:bg-amber-600 text-white px-4 py-2 rounded-lg font-medium transition-colors flex items-center justify-center gap-2"
                        >
                            <Calculator size={18} /> احتساب
                        </button>
                        <button
                            onClick={() => window.print()}
                            className="border border-border text-foreground hover:bg-muted px-4 py-2 rounded-lg transition-colors flex items-center justify-center"
                            title="طباعة التقرير"
                        >
                            <Download size={18} />
                        </button>
                    </div>
                </div>

                {report && (
                    <div className="mt-6 pt-4 border-t border-border flex justify-end">
                        <button
                            onClick={recordExpenses}
                            disabled={processing || loading}
                            className="bg-emerald-600 hover:bg-emerald-700 text-white px-6 py-2 rounded-lg font-medium transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
                        >
                            {processing ? (
                                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                            ) : (
                                <FileText size={18} />
                            )}
                            اعتماد وتسجيل في المالية
                        </button>
                    </div>
                )}
            </div>

            {/* Tabs */}
            <div className="flex gap-4 mb-6 border-b border-border pb-1">
                <button
                    onClick={() => setActiveTab('daily_wage')}
                    className={`px-6 py-2 font-medium rounded-t-lg transition-colors border-b-2 ${activeTab === 'daily_wage' ? 'border-amber-500 text-amber-500 bg-amber-500/10' : 'border-transparent text-muted-foreground hover:text-foreground'}`}
                >
                    الأجور اليومية
                </button>
                <button
                    onClick={() => setActiveTab('contract')}
                    className={`px-6 py-2 font-medium rounded-t-lg transition-colors border-b-2 ${activeTab === 'contract' ? 'border-amber-500 text-amber-500 bg-amber-500/10' : 'border-transparent text-muted-foreground hover:text-foreground'}`}
                >
                    العقود الزمنية
                </button>
            </div>

            {/* Loading State */}
            {loading && (
                <div className="flex justify-center p-12">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-amber-500"></div>
                </div>
            )}

            {/* Daily Wage Table */}
            {!loading && report && activeTab === 'daily_wage' && (
                <div className="space-y-6">
                    {report.daily_wage_workers?.length === 0 ? (
                        <div className="bg-card rounded-xl border border-border shadow-sm p-8 text-center text-muted-foreground">لا يوجد بيانات للأجور اليومية لهذه الفترة</div>
                    ) : (
                        Object.entries(
                            report.daily_wage_workers.reduce((acc, curr) => {
                                const proj = curr.project_name || 'غير محدد';
                                if (!acc[proj]) acc[proj] = [];
                                acc[proj].push(curr);
                                return acc;
                            }, {})
                        ).map(([projectName, workers]) => (
                            <div key={projectName} className="bg-card rounded-xl border border-border shadow-sm overflow-hidden">
                                <div className="bg-muted px-6 py-4 border-b border-border flex justify-between items-center">
                                    <h3 className="font-bold text-lg text-foreground flex items-center gap-2">
                                        <span className="w-3 h-3 rounded-full bg-amber-500 inline-block"></span>
                                        مشروع: {projectName}
                                    </h3>
                                    <span className="text-sm bg-background border border-border px-3 py-1 rounded-full text-muted-foreground font-medium">
                                        {workers.length} عمّال
                                    </span>
                                </div>
                                <div className="overflow-x-auto">
                                    <table className="w-full">
                                        <thead className="bg-muted/50">
                                            <tr>
                                                <th className="px-6 py-4 text-right text-sm font-semibold text-muted-foreground w-1/4">العامل</th>
                                                <th className="px-6 py-4 text-right text-sm font-semibold text-muted-foreground w-1/6">المهنة</th>
                                                <th className="px-6 py-4 text-right text-sm font-semibold text-muted-foreground w-1/6">الأجر اليومي</th>
                                                <th className="px-6 py-4 text-right text-sm font-semibold text-muted-foreground w-1/6">أيام العمل الصافية</th>
                                                <th className="px-6 py-4 text-right text-sm font-semibold text-muted-foreground w-1/6">إجمالي الراتب</th>
                                                <th className="px-6 py-4 text-center text-sm font-semibold text-muted-foreground w-1/12">تفاصيل</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-border">
                                            {workers.map(w => (
                                                <React.Fragment key={w.worker_id}>
                                                    <tr className="hover:bg-muted/50 transition-colors">
                                                        <td className="px-6 py-4">
                                                            <div className="font-medium text-foreground">{w.worker_name}</div>
                                                        </td>
                                                        <td className="px-6 py-4 text-muted-foreground">{w.role || '-'}</td>
                                                        <td className="px-6 py-4 text-muted-foreground">{formatCurrency(w.daily_rate)}</td>
                                                        <td className="px-6 py-4">
                                                            <span className="bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-500 px-3 py-1 rounded-full text-sm font-bold shadow-sm">
                                                                {w.total_active_days} يوم
                                                            </span>
                                                        </td>
                                                        <td className="px-6 py-4 font-bold text-emerald-600 dark:text-emerald-400">{formatCurrency(w.total_pay_amount)}</td>
                                                        <td className="px-6 py-4 text-center">
                                                            <button
                                                                onClick={() => toggleRow(w.worker_id)}
                                                                className="bg-background border border-border hover:bg-muted text-foreground p-1.5 rounded transition-colors inline-flex justify-center"
                                                            >
                                                                {expandedRows[w.worker_id] ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                                                            </button>
                                                        </td>
                                                    </tr>
                                                    {expandedRows[w.worker_id] && (
                                                        <tr className="bg-muted/20">
                                                            <td colSpan="6" className="px-8 py-4 border-b border-border/50">
                                                                <div className="text-sm space-y-3 bg-background p-4 rounded-lg border border-border">
                                                                    <p className="font-semibold text-foreground flex items-center gap-2">
                                                                        <FileText size={16} className="text-amber-500" />
                                                                        فترات العمل المحتسبة:
                                                                    </p>
                                                                    {w.breakdown_intervals?.length > 0 ? (
                                                                        <ul className="space-y-2 text-muted-foreground pr-6 border-r-2 border-border">
                                                                            {w.breakdown_intervals.map((interval, idx) => (
                                                                                <li key={idx} className="flex items-center gap-2">
                                                                                    <span className="w-1.5 h-1.5 rounded-full bg-muted-foreground/50"></span>
                                                                                    من <span className="text-foreground tracking-wider font-mono">{interval.from}</span>
                                                                                    إلى <span className="text-foreground tracking-wider font-mono">{interval.to}</span>
                                                                                    <span className="mx-2 text-xs bg-muted px-2 py-0.5 rounded-md font-medium text-foreground border border-border">({interval.days} أيام)</span>
                                                                                </li>
                                                                            ))}
                                                                        </ul>
                                                                    ) : (
                                                                        <p className="text-muted-foreground">لا يوجد فترات نشطة في هذا النطاق.</p>
                                                                    )}
                                                                    <p className="text-xs text-muted-foreground/70 mt-3 pt-2 border-t border-border border-dashed">* {w.notes}</p>
                                                                </div>
                                                            </td>
                                                        </tr>
                                                    )}
                                                </React.Fragment>
                                            ))}
                                        </tbody>
                                    </table>
                                    <div className="bg-muted/30 px-6 py-4 border-t border-border flex justify-between items-center">
                                        <span className="font-medium text-muted-foreground">إجمالي رواتب مشروع ({projectName}):</span>
                                        <span className="font-bold text-lg text-emerald-600 dark:text-emerald-400">{formatCurrency(workers.reduce((acc, curr) => acc + curr.total_pay_amount, 0))}</span>
                                    </div>
                                </div>
                            </div>
                        ))
                    )}
                </div>
            )}

            {/* Contract Table */}
            {!loading && report && activeTab === 'contract' && (
                <div className="space-y-6">
                    {report.contract_workers?.length === 0 ? (
                        <div className="bg-card rounded-xl border border-border shadow-sm p-8 text-center text-muted-foreground">لا يوجد بيانات عقود زمنية لهذه الفترة</div>
                    ) : (
                        Object.entries(
                            report.contract_workers.reduce((acc, curr) => {
                                const proj = curr.project_name || 'غير محدد';
                                if (!acc[proj]) acc[proj] = [];
                                acc[proj].push(curr);
                                return acc;
                            }, {})
                        ).map(([projectName, workers]) => (
                            <div key={projectName} className="bg-card rounded-xl border border-border shadow-sm overflow-hidden">
                                <div className="bg-muted px-6 py-4 border-b border-border flex justify-between items-center">
                                    <h3 className="font-bold text-lg text-foreground flex items-center gap-2">
                                        <span className="w-3 h-3 rounded-full bg-blue-500 inline-block"></span>
                                        مشروع: {projectName}
                                    </h3>
                                    <span className="text-sm bg-background border border-border px-3 py-1 rounded-full text-muted-foreground font-medium">
                                        {workers.length} موظفين
                                    </span>
                                </div>
                                <div className="overflow-x-auto">
                                    <table className="w-full">
                                        <thead className="bg-muted/50">
                                            <tr>
                                                <th className="px-6 py-4 text-right text-sm font-semibold text-muted-foreground w-1/4">الموظف</th>
                                                <th className="px-6 py-4 text-right text-sm font-semibold text-muted-foreground w-1/5">المهنة</th>
                                                <th className="px-6 py-4 text-right text-sm font-semibold text-muted-foreground w-1/5">الراتب الشهري (الكامل)</th>
                                                <th className="px-6 py-4 text-right text-sm font-semibold text-muted-foreground w-1/5">المستحق (بناءً على تاريخ العقد)</th>
                                                <th className="px-6 py-4 text-right text-sm font-semibold text-muted-foreground w-1/5">ملاحظات</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-border">
                                            {workers.map(w => (
                                                <tr key={w.worker_id} className="hover:bg-muted/50 transition-colors">
                                                    <td className="px-6 py-4">
                                                        <div className="font-medium text-foreground">{w.worker_name}</div>
                                                    </td>
                                                    <td className="px-6 py-4 text-muted-foreground">{w.role || '-'}</td>
                                                    <td className="px-6 py-4 text-muted-foreground">{formatCurrency(w.monthly_salary)}</td>
                                                    <td className="px-6 py-4 font-bold text-emerald-600 dark:text-emerald-400">{formatCurrency(w.total_pay_amount)}</td>
                                                    <td className="px-6 py-4 text-xs text-muted-foreground max-w-[200px] truncate" title={w.notes}>{w.notes}</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                    <div className="bg-muted/30 px-6 py-4 border-t border-border flex justify-between items-center">
                                        <span className="font-medium text-muted-foreground">إجمالي رواتب مشروع ({projectName}):</span>
                                        <span className="font-bold text-lg text-emerald-600 dark:text-emerald-400">{formatCurrency(workers.reduce((acc, curr) => acc + curr.total_pay_amount, 0))}</span>
                                    </div>
                                </div>
                            </div>
                        ))
                    )}
                </div>
            )}

        </div>
    );
}
