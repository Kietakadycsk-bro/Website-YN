import type { Language } from '@/i18n/translations';

function getActiveLanguage(): Language {
  if (typeof window === 'undefined') return 'vi';
  const saved = localStorage.getItem('chronolux-lang');
  if (saved === 'vi' || saved === 'en' || saved === 'ko') return saved;
  return 'vi';
}

const ERROR_MESSAGES: Record<
  Language,
  {
    fallback: string;
    schemaCache: string;
    permissionDenied: string;
    rls: string;
    timeOrder: string;
    duplicate: string;
    foreignKey: string;
    invalidLogin: string;
    emailNotConfirmed: string;
    userExists: string;
    passwordLength: string;
    invalidEmail: string;
    jwtExpired: string;
    network: string;
    bucketNotFound: string;
  }
> = {
  vi: {
    fallback: 'Đã xảy ra lỗi. Vui lòng thử lại.',
    schemaCache:
      'Cơ sở dữ liệu chưa cập nhật cột mới (visibility). Vui lòng chạy file SQL 003_event_visibility.sql trong Supabase SQL Editor.',
    permissionDenied:
      'Không có quyền truy cập bảng dữ liệu trên Supabase. Vui lòng chạy lại SQL cấp quyền trong SQL Editor.',
    rls: 'Bạn không có quyền thực hiện thao tác này trên dữ liệu của người khác.',
    timeOrder: 'Giờ kết thúc phải sau giờ bắt đầu.',
    duplicate: 'Đường dẫn công khai (slug) hoặc dữ liệu này đã tồn tại. Vui lòng chọn tên khác.',
    foreignKey:
      'Dữ liệu liên kết chưa đồng bộ (hồ sơ người dùng hoặc kế hoạch không tồn tại).',
    invalidLogin: 'Email hoặc mật khẩu không chính xác.',
    emailNotConfirmed: 'Email chưa được xác nhận. Vui lòng kiểm tra hộp thư.',
    userExists: 'Email này đã được đăng ký. Vui lòng đăng nhập.',
    passwordLength: 'Mật khẩu phải có ít nhất 6 ký tự.',
    invalidEmail: 'Định dạng email không hợp lệ.',
    jwtExpired: 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.',
    network: 'Không thể kết nối tới Supabase. Vui lòng kiểm tra mạng hoặc file .env.',
    bucketNotFound: 'Chưa tìm thấy thư mục lưu ảnh (schedule-media) trên Supabase Storage.',
  },
  en: {
    fallback: 'An error occurred. Please try again.',
    schemaCache:
      'Database schema is missing a new column (visibility). Please run 003_event_visibility.sql in Supabase SQL Editor.',
    permissionDenied:
      'Permission denied for database table. Please run the SQL grant migration in Supabase SQL Editor.',
    rls: 'You do not have permission to perform this action.',
    timeOrder: 'End time must be after start time.',
    duplicate: 'This public slug or record already exists. Please choose another.',
    foreignKey: 'Related user profile or plan does not exist.',
    invalidLogin: 'Invalid email or password.',
    emailNotConfirmed: 'Email not confirmed. Please check your inbox.',
    userExists: 'This email is already registered. Please sign in.',
    passwordLength: 'Password must be at least 6 characters.',
    invalidEmail: 'Invalid email format.',
    jwtExpired: 'Your session has expired. Please sign in again.',
    network: 'Unable to connect to Supabase. Please check your network or .env file.',
    bucketNotFound: 'Storage bucket (schedule-media) not found on Supabase.',
  },
  ko: {
    fallback: '오류가 발생했습니다. 다시 시도해 주세요.',
    schemaCache:
      '데이터베이스에 새 열(visibility)이 없습니다. Supabase SQL Editor에서 003_event_visibility.sql을 실행해 주세요.',
    permissionDenied:
      '데이터베이스 테이블 접근 권한이 없습니다. Supabase SQL Editor에서 권한 SQL을 실행해 주세요.',
    rls: '이 작업을 수행할 권한이 없습니다.',
    timeOrder: '종료 시간은 시작 시간보다 뒤여야 합니다.',
    duplicate: '이미 존재하는 공개 링크(slug) 또는 데이터입니다.',
    foreignKey: '연결된 사용자 프로필 또는 계획이 존재하지 않습니다.',
    invalidLogin: '이메일 또는 비밀번호가 올바르지 않습니다.',
    emailNotConfirmed: '이메일 인증이 완료되지 않았습니다. 받은 편지함을 확인해 주세요.',
    userExists: '이미 등록된 이메일입니다. 로그인해 주세요.',
    passwordLength: '비밀번호는 최소 6자 이상이어야 합니다.',
    invalidEmail: '올바른 이메일 형식이 아닙니다.',
    jwtExpired: '로그인 세션이 만료되었습니다. 다시 로그인해 주세요.',
    network: 'Supabase에 연결할 수 없습니다. 네트워크 또는 .env 설정을 확인해 주세요.',
    bucketNotFound: 'Supabase Storage에서 schedule-media 버킷을 찾을 수 없습니다.',
  },
};

export function toVietnameseError(err: unknown, fallback?: string): string {
  const lang = getActiveLanguage();
  const dict = ERROR_MESSAGES[lang];

  const raw =
    err instanceof Error
      ? err.message
      : typeof err === 'string'
        ? err
        : (err as { message?: string } | null)?.message || '';

  if (!raw) return fallback || dict.fallback;
  const msg = raw.toLowerCase();

  if (msg.includes('schema cache') || msg.includes('could not find the')) {
    return dict.schemaCache;
  }
  if (msg.includes('permission denied for table')) {
    return dict.permissionDenied;
  }
  if (msg.includes('violates row-level security policy')) {
    return dict.rls;
  }
  if (msg.includes('chk_event_time_order')) {
    return dict.timeOrder;
  }
  if (msg.includes('schedules_slug_key') || msg.includes('duplicate key value')) {
    return dict.duplicate;
  }
  if (msg.includes('violates foreign key constraint')) {
    return dict.foreignKey;
  }
  if (msg.includes('invalid login credentials')) {
    return dict.invalidLogin;
  }
  if (msg.includes('email not confirmed')) {
    return dict.emailNotConfirmed;
  }
  if (msg.includes('user already registered')) {
    return dict.userExists;
  }
  if (msg.includes('password should be at least')) {
    return dict.passwordLength;
  }
  if (msg.includes('unable to validate email address') || msg.includes('invalid format')) {
    return dict.invalidEmail;
  }
  if (msg.includes('jwt expired') || msg.includes('session_not_found')) {
    return dict.jwtExpired;
  }
  if (msg.includes('failed to fetch') || msg.includes('networkerror')) {
    return dict.network;
  }
  if (msg.includes('bucket not found')) {
    return dict.bucketNotFound;
  }

  return raw;
}
