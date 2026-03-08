import React, { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';

const Login = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    const result = await login(email, password);

    if (!result.success) {
      setError(result.error);
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen flex" dir="rtl">
      {/* Right Side - Image */}
      <div className="hidden lg:block lg:w-1/2 relative">
        <img 
          src="https://images.unsplash.com/photo-1748771886624-0f0aa2729a37?crop=entropy&cs=srgb&fm=jpg&q=85"
          alt="Construction"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-br from-[#0F172A]/80 to-[#0F172A]/60 flex items-center justify-center">
          <div className="text-center text-white px-8">
            <h1 className="text-5xl font-bold mb-4" style={{ fontFamily: 'IBM Plex Sans Arabic' }}>
              نظام إدارة المشاريع
            </h1>
            <p className="text-xl text-slate-200">
              إدارة مشاريعك بكفاءة واحترافية عالية
            </p>
          </div>
        </div>
      </div>

      {/* Left Side - Form */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-8 bg-slate-50">
        <div className="w-full max-w-md">
          <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-8">
            <div className="text-center mb-8">
              <h2 className="text-3xl font-bold text-[#0F172A] mb-2" style={{ fontFamily: 'IBM Plex Sans Arabic' }}>
                تسجيل الدخول
              </h2>
              <p className="text-slate-600">
                أدخل بياناتك للدخول إلى النظام
              </p>
            </div>

            {error && (
              <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-md text-red-800 text-sm text-right" data-testid="error-message">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2 text-right">
                  البريد الإلكتروني
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-4 py-2 border border-slate-300 rounded-md text-right focus:ring-2 focus:ring-[#0F172A] focus:border-transparent"
                  required
                  data-testid="email-input"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2 text-right">
                  كلمة المرور
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full px-4 py-2 border border-slate-300 rounded-md text-right focus:ring-2 focus:ring-[#0F172A] focus:border-transparent"
                    required
                    data-testid="password-input"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    data-testid="toggle-password-btn"
                  >
                    {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-[#F59E0B] text-[#0F172A] py-3 rounded-md font-semibold hover:bg-[#F59E0B]/90 transition-colors disabled:opacity-50"
                data-testid="submit-btn"
              >
                {loading ? 'جاري المعالجة...' : 'تسجيل الدخول'}
              </button>
            </form>

            <div className="mt-6 text-center">
              <button
                onClick={() => navigate('/register')}
                className="text-[#0F172A] hover:text-[#F59E0B] font-medium transition-colors"
                data-testid="register-link"
              >
                شركة جديدة؟ سجّل باستخدام كود التفعيل
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
