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

const SHEET_NAME = 'Attendance';
const ALLOWED_SLOTS = { T3: true, T5: true, CN: true };
const ALLOWED_STATUS = { IN: true, OUT: true };
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

function jsonResponse(payload) {
  return ContentService.createTextOutput(JSON.stringify(payload)).setMimeType(
    ContentService.MimeType.JSON,
  );
}

function getAttendanceSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
    sheet.appendRow(['session_date', 'session_slot', 'member_name', 'status', 'updated_at']);
  }
  return sheet;
}

function doGet() {
  try {
    const sheet = getAttendanceSheet();
    const values = sheet.getDataRange().getValues();
    const rows = [];
    for (let i = 1; i < values.length; i++) {
      const r = values[i];
      if (!r[0] || !r[2]) continue;
      rows.push({
        session_date: String(r[0]),
        session_slot: String(r[1]),
        member_name: String(r[2]),
        status: String(r[3]),
        updated_at: String(r[4] || ''),
      });
    }
    return jsonResponse({ ok: true, data: rows });
  } catch (err) {
    return jsonResponse({ ok: false, error: String(err) });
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

    if (!DATE_REGEX.test(sessionDate)) {
      return jsonResponse({ ok: false, error: 'Invalid session_date (expected YYYY-MM-DD)' });
    }
    if (!ALLOWED_SLOTS[sessionSlot]) {
      return jsonResponse({ ok: false, error: 'Invalid session_slot (expected T3, T5, or CN)' });
    }
    if (!ALLOWED_STATUS[status]) {
      return jsonResponse({ ok: false, error: 'Invalid status (expected IN or OUT)' });
    }
    if (!memberName || memberName.length > 60) {
      return jsonResponse({ ok: false, error: 'Invalid member_name' });
    }

    const sheet = getAttendanceSheet();
    const values = sheet.getDataRange().getValues();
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
      sheet.getRange(matchedRow, 4, 1, 2).setValues([[status, updatedAt]]);
    } else {
      sheet.appendRow([sessionDate, sessionSlot, memberName, status, updatedAt]);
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
    return jsonResponse({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}
