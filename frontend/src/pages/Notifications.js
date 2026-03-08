import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import axios from 'axios';
import { Bell, Check, CheckCheck } from 'lucide-react';
import { toast } from 'sonner';
import { formatDate } from '../lib/utils';

const Notifications = () => {
  const { API_URL, getAuthHeader } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchNotifications();
  }, []);

  const fetchNotifications = async () => {
    try {
      const response = await axios.get(`${API_URL}/notifications`, { headers: getAuthHeader() });
      setNotifications(response.data);
    } catch (error) {
      toast.error('فشل في تحميل الإشعارات');
    } finally {
      setLoading(false);
    }
  };

  const markAsRead = async (notificationId) => {
    try {
      await axios.put(`${API_URL}/notifications/${notificationId}/read`, {}, { headers: getAuthHeader() });
      fetchNotifications();
    } catch (error) {
      toast.error('فشل في تحديث الإشعار');
    }
  };

  const markAllAsRead = async () => {
    try {
      await axios.put(`${API_URL}/notifications/read-all`, {}, { headers: getAuthHeader() });
      toast.success('تم تحديث جميع الإشعارات');
      fetchNotifications();
    } catch (error) {
      toast.error('فشل في تحديث الإشعارات');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#F59E0B]"></div>
      </div>
    );
  }

  const unreadCount = notifications.filter(n => !n.read).length;

  return (
    <div className="p-6 space-y-6" dir="rtl" data-testid="notifications-page">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-4xl font-bold text-foreground mb-2" style={{ fontFamily: 'IBM Plex Sans Arabic' }}>
            الإشعارات
          </h1>
          <p className="text-muted-foreground">
            {unreadCount > 0 ? `لديك ${unreadCount} إشعار غير مقروء` : 'جميع الإشعارات مقروءة'}
          </p>
        </div>
        {unreadCount > 0 && (
          <button
            onClick={markAllAsRead}
            className="flex items-center gap-2 bg-amber-500 text-slate-900 px-6 py-3 rounded-md font-semibold hover:bg-amber-600 transition-colors"
            data-testid="mark-all-read-btn"
          >
            <CheckCheck size={20} />
            <span>تحديد الكل كمقروء</span>
          </button>
        )}
      </div>

      {/* Notifications List */}
      <div className="space-y-3">
        {notifications.length === 0 ? (
          <div className="bg-card rounded-lg border border-border shadow-sm p-12 text-center">
            <Bell className="mx-auto mb-4 text-muted-foreground" size={48} />
            <p className="text-muted-foreground text-lg">لا توجد إشعارات</p>
          </div>
        ) : (
          notifications.map((notification) => (
            <div
              key={notification.id}
              className={`bg-card rounded-lg border shadow-sm p-6 transition-all ${notification.read
                ? 'border-border opacity-70'
                : 'border-amber-500 border-l-4'
                }`}
              data-testid={`notification-${notification.id}`}
            >
              <div className="flex items-start gap-4">
                <div className={`p-3 rounded-lg ${notification.type === 'success' ? 'bg-green-500/20' :
                  notification.type === 'warning' ? 'bg-yellow-500/20' :
                    notification.type === 'error' ? 'bg-red-500/20' :
                      'bg-blue-500/20'
                  }`}>
                  <Bell className={
                    notification.type === 'success' ? 'text-green-500' :
                      notification.type === 'warning' ? 'text-yellow-500' :
                        notification.type === 'error' ? 'text-red-500' :
                          'text-blue-500'
                  } size={24} />
                </div>

                <div className="flex-1 text-right">
                  <h3 className="font-bold text-foreground mb-1">{notification.title}</h3>
                  <p className="text-muted-foreground mb-2">{notification.message}</p>
                  <p className="text-xs text-muted-foreground font-number">
                    {formatDate(notification.created_at)}
                  </p>
                </div>

                {!notification.read && (
                  <button
                    onClick={() => markAsRead(notification.id)}
                    className="p-2 text-amber-500 hover:bg-amber-500/10 rounded-md transition-colors"
                    data-testid={`mark-read-${notification.id}`}
                  >
                    <Check size={20} />
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default Notifications;
