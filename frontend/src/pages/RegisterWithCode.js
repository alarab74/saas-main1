import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Building2, Key, Mail, Lock, User, Eye, EyeOff, CheckCircle } from 'lucide-react';
import { toast } from 'sonner';

const RegisterWithCode = () => {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState({
    activation_code: '',
    company_name: '',
    full_name: '',
    email: '',
    password: ''
  });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const API_URL = process.env.REACT_APP_BACKEND_URL + '/api';
      const response = await axios.post(`${API_URL}/auth/register-with-code`, formData);
      
      const { access_token } = response.data;
      localStorage.setItem('token', access_token);
      
      toast.success('تم التسجيل بنجاح! مرحباً بك');
      setTimeout(() => {
        window.location.href = '/dashboard';
      }, 1000);
    } catch (error) {
      toast.error(error.response?.data?.detail || 'فشل التسجيل');
    } finally {
      setLoading(false);
    }
  };

  const handleNext = () => {
    if (step === 1 && !formData.activation_code) {
      toast.error('يرجى إدخال كود التفعيل');
      return;
    }
    if (step === 2 && !formData.company_name) {
      toast.error('يرجى إدخال اسم الشركة');
      return;
    }
    setStep(step + 1);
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
            <p className="text-xl text-slate-200 mb-8">
              ابدأ رحلتك في إدارة المشاريع باحترافية
            </p>
            
            {/* Steps Indicator */}
            <div className="flex justify-center gap-4 mt-8">
              {[1, 2, 3].map((s) => (
                <div
                  key={s}
                  className={`w-12 h-12 rounded-full flex items-center justify-center border-2 transition-all ${
                    step >= s
                      ? 'bg-[#F59E0B] border-[#F59E0B] text-[#0F172A]'
                      : 'border-white/50 text-white/50'
                  }`}
                >
                  {step > s ? <CheckCircle size={24} /> : s}
                </div>
              ))}
            </div>
            <div className="flex justify-center gap-4 mt-2 text-sm">
              <span className={step >= 1 ? 'text-[#F59E0B]' : 'text-white/50'}>كود التفعيل</span>
              <span className={step >= 2 ? 'text-[#F59E0B]' : 'text-white/50'}>بيانات الشركة</span>
              <span className={step >= 3 ? 'text-[#F59E0B]' : 'text-white/50'}>بيانات المدير</span>
            </div>
          </div>
        </div>
      </div>

      {/* Left Side - Form */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-8 bg-slate-50">
        <div className="w-full max-w-md">
          <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-8">
            <div className="text-center mb-8">
              <h2 className="text-3xl font-bold text-[#0F172A] mb-2" style={{ fontFamily: 'IBM Plex Sans Arabic' }}>
                تسجيل شركة جديدة
              </h2>
              <p className="text-slate-600">
                {step === 1 && 'أدخل كود التفعيل الخاص بك'}
                {step === 2 && 'معلومات الشركة'}
                {step === 3 && 'إنشاء حساب المدير العام'}
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Step 1: Activation Code */}
              {step === 1 && (
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2 text-right flex items-center gap-2">
                      <Key size={18} className="text-slate-600" />
                      <span>كود التفعيل</span>
                    </label>
                    <input
                      type="text"
                      value={formData.activation_code}
                      onChange={(e) => setFormData({ ...formData, activation_code: e.target.value.toUpperCase() })}
                      className="w-full px-4 py-3 border border-slate-300 rounded-md text-center font-mono text-lg focus:ring-2 focus:ring-[#0F172A] focus:border-transparent"
                      placeholder="PROJ-2025-ABC123"
                      required
                      data-testid="activation-code-input"
                    />
                    <p className="text-xs text-slate-500 mt-2 text-right">
                      أدخل كود التفعيل الذي حصلت عليه من الإدارة
                    </p>
                  </div>
                  
                  <button
                    type="button"
                    onClick={handleNext}
                    className="w-full bg-[#F59E0B] text-[#0F172A] py-3 rounded-md font-semibold hover:bg-[#F59E0B]/90 transition-colors"
                    data-testid="next-step-1"
                  >
                    التالي
                  </button>
                </div>
              )}

              {/* Step 2: Company Info */}
              {step === 2 && (
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2 text-right flex items-center gap-2">
                      <Building2 size={18} className="text-slate-600" />
                      <span>اسم الشركة</span>
                    </label>
                    <input
                      type="text"
                      value={formData.company_name}
                      onChange={(e) => setFormData({ ...formData, company_name: e.target.value })}
                      className="w-full px-4 py-3 border border-slate-300 rounded-md text-right focus:ring-2 focus:ring-[#0F172A] focus:border-transparent"
                      placeholder="مثال: شركة البناء الحديثة"
                      required
                      data-testid="company-name-input"
                    />
                  </div>
                  
                  <div className="flex gap-3">
                    <button
                      type="button"
                      onClick={() => setStep(1)}
                      className="flex-1 bg-slate-100 text-slate-700 py-3 rounded-md font-semibold hover:bg-slate-200 transition-colors"
                    >
                      السابق
                    </button>
                    <button
                      type="button"
                      onClick={handleNext}
                      className="flex-1 bg-[#F59E0B] text-[#0F172A] py-3 rounded-md font-semibold hover:bg-[#F59E0B]/90 transition-colors"
                      data-testid="next-step-2"
                    >
                      التالي
                    </button>
                  </div>
                </div>
              )}

              {/* Step 3: Admin Account */}
              {step === 3 && (
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2 text-right flex items-center gap-2">
                      <User size={18} className="text-slate-600" />
                      <span>الاسم الكامل (المدير العام)</span>
                    </label>
                    <input
                      type="text"
                      value={formData.full_name}
                      onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                      className="w-full px-4 py-2 border border-slate-300 rounded-md text-right focus:ring-2 focus:ring-[#0F172A] focus:border-transparent"
                      required
                      data-testid="full-name-input"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2 text-right flex items-center gap-2">
                      <Mail size={18} className="text-slate-600" />
                      <span>البريد الإلكتروني</span>
                    </label>
                    <input
                      type="email"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      className="w-full px-4 py-2 border border-slate-300 rounded-md text-right focus:ring-2 focus:ring-[#0F172A] focus:border-transparent"
                      required
                      data-testid="email-input"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2 text-right flex items-center gap-2">
                      <Lock size={18} className="text-slate-600" />
                      <span>كلمة المرور</span>
                    </label>
                    <div className="relative">
                      <input
                        type={showPassword ? "text" : "password"}
                        value={formData.password}
                        onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                        className="w-full px-4 py-2 border border-slate-300 rounded-md text-right focus:ring-2 focus:ring-[#0F172A] focus:border-transparent"
                        required
                        minLength={6}
                        data-testid="password-input"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 hover:text-slate-600"
                      >
                        {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                      </button>
                    </div>
                    <p className="text-xs text-slate-500 mt-1 text-right">
                      يجب أن تكون كلمة المرور 6 أحرف على الأقل
                    </p>
                  </div>

                  <div className="bg-blue-50 border border-blue-200 rounded-md p-3">
                    <p className="text-xs text-blue-800 text-right">
                      ℹ️ سيتم إنشاء حسابك كمدير عام للشركة مع صلاحيات كاملة
                    </p>
                  </div>

                  <div className="flex gap-3">
                    <button
                      type="button"
                      onClick={() => setStep(2)}
                      className="flex-1 bg-slate-100 text-slate-700 py-3 rounded-md font-semibold hover:bg-slate-200 transition-colors"
                      disabled={loading}
                    >
                      السابق
                    </button>
                    <button
                      type="submit"
                      disabled={loading}
                      className="flex-1 bg-[#F59E0B] text-[#0F172A] py-3 rounded-md font-semibold hover:bg-[#F59E0B]/90 transition-colors disabled:opacity-50"
                      data-testid="submit-registration"
                    >
                      {loading ? 'جاري التسجيل...' : 'إنشاء الحساب'}
                    </button>
                  </div>
                </div>
              )}
            </form>

            <div className="mt-6 text-center">
              <button
                onClick={() => navigate('/login')}
                className="text-[#0F172A] hover:text-[#F59E0B] font-medium transition-colors"
              >
                لديك حساب؟ تسجيل الدخول
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RegisterWithCode;
