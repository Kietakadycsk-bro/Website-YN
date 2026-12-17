import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useTranslation } from '@/contexts/LanguageContext';
import type { Language } from '@/i18n/translations';
import { useToast } from '@/components/ui/Toast';
import { PrimaryButton } from '@/components/ui/Button';

export function RegisterPage() {
  const { signUp } = useAuth();
  const { lang, setLang, t } = useTranslation();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (!fullName.trim() || !email.trim() || password.length < 6) {
      setError('Vui lòng nhập họ tên, email hợp lệ và mật khẩu tối thiểu 6 ký tự.');
      return;
    }
    setSubmitting(true);
    try {
      await signUp(email.trim(), password, fullName.trim());
      showToast('Đăng ký thành công!', 'success');
      navigate('/login');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Đăng ký thất bại.';
      setError(msg);
      showToast(msg, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F6F5EF] px-4 py-12 dark:bg-[#121915]">
      <div className="w-full max-w-[400px] rounded-[14px] border border-[#E4E5DC] bg-white p-8 dark:border-[#303C34] dark:bg-[#1B2520]">
        <div className="mb-7">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#183D32] text-[#F6F5EF] dark:bg-[#78A98C] dark:text-[#121915]">
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                  <circle cx="8" cy="8" r="6" stroke="currentColor" strokeWidth="1.5" />
                  <path d="M8 4.5V8L10.5 9.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                </svg>
              </div>
              <span className="font-display text-[17px] font-semibold tracking-tight text-[#202720] dark:text-[#F0F2ED]">
                Lịch trình của tôi
              </span>
            </div>
            <div className="inline-flex rounded-md border border-[#E4E5DC] bg-[#F6F5EF] p-0.5 dark:border-[#303C34] dark:bg-[#121915]">
              {(['vi', 'en', 'ko'] as Language[]).map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => setLang(code)}
                  className={`rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase ${
                    lang === code
                      ? 'bg-white text-[#183D32] dark:bg-[#233029] dark:text-[#78A98C]'
                      : 'text-[#747D73] dark:text-[#A3AEA5]'
                  }`}
                >
                  {code}
                </button>
              ))}
            </div>
          </div>
          <h1 className="font-display mt-5 text-[24px] font-semibold tracking-tight text-[#202720] dark:text-[#F0F2ED]">
            {t('createAccountTitle')}
          </h1>
          <p className="mt-1 text-[13px] text-[#747D73] dark:text-[#A3AEA5]">
            {t('createAccountSubtitle')}
          </p>
        </div>

        {error && (
          <div className="mb-5 rounded-[9px] border border-[#B85D55]/35 bg-[#F8EDED] px-3.5 py-2.5 text-xs text-[#B85D55] dark:bg-[#B85D55]/15 dark:text-[#E28B83]">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#202720] dark:text-[#F0F2ED]">
              {t('fullName')}
            </label>
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Nguyễn Văn A"
              className="w-full rounded-[9px] border border-[#E4E5DC] bg-white px-3.5 py-2.5 text-[13px] text-[#202720] outline-none transition-colors focus:border-[#3F745B] dark:border-[#303C34] dark:bg-[#121915] dark:text-[#F0F2ED] dark:focus:border-[#78A98C]"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#202720] dark:text-[#F0F2ED]">
              Email
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-[9px] border border-[#E4E5DC] bg-white px-3.5 py-2.5 text-[13px] text-[#202720] outline-none transition-colors focus:border-[#3F745B] dark:border-[#303C34] dark:bg-[#121915] dark:text-[#F0F2ED] dark:focus:border-[#78A98C]"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#202720] dark:text-[#F0F2ED]">
              {t('passwordLabel')}
            </label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-[9px] border border-[#E4E5DC] bg-white py-2.5 pl-3.5 pr-10 text-[13px] text-[#202720] outline-none transition-colors focus:border-[#3F745B] dark:border-[#303C34] dark:bg-[#121915] dark:text-[#F0F2ED] dark:focus:border-[#78A98C]"
              />
              <button
                type="button"
                onClick={() => setShowPassword((s) => !s)}
                aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#9A9F97] transition-colors hover:text-[#202720] dark:hover:text-[#F0F2ED]"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <PrimaryButton type="submit" disabled={submitting} className="w-full py-2.5">
            <span>{submitting ? '...' : t('createAccountTitle')}</span>
            <ArrowRight className="h-4 w-4" />
          </PrimaryButton>
        </form>

        <p className="mt-6 text-center text-xs text-[#747D73] dark:text-[#A3AEA5]">
          {t('alreadyHaveAccount')}{' '}
          <Link to="/login" className="font-semibold text-[#183D32] hover:underline dark:text-[#78A98C]">
            {t('signInBtn')}
          </Link>
        </p>
      </div>
    </div>
  );
}
