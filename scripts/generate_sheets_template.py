"""
Generate the normalized Google Sheets workbook for CLB Tennis 358:
  1. Dashboard       — Executive quarterly overview + Next-quarter fund splitting calculator
  2. Members         — 19 club members (master roster)
  3. Quarterly_Fund  — Historical & active quarterly contributions (web-compatible schema)
  4. Expenses        — Quarterly expenses (web-compatible schema)
  5. Attendance      — Weekly T3/T5/CN check-in log (Apps Script compatible)
"""

from pathlib import Path
import openpyxl
from openpyxl.chart import BarChart, Reference
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.utils import get_column_letter
from openpyxl.worksheet.datavalidation import DataValidation

ROOT = Path(__file__).resolve().parent.parent
OUT_TEMPLATE = ROOT / "templates" / "clb-tennis-358-google-sheets.xlsx"
OUT_TEMPLATE.parent.mkdir(parents=True, exist_ok=True)

# Color Palette — Tennis Hard-Court Executive Theme
NAVY = "0B1F3A"
COURT_BLUE = "15437A"
SOFT_BLUE = "EBF2FA"
ZEBRA_BG = "F8FAFC"
LIME_BG = "ECFCCB"
LIME_DARK = "365314"
INPUT_BG = "FEF9C3"
INPUT_TEXT = "1D4ED8"
GREEN_BG = "DCFCE7"
GREEN_TEXT = "166534"
ROSE_BG = "FEE2E2"
ROSE_TEXT = "991B1B"
BORDER_COLOR = "CBD5E1"
WHITE = "FFFFFF"

THIN_SIDE = Side(style="thin", color=BORDER_COLOR)
MED_NAVY = Side(style="medium", color=NAVY)
CELL_BORDER = Border(left=THIN_SIDE, right=THIN_SIDE, top=THIN_SIDE, bottom=THIN_SIDE)
TOTAL_BORDER = Border(left=THIN_SIDE, right=THIN_SIDE, top=MED_NAVY, bottom=MED_NAVY)

VND_FMT = '#,##0" ₫";-#,##0" ₫";"-"'
PLAIN_VND_FMT = "#,##0"
WEIGHT_FMT = "0.0"

FONT_FAMILY = "Arial"

# Master member list (18 members — Hà em merged into Tạ Minh Hà)
# Column C (active) uses real booleans True/False so Google Sheets FILTER(..., Members!C2:C100=TRUE) works dynamically
MEMBERS_DATA = [
    ("M01", "An", True, 1, 1, 1, ""),
    ("M02", "Tùng", True, 1, 1, 1, ""),
    ("M03", "Tâm", True, 0, 1, 1, ""),
    ("M04", "Quốc", True, 1, 0, 0, ""),
    ("M05", "Minh", True, 0, 0, 0, ""),
    ("M06", "Tân", True, 0, 0, 1, ""),
    ("M07", "Tạ Minh Hà", True, 0, 1, 0, "Hà em"),
    ("M08", "Đức", False, 0, 0, 0, "* Nợ 2800K"),
    ("M09", "B.sĩ Hiếu", True, 0, 1, 1, ""),
    ("M10", "A Hà", True, 0, 1, 1, ""),
    ("M11", "Chiến", True, 1, 1, 1, ""),
    ("M12", "Khánh", True, 0, 0, 0, ""),
    ("M13", "Hoành", False, 0, 0, 0, ""),
    ("M14", "A Hoàn", True, 0, 0, 0, ""),
    ("M15", "Dương Quý", True, 1, 0, 0, ""),
    ("M16", "Hoàng", True, 0, 0, 0, ""),
    ("M17", "Hoàng Anh", True, 1, 0, 0, ""),
    ("M18", "Trần Dũng", True, 1, 0, 0, ""),
]

Q2_PAID = {
    "An": 5200000, "Tùng": 5200000, "Tâm": 3500000, "Quốc": 1500000,
    "Minh": 1200000, "Tân": 3500000, "Tạ Minh Hà": 0, "Đức": 0,
    "B.sĩ Hiếu": 2000000, "A Hà": 3200000, "Chiến": 5200000, "Khánh": 0,
    "Hoành": 0,
}
Q3_PAID = {
    "An": 3800000, "Tùng": 3800000, "Tâm": 3800000, "Quốc": 1200000,
    "Minh": 2400000, "Tân": 2800000, "Tạ Minh Hà": 2400000,
    "B.sĩ Hiếu": 1700000, "A Hà": 1700000, "Chiến": 3800000, "Khánh": 2400000,
    "Hoành": 1700000,
}
Q4_PAID = {
    "An": 5200000, "Tùng": 5200000, "Tâm": 3800000, "Quốc": 1500000,
    "Minh": 3000000, "Tân": 3800000, "Tạ Minh Hà": 3000000, "Đức": 0,
    "B.sĩ Hiếu": 2200000, "A Hà": 2200000, "Chiến": 3800000, "Khánh": 1500000,
    "Hoành": 0, "A Hoàn": 2200000, "Dương Quý": 1500000, "Hoàng": 0,
    "Hoàng Anh": 1000000,
}
Q4_EXPECTED = {
    "An": 5200000, "Tùng": 5200000, "Tâm": 3800000, "Quốc": 1500000,
    "Minh": 3000000, "Tân": 3800000, "Tạ Minh Hà": 3000000, "Đức": 2800000,
    "B.sĩ Hiếu": 2200000, "A Hà": 2200000, "Chiến": 3800000, "Khánh": 1500000,
    "Hoành": 0, "A Hoàn": 2200000, "Dương Quý": 1500000, "Hoàng": 1700000,
    "Hoàng Anh": 1000000, "Trần Dũng": 0,
}
Q4_SCHEDULE = {
    "An": (1, 1, 1), "Tùng": (1, 1, 1), "Tâm": (0, 1, 1), "Quốc": (1, 0, 0),
    "Minh": (0, 0, 0), "Tân": (0, 0, 1), "Tạ Minh Hà": (0, 1, 0), "Đức": (0, 0, 0),
    "B.sĩ Hiếu": (0, 1, 1), "A Hà": (0, 1, 1), "Chiến": (1, 1, 1), "Khánh": (0, 0, 0),
    "Hoành": (0, 0, 0), "A Hoàn": (0, 0, 0), "Dương Quý": (1, 0, 0), "Hoàng": (0, 0, 0),
    "Hoàng Anh": (1, 0, 0), "Trần Dũng": (1, 0, 0),
}

EXPENSES_DATA = [
    ("2027 Q1", "Chi Tiền Sân HVCT", 28100000, "Dự chi theo HĐ Q1/2027 (30.5tr - 2.4tr nghỉ Tết)"),
    ("2027 Q1", "Chi Tiền Nước T0", 1741000, "Dự chi theo tháng gần nhất (Q4 T1)"),
    ("2027 Q1", "Chi Tiền Nước T1", 1741000, "Dự chi theo tháng gần nhất (Q4 T1)"),
    ("2027 Q1", "Chi Tiền Nước T2", 1741000, "Dự chi theo tháng gần nhất (Q4 T1)"),
    ("2027 Q1", "Bóng", 3450000, "Dự chi theo Q3/Q4"),
    ("2026 Q4", "Chi Tiền Sân HVCT", 30900000, "Hóa đơn sân Quý 4/2026"),
    ("2026 Q4", "Chi Tiền Nước T0", 1845000, "Tháng đầu quý"),
    ("2026 Q4", "Chi Tiền Nước T1", 1741000, "Tháng giữa quý"),
    ("2026 Q4", "Chi Tiền Nước T2", 0, "Chưa chi (dự chi bổ sung = 1.741.000 đ ở Dashboard)"),
    ("2026 Q4", "Bóng", 3450000, ""),
    ("2026 Q3", "Chi Tiền Sân HVCT", 27800000, "Hóa đơn sân Quý 3/2026"),
    ("2026 Q3", "Chi Tiền Nước T0", 1943000, "Tháng đầu quý"),
    ("2026 Q3", "Chi Tiền Nước T1", 1785000, "Tháng giữa quý"),
    ("2026 Q3", "Chi Tiền Nước T2", 2101000, "Tháng cuối quý"),
    ("2026 Q3", "Bóng", 3450000, ""),
    ("2026 Q2", "Tồn từ quý trước", -3993000, "Số dư chuyển từ 2026 Q1"),
    ("2026 Q2", "Chi Tiền Sân HVCT", 20950000, ""),
    ("2026 Q2", "Chi Tiền Nước T0", 1418000, "Tháng đầu quý"),
    ("2026 Q2", "Chi Tiền Nước T1", 1545000, "Tháng giữa quý"),
    ("2026 Q2", "Chi Tiền Nước T2", 1629000, "Tháng cuối quý"),
    ("2026 Q2", "Bóng", 3500000, ""),
    ("2026 Q2", "Chi khác", 0, ""),
]


def style_data_sheet(ws, col_widths, tab_color):
    ws.sheet_properties.tabColor = tab_color
    ws.freeze_panes = "A2"
    ws.auto_filter.ref = f"A1:{get_column_letter(len(col_widths))}{ws.max_row}"
    header_fill = PatternFill("solid", fgColor=NAVY)
    header_font = Font(name=FONT_FAMILY, size=10, bold=True, color=WHITE)
    normal_font = Font(name=FONT_FAMILY, size=10, color="0F172A")
    zebra_fill = PatternFill("solid", fgColor=ZEBRA_BG)

    ws.row_dimensions[1].height = 26
    for col_idx, width in enumerate(col_widths, start=1):
        ws.column_dimensions[get_column_letter(col_idx)].width = width
    for cell in ws[1]:
        cell.fill = header_fill
        cell.font = header_font
        cell.alignment = Alignment(horizontal="center", vertical="center")
        cell.border = CELL_BORDER
    for r_idx, row in enumerate(ws.iter_rows(min_row=2), start=2):
        ws.row_dimensions[r_idx].height = 20
        for cell in row:
            cell.font = normal_font
            cell.border = CELL_BORDER
            if r_idx % 2 == 1:
                cell.fill = zebra_fill


def build_dashboard(ws):
    ws.sheet_properties.tabColor = "16A34A"
    ws.views.sheetView[0].showGridLines = False

    col_widths = {
        "A": 3,
        "B": 8,
        "C": 18,
        "D": 16,
        "E": 15,
        "F": 15,
        "G": 15,
        "H": 14,
        "I": 18,
        "J": 18,
        "K": 28,
    }
    for col, w in col_widths.items():
        ws.column_dimensions[col].width = w

    # --- TOP BANNER (B2:K3) ---
    ws.merge_cells("B2:K2")
    ws["B2"] = "CLB TENNIS 358 — BẢNG ĐIỀU KHIỂN TÀI CHÍNH & CHIA QUỸ QUÝ SẮP TỚI"
    ws["B2"].font = Font(name=FONT_FAMILY, size=15, bold=True, color=WHITE)
    ws["B2"].fill = PatternFill("solid", fgColor=NAVY)
    ws["B2"].alignment = Alignment(horizontal="left", vertical="center", indent=1)
    ws.row_dimensions[2].height = 34

    ws.merge_cells("B3:K3")
    ws["B3"] = (
        "Sân HVCT Hà Đông  •  Thứ 3 (Sân 4, 20-22h, ×1)  •  Thứ 5 (Sân 3, 20-22h, ×1)  •  "
        "Chủ Nhật (Sân 3, 19-22h, ×1.5)  •  Ô nền vàng = Ô Thủ quỹ nhập liệu"
    )
    ws["B3"].font = Font(name=FONT_FAMILY, size=9, italic=True, color="D4FF00")
    ws["B3"].fill = PatternFill("solid", fgColor=COURT_BLUE)
    ws["B3"].alignment = Alignment(horizontal="left", vertical="center", indent=1)
    ws.row_dimensions[3].height = 22
    ws.row_dimensions[4].height = 10

    # --- SECTION 1: CURRENT QUARTER FINANCIAL OVERVIEW ---
    ws.merge_cells("B5:C5")
    ws["B5"] = "1. TỔNG QUAN QUÝ:"
    ws["B5"].font = Font(name=FONT_FAMILY, size=11, bold=True, color=NAVY)
    ws["B5"].alignment = Alignment(vertical="center")

    ws["D5"] = "2026 Q4"
    ws["D5"].font = Font(name=FONT_FAMILY, size=11, bold=True, color=INPUT_TEXT)
    ws["D5"].fill = PatternFill("solid", fgColor=INPUT_BG)
    ws["D5"].alignment = Alignment(horizontal="center", vertical="center")
    ws["D5"].border = TOTAL_BORDER
    ws.row_dimensions[5].height = 24

    dv_quarter = DataValidation(
        type="list", formula1='"2026 Q2,2026 Q3,2026 Q4,2027 Q1,2027 Q2"', allow_blank=False
    )
    ws.add_data_validation(dv_quarter)
    dv_quarter.add("D5")

    ws.merge_cells("E5:K5")
    ws["E5"] = "← Chọn quý ở ô D5 để xem nhanh KPI và chi tiết khoản chi của quý đó"
    ws["E5"].font = Font(name=FONT_FAMILY, size=9, italic=True, color="64748B")
    ws["E5"].alignment = Alignment(vertical="center")

    # 4 KPI Cards (Rows 7-8)
    ws.row_dimensions[6].height = 8
    ws.row_dimensions[7].height = 20
    ws.row_dimensions[8].height = 30
    ws.row_dimensions[9].height = 10

    kpi_specs = [
        ("B7:C7", "B8:C8", "TỒN QUÝ TRƯỚC", "=INDEX(C12:C15,MATCH($D$5,B12:B15,0))", SOFT_BLUE, NAVY),
        ("D7:E7", "D8:E8", "THU THÀNH VIÊN", "=SUMIFS(Quarterly_Fund!I:I,Quarterly_Fund!A:A,$D$5)", GREEN_BG, GREEN_TEXT),
        ("F7:G7", "F8:G8", "TỔNG CHI TRONG QUÝ", '=SUMIFS(Expenses!C:C,Expenses!A:A,$D$5,Expenses!B:B,"<>Tồn từ quý trước")', "FEF3C7", "92400E"),
        ("H7:I7", "H8:I8", "TỒN CUỐI QUÝ (CÒN)", "=B8+D8-F8", ROSE_BG, ROSE_TEXT),
        ("J7:K7", "J8:K8", "THÀNH VIÊN IN / HỆ SỐ", '=COUNTIFS(Quarterly_Fund!A:A,$D$5,Quarterly_Fund!C:C,"IN")&" TV  •  "&TEXT(SUMIFS(Quarterly_Fund!G:G,Quarterly_Fund!A:A,$D$5),"0.0")&" buổi"', LIME_BG, LIME_DARK),
    ]
    for lbl_rng, val_rng, label, formula, bg, fg in kpi_specs:
        ws.merge_cells(lbl_rng)
        ws.merge_cells(val_rng)
        l_cell = ws[lbl_rng.split(":")[0]]
        v_cell = ws[val_rng.split(":")[0]]
        l_cell.value = label
        l_cell.font = Font(name=FONT_FAMILY, size=8, bold=True, color="475569")
        l_cell.alignment = Alignment(horizontal="center", vertical="center")
        v_cell.value = formula
        v_cell.font = Font(name=FONT_FAMILY, size=13, bold=True, color=fg)
        v_cell.alignment = Alignment(horizontal="center", vertical="center")
        if "TV" not in formula:
            v_cell.number_format = VND_FMT
        for rng in (lbl_rng, val_rng):
            start_c, end_c = rng.split(":")
            for row in ws[start_c:end_c]:
                for c in row:
                    c.fill = PatternFill("solid", fgColor=bg)
                    c.border = CELL_BORDER

    # Left Table: Historical Quarterly Summary (B10:G15)
    ws.merge_cells("B10:G10")
    ws["B10"] = "LỊCH SỬ THU - CHI - TỒN THEO QUÝ (TỰ ĐỘNG KẾT CHUYỂN)"
    ws["B10"].font = Font(name=FONT_FAMILY, size=10, bold=True, color=WHITE)
    ws["B10"].fill = PatternFill("solid", fgColor=NAVY)
    ws["B10"].alignment = Alignment(horizontal="left", vertical="center", indent=1)
    ws.row_dimensions[10].height = 24

    hist_headers = ["Quý", "Tồn đầu quý", "Thu thành viên", "Tổng chi", "Tồn cuối quý", "Số TV (IN)"]
    ws.row_dimensions[11].height = 22
    for idx, text in enumerate(hist_headers, start=2):
        c = ws.cell(row=11, column=idx, value=text)
        c.font = Font(name=FONT_FAMILY, size=9, bold=True, color=NAVY)
        c.fill = PatternFill("solid", fgColor=SOFT_BLUE)
        c.alignment = Alignment(horizontal="center", vertical="center")
        c.border = CELL_BORDER

    # Newest quarter on top (2027 Q1 -> 2026 Q4 -> 2026 Q3 -> 2026 Q2)
    quarters_list = ["2027 Q1", "2026 Q4", "2026 Q3", "2026 Q2"]
    last_q_idx = len(quarters_list) - 1
    for i, q_label in enumerate(quarters_list):
        r = 12 + i
        ws.row_dimensions[r].height = 21
        ws.cell(row=r, column=2, value=q_label).alignment = Alignment(horizontal="center", vertical="center")
        ws.cell(row=r, column=2).font = Font(name=FONT_FAMILY, size=10, bold=True, color=NAVY)

        if i == last_q_idx:
            ws.cell(
                row=r,
                column=3,
                value=f'=SUMIFS(Expenses!C:C,Expenses!A:A,B{r},Expenses!B:B,"Tồn từ quý trước")',
            )
        else:
            ws.cell(row=r, column=3, value=f"=F{r + 1}")

        ws.cell(row=r, column=4, value=f"=SUMIFS(Quarterly_Fund!I:I,Quarterly_Fund!A:A,B{r})")
        ws.cell(
            row=r,
            column=5,
            value=f'=SUMIFS(Expenses!C:C,Expenses!A:A,B{r},Expenses!B:B,"<>Tồn từ quý trước")',
        )
        ws.cell(row=r, column=6, value=f"=C{r}+D{r}-E{r}")
        ws.cell(
            row=r,
            column=7,
            value=f'=COUNTIFS(Quarterly_Fund!A:A,B{r},Quarterly_Fund!C:C,"IN")',
        )

        for col_idx in range(2, 8):
            cell = ws.cell(row=r, column=col_idx)
            cell.border = CELL_BORDER
            if col_idx in (3, 4, 5, 6):
                cell.number_format = VND_FMT
                cell.alignment = Alignment(horizontal="right", vertical="center")
                cell.font = Font(name=FONT_FAMILY, size=10, bold=(col_idx == 6), color="0F172A")
            elif col_idx == 7:
                cell.alignment = Alignment(horizontal="center", vertical="center")
                cell.font = Font(name=FONT_FAMILY, size=10, color="0F172A")
            if r % 2 == 1:
                cell.fill = PatternFill("solid", fgColor=ZEBRA_BG)

    # Right Table: Expense Breakdown for Selected Quarter (I10:K17)
    ws.merge_cells("I10:K10")
    ws["I10"] = 'CHI TIẾT KHOẢN CHI QUÝ ĐANG CHỌN'
    ws["I10"].font = Font(name=FONT_FAMILY, size=10, bold=True, color=WHITE)
    ws["I10"].fill = PatternFill("solid", fgColor=NAVY)
    ws["I10"].alignment = Alignment(horizontal="left", vertical="center", indent=1)

    for col_idx, text in ((9, "Hạng mục chi"), (10, "Số tiền"), (11, "Tỷ trọng")):
        c = ws.cell(row=11, column=col_idx, value=text)
        c.font = Font(name=FONT_FAMILY, size=9, bold=True, color=NAVY)
        c.fill = PatternFill("solid", fgColor=SOFT_BLUE)
        c.alignment = Alignment(horizontal="center", vertical="center")
        c.border = CELL_BORDER

    expense_cats = [
        "Chi Tiền Sân HVCT",
        "Chi Tiền Nước T0",
        "Chi Tiền Nước T1",
        "Chi Tiền Nước T2",
        "Bóng",
        "Chi khác",
    ]
    for i, cat in enumerate(expense_cats):
        r = 12 + i
        ws.row_dimensions[r].height = 21
        c_cat = ws.cell(row=r, column=9, value=cat)
        c_amt = ws.cell(
            row=r,
            column=10,
            value=f"=SUMIFS(Expenses!C:C,Expenses!A:A,$D$5,Expenses!B:B,I{r})",
        )
        c_pct = ws.cell(row=r, column=11, value=f"=IF($J$18>0,J{r}/$J$18,0)")
        c_cat.font = Font(name=FONT_FAMILY, size=10, color="0F172A")
        c_amt.font = Font(name=FONT_FAMILY, size=10, color="0F172A")
        c_pct.font = Font(name=FONT_FAMILY, size=10, color="475569")
        c_amt.number_format = VND_FMT
        c_pct.number_format = "0.0%"
        c_amt.alignment = Alignment(horizontal="right", vertical="center")
        c_pct.alignment = Alignment(horizontal="right", vertical="center")
        for c in (c_cat, c_amt, c_pct):
            c.border = CELL_BORDER
            if r % 2 == 1:
                c.fill = PatternFill("solid", fgColor=ZEBRA_BG)

    # Total expenses row (Row 18)
    ws.row_dimensions[18].height = 23
    ws["I18"] = "TỔNG CHI QUÝ"
    ws["J18"] = "=SUM(J12:J17)"
    ws["K18"] = "=IF(J18>0,1,0)"
    for col_idx in (9, 10, 11):
        c = ws.cell(row=18, column=col_idx)
        c.font = Font(name=FONT_FAMILY, size=10, bold=True, color=NAVY)
        c.fill = PatternFill("solid", fgColor=SOFT_BLUE)
        c.border = TOTAL_BORDER
    ws["J18"].number_format = VND_FMT
    ws["J18"].alignment = Alignment(horizontal="right", vertical="center")
    ws["K18"].number_format = "0.0%"
    ws["K18"].alignment = Alignment(horizontal="right", vertical="center")

    # Add BarChart comparing Collected vs Expenses across quarters (placed cleanly at B16:G22? Better: place below or beside. Let's place chart cleanly at M2:S18 so it never overlaps tables!)
    chart = BarChart()
    chart.type = "col"
    chart.style = 10
    chart.title = "Thu vs Chi theo Quý (VNĐ)"
    chart.y_axis.title = "VNĐ"
    data_ref = Reference(ws, min_col=4, max_col=5, min_row=11, max_row=15)
    cats_ref = Reference(ws, min_col=2, min_row=12, max_row=15)
    chart.add_data(data_ref, titles_from_data=True)
    chart.set_categories(cats_ref)
    chart.width = 14
    chart.height = 9
    ws.add_chart(chart, "M5")

    ws.row_dimensions[19].height = 14

    # --- SECTION 2: NEXT-QUARTER FUND SPLITTING PLANNER ---
    ws.merge_cells("B20:K20")
    ws["B20"] = "2. CÔNG CỤ CHUẨN BỊ CHIA QUỸ QUÝ SẮP TỚI (NHẬP TIỀN SÂN CHỦ SÂN BÁO → TỰ CHIA)"
    ws["B20"].font = Font(name=FONT_FAMILY, size=11, bold=True, color=WHITE)
    ws["B20"].fill = PatternFill("solid", fgColor=COURT_BLUE)
    ws["B20"].alignment = Alignment(horizontal="left", vertical="center", indent=1)
    ws.row_dimensions[20].height = 26

    # Left Input Block (B21:E25) & Right Calculated Block (G21:K25)
    # Missing water in current quarter (if T1 or T2 = 0, estimate using latest non-zero of T0/T1/T2)
    latest_water_formula = "IF(J15>0,J15,IF(J14>0,J14,J13))"
    missing_water_q_formula = f"IF(J14=0,J13,0)+IF(J15=0,{latest_water_formula},0)"

    planner_inputs = [
        (21, "Quý sắp tới", "2027 Q1", "@", "Theo hóa đơn lịch dự kiến Q1/2027"),
        (22, "Tiền sân chủ sân báo", 28100000, VND_FMT, "30.5tr - 2.4tr giảm trừ nghỉ Tết (28, M2, M4)"),
        (23, "Dự kiến tiền nước (3 tháng)", f"=3*({latest_water_formula})", VND_FMT, "3 × tháng gần nhất (1.741k × 3 = 5.223k)"),
        (24, "Dự kiến bóng & chi khác", "=J16", VND_FMT, "Bằng chi bóng quý hiện tại (3.450k)"),
        (25, "Bù âm Q4 + nước chưa chi Q4", f"=-(F13-({missing_water_q_formula}))", VND_FMT, "Tồn Q4 (-2.650k) + dự chi nước T2 (-1.741k)"),
    ]
    for r, label, val, num_fmt, hint in planner_inputs:
        ws.row_dimensions[r].height = 22
        ws.merge_cells(f"B{r}:C{r}")
        lbl = ws[f"B{r}"]
        lbl.value = label
        lbl.font = Font(name=FONT_FAMILY, size=10, bold=True, color=NAVY)
        lbl.fill = PatternFill("solid", fgColor=SOFT_BLUE)
        lbl.alignment = Alignment(vertical="center", indent=1)
        ws[f"B{r}"].border = CELL_BORDER
        ws[f"C{r}"].border = CELL_BORDER

        inp = ws[f"D{r}"]
        inp.value = val
        inp.font = Font(name=FONT_FAMILY, size=10, bold=True, color=INPUT_TEXT)
        inp.fill = PatternFill("solid", fgColor=INPUT_BG)
        inp.alignment = Alignment(horizontal="right" if num_fmt != "@" else "center", vertical="center")
        inp.number_format = num_fmt
        inp.border = CELL_BORDER

        ws.merge_cells(f"E{r}:F{r}")
        h_cell = ws[f"E{r}"]
        h_cell.value = hint
        h_cell.font = Font(name=FONT_FAMILY, size=8, italic=True, color="64748B")
        h_cell.alignment = Alignment(vertical="center")

    # Reserve 25 dynamic rows (rows 29..53) so FILTER(Members!B2:B100, Members!C2:C100=TRUE)
    # automatically updates when active status changes or new members are added in Members tab.
    dynamic_slots = 25
    last_member_row = 28 + dynamic_slots
    planner_outputs = [
        (21, "TỔNG QUỸ CẦN THU", "=SUM(D22:D25)", VND_FMT, LIME_BG, LIME_DARK),
        (22, "TỔNG HỆ SỐ BUỔI (IN)", f"=SUM(H29:H{last_member_row})", WEIGHT_FMT, SOFT_BLUE, NAVY),
        (23, "ĐƠN GIÁ / 1 ĐƠN VỊ BUỔI", "=IF(J22>0,J21/J22,0)", VND_FMT, GREEN_BG, GREEN_TEXT),
        (24, "TỔNG CHỐT THU THỰC TẾ", f"=SUM(J29:J{last_member_row})", VND_FMT, SOFT_BLUE, NAVY),
        (25, "DƯ / THIẾU SO VỚI DỰ TOÁN", "=J24-J21", VND_FMT, "FEF3C7", "92400E"),
    ]
    for r, label, formula, num_fmt, bg, fg in planner_outputs:
        ws.merge_cells(f"G{r}:I{r}")
        lbl = ws[f"G{r}"]
        lbl.value = label
        lbl.font = Font(name=FONT_FAMILY, size=9, bold=True, color=NAVY)
        lbl.fill = PatternFill("solid", fgColor=SOFT_BLUE)
        lbl.alignment = Alignment(vertical="center", indent=1)
        for col_c in ("G", "H", "I"):
            ws[f"{col_c}{r}"].border = CELL_BORDER

        ws.merge_cells(f"J{r}:K{r}")
        val_c = ws[f"J{r}"]
        val_c.value = formula
        val_c.font = Font(name=FONT_FAMILY, size=11, bold=True, color=fg)
        val_c.fill = PatternFill("solid", fgColor=bg)
        val_c.alignment = Alignment(horizontal="right", vertical="center")
        val_c.number_format = num_fmt
        ws[f"J{r}"].border = CELL_BORDER
        ws[f"K{r}"].border = CELL_BORDER

    ws.row_dimensions[26].height = 10

    # --- NEXT-QUARTER PER-MEMBER SPLIT TABLE (Rows 27-48) ---
    ws.merge_cells("B27:K27")
    ws["B27"] = "BẢNG CHIA QUỸ DỰ KIẾN (TỰ ĐỘNG LỌC THÀNH VIÊN ACTIVE TỪ TAB MEMBERS) — Đổi active ở tab Members sẽ tự cập nhật"
    ws["B27"].font = Font(name=FONT_FAMILY, size=9, bold=True, color=NAVY)
    ws["B27"].fill = PatternFill("solid", fgColor=LIME_BG)
    ws["B27"].alignment = Alignment(vertical="center", indent=1)
    ws.row_dimensions[27].height = 22

    split_headers = [
        (2, "STT"),
        (3, "Thành viên"),
        (4, "IN / OUT"),
        (5, "T3 (×1)"),
        (6, "T5 (×1)"),
        (7, "CN (×1.5)"),
        (8, "Hệ số"),
        (9, "Gợi ý đóng (làm tròn 100k)"),
        (10, "Mức chốt đóng (sửa tay)"),
        (11, "Ghi chú / Nợ cũ"),
    ]
    ws.row_dimensions[28].height = 26
    for col_idx, title in split_headers:
        c = ws.cell(row=28, column=col_idx, value=title)
        c.font = Font(name=FONT_FAMILY, size=9, bold=True, color=WHITE)
        c.fill = PatternFill("solid", fgColor=NAVY)
        c.alignment = Alignment(horizontal="center", vertical="center", wrap_text=True)
        c.border = CELL_BORDER

    dv_inout = DataValidation(type="list", formula1='"IN,OUT"', allow_blank=False)
    ws.add_data_validation(dv_inout)

    # C29:C53 pull active members dynamically via universal INDEX/MATCH on Members!H (active_rank)
    # Works natively in Excel (all versions), Google Sheets, and LibreOffice with zero array-formula quirks.
    for idx in range(1, dynamic_slots + 1):
        r = 28 + idx
        ws.row_dimensions[r].height = 20

        c_stt = ws.cell(row=r, column=2, value=f'=IF(C{r}="","",ROW()-28)')
        c_stt.alignment = Alignment(horizontal="center", vertical="center")
        c_stt.font = Font(name=FONT_FAMILY, size=10, color="0F172A")

        c_name = ws.cell(
            row=r,
            column=3,
            value=f'=IFERROR(INDEX(Members!$B$2:$B$100,MATCH(ROW()-28,Members!$H$2:$H$100,0)),"")',
        )
        c_name.alignment = Alignment(vertical="center")
        c_name.font = Font(name=FONT_FAMILY, size=10, bold=True, color=NAVY)

        c_status = ws.cell(row=r, column=4, value=f'=IF(C{r}="","","IN")')
        c_t3 = ws.cell(
            row=r,
            column=5,
            value=f'=IF(C{r}="","",INDEX(Members!$D$2:$D$100,MATCH(C{r},Members!$B$2:$B$100,0)))',
        )
        c_t5 = ws.cell(
            row=r,
            column=6,
            value=f'=IF(C{r}="","",INDEX(Members!$E$2:$E$100,MATCH(C{r},Members!$B$2:$B$100,0)))',
        )
        c_cn = ws.cell(
            row=r,
            column=7,
            value=f'=IF(C{r}="","",INDEX(Members!$F$2:$F$100,MATCH(C{r},Members!$B$2:$B$100,0)))',
        )
        dv_inout.add(c_status)

        for inp_c in (c_status, c_t3, c_t5, c_cn):
            inp_c.fill = PatternFill("solid", fgColor=INPUT_BG)
            inp_c.font = Font(name=FONT_FAMILY, size=10, bold=True, color=INPUT_TEXT)
            inp_c.alignment = Alignment(horizontal="center", vertical="center")

        c_weight = ws.cell(row=r, column=8, value=f'=IF(C{r}="","",IF(D{r}="IN",E{r}+F{r}+G{r}*1.5,0))')
        c_weight.number_format = WEIGHT_FMT
        c_weight.alignment = Alignment(horizontal="center", vertical="center")
        c_weight.font = Font(name=FONT_FAMILY, size=10, bold=True, color=NAVY)

        c_sug = ws.cell(row=r, column=9, value=f'=IF(C{r}="","",IF(H{r}>0,ROUND(H{r}*$J$23,-5),0))')
        c_sug.number_format = VND_FMT
        c_sug.alignment = Alignment(horizontal="right", vertical="center")
        c_sug.font = Font(name=FONT_FAMILY, size=10, color="334155")

        c_final = ws.cell(row=r, column=10, value=f'=IF(C{r}="","",I{r})')
        c_final.number_format = VND_FMT
        c_final.alignment = Alignment(horizontal="right", vertical="center")
        c_final.font = Font(name=FONT_FAMILY, size=10, bold=True, color=GREEN_TEXT)
        c_final.fill = PatternFill("solid", fgColor=GREEN_BG)

        c_note = ws.cell(
            row=r,
            column=11,
            value=f'=IF(C{r}="","",INDEX(Members!$G$2:$G$100,MATCH(C{r},Members!$B$2:$B$100,0))&"")',
        )
        c_note.font = Font(name=FONT_FAMILY, size=9, color="475569")
        c_note.alignment = Alignment(vertical="center")

        for col_idx in range(2, 12):
            cell = ws.cell(row=r, column=col_idx)
            cell.border = CELL_BORDER
            if col_idx in (2, 3, 8, 9, 11) and r % 2 == 1:
                cell.fill = PatternFill("solid", fgColor=ZEBRA_BG)

    # Total Row
    tot_r = 29 + dynamic_slots
    ws.row_dimensions[tot_r].height = 24
    ws.merge_cells(f"B{tot_r}:C{tot_r}")
    ws[f"B{tot_r}"] = "TỔNG CỘNG QUÝ SẮP TỚI"
    ws[f"D{tot_r}"] = f'=COUNTIF(D29:D{tot_r - 1},"IN")&" IN"'
    ws[f"E{tot_r}"] = f"=SUM(E29:E{tot_r - 1})"
    ws[f"F{tot_r}"] = f"=SUM(F29:F{tot_r - 1})"
    ws[f"G{tot_r}"] = f"=SUM(G29:G{tot_r - 1})"
    ws[f"H{tot_r}"] = f"=SUM(H29:H{tot_r - 1})"
    ws[f"I{tot_r}"] = f"=SUM(I29:I{tot_r - 1})"
    ws[f"J{tot_r}"] = f"=SUM(J29:J{tot_r - 1})"
    ws[f"K{tot_r}"] = "Copy sang Quarterly_Fund khi chốt"

    for col_idx in range(2, 12):
        c = ws.cell(row=tot_r, column=col_idx)
        c.font = Font(name=FONT_FAMILY, size=10, bold=True, color=NAVY)
        c.fill = PatternFill("solid", fgColor=SOFT_BLUE)
        c.border = TOTAL_BORDER
        if col_idx in (4, 5, 6, 7, 8):
            c.alignment = Alignment(horizontal="center", vertical="center")
        elif col_idx in (9, 10):
            c.number_format = VND_FMT
            c.alignment = Alignment(horizontal="right", vertical="center")
        elif col_idx == 11:
            c.font = Font(name=FONT_FAMILY, size=8, italic=True, color="475569")
            c.alignment = Alignment(vertical="center")
    ws[f"H{tot_r}"].number_format = WEIGHT_FMT


def build_workbook():
    wb = openpyxl.Workbook()

    # Tab 1: Dashboard
    ws_dash = wb.active
    ws_dash.title = "Dashboard"
    build_dashboard(ws_dash)

    # Tab 2: Members (col H = helper active_rank for universal dynamic Dashboard filtering)
    ws_members = wb.create_sheet("Members")
    ws_members.append([
        "member_id", "name", "active", "default_t3", "default_t5", "default_cn", "note", "active_rank"
    ])
    for idx, row in enumerate(MEMBERS_DATA, start=2):
        ws_members.append(list(row) + [f'=IF(C{idx}=TRUE,COUNTIF($C$2:C{idx},TRUE),"")'])
    # Pre-fill helper formula down to row 100 so newly added members auto-appear on Dashboard
    for r_extra in range(len(MEMBERS_DATA) + 2, 101):
        ws_members.cell(
            row=r_extra,
            column=8,
            value=f'=IF(C{r_extra}=TRUE,COUNTIF($C$2:C{r_extra},TRUE),"")',
        )
    style_data_sheet(ws_members, [12, 18, 10, 12, 12, 12, 24, 12], "2563EB")
    ws_members.column_dimensions["H"].hidden = True

    # Tab 3: Quarterly_Fund
    ws_fund = wb.create_sheet("Quarterly_Fund")
    ws_fund.append([
        "quarter", "member_name", "status", "t3", "t5", "cn",
        "weight", "expected_vnd", "paid_vnd", "debt_vnd", "note",
    ])
    row_num = 2
    for q_name, paid_map in [("2026 Q4", Q4_PAID), ("2026 Q3", Q3_PAID), ("2026 Q2", Q2_PAID)]:
        for _, name, _, _, _, _, _ in MEMBERS_DATA:
            paid = paid_map.get(name, 0)
            if q_name == "2026 Q4":
                t3, t5, cn = Q4_SCHEDULE.get(name, (0, 0, 0))
                expected = Q4_EXPECTED.get(name, 0)
                status = (
                    "IN"
                    if (paid > 0 or t3 + t5 + cn > 0 or expected > 0) and name not in ("Đức", "Hoành")
                    else "OUT"
                )
                note = "* Nợ 2800K" if name == "Đức" else ""
            else:
                t3, t5, cn = (0, 0, 0)
                expected = paid
                status = "IN" if paid > 0 else "OUT"
                note = ""
            ws_fund.append([
                q_name, name, status, t3, t5, cn,
                f"=D{row_num}+E{row_num}+F{row_num}*1.5",
                expected, paid, f"=MAX(0,H{row_num}-I{row_num})", note,
            ])
            for col_letter in ("H", "I", "J"):
                ws_fund[f"{col_letter}{row_num}"].number_format = PLAIN_VND_FMT
            row_num += 1
        if q_name == "2026 Q2":
            ws_fund.append([
                "2026 Q2", "Thu khác / Điều chỉnh Q2", "OUT", 0, 0, 0,
                f"=D{row_num}+E{row_num}+F{row_num}*1.5",
                3500000, 3500000, f"=MAX(0,H{row_num}-I{row_num})",
                "Khớp tổng C21 file Excel gốc (30.007.000 đ)",
            ])
            for col_letter in ("H", "I", "J"):
                ws_fund[f"{col_letter}{row_num}"].number_format = PLAIN_VND_FMT
            row_num += 1
    style_data_sheet(ws_fund, [12, 24, 10, 7, 7, 7, 9, 15, 15, 14, 34], "0284C7")
    dv_fund_status = DataValidation(type="list", formula1='"IN,OUT"', allow_blank=False)
    ws_fund.add_data_validation(dv_fund_status)
    dv_fund_status.add(f"C2:C{ws_fund.max_row}")

    # Tab 4: Expenses
    ws_exp = wb.create_sheet("Expenses")
    ws_exp.append(["quarter", "category", "amount_vnd", "note"])
    for i, row in enumerate(EXPENSES_DATA, start=2):
        ws_exp.append(list(row))
        ws_exp[f"C{i}"].number_format = PLAIN_VND_FMT
    style_data_sheet(ws_exp, [12, 24, 16, 32], "D97706")

    # Tab 5: Attendance (plain-text format on date column so Sheets never auto-parses Date)
    ws_att = wb.create_sheet("Attendance")
    ws_att.append(["session_date", "session_slot", "member_name", "status", "updated_at"])
    style_data_sheet(ws_att, [15, 14, 20, 10, 26], "7C3AED")
    for r_i in range(2, 500):
        ws_att[f"A{r_i}"].number_format = "@"

    wb.save(OUT_TEMPLATE)
    print(f"Generated 5-sheet workbook with Dashboard: {OUT_TEMPLATE}")


if __name__ == "__main__":
    build_workbook()
