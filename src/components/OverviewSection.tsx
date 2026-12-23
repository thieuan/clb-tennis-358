import { useState } from 'react';
import { ExternalLink, MapPin } from 'lucide-react';
import { CLUB_INFO, CLUB_SCHEDULE } from '../domain/schedule';
import type {
  AttendanceRecord,
  DataSourceState,
  GalleryPhoto,
  Member,
  QuarterSummary,
  UpcomingSession,
} from '../domain/types';
import { ImageLightbox } from './ImageLightbox';

interface OverviewSectionProps {
  members: Member[];
  latestQuarter: QuarterSummary | null;
  upcomingSessions: UpcomingSession[];
  attendance: AttendanceRecord[];
  photos: GalleryPhoto[];
  source: DataSourceState;
  onNavigate: (tab: 'fund' | 'expenses' | 'members' | 'attendance') => void;
}

export function OverviewSection({
  members,
  latestQuarter,
  upcomingSessions,
  attendance,
  photos,
  source,
  onNavigate,
}: OverviewSectionProps) {
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const nextSession = upcomingSessions[0] ?? null;
  const nextSessionGoing = nextSession
    ? attendance.filter(
        (a) =>
          a.sessionDate === nextSession.date &&
          a.sessionSlot === nextSession.slot &&
          a.status === 'IN',
      )
    : [];

  const heroPhoto = photos[0];
  const activeCount = latestQuarter?.activeMembersCount ?? members.filter((m) => m.active).length;

  return (
    <div>
      {/* Section 1: Public Opening — Evergreen Court-Shadow Band (Taste Skill calendar opening) */}
      <section className="bg-[#0f1e0f] text-[#ecf5f6]">
        <div className="mx-auto max-w-6xl px-4 pt-10 pb-12 sm:px-6 sm:pt-14 sm:pb-16">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-end">
            <div className="space-y-4 lg:col-span-8">
              <p className="max-w-lg text-base leading-relaxed text-[#ecf5f6]/80 sm:text-lg">
                Sinh hoạt cố định 3 buổi tối mỗi tuần tại Học viện Chính trị Hà Đông — nơi anh em
                duy trì phong độ trên sân cứng xanh và gắn kết sau mỗi set đấu.
              </p>
              <h1 className="font-display text-5xl leading-[0.98] uppercase text-[#ecf5f6] sm:text-7xl lg:text-8xl">
                {CLUB_INFO.name}
              </h1>
            </div>

            <div className="flex flex-wrap gap-3 lg:col-span-4 lg:justify-end">
              <button
                type="button"
                onClick={() => onNavigate('attendance')}
                className="rounded-xl bg-[#5988f3] px-6 py-3.5 text-sm font-bold text-[#0f1e0f] transition hover:bg-[#739cf5]"
              >
                Điểm danh buổi tới
              </button>
              <a
                href="#lich-san"
                className="rounded-xl border border-white/25 px-5 py-3.5 text-sm font-semibold text-[#ecf5f6] transition hover:bg-white/10"
              >
                Xem lịch sân
              </a>
            </div>
          </div>

          {/* Hero Championship Court Team Photograph — framed on players & blue hard court */}
          {heroPhoto && (
            <div className="mt-7 overflow-hidden rounded-2xl bg-[#162916]">
              <button
                type="button"
                onClick={() => setLightboxIndex(0)}
                className="group relative block w-full text-left"
              >
                <img
                  src={heroPhoto.src}
                  alt={heroPhoto.title}
                  className="aspect-[16/9] max-h-[540px] w-full object-cover object-[50%_72%] transition duration-500 group-hover:scale-[1.015]"
                />
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Light Chalk Page Below (#f4fbfc) */}
      <div className="mx-auto max-w-6xl space-y-20 px-4 py-16 sm:space-y-24 sm:px-6 sm:py-24">
        {/* Section 2: Club Story & Numbers */}
        <section className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-5">
            <h2 className="font-display text-3xl uppercase leading-tight text-[#0f1e0f] sm:text-4xl">
              Đều nhịp trên sân, thoải mái sau giờ bóng
            </h2>
          </div>
          <div className="space-y-6 lg:col-span-7">
            <p className="text-base leading-relaxed text-[#474f50] sm:text-lg">
              CLB Tennis 358 quy tụ {members.length} thành viên sinh hoạt bền bỉ tại cụm sân trong
              nhà có mái che Học viện Chính trị Hà Đông — bất kể nắng mưa, gió rét đều duy trì lịch
              chơi cố định quanh năm, chia cặp cân sức và công khai minh bạch toàn bộ quỹ quý trên
              Google Sheets.
            </p>
            <div className="grid grid-cols-3 gap-6 border-t border-[#172122]/15 pt-6">
              <div>
                <div className="font-display tabular-nums text-3xl text-[#0f1e0f] sm:text-4xl">
                  {activeCount}
                </div>
                <div className="mt-1 text-sm text-[#474f50]">Thành viên active</div>
              </div>
              <div>
                <div className="font-display tabular-nums text-3xl text-[#0f1e0f] sm:text-4xl">
                  3 BUỔI
                </div>
                <div className="mt-1 text-sm text-[#474f50]">Thứ 3, Thứ 5, Chủ Nhật</div>
              </div>
              <div>
                <div className="font-display tabular-nums text-3xl text-[#0f1e0f] sm:text-4xl">
                  7 GIỜ
                </div>
                <div className="mt-1 text-sm text-[#474f50]">Thời lượng sân / tuần</div>
              </div>
            </div>
          </div>
        </section>

        {/* Section 3: Weekly Court Programme */}
        <section id="lich-san" className="space-y-6">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <h2 className="font-display text-3xl uppercase text-[#0f1e0f] sm:text-4xl">
              Lịch đánh cố định hàng tuần
            </h2>
            <p className="text-sm text-[#474f50]">
              Hai buổi tối trong tuần đánh 2 tiếng; Chủ Nhật đánh 3 tiếng (hệ số 1,5).
            </p>
          </div>

          <div className="divide-y divide-[#172122]/12 border-y border-[#172122]/15 bg-white">
            {CLUB_SCHEDULE.map((item) => (
              <div
                key={item.slot}
                className="grid grid-cols-1 items-center gap-2 px-5 py-5 sm:grid-cols-12 sm:px-6"
              >
                <div className="font-display text-2xl uppercase text-[#0f1e0f] sm:col-span-3">
                  {item.label}
                </div>
                <div className="tabular-nums text-base font-bold text-[#172122] sm:col-span-3">
                  {item.timeRange}
                </div>
                <div className="text-sm font-medium text-[#474f50] sm:col-span-4">
                  {item.court} — {CLUB_INFO.courtName}
                </div>
                <div className="tabular-nums text-sm font-bold text-[#2b5bd7] sm:col-span-2 sm:text-right">
                  Hệ số ×{item.weight}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Section 4: Venue & Directions */}
        <section className="grid grid-cols-1 items-center gap-8 border-t border-[#172122]/15 pt-12 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-6">
            <h2 className="font-display text-3xl uppercase text-[#0f1e0f] sm:text-4xl">
              {CLUB_INFO.courtName} — Sân Trong Nhà
            </h2>
            <p className="text-base leading-relaxed text-[#474f50]">
              Cụm sân trong nhà có mái che cao, hệ thống đèn chiếu sáng buổi tối sắc nét và quạt
              thoáng mát — bất kể nắng mưa, gió rét CLB đều hoạt động đều đặn. Thuê cố định Sân 4
              tối Thứ 3 và Sân 3 tối Thứ 5 &amp; Chủ Nhật.
            </p>
            <div className="flex items-start gap-2 text-sm font-medium text-[#172122]">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#2b5bd7]" />
              <span>{CLUB_INFO.courtAddress}</span>
            </div>
            <div className="flex flex-wrap gap-3 pt-2">
              <a
                href={CLUB_INFO.googleMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-xl bg-[#0f1e0f] px-5 py-3 text-sm font-bold text-[#ecf5f6] transition hover:bg-[#1c351c]"
              >
                Chỉ đường Google Maps
                <ExternalLink className="h-4 w-4" />
              </a>
              {source.sheetUrl && (
                <a
                  href={source.sheetUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-xl border border-[#172122]/20 bg-white px-5 py-3 text-sm font-semibold text-[#172122] transition hover:bg-slate-50"
                >
                  Mở sổ Google Sheets
                  <ExternalLink className="h-4 w-4" />
                </a>
              )}
            </div>
          </div>

          <div className="lg:col-span-6">
            {photos[1] && (
              <button
                type="button"
                onClick={() => setLightboxIndex(1)}
                className="group block w-full overflow-hidden rounded-2xl bg-slate-200 text-left"
              >
                  <img
                    src={photos[1].src}
                    alt={photos[1].title}
                    loading="lazy"
                    className="aspect-[16/10] w-full object-cover object-[50%_62%] transition duration-500 group-hover:scale-[1.02]"
                  />
              </button>
            )}
          </div>
        </section>

        {/* Section 5: Scale Change — Photo Story */}
        {photos.length > 0 && (
          <section className="space-y-6">
            <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
              <h2 className="font-display text-3xl uppercase text-[#0f1e0f] sm:text-4xl">
                Khoảnh khắc trên sân &amp; sau giờ bóng
              </h2>
              <p className="text-sm text-[#474f50]">Bấm vào ảnh để xem rõ toàn màn hình</p>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {photos.slice(2).map((photo, idx) => (
                <button
                  key={photo.id}
                  type="button"
                  onClick={() => setLightboxIndex(idx + 2)}
                  className="group overflow-hidden rounded-2xl border border-[#172122]/10 bg-white text-left transition hover:border-[#5988f3]"
                >
                  <div className="aspect-[4/3] w-full overflow-hidden bg-slate-100">
                    <img
                      src={photo.src}
                      alt={photo.title}
                      loading="lazy"
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                    />
                  </div>
                  <div className="p-4">
                    <div className="text-sm font-bold text-[#0f1e0f]">{photo.title}</div>
                    <div className="mt-0.5 text-xs text-[#474f50]">{photo.caption}</div>
                  </div>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* Section 6: Scope — Flexible Quarterly In/Out */}
        <section className="grid grid-cols-1 gap-8 border-t border-[#172122]/15 pt-12 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <h2 className="font-display text-3xl uppercase text-[#0f1e0f] sm:text-4xl">
              Tham gia In / Out linh hoạt theo quý
            </h2>
          </div>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:col-span-7">
            <div className="space-y-2 border-l-2 border-[#2b5bd7] pl-5">
              <h3 className="text-base font-bold text-[#0f1e0f]">Đăng ký đánh cố định (IN)</h3>
              <p className="text-sm leading-relaxed text-[#474f50]">
                Chọn số buổi phù hợp lịch cá nhân: T3 (×1), T5 (×1), CN (×1,5). Mức đóng quỹ chia
                theo tổng hệ số buổi của toàn CLB trong quý.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('members')}
                className="pt-1 text-sm font-bold text-[#2b5bd7] hover:underline"
              >
                Xem {activeCount} thành viên hiện tại
              </button>
            </div>
            <div className="space-y-2 border-l-2 border-[#172122]/25 pl-5">
              <h3 className="text-base font-bold text-[#0f1e0f]">Tạm nghỉ khi bận (OUT)</h3>
              <p className="text-sm leading-relaxed text-[#474f50]">
                Báo trước khi chốt quý mới để chuyển trạng thái OUT. Khi sắp xếp lại được thời
                gian, chỉ cần báo Thủ quỹ bật lại active cho quý tiếp theo.
              </p>
            </div>
          </div>
        </section>

        {/* Section 7: Method — Transparent Fund & Operating Expenses */}
        <section className="grid grid-cols-1 gap-6 rounded-2xl border border-[#172122]/12 bg-white p-6 sm:p-10 lg:grid-cols-12 lg:items-center">
          <div className="space-y-2 lg:col-span-7">
            <h2 className="font-display text-3xl uppercase text-[#0f1e0f] sm:text-4xl">
              Công khai quỹ &amp; chi phí từng quý
            </h2>
            <p className="text-sm leading-relaxed text-[#474f50] sm:text-base">
              Mọi khoản đóng góp thành viên, chi tiền sân HVCT, nước uống từng tháng, bóng và hóa
              đơn gốc từ chủ sân đều được tách bạch rõ ràng ở 2 tab riêng và đồng bộ trực tiếp từ
              Google Sheets của CLB.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 lg:col-span-5 lg:justify-end">
            <button
              type="button"
              onClick={() => onNavigate('fund')}
              className="rounded-xl bg-[#0f1e0f] px-5 py-3 text-sm font-bold text-[#ecf5f6] transition hover:bg-[#1c351c]"
            >
              Mở Quỹ CLB
            </button>
            <button
              type="button"
              onClick={() => onNavigate('expenses')}
              className="rounded-xl border border-[#172122]/20 bg-[#f4fbfc] px-5 py-3 text-sm font-bold text-[#0f1e0f] transition hover:bg-slate-100"
            >
              Xem Chi phí &amp; Hóa đơn
            </button>
          </div>
        </section>

        {/* Section 8: Next Live Session & Closing Action */}
        {nextSession && (
          <section className="rounded-3xl bg-[#0f1e0f] p-7 text-[#ecf5f6] sm:p-10">
            <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-2">
                <h2 className="font-display text-2xl uppercase sm:text-4xl">
                  Buổi kế tiếp — {nextSession.label}, {nextSession.displayDate}
                </h2>
                <p className="tabular-nums text-sm font-semibold text-[#5988f3]">
                  {nextSession.timeRange}
                </p>
                <p className="text-sm text-[#ecf5f6]/75">
                  {nextSessionGoing.length > 0
                    ? `Đã có ${nextSessionGoing.length} thành viên báo đi: ${nextSessionGoing
                        .map((r) => r.memberName)
                        .join(', ')}.`
                    : 'Chưa có ai điểm danh cho buổi này — xác nhận sớm để anh em chủ động chia cặp.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('attendance')}
                className="shrink-0 self-start rounded-xl bg-[#5988f3] px-6 py-3.5 text-sm font-bold text-[#0f1e0f] transition hover:bg-[#739cf5] sm:self-center"
              >
                Xác nhận ra sân
              </button>
            </div>
          </section>
        )}
      </div>

      <ImageLightbox
        images={photos}
        activeIndex={lightboxIndex}
        onClose={() => setLightboxIndex(null)}
        onChangeIndex={setLightboxIndex}
      />
    </div>
  );
}
