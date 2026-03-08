import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import axios from 'axios';
import { MessageSquare, Send, Inbox, Mail, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { formatDate } from '../lib/utils';

const Messages = () => {
  const { API_URL, getAuthHeader, user } = useAuth();
  const [messages, setMessages] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('received');
  const [showNewMessage, setShowNewMessage] = useState(false);
  const [selectedMessage, setSelectedMessage] = useState(null);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [messagesRes, usersRes] = await Promise.all([
        axios.get(`${API_URL}/messages`, { headers: getAuthHeader() }),
        axios.get(`${API_URL}/users/list`, { headers: getAuthHeader() })
      ]);
      setMessages(messagesRes.data);
      setUsers(usersRes.data.filter(u => u.id !== user?.id));
    } catch (error) {
      toast.error('فشل في تحميل البيانات');
    } finally {
      setLoading(false);
    }
  };

  const markAsRead = async (messageId) => {
    try {
      await axios.put(`${API_URL}/messages/${messageId}/read`, {}, { headers: getAuthHeader() });
      fetchData();
    } catch (error) {
      console.error('Failed to mark as read', error);
    }
  };

  const receivedMessages = messages.filter(m => m.receiver_id === user?.id);
  const sentMessages = messages.filter(m => m.sender_id === user?.id);
  const unreadCount = receivedMessages.filter(m => !m.read).length;

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#F59E0B]"></div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6" dir="rtl" data-testid="messages-page">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-4xl font-bold text-foreground mb-2" style={{ fontFamily: 'IBM Plex Sans Arabic' }}>
            المراسلات
          </h1>
          <p className="text-muted-foreground">
            {unreadCount > 0 ? `لديك ${unreadCount} رسالة غير مقروءة` : 'جميع الرسائل مقروءة'}
          </p>
        </div>
        <button
          onClick={() => setShowNewMessage(true)}
          className="flex items-center gap-2 bg-amber-500 text-slate-900 px-6 py-3 rounded-md font-semibold hover:bg-amber-600 transition-colors"
          data-testid="new-message-btn"
        >
          <Plus size={20} />
          <span>رسالة جديدة</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Sidebar */}
        <div className="lg:col-span-1">
          <div className="bg-card rounded-lg border border-border shadow-sm p-4 space-y-2">
            <button
              onClick={() => {
                setActiveTab('received');
                setSelectedMessage(null);
              }}
              className={`w-full flex items-center justify-between gap-3 px-4 py-3 rounded-md transition-colors text-right ${activeTab === 'received'
                ? 'bg-amber-500 text-slate-900'
                : 'hover:bg-muted text-foreground'
                }`}
              data-testid="received-tab"
            >
              <div className="flex items-center gap-3">
                <Inbox size={20} />
                <span className="font-medium">الوارد</span>
              </div>
              {unreadCount > 0 && (
                <span className="bg-red-500 text-white text-xs px-2 py-1 rounded-full font-number">
                  {unreadCount}
                </span>
              )}
            </button>

            <button
              onClick={() => {
                setActiveTab('sent');
                setSelectedMessage(null);
              }}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-md transition-colors text-right ${activeTab === 'sent'
                ? 'bg-amber-500 text-slate-900'
                : 'hover:bg-muted text-foreground'
                }`}
              data-testid="sent-tab"
            >
              <Send size={20} />
              <span className="font-medium">الصادر</span>
            </button>
          </div>
        </div>

        {/* Messages List */}
        <div className="lg:col-span-2">
          <div className="bg-card rounded-lg border border-border shadow-sm">
            {selectedMessage ? (
              <MessageView
                message={selectedMessage}
                onClose={() => setSelectedMessage(null)}
                users={users}
                currentUser={user}
              />
            ) : (
              <div className="divide-y divide-border">
                {(activeTab === 'received' ? receivedMessages : sentMessages).length === 0 ? (
                  <div className="p-12 text-center text-muted-foreground">
                    <Mail className="mx-auto mb-4 text-muted-foreground" size={48} />
                    <p>لا توجد رسائل</p>
                  </div>
                ) : (
                  (activeTab === 'received' ? receivedMessages : sentMessages).map((message) => {
                    const otherUser = users.find(u =>
                      u.id === (activeTab === 'received' ? message.sender_id : message.receiver_id)
                    );

                    return (
                      <button
                        key={message.id}
                        onClick={() => {
                          setSelectedMessage(message);
                          if (activeTab === 'received' && !message.read) {
                            markAsRead(message.id);
                          }
                        }}
                        className={`w-full p-4 hover:bg-muted/50 transition-colors text-right ${!message.read && activeTab === 'received' ? 'bg-blue-500/10' : ''
                          }`}
                        data-testid={`message-${message.id}`}
                      >
                        <div className="flex items-start gap-3">
                          <div className="w-10 h-10 bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 rounded-full flex items-center justify-center font-semibold flex-shrink-0">
                            {otherUser?.full_name.charAt(0) || '?'}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between mb-1">
                              <h3 className="font-semibold text-foreground truncate">
                                {otherUser?.full_name || 'مستخدم غير معروف'}
                              </h3>
                              {!message.read && activeTab === 'received' && (
                                <span className="w-2 h-2 bg-amber-500 rounded-full"></span>
                              )}
                            </div>
                            <p className="text-sm font-semibold text-foreground mb-1 truncate text-right">
                              {message.subject}
                            </p>
                            <p className="text-sm text-muted-foreground truncate text-right">
                              {message.content}
                            </p>
                            <p className="text-xs text-muted-foreground mt-2 font-number">
                              {formatDate(message.created_at)}
                            </p>
                          </div>
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* New Message Modal */}
      {showNewMessage && (
        <NewMessageModal
          onClose={() => setShowNewMessage(false)}
          onSuccess={() => {
            setShowNewMessage(false);
            fetchData();
          }}
          users={users}
        />
      )}
    </div>
  );
};

const MessageView = ({ message, onClose, users, currentUser }) => {
  const isReceived = message.receiver_id === currentUser?.id;
  const otherUser = users.find(u => u.id === (isReceived ? message.sender_id : message.receiver_id));

  return (
    <div className="p-6">
      <button
        onClick={onClose}
        className="mb-4 text-amber-500 hover:text-amber-600 font-medium"
        data-testid="close-message-btn"
      >
        ← العودة إلى القائمة
      </button>

      <div className="space-y-4">
        <div className="flex items-center gap-3 pb-4 border-b border-border">
          <div className="w-12 h-12 bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 rounded-full flex items-center justify-center font-semibold">
            {otherUser?.full_name.charAt(0) || '?'}
          </div>
          <div className="flex-1 text-right">
            <h3 className="font-semibold text-foreground">{otherUser?.full_name || 'مستخدم غير معروف'}</h3>
            <p className="text-sm text-muted-foreground font-number">{otherUser?.email}</p>
          </div>
        </div>

        <div>
          <h2 className="text-2xl font-bold text-foreground mb-2 text-right" style={{ fontFamily: 'IBM Plex Sans Arabic' }}>
            {message.subject}
          </h2>
          <p className="text-sm text-muted-foreground font-number">
            {formatDate(message.created_at)}
          </p>
        </div>

        <div className="bg-muted rounded-lg p-4">
          <p className="text-foreground whitespace-pre-wrap text-right leading-relaxed">
            {message.content}
          </p>
        </div>
      </div>
    </div>
  );
};

const NewMessageModal = ({ onClose, onSuccess, users }) => {
  const { API_URL, getAuthHeader } = useAuth();
  const [formData, setFormData] = useState({
    receiver_id: '',
    subject: '',
    content: ''
  });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      await axios.post(`${API_URL}/messages`, formData, { headers: getAuthHeader() });
      toast.success('تم إرسال الرسالة بنجاح');
      onSuccess();
    } catch (error) {
      toast.error('فشل في إرسال الرسالة');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4" onClick={onClose}>
      <div className="bg-card border border-border rounded-lg shadow-lg max-w-2xl w-full" onClick={(e) => e.stopPropagation()} data-testid="new-message-modal">
        <div className="p-6 border-b border-border">
          <h2 className="text-2xl font-bold text-foreground text-right" style={{ fontFamily: 'IBM Plex Sans Arabic' }}>
            رسالة جديدة
          </h2>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4" dir="rtl">
          <div>
            <label className="block text-sm font-medium text-foreground mb-2 text-right">
              المستلم *
            </label>
            <select
              value={formData.receiver_id}
              onChange={(e) => setFormData({ ...formData, receiver_id: e.target.value })}
              className="w-full px-4 py-2 border border-border bg-background text-foreground rounded-md text-right focus:ring-2 focus:ring-amber-500 focus:border-transparent"
              required
              data-testid="receiver-select"
            >
              <option value="">اختر المستلم</option>
              {users.map((u) => (
                <option key={u.id} value={u.id}>{u.full_name} - {u.email}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-foreground mb-2 text-right">
              الموضوع *
            </label>
            <input
              type="text"
              value={formData.subject}
              onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
              className="w-full px-4 py-2 border border-border bg-background text-foreground rounded-md text-right focus:ring-2 focus:ring-amber-500 focus:border-transparent"
              required
              data-testid="subject-input"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-foreground mb-2 text-right">
              الرسالة *
            </label>
            <textarea
              value={formData.content}
              onChange={(e) => setFormData({ ...formData, content: e.target.value })}
              className="w-full px-4 py-2 border border-border bg-background text-foreground rounded-md text-right focus:ring-2 focus:ring-amber-500 focus:border-transparent"
              rows="6"
              required
              data-testid="content-textarea"
            />
          </div>

          <div className="flex gap-3 pt-4">
            <button
              type="submit"
              disabled={loading}
              className="flex-1 bg-amber-500 text-slate-900 py-3 rounded-md font-semibold hover:bg-amber-600 transition-colors disabled:opacity-50"
              data-testid="send-message-btn"
            >
              {loading ? 'جاري الإرسال...' : 'إرسال'}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="flex-1 bg-muted text-foreground py-3 rounded-md font-semibold hover:bg-muted/80 transition-colors"
              data-testid="cancel-message-btn"
            >
              إلغاء
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default Messages;
