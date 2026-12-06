import React, { useRef } from 'react';
import { QRCodeCanvas, QRCodeSVG } from 'qrcode.react';
import { toPng } from 'html-to-image';
import { Check, Copy, Download, ExternalLink, QrCode, Share2, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { WorkerProfile } from '../types/database';
import { getPublicProfileUrl } from '../utils/constants';
import { VerificationBadge } from './StatusPill';
import { useToast } from '../context/ToastContext';

interface Props {
  worker: WorkerProfile;
}

export const QRIdentityCard: React.FC<Props> = ({ worker }) => {
  const cardRef = useRef<HTMLDivElement>(null);
  const qrCanvasWrapperRef = useRef<HTMLDivElement>(null);
  const [copied, setCopied] = React.useState(false);
  const { showToast } = useToast();

  const publicUrl = getPublicProfileUrl(worker.workerCode);

  const handleDownloadCard = async () => {
    if (!cardRef.current) return;
    try {
      const dataUrl = await toPng(cardRef.current, { pixelRatio: 2, cacheBust: true });
      const link = document.createElement('a');
      link.download = `${worker.workerCode}-id-card.png`;
      link.href = dataUrl;
      link.click();
      showToast('Digital Worker ID card downloaded!', 'success');
    } catch {
      showToast('Could not export card image in this browser. Try downloading the QR code directly.', 'error');
    }
  };

  const handleDownloadQR = () => {
    const canvas = qrCanvasWrapperRef.current?.querySelector('canvas');
    if (!canvas) return;
    const url = canvas.toDataURL('image/png');
    const link = document.createElement('a');
    link.download = `${worker.workerCode}-qr.png`;
    link.href = url;
    link.click();
    showToast('QR code PNG downloaded!', 'success');
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(publicUrl);
      setCopied(true);
      showToast('Public profile link copied to clipboard!', 'success');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      showToast(publicUrl, 'info');
    }
  };

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: `${worker.fullName} — KAAM-SETU AI Worker ID`,
          text: `View ${worker.fullName}'s verified skills and work portfolio on KAAM-SETU AI`,
          url: publicUrl,
        });
        return;
      } catch {
        // Fallback to copy
      }
    }
    handleCopyLink();
  };

  return (
    <div className="space-y-4">
      <div
        ref={cardRef}
        className="relative overflow-hidden rounded-2xl border border-navy-800 bg-gradient-to-br from-navy-950 via-navy-900 to-emerald-900 p-6 text-white shadow-xl"
      >
        <div className="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full bg-emerald-500/15 blur-2xl" />
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/15 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-300">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-emerald-300">KAAM-SETU AI</p>
              <p className="text-[11px] text-slate-300">Digital Worker Identity Card</p>
            </div>
          </div>
          <div className="text-right">
            <span className="inline-block rounded-lg bg-white/10 px-2.5 py-1 font-mono text-xs font-semibold text-emerald-200">
              {worker.workerCode}
            </span>
          </div>
        </div>

        <div className="mt-5 grid gap-5 sm:grid-cols-[1fr_auto] sm:items-center">
          <div className="space-y-3">
            <div className="flex items-center gap-3.5">
              <img
                src={
                  worker.avatarUrl ||
                  `https://ui-avatars.com/api/?name=${encodeURIComponent(worker.fullName)}&background=0D9468&color=fff`
                }
                alt={worker.fullName}
                className="h-16 w-16 rounded-2xl border-2 border-emerald-400/50 object-cover"
              />
              <div>
                <h3 className="text-lg font-bold leading-snug">{worker.fullName}</h3>
                <p className="text-sm font-medium text-emerald-300">
                  {worker.profession} • {worker.experienceYears} yrs exp
                </p>
                <p className="text-xs text-slate-300">
                  {worker.locality ? `${worker.locality}, ` : ''}
                  {worker.city}, {worker.state}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <VerificationBadge status={worker.verificationStatus} />
              {worker.isSample && (
                <span className="rounded-full bg-amber-500/20 px-2 py-0.5 text-[10px] font-bold text-amber-200">
                  SAMPLE PROFILE
                </span>
              )}
            </div>

            <div className="flex flex-wrap gap-1.5 pt-1">
              {worker.skills.slice(0, 4).map((skill) => (
                <span
                  key={skill}
                  className="rounded-lg border border-white/15 bg-white/10 px-2.5 py-1 text-[11px] font-medium text-slate-100"
                >
                  {skill}
                </span>
              ))}
            </div>
          </div>

          <div className="flex flex-col items-center rounded-2xl bg-white p-3 text-navy-900 shadow-inner">
            <QRCodeSVG value={publicUrl} size={116} level="M" includeMargin={false} />
            <span className="mt-1.5 flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide text-navy-800">
              <QrCode className="h-3 w-3 text-emerald-600" />
              Scan Profile
            </span>
          </div>
        </div>

        <p className="mt-4 truncate border-t border-white/10 pt-3 text-[11px] text-slate-300">
          Verified URL: {publicUrl}
        </p>
      </div>

      {/* Hidden high-res QR canvas for standalone PNG download */}
      <div ref={qrCanvasWrapperRef} className="hidden">
        <QRCodeCanvas value={publicUrl} size={400} level="H" includeMargin />
      </div>

      <div className="flex flex-wrap gap-2.5">
        <button type="button" onClick={handleDownloadCard} className="btn-primary">
          <Download className="h-4 w-4" />
          Download ID Card
        </button>
        <button type="button" onClick={handleDownloadQR} className="btn-outline">
          <QrCode className="h-4 w-4" />
          Download QR PNG
        </button>
        <button type="button" onClick={handleShare} className="btn-outline">
          {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Share2 className="h-4 w-4" />}
          {copied ? 'Copied Link' : 'Share Profile'}
        </button>
        <button type="button" onClick={handleCopyLink} className="btn-outline" title="Copy URL">
          <Copy className="h-4 w-4" />
          Copy URL
        </button>
        <Link to={`/workers/${worker.workerCode}`} className="btn-outline">
          <ExternalLink className="h-4 w-4" />
          Public Profile
        </Link>
      </div>
    </div>
  );
};
