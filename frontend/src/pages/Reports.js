import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import axios from 'axios';
import { FileText, Download, Calendar, Filter, BarChart3, FileSpreadsheet, Building2, TrendingUp, Users, DollarSign } from 'lucide-react';
import { toast } from 'sonner';
import { formatDate } from '../lib/utils';
import { BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import * as XLSX from 'xlsx';

const Reports = () => {
  const { API_URL, getAuthHeader } = useAuth();
  const [projects, setProjects] = useState([]);
  const [groups, setGroups] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [workers, setWorkers] = useState([]);
  const [companySettings, setCompanySettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [reportType, setReportType] = useState('financial');
  const [selectedProject, setSelectedProject] = useState('all');
  const [dateRange, setDateRange] = useState({
    start: new Date(new Date().getFullYear(), 0, 1).toISOString().split('T')[0],
    end: new Date().toISOString().split('T')[0]
  });

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    if (selectedProject && selectedProject !== 'all') {
      fetchProjectGroups(selectedProject);
    } else {
      setGroups([]);
    }
  }, [selectedProject]);

  const fetchData = async () => {
    try {
      const [projectsRes, expensesRes, invoicesRes, workersRes, settingsRes] = await Promise.all([
        axios.get(`${API_URL}/projects`, { headers: getAuthHeader() }),
        axios.get(`${API_URL}/expenses`, { headers: getAuthHeader() }),
        axios.get(`${API_URL}/invoices`, { headers: getAuthHeader() }),
        axios.get(`${API_URL}/workers`, { headers: getAuthHeader() }),
        axios.get(`${API_URL}/settings/company`, { headers: getAuthHeader() })
      ]);

      setProjects(projectsRes.data);
      setExpenses(expensesRes.data);
      setInvoices(invoicesRes.data);
      setWorkers(workersRes.data);
      setCompanySettings(settingsRes.data);
    } catch (error) {
      toast.error('فشل في تحميل البيانات');
    } finally {
      setLoading(false);
    }
  };

  const fetchProjectGroups = async (projectId) => {
    try {
      const res = await axios.get(`${API_URL}/groups?project_id=${projectId}`, { headers: getAuthHeader() });
      setGroups(res.data || []);
    } catch (error) {
      setGroups([]);
    }
  };

  const getFilteredData = () => {
    let filteredProjects = projects;
    let filteredExpenses = expenses;
    let filteredWorkers = workers;

    if (selectedProject !== 'all') {
      filteredProjects = projects.filter(p => p.id === selectedProject);
      filteredExpenses = expenses.filter(e => e.project_id === selectedProject);
      filteredWorkers = workers.filter(w => w.project_id === selectedProject);
    }

    // Filter by date range
    filteredExpenses = filteredExpenses.filter(e => {
      const expDate = new Date(e.date || e.created_at);
      return expDate >= new Date(dateRange.start) && expDate <= new Date(dateRange.end);
    });

    return { filteredProjects, filteredExpenses, filteredWorkers };
  };

  const { filteredProjects, filteredExpenses, filteredWorkers } = getFilteredData();

  // Calculate stats
  const totalBudget = filteredProjects.reduce((sum, p) => sum + (p.budget || 0), 0);
  const totalSpent = filteredProjects.reduce((sum, p) => sum + (p.spent || 0), 0);
  const totalExpenses = filteredExpenses.reduce((sum, e) => sum + (e.amount || 0), 0);
  const avgProgress = filteredProjects.length > 0
    ? Math.round(filteredProjects.reduce((sum, p) => sum + (p.progress || 0), 0) / filteredProjects.length)
    : 0;

  // Export to Excel
  const exportToExcel = () => {
    const workbook = XLSX.utils.book_new();

    // Sheet 1: Overview
    const overviewData = [
      ['التقرير المالي وتقدم المشاريع'],
      ['الشركة:', companySettings?.company_name || 'غير محدد'],
      ['تاريخ التقرير:', formatDate(new Date())],
      ['الفترة:', `من ${dateRange.start} إلى ${dateRange.end}`],
      [''],
      ['الملخص العام'],
      ['إجمالي الميزانيات:', totalBudget.toLocaleString() + ' د.ع'],
      ['إجمالي المصروفات:', totalSpent.toLocaleString() + ' د.ع'],
      ['المتبقي:', (totalBudget - totalSpent).toLocaleString() + ' د.ع'],
      ['متوسط نسبة الإنجاز:', avgProgress + '%'],
      ['عدد المشاريع:', filteredProjects.length],
      ['عدد العمال:', filteredWorkers.filter(w => w.status === 'active').length],
    ];
    const overviewSheet = XLSX.utils.aoa_to_sheet(overviewData);
    XLSX.utils.book_append_sheet(workbook, overviewSheet, 'ملخص');

    // Sheet 2: Projects
    const projectsHeader = ['اسم المشروع', 'نسبة الإنجاز', 'الميزانية', 'المصروف', 'المتبقي', 'الحالة', 'نوع العقد', 'حالة العقد'];
    const projectsData = filteredProjects.map(p => [
      p.name,
      (p.progress || 0) + '%',
      (p.budget || 0).toLocaleString(),
      (p.spent || 0).toLocaleString(),
      ((p.budget || 0) - (p.spent || 0)).toLocaleString(),
      p.status === 'active' ? 'نشط' : p.status === 'completed' ? 'مكتمل' : p.status === 'delayed' ? 'متأخر' : 'متوقف',
      p.contract_type === 'rent' ? 'تأجير' : p.contract_type === 'residential' ? 'سكني' : p.contract_type === 'contracting' ? 'مقاولة' : p.contract_type === 'ownership' ? 'تمليك' : '-',
      p.contract_status === 'active' ? 'ساري' : p.contract_status === 'cancelled' ? 'لاغي' : p.contract_status === 'expired' ? 'غير ساري' : '-'
    ]);
    const projectsSheet = XLSX.utils.aoa_to_sheet([projectsHeader, ...projectsData]);
    XLSX.utils.book_append_sheet(workbook, projectsSheet, 'المشاريع');

    // Sheet 3: Groups (if project selected)
    if (selectedProject !== 'all' && groups.length > 0) {
      const groupsHeader = ['اسم الكروب', 'نسبة الإنجاز', 'عدد الأعضاء', 'تاريخ البدء', 'تاريخ الانتهاء', 'الحالة'];
      const groupsData = groups.map(g => [
        g.name,
        (g.progress || 0) + '%',
        g.members?.length || 0,
        g.start_date || '-',
        g.estimated_end_date || '-',
        g.status === 'active' ? 'نشط' : g.status === 'completed' ? 'مكتمل' : 'متوقف'
      ]);
      const groupsSheet = XLSX.utils.aoa_to_sheet([groupsHeader, ...groupsData]);
      XLSX.utils.book_append_sheet(workbook, groupsSheet, 'الكروبات');
    }

    // Sheet 4: Expenses
    const expensesHeader = ['التاريخ', 'الوصف', 'المبلغ', 'الفئة'];
    const expensesData = filteredExpenses.map(e => [
      formatDate(new Date(e.date || e.created_at)),
      e.description || '-',
      (e.amount || 0).toLocaleString(),
      e.category || '-'
    ]);
    const expensesSheet = XLSX.utils.aoa_to_sheet([expensesHeader, ...expensesData]);
    XLSX.utils.book_append_sheet(workbook, expensesSheet, 'المصروفات');

    // Sheet 5: Workers
    const workersHeader = ['الاسم', 'المشروع', 'الأجر اليومي', 'الحالة', 'الجنسية'];
    const workersData = filteredWorkers.map(w => {
      const proj = projects.find(p => p.id === w.project_id);
      return [
        w.name,
        proj?.name || '-',
        (w.daily_rate || 0).toLocaleString(),
        w.status === 'active' ? 'نشط' : 'غير نشط',
        w.nationality || '-'
      ];
    });
    const workersSheet = XLSX.utils.aoa_to_sheet([workersHeader, ...workersData]);
    XLSX.utils.book_append_sheet(workbook, workersSheet, 'العمال');

    // Save file
    const fileName = `تقرير_${selectedProject === 'all' ? 'كل_المشاريع' : filteredProjects[0]?.name || 'مشروع'}_${new Date().toISOString().split('T')[0]}.xlsx`;
    XLSX.writeFile(workbook, fileName);
    toast.success('تم تصدير التقرير إلى Excel بنجاح');
  };

  // Export to PDF
  const exportToPDF = () => {
    const pdf = new jsPDF('p', 'mm', 'a4');
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    let yPosition = 20;

    // Add company logo if available
    if (companySettings?.company_logo) {
      try {
        pdf.addImage(companySettings.company_logo, 'PNG', pageWidth - 40, 10, 30, 30);
      } catch (error) {
        console.log('Logo error');
      }
    }

    // Title
    pdf.setFontSize(20);
    pdf.setFont('helvetica', 'bold');
    pdf.text(companySettings?.company_name || 'Project Report', pageWidth / 2, yPosition, { align: 'center' });

    yPosition += 8;
    pdf.setFontSize(12);
    pdf.setFont('helvetica', 'normal');
    pdf.text(`Date: ${formatDate(new Date())}`, pageWidth / 2, yPosition, { align: 'center' });

    yPosition += 6;
    pdf.setFontSize(10);
    pdf.text(`Period: ${dateRange.start} - ${dateRange.end}`, pageWidth / 2, yPosition, { align: 'center' });

    yPosition += 15;

    // Summary Box
    pdf.setFillColor(245, 245, 245);
    pdf.roundedRect(15, yPosition, pageWidth - 30, 35, 3, 3, 'F');

    pdf.setFontSize(14);
    pdf.setFont('helvetica', 'bold');
    pdf.text('Summary', 20, yPosition + 8);

    pdf.setFontSize(10);
    pdf.setFont('helvetica', 'normal');
    const summaryItems = [
      [`Total Budget: ${totalBudget.toLocaleString()} IQD`, `Total Spent: ${totalSpent.toLocaleString()} IQD`],
      [`Remaining: ${(totalBudget - totalSpent).toLocaleString()} IQD`, `Avg Progress: ${avgProgress}%`],
      [`Projects: ${filteredProjects.length}`, `Workers: ${filteredWorkers.filter(w => w.status === 'active').length}`]
    ];

    let summaryY = yPosition + 15;
    summaryItems.forEach(row => {
      pdf.text(row[0], 25, summaryY);
      pdf.text(row[1], pageWidth / 2 + 10, summaryY);
      summaryY += 6;
    });

    yPosition += 45;

    // Projects Table
    pdf.setFontSize(14);
    pdf.setFont('helvetica', 'bold');
    pdf.text('Projects Details', 20, yPosition);
    yPosition += 5;

    const projectTableData = filteredProjects.map(p => [
      p.name.substring(0, 20),
      `${p.progress || 0}%`,
      `${(p.budget || 0).toLocaleString()}`,
      `${(p.spent || 0).toLocaleString()}`,
      p.status === 'active' ? 'Active' : p.status === 'completed' ? 'Done' : 'Hold'
    ]);

    pdf.autoTable({
      startY: yPosition,
      head: [['Project', 'Progress', 'Budget', 'Spent', 'Status']],
      body: projectTableData,
      styles: { fontSize: 9, cellPadding: 3 },
      headStyles: { fillColor: [15, 23, 42], textColor: [255, 255, 255], fontStyle: 'bold' },
      alternateRowStyles: { fillColor: [248, 250, 252] },
      margin: { left: 15, right: 15 }
    });

    yPosition = pdf.lastAutoTable.finalY + 15;

    // Groups Table (if project selected)
    if (selectedProject !== 'all' && groups.length > 0) {
      if (yPosition > pageHeight - 60) {
        pdf.addPage();
        yPosition = 20;
      }

      pdf.setFontSize(14);
      pdf.setFont('helvetica', 'bold');
      pdf.text('Groups Details', 20, yPosition);
      yPosition += 5;

      const groupTableData = groups.map(g => [
        g.name,
        `${g.progress || 0}%`,
        g.members?.length || 0,
        g.start_date || '-',
        g.status === 'active' ? 'Active' : g.status === 'completed' ? 'Done' : 'Paused'
      ]);

      pdf.autoTable({
        startY: yPosition,
        head: [['Group', 'Progress', 'Members', 'Start Date', 'Status']],
        body: groupTableData,
        styles: { fontSize: 9, cellPadding: 3 },
        headStyles: { fillColor: [124, 58, 237], textColor: [255, 255, 255], fontStyle: 'bold' },
        alternateRowStyles: { fillColor: [248, 250, 252] },
        margin: { left: 15, right: 15 }
      });

      yPosition = pdf.lastAutoTable.finalY + 15;
    }

    // Expenses Summary
    if (filteredExpenses.length > 0 && yPosition < pageHeight - 60) {
      pdf.setFontSize(14);
      pdf.setFont('helvetica', 'bold');
      pdf.text('Expenses Summary', 20, yPosition);
      yPosition += 5;

      const expenseTableData = filteredExpenses.slice(0, 10).map(e => [
        formatDate(new Date(e.date || e.created_at)),
        (e.description || '-').substring(0, 30),
        `${(e.amount || 0).toLocaleString()}`,
        e.category || '-'
      ]);

      pdf.autoTable({
        startY: yPosition,
        head: [['Date', 'Description', 'Amount', 'Category']],
        body: expenseTableData,
        styles: { fontSize: 9, cellPadding: 3 },
        headStyles: { fillColor: [234, 88, 12], textColor: [255, 255, 255], fontStyle: 'bold' },
        alternateRowStyles: { fillColor: [248, 250, 252] },
        margin: { left: 15, right: 15 }
      });
    }

    // Footer on all pages
    const totalPages = pdf.internal.pages.length - 1;
    for (let i = 1; i <= totalPages; i++) {
      pdf.setPage(i);
      pdf.setFontSize(9);
      pdf.setTextColor(150);
      pdf.text(`Page ${i} / ${totalPages}`, pageWidth / 2, pageHeight - 10, { align: 'center' });
      pdf.text(companySettings?.company_name || 'Project Management System', pageWidth - 15, pageHeight - 10, { align: 'right' });
    }

    // Save
    const fileName = `Report_${selectedProject === 'all' ? 'All_Projects' : filteredProjects[0]?.name || 'Project'}_${new Date().toISOString().split('T')[0]}.pdf`;
    pdf.save(fileName);
    toast.success('تم تصدير التقرير إلى PDF بنجاح');
  };

  // Chart colors
  const COLORS = ['#0F172A', '#F59E0B', '#10B981', '#EF4444', '#8B5CF6', '#3B82F6'];

  // Prepare chart data
  const projectChartData = filteredProjects.map(p => ({
    name: p.name.length > 10 ? p.name.substring(0, 10) + '...' : p.name,
    budget: p.budget || 0,
    spent: p.spent || 0,
    progress: p.progress || 0
  }));

  const statusChartData = [
    { name: 'Active', value: filteredProjects.filter(p => p.status === 'active').length, color: '#10B981' },
    { name: 'Completed', value: filteredProjects.filter(p => p.status === 'completed').length, color: '#3B82F6' },
    { name: 'Delayed', value: filteredProjects.filter(p => p.status === 'delayed').length, color: '#EF4444' },
    { name: 'On Hold', value: filteredProjects.filter(p => p.status === 'on_hold').length, color: '#F59E0B' }
  ].filter(d => d.value > 0);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-amber-500"></div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6" dir="rtl" data-testid="reports-page">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-4xl font-bold text-foreground mb-2">التقارير</h1>
          <p className="text-muted-foreground">تقارير مالية وتقدم المشاريع</p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={exportToExcel}
            className="flex items-center gap-2 bg-green-600 text-white px-5 py-3 rounded-lg font-semibold hover:bg-green-700 transition-colors"
            data-testid="export-excel-btn"
          >
            <FileSpreadsheet size={20} />
            تصدير Excel
          </button>
          <button
            onClick={exportToPDF}
            className="flex items-center gap-2 bg-red-600 text-white px-5 py-3 rounded-lg font-semibold hover:bg-red-700 transition-colors"
            data-testid="export-pdf-btn"
          >
            <FileText size={20} />
            تصدير PDF
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-card rounded-lg border border-border shadow-sm p-5">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2">
            <Filter size={20} className="text-muted-foreground" />
            <span className="font-semibold text-foreground">تصفية:</span>
          </div>

          <div>
            <label className="block text-xs text-muted-foreground mb-1">المشروع</label>
            <select
              value={selectedProject}
              onChange={(e) => setSelectedProject(e.target.value)}
              className="px-4 py-2 border border-border bg-background text-foreground rounded-lg focus:ring-2 focus:ring-amber-500"
            >
              <option value="all">جميع المشاريع</option>
              {projects.map(p => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs text-muted-foreground mb-1">من تاريخ</label>
            <input
              type="date"
              value={dateRange.start}
              onChange={(e) => setDateRange({ ...dateRange, start: e.target.value })}
              className="px-4 py-2 border border-border bg-background text-foreground rounded-lg focus:ring-2 focus:ring-amber-500"
            />
          </div>

          <div>
            <label className="block text-xs text-muted-foreground mb-1">إلى تاريخ</label>
            <input
              type="date"
              value={dateRange.end}
              onChange={(e) => setDateRange({ ...dateRange, end: e.target.value })}
              className="px-4 py-2 border border-border bg-background text-foreground rounded-lg focus:ring-2 focus:ring-amber-500"
            />
          </div>

          <div>
            <label className="block text-xs text-muted-foreground mb-1">نوع التقرير</label>
            <select
              value={reportType}
              onChange={(e) => setReportType(e.target.value)}
              className="px-4 py-2 border border-border bg-background text-foreground rounded-lg focus:ring-2 focus:ring-amber-500"
            >
              <option value="financial">مالي</option>
              <option value="progress">تقدم</option>
            </select>
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-card rounded-lg border border-border shadow-sm p-5">
          <div className="flex items-center justify-between">
            <div className="bg-blue-500/20 p-3 rounded-lg">
              <DollarSign className="text-blue-500" size={24} />
            </div>
            <div className="text-left">
              <p className="text-xs text-muted-foreground">إجمالي الميزانية</p>
              <p className="text-xl font-bold text-foreground">{totalBudget.toLocaleString()}</p>
              <p className="text-xs text-muted-foreground">د.ع</p>
            </div>
          </div>
        </div>

        <div className="bg-card rounded-lg border border-border shadow-sm p-5">
          <div className="flex items-center justify-between">
            <div className="bg-red-500/20 p-3 rounded-lg">
              <TrendingUp className="text-red-500" size={24} />
            </div>
            <div className="text-left">
              <p className="text-xs text-muted-foreground">إجمالي المصروف</p>
              <p className="text-xl font-bold text-foreground">{totalSpent.toLocaleString()}</p>
              <p className="text-xs text-muted-foreground">د.ع</p>
            </div>
          </div>
        </div>

        <div className="bg-card rounded-lg border border-border shadow-sm p-5">
          <div className="flex items-center justify-between">
            <div className="bg-green-500/20 p-3 rounded-lg">
              <BarChart3 className="text-green-500" size={24} />
            </div>
            <div className="text-left">
              <p className="text-xs text-muted-foreground">متوسط الإنجاز</p>
              <p className="text-xl font-bold text-foreground">{avgProgress}%</p>
              <p className="text-xs text-muted-foreground">من الإجمالي</p>
            </div>
          </div>
        </div>

        <div className="bg-card rounded-lg border border-border shadow-sm p-5">
          <div className="flex items-center justify-between">
            <div className="bg-purple-500/20 p-3 rounded-lg">
              <Users className="text-purple-500" size={24} />
            </div>
            <div className="text-left">
              <p className="text-xs text-muted-foreground">العمال النشطين</p>
              <p className="text-xl font-bold text-foreground">{filteredWorkers.filter(w => w.status === 'active').length}</p>
              <p className="text-xs text-muted-foreground">عامل</p>
            </div>
          </div>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Budget vs Spent Chart */}
        <div className="bg-card rounded-lg border border-border shadow-sm p-5">
          <h3 className="text-lg font-bold text-foreground mb-4">الميزانية مقابل المصروف</h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={projectChartData} margin={{ top: 20, right: 30, left: 40, bottom: 20 }}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" stroke="currentColor" className="text-muted-foreground" />
              <YAxis
                stroke="currentColor"
                className="text-muted-foreground"
                tickFormatter={(value) => new Intl.NumberFormat('en-US', { notation: "compact", compactDisplay: "short" }).format(value)}
                width={80}
              />
              <Tooltip contentStyle={{ backgroundColor: 'var(--card)', borderColor: 'var(--border)', color: 'var(--foreground)' }} formatter={(value) => new Intl.NumberFormat('ar-SA').format(value)} />
              <Legend />
              <Bar dataKey="budget" name="الميزانية" fill="#3B82F6" />
              <Bar dataKey="spent" name="المصروف" fill="#EF4444" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Status Distribution */}
        <div className="bg-card rounded-lg border border-border shadow-sm p-5">
          <h3 className="text-lg font-bold text-foreground mb-4">توزيع حالات المشاريع</h3>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart margin={{ top: 20, right: 30, left: 30, bottom: 20 }}>
              <Pie
                data={statusChartData}
                cx="50%"
                cy="50%"
                innerRadius={60}
                outerRadius={80}
                paddingAngle={5}
                dataKey="value"
                labelLine={true}
                label={({ cx, cy, midAngle, innerRadius, outerRadius, percent, index, name, value, x, y }) => (
                  <text x={x} y={y} fill="var(--foreground)" textAnchor={x > cx ? 'start' : 'end'} dominantBaseline="central" fontSize={12} className="font-semibold">
                    {`${name} ${(percent * 100).toFixed(0)}%`}
                  </text>
                )}
              >
                {statusChartData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip contentStyle={{ backgroundColor: 'var(--card)', borderColor: 'var(--border)', color: 'var(--foreground)' }} />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Progress Chart */}
      <div className="bg-card rounded-lg border border-border shadow-sm p-5">
        <h3 className="text-lg font-bold text-foreground mb-4">نسب إنجاز المشاريع</h3>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={projectChartData} layout="vertical" margin={{ top: 20, right: 30, left: 40, bottom: 20 }}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis type="number" domain={[0, 100]} stroke="currentColor" className="text-muted-foreground" />
            <YAxis dataKey="name" type="category" width={100} stroke="currentColor" className="text-muted-foreground" style={{ fontSize: '12px' }} />
            <Tooltip contentStyle={{ backgroundColor: 'var(--card)', borderColor: 'var(--border)', color: 'var(--foreground)' }} formatter={(value) => `${value}%`} />
            <Bar dataKey="progress" name="نسبة الإنجاز" fill="#10B981" />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Groups Table (if project selected) */}
      {selectedProject !== 'all' && groups.length > 0 && (
        <div className="bg-card rounded-lg border border-border shadow-sm overflow-hidden">
          <div className="p-5 border-b border-border">
            <h3 className="text-lg font-bold text-foreground">كروبات المشروع</h3>
          </div>
          <table className="w-full">
            <thead className="bg-muted">
              <tr>
                <th className="px-6 py-3 text-right text-sm font-semibold text-muted-foreground">الكروب</th>
                <th className="px-6 py-3 text-right text-sm font-semibold text-muted-foreground">نسبة الإنجاز</th>
                <th className="px-6 py-3 text-right text-sm font-semibold text-muted-foreground">الأعضاء</th>
                <th className="px-6 py-3 text-right text-sm font-semibold text-muted-foreground">تاريخ البدء</th>
                <th className="px-6 py-3 text-right text-sm font-semibold text-muted-foreground">الحالة</th>
              </tr>
            </thead>
            <tbody>
              {groups.map(g => (
                <tr key={g.id} className="border-b border-border hover:bg-muted/50">
                  <td className="px-6 py-4 font-medium text-foreground">{g.name}</td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <div className="w-24 h-2 bg-muted rounded-full overflow-hidden">
                        <div className="h-full bg-purple-600 rounded-full" style={{ width: `${g.progress || 0}%` }}></div>
                      </div>
                      <span className="text-sm font-semibold text-foreground">{g.progress || 0}%</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-foreground">{g.members?.length || 0}</td>
                  <td className="px-6 py-4 text-foreground">{g.start_date || '-'}</td>
                  <td className="px-6 py-4">
                    <span className={`px-2 py-1 rounded-full text-xs font-semibold ${g.status === 'active' ? 'bg-green-500/20 text-green-500' :
                      g.status === 'completed' ? 'bg-blue-500/20 text-blue-500' :
                        'bg-amber-500/20 text-amber-500'
                      }`}>
                      {g.status === 'active' ? 'نشط' : g.status === 'completed' ? 'مكتمل' : 'متوقف'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Projects Details Table */}
      <div className="bg-card rounded-lg border border-border shadow-sm overflow-hidden">
        <div className="p-5 border-b border-border">
          <h3 className="text-lg font-bold text-foreground">تفاصيل المشاريع</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-muted">
              <tr>
                <th className="px-6 py-3 text-right text-sm font-semibold text-muted-foreground">المشروع</th>
                <th className="px-6 py-3 text-right text-sm font-semibold text-muted-foreground">الإنجاز</th>
                <th className="px-6 py-3 text-right text-sm font-semibold text-muted-foreground">الميزانية</th>
                <th className="px-6 py-3 text-right text-sm font-semibold text-muted-foreground">المصروف</th>
                <th className="px-6 py-3 text-right text-sm font-semibold text-muted-foreground">المتبقي</th>
                <th className="px-6 py-3 text-right text-sm font-semibold text-muted-foreground">نوع العقد</th>
                <th className="px-6 py-3 text-right text-sm font-semibold text-muted-foreground">حالة العقد</th>
                <th className="px-6 py-3 text-right text-sm font-semibold text-muted-foreground">الحالة</th>
              </tr>
            </thead>
            <tbody>
              {filteredProjects.map(p => (
                <tr key={p.id} className="border-b border-border hover:bg-muted/50">
                  <td className="px-6 py-4 font-medium text-foreground">{p.name}</td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <div className="w-16 h-2 bg-muted rounded-full overflow-hidden">
                        <div className="h-full bg-green-500 rounded-full" style={{ width: `${p.progress || 0}%` }}></div>
                      </div>
                      <span className="text-sm text-foreground">{p.progress || 0}%</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-green-500 font-semibold">{(p.budget || 0).toLocaleString()}</td>
                  <td className="px-6 py-4 text-red-500 font-semibold">{(p.spent || 0).toLocaleString()}</td>
                  <td className="px-6 py-4 text-blue-500 font-semibold">{((p.budget || 0) - (p.spent || 0)).toLocaleString()}</td>
                  <td className="px-6 py-4">
                    {p.contract_type ? (
                      <span className="px-2 py-1 bg-blue-500/20 text-blue-500 rounded-full text-xs">
                        {p.contract_type === 'rent' ? 'تأجير' : p.contract_type === 'residential' ? 'سكني' : p.contract_type === 'contracting' ? 'مقاولة' : 'تمليك'}
                      </span>
                    ) : '-'}
                  </td>
                  <td className="px-6 py-4">
                    {p.contract_status ? (
                      <span className={`px-2 py-1 rounded-full text-xs ${p.contract_status === 'active' ? 'bg-green-500/20 text-green-500' :
                        p.contract_status === 'cancelled' ? 'bg-red-500/20 text-red-500' :
                          'bg-amber-500/20 text-amber-500'
                        }`}>
                        {p.contract_status === 'active' ? 'ساري' : p.contract_status === 'cancelled' ? 'لاغي' : 'غير ساري'}
                      </span>
                    ) : '-'}
                  </td>
                  <td className="px-6 py-4">
                    <span className={`px-2 py-1 rounded-full text-xs font-semibold ${p.status === 'active' ? 'bg-green-500/20 text-green-500' :
                      p.status === 'completed' ? 'bg-blue-500/20 text-blue-500' :
                        p.status === 'delayed' ? 'bg-red-500/20 text-red-500' :
                          'bg-amber-500/20 text-amber-500'
                      }`}>
                      {p.status === 'active' ? 'نشط' : p.status === 'completed' ? 'مكتمل' : p.status === 'delayed' ? 'متأخر' : 'متوقف'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default Reports;
