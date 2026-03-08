import React, { useState, useEffect } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { ModeToggle } from './mode-toggle';
import axios from 'axios';
import {
  LayoutDashboard,
  FolderKanban,
  Users,
  Receipt,
  MessageSquare,
  Bell,
  StickyNote,
  Settings,
  LogOut,
  FileText,
  HardDrive,
  Activity,
  Banknote
} from 'lucide-react';

const Sidebar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { API_URL, getAuthHeader } = useAuth();
  const [companySettings, setCompanySettings] = useState(null);

  useEffect(() => {
    fetchCompanySettings();
  }, []);

  const fetchCompanySettings = async () => {
    try {
      const response = await axios.get(`${API_URL}/settings/company`, { headers: getAuthHeader() });
      setCompanySettings(response.data);
    } catch (error) {
      console.error('Failed to fetch company settings', error);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const menuItems = [
    { icon: LayoutDashboard, label: 'لوحة التحكم', path: '/dashboard', roles: ['general_manager', 'project_supervisor', 'work_supervisor', 'employee'] },
    { icon: FolderKanban, label: 'المشاريع', path: '/projects', roles: ['general_manager', 'project_supervisor', 'work_supervisor', 'employee'] },
    { icon: Users, label: 'الموظفين', path: '/workers', roles: ['general_manager', 'project_supervisor', 'work_supervisor'] },
    { icon: Receipt, label: 'المالية', path: '/finances', roles: ['general_manager', 'project_supervisor'] },
    { icon: Banknote, label: 'الرواتب والأجور', path: '/payroll', roles: ['general_manager'] },
    { icon: MessageSquare, label: 'المراسلات', path: '/messages', roles: ['general_manager', 'project_supervisor', 'work_supervisor', 'employee'] },
    { icon: Bell, label: 'الإشعارات', path: '/notifications', roles: ['general_manager', 'project_supervisor', 'work_supervisor', 'employee'] },
    { icon: StickyNote, label: 'ملاحظاتي', path: '/notes', roles: ['general_manager', 'project_supervisor', 'work_supervisor', 'employee'] },
    { icon: FileText, label: 'التقارير', path: '/reports', roles: ['general_manager', 'project_supervisor'] },
    { icon: Activity, label: 'مراقبة الموظفين', path: '/activity-log', roles: ['general_manager', 'project_supervisor'] },
    { icon: Settings, label: 'إدارة المستخدمين', path: '/users', roles: ['general_manager'] },
    { icon: Settings, label: 'إعدادات الشركة', path: '/settings/company', roles: ['general_manager'] },
    { icon: HardDrive, label: 'النسخ الاحتياطي', path: '/backup', roles: ['general_manager'] },
  ];

  const filteredMenuItems = menuItems.filter(item => item.roles.includes(user?.role));

  return (
    <div className="fixed inset-y-0 right-0 z-50 w-64 bg-[#0F172A] dark:bg-card text-white dark:text-card-foreground border-l border-slate-800 dark:border-border" data-testid="sidebar">
      <div className="flex flex-col h-full">
        {/* Logo/Header */}
        <div className="p-6 border-b border-slate-800 dark:border-border">
          {companySettings?.company_logo && (
            <div className="flex justify-center mb-4">
              <img
                src={companySettings.company_logo}
                alt="Company Logo"
                className="max-h-16 object-contain"
                data-testid="sidebar-logo"
              />
            </div>
          )}
          <h1 className="text-2xl font-bold text-right" style={{ fontFamily: 'IBM Plex Sans Arabic' }} data-testid="app-title">
            {companySettings?.company_name || 'إدارة المشاريع'}
          </h1>
          {companySettings?.company_slogan && (
            <p className="text-xs text-slate-400 dark:text-muted-foreground mt-1 text-right" data-testid="company-slogan">
              {companySettings.company_slogan}
            </p>
          )}
          <div className="mt-4 pt-4 border-t border-slate-700 dark:border-border">
            <p className="text-sm text-slate-400 dark:text-muted-foreground text-right" data-testid="user-name">
              {user?.full_name}
            </p>
            <p className="text-xs text-[#F59E0B] dark:text-primary text-right mt-1" data-testid="user-role">
              {user?.role === 'general_manager' && 'مدير عام'}
              {user?.role === 'project_supervisor' && 'مشرف مشروع'}
              {user?.role === 'work_supervisor' && 'مشرف عمل'}
              {user?.role === 'employee' && 'موظف'}
            </p>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto py-4">
          {filteredMenuItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) =>
                `flex items-center gap-3 px-6 py-3 text-right transition-colors ${isActive
                  ? 'bg-[#F59E0B]/20 dark:bg-primary/10 text-[#F59E0B] dark:text-primary border-l-4 border-[#F59E0B] dark:border-primary'
                  : 'text-slate-300 dark:text-muted-foreground hover:bg-slate-800 dark:hover:bg-muted hover:text-white dark:hover:text-foreground'
                }`
              }
              data-testid={`nav-${item.path.substring(1)}`}
            >
              <item.icon size={20} className="ml-auto" />
              <span className="font-medium">{item.label}</span>
            </NavLink>
          ))}
        </nav>

        {/* Logout and Theme toggle */}
        <div className="p-4 border-t border-slate-800 dark:border-border flex items-center justify-between gap-2">
          <ModeToggle />
          <button
            onClick={handleLogout}
            className="flex-1 flex items-center gap-3 px-4 py-3 text-right text-slate-300 dark:text-muted-foreground hover:bg-slate-800 dark:hover:bg-muted hover:text-red-400 dark:hover:text-destructive rounded-md transition-colors"
            data-testid="logout-btn"
          >
            <LogOut size={20} className="ml-auto" />
            <span>تسجيل الخروج</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default Sidebar;
