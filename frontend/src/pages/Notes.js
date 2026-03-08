import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import axios from 'axios';
import { Plus, Edit, Trash2, StickyNote } from 'lucide-react';
import { toast } from 'sonner';
import { formatDate } from '../lib/utils';

const Notes = () => {
  const { API_URL, getAuthHeader } = useAuth();
  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingNote, setEditingNote] = useState(null);

  useEffect(() => {
    fetchNotes();
  }, []);

  const fetchNotes = async () => {
    try {
      const response = await axios.get(`${API_URL}/notes`, { headers: getAuthHeader() });
      setNotes(response.data);
    } catch (error) {
      toast.error('فشل في تحميل الملاحظات');
    } finally {
      setLoading(false);
    }
  };

  const deleteNote = async (noteId) => {
    if (!window.confirm('هل أنت متأكد من حذف الملاحظة؟')) return;

    try {
      await axios.delete(`${API_URL}/notes/${noteId}`, { headers: getAuthHeader() });
      toast.success('تم حذف الملاحظة بنجاح');
      fetchNotes();
    } catch (error) {
      toast.error('فشل في حذف الملاحظة');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#F59E0B]"></div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6" dir="rtl" data-testid="notes-page">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-4xl font-bold text-foreground mb-2" style={{ fontFamily: 'IBM Plex Sans Arabic' }}>
            ملاحظاتي
          </h1>
          <p className="text-muted-foreground">ملاحظاتك الشخصية</p>
        </div>
        <button
          onClick={() => {
            setEditingNote(null);
            setShowModal(true);
          }}
          className="flex items-center gap-2 bg-amber-500 text-slate-900 px-6 py-3 rounded-md font-semibold hover:bg-amber-600 transition-colors"
          data-testid="create-note-btn"
        >
          <Plus size={20} />
          <span>ملاحظة جديدة</span>
        </button>
      </div>

      {/* Notes Grid */}
      {notes.length === 0 ? (
        <div className="bg-card rounded-lg border border-border shadow-sm p-12 text-center">
          <StickyNote className="mx-auto mb-4 text-muted-foreground" size={48} />
          <p className="text-muted-foreground text-lg">لا توجد ملاحظات</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {notes.map((note) => (
            <div
              key={note.id}
              className="bg-card rounded-lg border border-border shadow-sm p-6 hover:shadow-md hover:border-amber-500/50 transition-all"
              data-testid={`note-${note.id}`}
            >
              <div className="flex items-start justify-between mb-3">
                <h3 className="text-xl font-bold text-foreground flex-1 text-right" style={{ fontFamily: 'IBM Plex Sans Arabic' }}>
                  {note.title}
                </h3>
                <div className="flex gap-2">
                  <button
                    onClick={() => {
                      setEditingNote(note);
                      setShowModal(true);
                    }}
                    className="p-2 text-blue-500 hover:bg-blue-500/10 rounded-md transition-colors"
                    data-testid={`edit-note-${note.id}`}
                  >
                    <Edit size={16} />
                  </button>
                  <button
                    onClick={() => deleteNote(note.id)}
                    className="p-2 text-red-500 hover:bg-red-500/10 rounded-md transition-colors"
                    data-testid={`delete-note-${note.id}`}
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>

              <p className="text-muted-foreground mb-4 text-right whitespace-pre-wrap line-clamp-4">
                {note.content}
              </p>

              <p className="text-xs text-muted-foreground font-number text-right">
                آخر تحديث: {formatDate(note.updated_at)}
              </p>
            </div>
          ))}
        </div>
      )}

      {/* Note Modal */}
      {showModal && (
        <NoteModal
          note={editingNote}
          onClose={() => setShowModal(false)}
          onSuccess={fetchNotes}
        />
      )}
    </div>
  );
};

const NoteModal = ({ note, onClose, onSuccess }) => {
  const { API_URL, getAuthHeader } = useAuth();
  const [formData, setFormData] = useState({
    title: note?.title || '',
    content: note?.content || '',
    project_id: note?.project_id || null
  });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (note) {
        await axios.put(`${API_URL}/notes/${note.id}`, formData, { headers: getAuthHeader() });
        toast.success('تم تحديث الملاحظة بنجاح');
      } else {
        await axios.post(`${API_URL}/notes`, formData, { headers: getAuthHeader() });
        toast.success('تم إضافة الملاحظة بنجاح');
      }
      onSuccess();
      onClose();
    } catch (error) {
      toast.error('فشل في حفظ الملاحظة');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4" onClick={onClose}>
      <div className="bg-card border border-border rounded-lg shadow-lg max-w-2xl w-full" onClick={(e) => e.stopPropagation()} data-testid="note-modal">
        <div className="p-6 border-b border-border">
          <h2 className="text-2xl font-bold text-foreground text-right" style={{ fontFamily: 'IBM Plex Sans Arabic' }}>
            {note ? 'تعديل الملاحظة' : 'ملاحظة جديدة'}
          </h2>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4" dir="rtl">
          <div>
            <label className="block text-sm font-medium text-foreground mb-2 text-right">
              العنوان *
            </label>
            <input
              type="text"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              className="w-full px-4 py-2 border border-border bg-background text-foreground rounded-md text-right focus:ring-2 focus:ring-amber-500 focus:border-transparent"
              required
              data-testid="note-title-input"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-foreground mb-2 text-right">
              المحتوى *
            </label>
            <textarea
              value={formData.content}
              onChange={(e) => setFormData({ ...formData, content: e.target.value })}
              className="w-full px-4 py-2 border border-border bg-background text-foreground rounded-md text-right focus:ring-2 focus:ring-amber-500 focus:border-transparent"
              rows="8"
              required
              data-testid="note-content-input"
            />
          </div>

          <div className="flex gap-3 pt-4">
            <button
              type="submit"
              disabled={loading}
              className="flex-1 bg-amber-500 text-slate-900 py-3 rounded-md font-semibold hover:bg-amber-600 transition-colors disabled:opacity-50"
              data-testid="submit-note-btn"
            >
              {loading ? 'جاري الحفظ...' : note ? 'تحديث' : 'إضافة'}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="flex-1 bg-muted text-foreground py-3 rounded-md font-semibold hover:bg-muted/80 transition-colors"
              data-testid="cancel-note-btn"
            >
              إلغاء
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default Notes;
