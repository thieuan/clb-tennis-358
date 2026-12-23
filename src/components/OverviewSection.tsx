import { useState } from 'react';
import { Calendar, Clock, ExternalLink, MapPin, Users } from 'lucide-react';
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
    <div className="space-y-16 pb-8 sm:space-y-24">
      {/* Section 1: Public Opening — Full-bleed Hard-Court Hero */}
      <section className="relative overflow-hidden rounded-3xl bg-[#0d223b] text-white">
        {heroPhoto && (
          <img
            src={heroPhoto.src}
            alt={heroPhoto.title}
            className="h-[460px] w-full object-cover object-center sm:h-[540px]"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[#0d223b]/95 via-[#0d223b]/45 to-[#0d223b]/20" />
        <div className="absolute inset-x-0 bottom-0 p-6 sm:p-10 lg:p-12">
          <div className="max-w-2xl space-y-4">
            <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-5xl">
              {CLUB_INFO.name}
            </h1>
            <p className="max-w-xl text-base leading-relaxed text-slate-100 sm:text-lg">
              Sinh hoạt đều đặn tối Thứ 3, Thứ 5 và Chủ Nhật tại Sân Học viện Chính trị Hà Đông.
              Sân đấu gắn kết anh em yêu tennis, minh bạch quỹ quý và điểm danh gọn mỗi tuần.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => onNavigate('attendance')}
                className="rounded-xl bg-[#f8f7f4] px-5 py-3 text-sm font-bold text-[#0d223b] transition hover:bg-white"
              >
                Điểm danh buổi tới
              </button>
              <a
                href="#lich-san"
                className="rounded-xl border border-white/40 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/10"
              >
                Xem lịch sinh hoạt
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Section 2: Club Story — Asymmetric Editorial Introduction */}
      <section className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12 lg:gap-12">
        <div className="lg:col-span-5">
          <h2 className="text-2xl font-extrabold tracking-tight text-[#0d223b] sm:text-3xl">
            Một sân chơi bền bỉ, nơi thể thao gắn với tình anh em
          </h2>
        </div>
        <div className="space-y-4 text-base leading-relaxed text-slate-700 lg:col-span-7">
          <p>
            CLB Tennis 358 quy tụ {members.length} thành viên sinh hoạt thường xuyên tại cụm sân
            cứng ngoài trời Học viện Chính trị Hà Đông. Dù bạn đánh đủ cả tuần hay chỉ sắp xếp
            được một buổi tối cố định, mọi trận đấu đều giữ nhịp nghiêm túc trên sân và thoải mái
            sau giờ bóng.
          </p>
          <div className="grid grid-cols-2 gap-6 border-t border-slate-200 pt-6 sm:grid-cols-3">
            <div>
              <div className="text-2xl font-extrabold text-[#0d223b]">{members.length}</div>
              <div className="mt-1 text-sm text-slate-500">Thành viên CLB</div>
            </div>
            <div>
              <div className="text-2xl font-extrabold text-[#0d223b]">3 buổi / tuần</div>
              <div className="mt-1 text-sm text-slate-500">Cố định T3, T5, CN</div>
            </div>
            <div>
              <div className="text-2xl font-extrabold text-[#0d223b]">7 giờ</div>
              <div className="mt-1 text-sm text-slate-500">Thời lượng sân mỗi tuần</div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 3: Fixed Weekly Court Schedule */}
      <section id="lich-san" className="space-y-6">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-2xl font-extrabold tracking-tight text-[#0d223b] sm:text-3xl">
              Lịch đánh cố định hàng tuần
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Hai buổi tối trong tuần đánh 2 tiếng; tối Chủ Nhật đánh 3 tiếng với hệ số 1,5.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('attendance')}
            className="self-start text-sm font-bold text-[#1a4b84] underline-offset-4 hover:underline sm:self-auto"
          >
            Mở bảng điểm danh tuần này
          </button>
        </div>

        <div className="divide-y divide-slate-200 border-y border-slate-200 bg-white">
          {CLUB_SCHEDULE.map((item) => (
            <div
              key={item.slot}
              className="grid grid-cols-1 items-center gap-2 px-5 py-5 sm:grid-cols-12 sm:px-6"
            >
              <div className="flex items-center gap-3 sm:col-span-4">
                <Clock className="h-4 w-4 shrink-0 text-[#1a4b84]" />
                <span className="text-lg font-bold text-[#0d223b]">{item.label}</span>
              </div>
              <div className="text-base font-semibold text-slate-800 sm:col-span-3">
                {item.timeRange}
              </div>
              <div className="text-sm font-medium text-slate-600 sm:col-span-3">
                {item.court} — HVCT Hà Đông
              </div>
              <div className="text-sm font-bold text-[#c65d3b] sm:col-span-2 sm:text-right">
                Hệ số ×{item.weight}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Section 4: Court & Location */}
      <section className="grid grid-cols-1 items-center gap-8 rounded-3xl border border-slate-200 bg-white p-6 sm:p-10 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-7">
          <h2 className="text-2xl font-extrabold tracking-tight text-[#0d223b] sm:text-3xl">
            {CLUB_INFO.courtName}
          </h2>
          <p className="text-base leading-relaxed text-slate-600">
            Cụm sân cứng ngoài trời có hệ thống đèn chiếu sáng buổi tối, thoáng rộng và thuận tiện
            di chuyển từ khu vực Hà Đông, Văn Khê và Quang Trung. CLB thuê cố định Sân 4 (Thứ 3) và
            Sân 3 (Thứ 5, Chủ Nhật).
          </p>
          <div className="flex items-start gap-2.5 text-sm font-medium text-slate-700">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#c65d3b]" />
            <span>{CLUB_INFO.courtAddress}</span>
          </div>
          <div className="flex flex-wrap gap-3 pt-2">
            <a
              href={CLUB_INFO.googleMapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-xl bg-[#0d223b] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#1a4b84]"
            >
              Mở chỉ đường Google Maps
              <ExternalLink className="h-4 w-4" />
            </a>
            {source.sheetUrl && (
              <a
                href={source.sheetUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                Mở sổ Google Sheets
                <ExternalLink className="h-4 w-4" />
              </a>
            )}
          </div>
        </div>
        <div className="lg:col-span-5">
          {heroPhoto && (
            <button
              type="button"
              onClick={() => setLightboxIndex(0)}
              className="group block w-full overflow-hidden rounded-2xl bg-slate-100 text-left"
            >
              <img
                src={heroPhoto.src}
                alt="Mặt sân cứng xanh HVCT Hà Đông"
                className="aspect-[4/3] w-full object-cover transition duration-500 group-hover:scale-105"
              />
            </button>
          )}
        </div>
      </section>

      {/* Section 5: Scale Change — Editorial Photo Story */}
      {photos.length > 0 && (
        <section className="space-y-6">
          <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
            <h2 className="text-2xl font-extrabold tracking-tight text-[#0d223b] sm:text-3xl">
              Khoảnh khắc trên sân &amp; sau giờ bóng
            </h2>
            <p className="text-sm text-slate-500">Chọn ảnh để xem toàn màn hình</p>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
            {photos.slice(1).map((photo, idx) => (
              <button
                key={photo.id}
                type="button"
                onClick={() => setLightboxIndex(idx + 1)}
                className={`group overflow-hidden rounded-2xl bg-white text-left shadow-xs ring-1 ring-slate-200/80 transition hover:ring-slate-300 ${
                  idx === 0 ? 'md:col-span-6' : 'md:col-span-3'
                }`}
              >
                <div
                  className={`w-full overflow-hidden bg-slate-100 ${
                    idx === 0 ? 'aspect-[16/10] md:h-72 md:aspect-auto' : 'aspect-[4/3] md:h-72 md:aspect-auto'
                  }`}
                >
                  <img
                    src={photo.src}
                    alt={photo.title}
                    loading="lazy"
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  />
                </div>
                <div className="p-4">
                  <div className="text-sm font-bold text-[#0d223b]">{photo.title}</div>
                  <div className="mt-0.5 text-xs text-slate-500">{photo.caption}</div>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Section 6: Flexible Quarterly In/Out & Fair Sharing */}
      <section className="grid grid-cols-1 gap-8 border-t border-slate-200 pt-10 lg:grid-cols-12">
        <div className="space-y-3 lg:col-span-5">
          <h2 className="text-2xl font-extrabold tracking-tight text-[#0d223b] sm:text-3xl">
            Tham gia linh hoạt theo quý
          </h2>
          <p className="text-sm leading-relaxed text-slate-600">
            Mỗi quý, thành viên có thể chủ động đăng ký <strong className="text-[#0d223b]">IN</strong>{' '}
            (đánh cố định theo buổi) hoặc <strong className="text-[#0d223b]">OUT</strong> (tạm
            nghỉ khi bận công việc).
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:col-span-7">
          <div className="space-y-2 rounded-2xl border border-slate-200 bg-white p-6">
            <Users className="h-5 w-5 text-[#1a4b84]" />
            <h3 className="text-base font-bold text-[#0d223b]">
              Hiện có {activeCount} thành viên đang IN
            </h3>
            <p className="text-sm leading-relaxed text-slate-600">
              Hệ số đóng góp tính minh bạch theo số buổi đăng ký: Thứ 3 (×1), Thứ 5 (×1), Chủ Nhật
              (×1,5).
            </p>
            <button
              type="button"
              onClick={() => onNavigate('members')}
              className="pt-2 text-sm font-bold text-[#1a4b84] underline-offset-4 hover:underline"
            >
              Xem danh sách thành viên
            </button>
          </div>

          <div className="space-y-2 rounded-2xl border border-slate-200 bg-white p-6">
            <Calendar className="h-5 w-5 text-[#c65d3b]" />
            <h3 className="text-base font-bold text-[#0d223b]">
              Quỹ &amp; chi phí tách bạch rõ ràng
            </h3>
            <p className="text-sm leading-relaxed text-slate-600">
              Tiền thu thành viên, tiền sân HVCT, nước uống từng tháng, bóng và hóa đơn chủ sân đều
              được công khai ở các mục riêng.
            </p>
            <div className="flex flex-wrap gap-4 pt-2 text-sm font-bold">
              <button
                type="button"
                onClick={() => onNavigate('fund')}
                className="text-[#1a4b84] underline-offset-4 hover:underline"
              >
                Mở Quỹ CLB
              </button>
              <button
                type="button"
                onClick={() => onNavigate('expenses')}
                className="text-[#c65d3b] underline-offset-4 hover:underline"
              >
                Xem Chi phí hoạt động
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Section 7: Live Upcoming Session Preview */}
      {nextSession && (
        <section className="rounded-3xl bg-[#0d223b] p-6 text-white sm:p-10">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-2">
              <div className="text-sm font-semibold text-slate-300">Buổi sinh hoạt kế tiếp</div>
              <h2 className="text-2xl font-extrabold sm:text-3xl">
                {nextSession.label}, ngày {nextSession.displayDate} • {nextSession.timeRange}
              </h2>
              <p className="text-sm text-slate-300">
                {nextSessionGoing.length > 0
                  ? `Đã có ${nextSessionGoing.length} anh em xác nhận ra sân: ${nextSessionGoing
                      .map((r) => r.memberName)
                      .join(', ')}.`
                  : 'Chưa có ai báo đi cho buổi này — mở điểm danh để anh em biết quân số sớm.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('attendance')}
              className="shrink-0 self-start rounded-xl bg-[#c65d3b] px-6 py-3 text-sm font-bold text-white transition hover:bg-[#b25030] sm:self-center"
            >
              Xác nhận đi đánh
            </button>
          </div>
        </section>
      )}

      {/* Section 8: Closing Invitation */}
      <section className="flex flex-col items-start justify-between gap-4 border-t border-slate-200 pt-10 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-extrabold text-[#0d223b]">
            Hẹn gặp anh em trên sân HVCT Hà Đông
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Cập nhật lịch đánh, chi phí hoạt động và sổ quỹ minh bạch mỗi quý.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => onNavigate('expenses')}
            className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 transition hover:bg-slate-50"
          >
            Chi phí hoạt động
          </button>
          <button
            type="button"
            onClick={() => onNavigate('fund')}
            className="rounded-xl bg-[#0d223b] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#1a4b84]"
          >
            Sổ Quỹ CLB
          </button>
        </div>
      </section>

      <ImageLightbox
        images={photos}
        activeIndex={lightboxIndex}
        onClose={() => setLightboxIndex(null)}
        onChangeIndex={setLightboxIndex}
      />
    </div>
  );
}
