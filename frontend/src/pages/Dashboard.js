import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import axios from 'axios';
import { FolderKanban, Users, DollarSign, TrendingUp, AlertCircle, CheckCircle } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { formatDate } from '../lib/utils';

const Dashboard = () => {
  const { API_URL, getAuthHeader } = useAuth();
  const [stats, setStats] = useState(null);
  const [projects, setProjects] = useState([]);
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const [statsRes, projectsRes, activitiesRes] = await Promise.all([
        axios.get(`${API_URL}/dashboard/stats`, { headers: getAuthHeader() }),
        axios.get(`${API_URL}/projects`, { headers: getAuthHeader() }),
        axios.get(`${API_URL}/activities`, { headers: getAuthHeader() })
      ]);

      setStats(statsRes.data);
      setProjects(projectsRes.data);
      setActivities(activitiesRes.data.slice(0, 10));
    } catch (error) {
      console.error('Failed to fetch dashboard data', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen" data-testid="loading-spinner">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#F59E0B]"></div>
      </div>
    );
  }

  const activeProjects = projects.filter(p => p.status === 'active');
  const delayedProjects = projects.filter(p => p.status === 'delayed');

  const projectStatusData = [
    { name: 'نشط', value: projects.filter(p => p.status === 'active').length, color: '#10B981' },
    { name: 'متأخر', value: projects.filter(p => p.status === 'delayed').length, color: '#EF4444' },
    { name: 'متوقف', value: projects.filter(p => p.status === 'on_hold').length, color: '#F59E0B' },
    { name: 'مكتمل', value: projects.filter(p => p.status === 'completed').length, color: '#0F172A' }
  ];

  const topProjects = projects.slice(0, 5);

  return (
    <div className="p-6 space-y-6" dir="rtl" data-testid="dashboard-page">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-4xl font-bold text-foreground mb-2" style={{ fontFamily: 'IBM Plex Sans Arabic' }}>
          لوحة التحكم
        </h1>
        <p className="text-muted-foreground">نظرة عامة على المشاريع والأنشطة</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          icon={FolderKanban}
          title="إجمالي المشاريع"
          value={stats?.total_projects || 0}
          subtitle={`${stats?.active_projects || 0} مشروع نشط`}
          color="bg-blue-500"
          testId="total-projects-card"
        />
        <StatCard
          icon={Users}
          title="عدد العمال"
          value={stats?.total_workers || 0}
          subtitle="عامل نشط"
          color="bg-green-500"
          testId="total-workers-card"
        />
        <StatCard
          icon={DollarSign}
          title="الميزانية الكلية"
          value={`${(stats?.total_budget || 0).toLocaleString('ar-SA')} د.ع`}
          subtitle="إجمالي الميزانيات"
          color="bg-[#F59E0B]"
          testId="total-budget-card"
        />
        <StatCard
          icon={TrendingUp}
          title="إجمالي المصروفات"
          value={`${(stats?.total_spent || 0).toLocaleString('ar-SA')} د.ع`}
          subtitle={`${stats?.total_budget > 0 ? ((stats?.total_spent / stats?.total_budget) * 100).toFixed(1) : 0}% من الميزانية`}
          color="bg-red-500"
          testId="total-spent-card"
        />
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Project Status Chart */}
        <div className="bg-card rounded-lg border border-border shadow-sm p-6" data-testid="project-status-chart">
          <h2 className="text-xl font-semibold text-foreground mb-4 text-right" style={{ fontFamily: 'IBM Plex Sans Arabic' }}>
            حالة المشاريع
          </h2>
          <ResponsiveContainer width="100%" height={320}>
            <PieChart>
              <Pie
                data={projectStatusData}
                cx="50%"
                cy="50%"
                innerRadius={85}
                outerRadius={110}
                paddingAngle={4}
                dataKey="value"
                stroke="none"
                cornerRadius={6}
              >
                {projectStatusData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{
                  borderRadius: '12px',
                  border: '1px solid #E2E8F0',
                  boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1)',
                  fontFamily: 'inherit',
                  backgroundColor: 'white',
                  textAlign: 'right',
                  direction: 'rtl'
                }}
                itemStyle={{ color: '#0F172A', fontWeight: '600' }}
                formatter={(value) => [value, 'عدد المشاريع']}
              />
              <Legend
                verticalAlign="bottom"
                height={36}
                iconType="circle"
                wrapperStyle={{ paddingTop: '20px' }}
                formatter={(value, entry, index) => <span className="text-sm text-slate-700 font-medium mr-2">{value}</span>}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* Top Projects by Budget */}
        <div className="bg-card rounded-lg border border-border shadow-sm p-6" data-testid="top-projects-chart">
          <h2 className="text-xl font-semibold text-foreground mb-4 text-right" style={{ fontFamily: 'IBM Plex Sans Arabic' }}>
            أكبر المشاريع (الميزانية)
          </h2>
          <ResponsiveContainer width="100%" height={320}>
            <BarChart data={topProjects} layout="vertical" margin={{ top: 10, right: 10, left: 40, bottom: 10 }} barSize={16}>
              <CartesianGrid strokeDasharray="3 3" horizontal={false} vertical={true} stroke="#E2E8F0" />
              <XAxis
                type="number"
                tickFormatter={(value) => new Intl.NumberFormat('en-US', { notation: "compact", compactDisplay: "short" }).format(value)}
                axisLine={false}
                tickLine={false}
                tick={{ fill: '#64748B', fontSize: 12 }}
                tickMargin={10}
              />
              <YAxis
                dataKey="name"
                type="category"
                width={100}
                axisLine={false}
                tickLine={false}
                tick={{ fill: '#475569', fontSize: 13, fontWeight: 500 }}
                tickMargin={30}
              />
              <Tooltip
                cursor={{ fill: '#F1F5F9' }}
                contentStyle={{
                  borderRadius: '12px',
                  border: '1px solid #E2E8F0',
                  boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)',
                  fontFamily: 'inherit',
                  backgroundColor: 'white',
                  textAlign: 'right',
                  direction: 'rtl'
                }}
                itemStyle={{ color: '#0F172A', fontWeight: '600' }}
                formatter={(value, name) => [`${value.toLocaleString('ar-SA')} د.ع`, name]}
                labelStyle={{ color: '#64748B', marginBottom: '8px', fontWeight: '500' }}
              />
              <Legend
                verticalAlign="top"
                height={36}
                iconType="circle"
                wrapperStyle={{ paddingBottom: '10px' }}
                formatter={(value) => <span className="text-sm text-slate-700 font-medium mr-2">{value}</span>}
              />
              <Bar dataKey="budget" fill="#F59E0B" name="الميزانية" radius={[0, 6, 6, 0]} />
              <Bar dataKey="spent" fill="#EF4444" name="المصروف" radius={[0, 6, 6, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Active Projects & Activities */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Active Projects */}
        <div className="bg-card rounded-lg border border-border shadow-sm p-6" data-testid="active-projects-list">
          <h2 className="text-xl font-semibold text-foreground mb-4 text-right" style={{ fontFamily: 'IBM Plex Sans Arabic' }}>
            المشاريع النشطة
          </h2>
          <div className="space-y-3">
            {activeProjects.length === 0 ? (
              <p className="text-muted-foreground text-center py-8">لا توجد مشاريع نشطة</p>
            ) : (
              activeProjects.slice(0, 5).map((project) => (
                <div key={project.id} className="flex items-center justify-between p-3 bg-muted rounded-md hover:bg-accent transition-colors" data-testid={`project-${project.id}`}>
                  <div className="flex-1 text-right">
                    <h3 className="font-semibold text-foreground">{project.name}</h3>
                    <div className="flex items-center justify-end gap-2 mt-1">
                      <span className="text-xs text-muted-foreground font-number">
                        {project.progress}%
                      </span>
                      <div className="w-32 h-2 bg-slate-200 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-[#10B981] rounded-full"
                          style={{ width: `${project.progress}%` }}
                        ></div>
                      </div>
                    </div>
                  </div>
                  <CheckCircle className="text-green-500 mr-3" size={20} />
                </div>
              ))
            )}
          </div>
        </div>

        {/* Recent Activities */}
        <div className="bg-card rounded-lg border border-border shadow-sm p-6" data-testid="recent-activities">
          <h2 className="text-xl font-semibold text-foreground mb-4 text-right" style={{ fontFamily: 'IBM Plex Sans Arabic' }}>
            النشاطات الأخيرة
          </h2>
          <div className="space-y-3 max-h-96 overflow-y-auto">
            {activities.length === 0 ? (
              <p className="text-muted-foreground text-center py-8">لا توجد نشاطات</p>
            ) : (
              activities.map((activity) => (
                <div key={activity.id} className="flex items-start gap-3 p-3 bg-muted rounded-md" data-testid={`activity-${activity.id}`}>
                  <div className="flex-shrink-0 w-2 h-2 bg-[#F59E0B] rounded-full mt-2"></div>
                  <div className="flex-1 text-right">
                    <p className="text-sm text-foreground">{activity.description}</p>
                    <p className="text-xs text-muted-foreground mt-1 font-number">
                      {formatDate(activity.created_at)}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Delayed Projects Alert */}
      {delayedProjects.length > 0 && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-start gap-3" data-testid="delayed-projects-alert">
          <AlertCircle className="text-red-500 flex-shrink-0 mt-1" size={24} />
          <div className="text-right flex-1">
            <h3 className="font-semibold text-red-800 mb-1">تنبيه: مشاريع متأخرة</h3>
            <p className="text-sm text-red-700">
              يوجد {delayedProjects.length} مشروع متأخر يحتاج إلى متابعة
            </p>
          </div>
        </div>
      )}
    </div>
  );
};

const StatCard = ({ icon: Icon, title, value, subtitle, color, testId }) => {
  return (
    <div className="bg-card rounded-lg border border-border shadow-sm p-6 relative overflow-hidden" data-testid={testId}>
      <div className={`absolute top-0 left-0 w-1 h-full ${color}`}></div>
      <div className="flex items-start justify-between">
        <div className="text-right flex-1">
          <p className="text-sm text-muted-foreground mb-1">{title}</p>
          <h3 className="text-2xl font-bold text-foreground mb-1 font-number">{value}</h3>
          <p className="text-xs text-muted-foreground">{subtitle}</p>
        </div>
        <div className={`${color} p-3 rounded-lg`}>
          <Icon className="text-white" size={24} />
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
