import { useState } from 'react';
import {
  Calendar,
  Camera,
  Clock,
  ExternalLink,
  MapPin,
  TrendingDown,
  TrendingUp,
  Users,
  Wallet,
} from 'lucide-react';
import { formatVnd, formatVndCompact } from '../domain/finance';
import { CLUB_INFO, CLUB_SCHEDULE } from '../domain/schedule';
import type {
  AttendanceRecord,
  DataSourceState,
  GalleryPhoto,
  QuarterSummary,
  UpcomingSession,
} from '../domain/types';
import { ImageLightbox } from './ImageLightbox';

interface OverviewSectionProps {
  latestQuarter: QuarterSummary | null;
  upcomingSessions: UpcomingSession[];
  attendance: AttendanceRecord[];
  photos: GalleryPhoto[];
  source: DataSourceState;
  onNavigate: (tab: 'fund' | 'members' | 'attendance') => void;
}

export function OverviewSection({
  latestQuarter,
  upcomingSessions,
  attendance,
  photos,
  source,
  onNavigate,
}: OverviewSectionProps) {
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const nextSession = upcomingSessions[0] ?? null;
  const nextSessionInCount = nextSession
    ? attendance.filter(
        (a) =>
          a.sessionDate === nextSession.date &&
          a.sessionSlot === nextSession.slot &&
          a.status === 'IN',
      ).length
    : 0;

  const balance = latestQuarter?.closingBalanceVnd ?? 0;
  const isPositive = balance >= 0;
  const heroPhoto = photos[0];

  return (
    <div className="space-y-8">
      {/* Landing Hero Banner with Full-Bleed Club Photo */}
      <section className="relative overflow-hidden rounded-3xl bg-[#091a32] text-white shadow-xl">
        {heroPhoto && (
          <img
            src={heroPhoto.src}
            alt={heroPhoto.title}
            className="absolute inset-0 h-full w-full object-cover object-center opacity-35"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-r from-[#091a32]/95 via-[#0b2547]/80 to-[#091a32]/70" />

        <div className="relative z-10 flex flex-col gap-6 p-6 sm:p-8 lg:flex-row lg:items-center lg:justify-between lg:p-10">
          <div className="max-w-xl space-y-3.5">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold tracking-wide text-lime-300 backdrop-blur">
              <span className="h-2 w-2 rounded-full bg-lime-400" />
              Sân HVCT Hà Đông • Sinh hoạt 3 buổi / tuần
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight sm:text-5xl">
              {CLUB_INFO.name}
            </h1>
            <p className="text-sm leading-relaxed text-slate-200 sm:text-base">
              Sân chơi gắn kết anh em đam mê banh nỉ tại Học viện Chính trị Hà Đông — minh bạch
              sổ quỹ &amp; hóa đơn theo quý, quản lý In/Out rõ ràng và điểm danh nhanh mỗi tuần.
            </p>
            <div className="flex flex-wrap gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => onNavigate('attendance')}
                className="inline-flex items-center gap-2 rounded-xl bg-lime-400 px-4 py-2.5 text-sm font-bold text-slate-950 shadow-sm transition hover:bg-lime-300"
              >
                <Calendar className="h-4 w-4" />
                Điểm danh tuần này
              </button>
              <button
                type="button"
                onClick={() => onNavigate('fund')}
                className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/20"
              >
                <Wallet className="h-4 w-4 text-lime-300" />
                Xem quỹ &amp; hóa đơn
              </button>
              <a
                href={CLUB_INFO.googleMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/5 px-4 py-2.5 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/15"
              >
                <MapPin className="h-4 w-4 text-lime-300" />
                Chỉ đường sân
                <ExternalLink className="h-3.5 w-3.5 opacity-80" />
              </a>
              {source.sheetUrl && (
                <a
                  href={source.sheetUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/5 px-4 py-2.5 text-sm font-semibold text-slate-100 transition hover:bg-white/15"
                >
                  Google Sheets quản trị
                  <ExternalLink className="h-3.5 w-3.5 opacity-80" />
                </a>
              )}
            </div>
          </div>

          {/* Weekly schedule card inside hero */}
          <div className="w-full rounded-2xl border border-white/15 bg-slate-950/45 p-4 backdrop-blur-md lg:w-80">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-lime-300">
                Lịch đánh cố định
              </span>
              <Clock className="h-4 w-4 text-lime-300" />
            </div>
            <div className="space-y-2.5">
              {CLUB_SCHEDULE.map((item) => (
                <div
                  key={item.slot}
                  className="flex items-center justify-between rounded-xl bg-white/10 px-3 py-2 text-sm"
                >
                  <div>
                    <div className="font-bold text-white">
                      {item.label}{' '}
                      <span className="text-xs font-semibold text-lime-300">• {item.court}</span>
                    </div>
                    <div className="text-xs text-slate-200">{item.timeRange}</div>
                  </div>
                  <span className="rounded-md bg-lime-400/20 px-2 py-0.5 text-xs font-bold text-lime-300">
                    ×{item.weight}
                  </span>
                </div>
              ))}
            </div>
            <p className="mt-3 text-xs text-slate-300">{CLUB_INFO.courtAddress}</p>
          </div>
        </div>
      </section>

      {/* KPI Quick Cards */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <button
          type="button"
          onClick={() => onNavigate('fund')}
          className="group rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-sm transition hover:border-blue-300 hover:shadow-md"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Tồn quỹ {latestQuarter?.quarter ?? 'hiện tại'}
            </span>
            <Wallet className="h-5 w-5 text-blue-700" />
          </div>
          <div
            className={`mt-2 flex items-center gap-2 text-2xl font-extrabold ${
              isPositive ? 'text-emerald-600' : 'text-rose-600'
            }`}
          >
            {isPositive ? (
              <TrendingUp className="h-5 w-5 shrink-0" />
            ) : (
              <TrendingDown className="h-5 w-5 shrink-0" />
            )}
            <span>{formatVnd(balance)}</span>
          </div>
          <p className="mt-1.5 text-xs text-slate-500 group-hover:text-blue-700">
            Thu {formatVndCompact(latestQuarter?.totalCollectedVnd ?? 0)} • Chi{' '}
            {formatVndCompact(latestQuarter?.totalExpensesVnd ?? 0)} → Xem sổ quỹ
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('members')}
          className="group rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-sm transition hover:border-blue-300 hover:shadow-md"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Thành viên IN ({latestQuarter?.quarter ?? ''})
            </span>
            <Users className="h-5 w-5 text-blue-700" />
          </div>
          <div className="mt-2 text-2xl font-extrabold text-slate-900">
            {latestQuarter?.activeMembersCount ?? 0}
            <span className="ml-1.5 text-sm font-medium text-slate-500">
              / {(latestQuarter?.activeMembersCount ?? 0) + (latestQuarter?.outMembersCount ?? 0)}{' '}
              thành viên
            </span>
          </div>
          <p className="mt-1.5 text-xs text-slate-500 group-hover:text-blue-700">
            Tổng hệ số: {latestQuarter?.totalWeight ?? 0} buổi • Xem danh sách In/Out →
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('attendance')}
          className="group rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-sm transition hover:border-blue-300 hover:shadow-md"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Buổi đánh sắp tới
            </span>
            <Calendar className="h-5 w-5 text-blue-700" />
          </div>
          <div className="mt-2 text-2xl font-extrabold text-slate-900">
            {nextSession ? `${nextSession.label} (${nextSession.displayDate})` : 'Tuần này'}
          </div>
          <p className="mt-1.5 text-xs text-slate-500 group-hover:text-blue-700">
            {nextSession?.timeRange} • {nextSessionInCount} người đã báo đi → Điểm danh
          </p>
        </button>
      </section>

      {/* Landing Page Photo Showcase */}
      {photos.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-blue-700">
                <Camera className="h-3.5 w-3.5" />
                Hoạt động nổi bật
              </div>
              <h2 className="mt-0.5 text-xl font-extrabold text-slate-900">
                Khoảnh Khắc CLB Tennis 358
              </h2>
            </div>
            <span className="text-xs font-medium text-slate-400">Bấm vào ảnh để phóng to</span>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
            {/* Featured Large Photo */}
            <button
              type="button"
              onClick={() => setLightboxIndex(0)}
              className="group relative overflow-hidden rounded-3xl border border-slate-200 bg-slate-900 text-left shadow-sm md:col-span-7"
            >
              <div className="aspect-[16/10] w-full overflow-hidden md:h-full md:aspect-auto">
                <img
                  src={photos[0].src}
                  alt={photos[0].title}
                  className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                />
              </div>
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/90 via-slate-950/45 to-transparent p-5 text-white">
                <div className="text-base font-bold sm:text-lg">{photos[0].title}</div>
                <div className="mt-0.5 text-xs text-slate-200">{photos[0].caption}</div>
              </div>
            </button>

            {/* Secondary Stacked / Grid Photos */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:col-span-5 md:grid-cols-2">
              {photos.slice(1).map((photo, idx) => (
                <button
                  key={photo.id}
                  type="button"
                  onClick={() => setLightboxIndex(idx + 1)}
                  className={`group relative overflow-hidden rounded-2xl border border-slate-200 bg-slate-900 text-left shadow-sm ${
                    idx === 0 ? 'sm:col-span-2' : ''
                  }`}
                >
                  <div
                    className={`w-full overflow-hidden ${
                      idx === 0 ? 'aspect-[16/9]' : 'aspect-[4/3]'
                    }`}
                  >
                    <img
                      src={photo.src}
                      alt={photo.title}
                      loading="lazy"
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                    />
                  </div>
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/85 via-slate-950/35 to-transparent p-3 text-white">
                    <div className="text-xs font-bold sm:text-sm">{photo.title}</div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </section>
      )}

      <ImageLightbox
        images={photos}
        activeIndex={lightboxIndex}
        onClose={() => setLightboxIndex(null)}
        onChangeIndex={setLightboxIndex}
      />
    </div>
  );
}
