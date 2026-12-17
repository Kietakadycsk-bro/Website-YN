import { QRCodeSVG } from 'qrcode.react';
import { Check, Copy, ExternalLink, Mail, Share2 } from 'lucide-react';
import { useState } from 'react';
import { Modal } from '@/components/ui/Modal';
import { PrimaryButton, SecondaryButton } from '@/components/ui/Button';
import type { Schedule } from '@/types/database';
import { useTranslation } from '@/contexts/LanguageContext';

interface ShareModalProps {
  open: boolean;
  onClose: () => void;
  schedule: Schedule | null;
}

export function ShareModal({ open, onClose, schedule }: ShareModalProps) {
  const { lang } = useTranslation();
  const [copied, setCopied] = useState(false);

  if (!schedule) return null;

  const publicUrl = `${window.location.origin}/schedule/${schedule.slug}`;

  const copyText = {
    vi: {
      title: 'Chia sẻ lịch trình công khai',
      subtitle: 'Bất kỳ ai có đường link hoặc quét mã QR đều có thể xem lịch trình này.',
      copy: 'Sao chép',
      copied: 'Đã chép',
      open: 'Mở trang công khai',
      social: 'Chia sẻ nhanh',
    },
    en: {
      title: 'Share Public Itinerary',
      subtitle: 'Anyone with the link or QR code can view this schedule without signing in.',
      copy: 'Copy Link',
      copied: 'Copied',
      open: 'Open Public Page',
      social: 'Share via',
    },
    ko: {
      title: '공개 일정 공유',
      subtitle: '링크 또는 QR 코드를 가진 사람은 로그인 없이 일정을 볼 수 있습니다.',
      copy: '링크 복사',
      copied: '복사됨',
      open: '공개 페이지 열기',
      social: '공유하기',
    },
  }[lang];

  const handleCopy = async () => {
    await navigator.clipboard.writeText(publicUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Modal open={open} onClose={onClose} title={copyText.title} subtitle={copyText.subtitle} maxWidthClass="max-w-md">
      <div className="space-y-5">
        {/* QR Code */}
        <div className="flex flex-col items-center justify-center rounded-[12px] border border-[#E4E5DC] bg-[#F6F5EF] p-6 dark:border-[#303C34] dark:bg-[#121915]">
          <div className="rounded-[10px] bg-white p-3">
            <QRCodeSVG value={publicUrl} size={160} fgColor="#183D32" level="M" />
          </div>
          <p className="mt-3 text-xs font-semibold text-[#202720] dark:text-[#F0F2ED]">
            {schedule.title}
          </p>
        </div>

        {/* Copy URL */}
        <div className="flex items-center gap-2">
          <input
            type="text"
            readOnly
            value={publicUrl}
            className="w-full rounded-[9px] border border-[#E4E5DC] bg-[#F6F5EF] px-3 py-2 text-xs text-[#202720] outline-none dark:border-[#303C34] dark:bg-[#121915] dark:text-[#F0F2ED]"
          />
          <PrimaryButton type="button" onClick={handleCopy} className="shrink-0">
            {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            <span>{copied ? copyText.copied : copyText.copy}</span>
          </PrimaryButton>
        </div>

        {/* Social & Direct Open */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E4E5DC] pt-4 dark:border-[#303C34]">
          <div className="flex items-center gap-1.5">
            <span className="mr-1 text-[11px] font-medium text-[#747D73] dark:text-[#A3AEA5]">
              {copyText.social}:
            </span>
            <a
              href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(publicUrl)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-lg border border-[#E4E5DC] px-2.5 py-1.5 text-xs font-medium text-[#202720] hover:bg-[#F0F1E9] dark:border-[#303C34] dark:text-[#F0F2ED] dark:hover:bg-[#233029]"
            >
              Facebook
            </a>
            <a
              href={`https://t.me/share/url?url=${encodeURIComponent(publicUrl)}&text=${encodeURIComponent(schedule.title)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-lg border border-[#E4E5DC] px-2.5 py-1.5 text-xs font-medium text-[#202720] hover:bg-[#F0F1E9] dark:border-[#303C34] dark:text-[#F0F2ED] dark:hover:bg-[#233029]"
            >
              <Share2 className="h-3 w-3" /> Telegram
            </a>
            <a
              href={`mailto:?subject=${encodeURIComponent(schedule.title)}&body=${encodeURIComponent(publicUrl)}`}
              className="inline-flex items-center gap-1 rounded-lg border border-[#E4E5DC] px-2.5 py-1.5 text-xs font-medium text-[#202720] hover:bg-[#F0F1E9] dark:border-[#303C34] dark:text-[#F0F2ED] dark:hover:bg-[#233029]"
            >
              <Mail className="h-3 w-3" /> Email
            </a>
          </div>

          <a href={publicUrl} target="_blank" rel="noopener noreferrer">
            <SecondaryButton type="button">
              <ExternalLink className="h-3.5 w-3.5" />
              <span>{copyText.open}</span>
            </SecondaryButton>
          </a>
        </div>
      </div>
    </Modal>
  );
}
