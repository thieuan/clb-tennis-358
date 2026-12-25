import { useEffect, useMemo, useState } from 'react';
import { CalendarCheck2, Check, Cloud, CloudOff, UserCheck, X } from 'lucide-react';
import type { AttendanceRecord, AttendanceStatus, Member, UpcomingSession } from '../domain/types';

interface AttendanceSectionProps {
  members: Member[];
  sessions: UpcomingSession[];
  attendance: AttendanceRecord[];
  attendanceLive: boolean;
  onSubmitAttendance: (
    sessionDate: string,
    sessionSlot: UpcomingSession['slot'],
    memberName: string,
    status: AttendanceStatus,
  ) => Promise<void>;
}

const SELECTED_MEMBER_KEY = 'clb358_selected_member_v1';

export function AttendanceSection({
  members,
  sessions,
  attendance,
  attendanceLive,
  onSubmitAttendance,
}: AttendanceSectionProps) {
  const [selectedMember, setSelectedMember] = useState<string>(() => {
    try {
      return localStorage.getItem(SELECTED_MEMBER_KEY) || '';
    } catch {
      return '';
    }
  });
  const [submittingKey, setSubmittingKey] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    if (!selectedMember) return;
    try {
      localStorage.setItem(SELECTED_MEMBER_KEY, selectedMember);
    } catch {
      // ignore
    }
  }, [selectedMember]);

  const sortedMembers = useMemo(
    () => [...members].sort((a, b) => a.name.localeCompare(b.name, 'vi')),
    [members],
  );

  const handleToggle = async (session: UpcomingSession, status: AttendanceStatus) => {
    if (!selectedMember) {
      setFeedback({ type: 'err', text: 'Vui lòng chọn tên của bạn ở ô phía trên trước khi điểm danh.' });
      return;
    }
    const key = `${session.date}-${session.slot}`;
    setSubmittingKey(key);
    setFeedback(null);
    try {
      await onSubmitAttendance(session.date, session.slot, selectedMember, status);
      setFeedback({
        type: 'ok',
        text: `Đã cập nhật: ${selectedMember} — ${status === 'IN' ? 'Đi đánh' : 'Bận'} buổi ${session.label} (${session.displayDate}).`,
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Không thể lưu điểm danh. Vui lòng thử lại.',
      });
    } finally {
      setSubmittingKey(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="font-display text-3xl uppercase text-[#0f1e0f] sm:text-4xl">
            Điểm Danh Buổi Chơi Tuần Này
          </h2>
          <p className="mt-1 text-sm text-[#474f50]">
            Báo quân số nhanh cho buổi T3, T5, CN để anh em chủ động chia cặp (không ảnh hưởng quỹ quý).
          </p>
        </div>
        <div
          className={`inline-flex items-center gap-1.5 self-start rounded-full px-3 py-1 text-xs font-semibold ${
            attendanceLive
              ? 'bg-emerald-100 text-emerald-800'
              : 'bg-amber-100 text-amber-800'
          }`}
          title={
            attendanceLive
              ? 'Dữ liệu được đồng bộ lên Google Sheets.'
              : 'Dữ liệu buổi kế tiếp được lưu trên trình duyệt này và tự xóa khi sang ngày mới.'
          }
        >
          {attendanceLive ? (
            <>
              <Cloud className="h-3.5 w-3.5" />
              Đồng bộ Google Sheets trực tiếp
            </>
          ) : (
            <>
              <CloudOff className="h-3.5 w-3.5" />
              Lưu trình duyệt · buổi kế tiếp
            </>
          )}
        </div>
      </div>

      {/* Member Picker */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <label
          htmlFor="attendance-member-select"
          className="mb-2 flex items-center gap-2 text-sm font-bold text-slate-800"
        >
          <UserCheck className="h-4 w-4 text-blue-700" />
          1. Chọn tên của bạn (tự nhớ cho lần sau)
        </label>
        <select
          id="attendance-member-select"
          value={selectedMember}
          onChange={(e) => {
            setSelectedMember(e.target.value);
            setFeedback(null);
          }}
          className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm font-semibold text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none sm:max-w-sm"
        >
          <option value="">-- Chọn thành viên CLB 358 --</option>
          {sortedMembers.map((m) => (
            <option key={m.id} value={m.name}>
              {m.name}
            </option>
          ))}
        </select>

        {feedback && (
          <div
            role="status"
            className={`mt-3 rounded-xl px-3.5 py-2 text-xs font-semibold ${
              feedback.type === 'ok'
                ? 'bg-emerald-50 text-emerald-800'
                : 'bg-rose-50 text-rose-700'
            }`}
          >
            {feedback.text}
          </div>
        )}
      </div>

      {/* Upcoming 3 Sessions */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {sessions.map((session) => {
          const key = `${session.date}-${session.slot}`;
          const sessionRecords = attendance.filter(
            (a) => a.sessionDate === session.date && a.sessionSlot === session.slot,
          );
          const going = sessionRecords.filter((a) => a.status === 'IN');
          const busy = sessionRecords.filter((a) => a.status === 'OUT');
          const myRecord = selectedMember
            ? sessionRecords.find((a) => a.memberName === selectedMember)
            : undefined;
          const isBusySubmitting = submittingKey === key;

          return (
            <div
              key={key}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="rounded-lg bg-[#0f1e0f] px-2.5 py-1 text-xs font-extrabold text-[#5988f3]">
                      {session.slot}
                    </span>
                    <div>
                      <div className="font-extrabold text-slate-900">
                        {session.label} • {session.displayDate}
                      </div>
                      <div className="text-xs text-slate-500">{session.timeRange}</div>
                    </div>
                  </div>
                  {session.isToday && (
                    <span className="rounded-full bg-lime-200 px-2.5 py-0.5 text-[11px] font-bold text-slate-900">
                      Hôm nay
                    </span>
                  )}
                </div>

                {/* Action Buttons */}
                <div className="mt-4 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={isBusySubmitting}
                    onClick={() => handleToggle(session, 'IN')}
                    className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-sm font-bold transition disabled:opacity-50 ${
                      myRecord?.status === 'IN'
                        ? 'bg-emerald-600 text-white shadow-sm'
                        : 'border border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                    }`}
                  >
                    <Check className="h-4 w-4" />
                    Đi đánh
                  </button>
                  <button
                    type="button"
                    disabled={isBusySubmitting}
                    onClick={() => handleToggle(session, 'OUT')}
                    className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-sm font-bold transition disabled:opacity-50 ${
                      myRecord?.status === 'OUT'
                        ? 'bg-rose-600 text-white shadow-sm'
                        : 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <X className="h-4 w-4" />
                    Bận / Nghỉ
                  </button>
                </div>

                {/* Roster lists */}
                <div className="mt-4 space-y-3 border-t border-slate-100 pt-3">
                  <div>
                    <div className="mb-1.5 flex items-center justify-between text-xs font-bold text-emerald-700">
                      <span className="inline-flex items-center gap-1">
                        <CalendarCheck2 className="h-3.5 w-3.5" />
                        Tham gia
                      </span>
                      <span>{going.length} người</span>
                    </div>
                    {going.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5">
                        {going.map((r) => (
                          <span
                            key={r.memberName}
                            className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-900"
                          >
                            {r.memberName}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-slate-400">Chưa có ai điểm danh.</p>
                    )}
                  </div>

                  {busy.length > 0 && (
                    <div>
                      <div className="mb-1.5 flex items-center justify-between text-xs font-semibold text-slate-500">
                        <span>Báo bận</span>
                        <span>{busy.length}</span>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {busy.map((r) => (
                          <span
                            key={r.memberName}
                            className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs text-slate-500 line-through"
                          >
                            {r.memberName}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
