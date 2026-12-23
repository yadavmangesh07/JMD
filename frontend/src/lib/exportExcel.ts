import * as XLSX from "xlsx";
import { formatDate } from "./format";
import type { Purchase } from "@/types";

export function exportPurchasesExcel(purchases: Purchase[]) {
  const rows = purchases.map((p) => ({
    Date: formatDate(p.invoiceDate, "dd-MM-yyyy"),
    "Invoice No": p.invoiceNo || "—",
    "Vendor / Store": p.storeName,
    Status: p.status || "UNPAID",
    "Total (INR)": p.totalAmount || 0,
    "Paid (INR)": p.amountPaid || 0,
    "Balance (INR)": Math.max(0, (p.totalAmount || 0) - (p.amountPaid || 0)),
    "Payment Mode": p.paymentMode || "—",
    "Created By": p.createdBy || "—",
    Remarks: p.remarks || "",
  }));

  const ws = XLSX.utils.json_to_sheet(rows);
  ws["!cols"] = [14, 16, 26, 12, 14, 14, 14, 16, 14, 28].map((wch) => ({ wch }));
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Purchases");
  XLSX.writeFile(wb, `JMD_Purchases_${formatDate(new Date().toISOString(), "dd_MMM_yyyy")}.xlsx`);
}
