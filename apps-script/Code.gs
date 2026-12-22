/**
 * CLB Tennis 358 — Google Apps Script Web App cho tính năng Điểm danh (Attendance)
 *
 * Hướng dẫn triển khai:
 * 1. Mở Google Sheet của CLB (đã import từ templates/clb-tennis-358-google-sheets.xlsx)
 * 2. Vào menu: Tiện ích mở rộng (Extensions) -> Apps Script
 * 3. Dán toàn bộ nội dung file này vào Code.gs và bấm Lưu
 * 4. Bấm Triển khai (Deploy) -> Tùy chọn triển khai mới (New deployment) -> Ứng dụng web (Web app)
 *    - Thực thi dưới tên (Execute as): Tôi (Me)
 *    - Ai có quyền truy cập (Who has access): Bất kỳ ai (Anyone)
 * 5. Copy URL Web App và điền vào biến môi trường VITE_APPS_SCRIPT_URL trên Cloudflare Pages
 */

const ATTENDANCE_SHEET_NAME = 'Attendance';
const MEMBERS_SHEET_NAME = 'Members';
const ALLOWED_SLOTS = { T3: true, T5: true, CN: true };
const ALLOWED_STATUS = { IN: true, OUT: true };
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const FORMULA_PREFIX_REGEX = /^[=+\-@\t\r\n]/;
const MAX_DATE_WINDOW_DAYS = 14;

function jsonResponse(payload) {
  return ContentService.createTextOutput(JSON.stringify(payload)).setMimeType(
    ContentService.MimeType.JSON,
  );
}

function getAttendanceSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(ATTENDANCE_SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(ATTENDANCE_SHEET_NAME);
    const headerRange = sheet.getRange(1, 1, 1, 5);
    headerRange.setNumberFormat('@');
    headerRange.setValues([['session_date', 'session_slot', 'member_name', 'status', 'updated_at']]);
  }
  return sheet;
}

function getAllowedMemberSet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(MEMBERS_SHEET_NAME);
  const allowed = {};
  if (!sheet) return allowed;
  const rows = sheet.getDataRange().getDisplayValues();
  // Column B (index 1) is member name
  for (let i = 1; i < rows.length; i++) {
    const name = String(rows[i][1] || '').trim();
    if (name) {
      allowed[name] = true;
    }
  }
  return allowed;
}

function isValidBoundedDate(dateStr) {
  if (!DATE_REGEX.test(dateStr)) return false;
  const parts = dateStr.split('-');
  const year = Number(parts[0]);
  const month = Number(parts[1]);
  const day = Number(parts[2]);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  if (
    parsed.getUTCFullYear() !== year ||
    parsed.getUTCMonth() !== month - 1 ||
    parsed.getUTCDate() !== day
  ) {
    return false;
  }
  const now = new Date();
  const diffDays = Math.abs(parsed.getTime() - now.getTime()) / 86400000;
  return diffDays <= MAX_DATE_WINDOW_DAYS;
}

function doGet() {
  try {
    const sheet = getAttendanceSheet();
    const values = sheet.getDataRange().getDisplayValues();
    const rows = [];
    for (let i = 1; i < values.length; i++) {
      const r = values[i];
      if (!r[0] || !r[2]) continue;
      rows.push({
        session_date: String(r[0]).trim(),
        session_slot: String(r[1]).trim(),
        member_name: String(r[2]).trim(),
        status: String(r[3]).trim(),
        updated_at: String(r[4] || '').trim(),
      });
    }
    return jsonResponse({ ok: true, data: rows });
  } catch (err) {
    console.error('doGet error:', err);
    return jsonResponse({ ok: false, error: 'Failed to read attendance data.' });
  }
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(10000);

    const raw = e && e.postData && e.postData.contents ? e.postData.contents : '{}';
    const body = JSON.parse(raw);

    const sessionDate = String(body.session_date || '').trim();
    const sessionSlot = String(body.session_slot || '').trim().toUpperCase();
    const memberName = String(body.member_name || '').trim();
    const status = String(body.status || '').trim().toUpperCase();

    if (!isValidBoundedDate(sessionDate)) {
      return jsonResponse({ ok: false, error: 'Invalid or out-of-range session_date.' });
    }
    if (!ALLOWED_SLOTS[sessionSlot]) {
      return jsonResponse({ ok: false, error: 'Invalid session_slot.' });
    }
    if (!ALLOWED_STATUS[status]) {
      return jsonResponse({ ok: false, error: 'Invalid status.' });
    }
    if (!memberName || memberName.length > 60 || FORMULA_PREFIX_REGEX.test(memberName)) {
      return jsonResponse({ ok: false, error: 'Invalid member_name.' });
    }

    const allowedMembers = getAllowedMemberSet();
    if (Object.keys(allowedMembers).length > 0 && !allowedMembers[memberName]) {
      return jsonResponse({ ok: false, error: 'Member not found in club roster.' });
    }

    const sheet = getAttendanceSheet();
    const values = sheet.getDataRange().getDisplayValues();
    const updatedAt = new Date().toISOString();

    // Atomic upsert keyed by (session_date, session_slot, member_name)
    let matchedRow = -1;
    for (let i = 1; i < values.length; i++) {
      if (
        String(values[i][0]).trim() === sessionDate &&
        String(values[i][1]).trim().toUpperCase() === sessionSlot &&
        String(values[i][2]).trim() === memberName
      ) {
        matchedRow = i + 1;
        break;
      }
    }

    if (matchedRow > 0) {
      const updateRange = sheet.getRange(matchedRow, 4, 1, 2);
      updateRange.setNumberFormat('@');
      updateRange.setValues([[status, updatedAt]]);
    } else {
      const nextRow = Math.max(2, sheet.getLastRow() + 1);
      const insertRange = sheet.getRange(nextRow, 1, 1, 5);
      insertRange.setNumberFormat('@');
      insertRange.setValues([[sessionDate, sessionSlot, memberName, status, updatedAt]]);
    }

    return jsonResponse({
      ok: true,
      record: {
        session_date: sessionDate,
        session_slot: sessionSlot,
        member_name: memberName,
        status: status,
        updated_at: updatedAt,
      },
    });
  } catch (err) {
    console.error('doPost error:', err);
    return jsonResponse({ ok: false, error: 'Failed to save attendance record.' });
  } finally {
    lock.releaseLock();
  }
}
