#!/usr/bin/env python3
"""Render studio/matrix_data.json into studio/MASTER_MATRIX.xlsx (one sheet per key)."""
import json, os
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill
here = os.path.dirname(os.path.abspath(__file__)); root = os.path.dirname(here)
data = json.load(open(os.path.join(root, "matrix_data.json")))
wb = Workbook(); wb.remove(wb.active)
fill = {"PASS": "C6EFCE", "EXISTING": "DDEBF7", "SKIP": "EDEDED", "BLOCKED": "FFC7CE", "CHỜ": "FFEB9C"}
for name, rows in data.items():
    ws = wb.create_sheet(name)
    for r in rows: ws.append(r)
    for c in ws[1]: c.font = Font(bold=True)
    ws.freeze_panes = "A2"
    for row in ws.iter_rows(min_row=2):
        for c in row:
            v = str(c.value or "")
            k = next((k for k in fill if k in v), None)
            if k and c.column > 1: c.fill = PatternFill("solid", fgColor=fill[k])
    for col in ws.columns:
        ws.column_dimensions[col[0].column_letter].width = min(60, max(10, max(len(str(c.value or "")) for c in col) + 2))
out = os.path.join(root, "MASTER_MATRIX.xlsx"); wb.save(out); print(out)
