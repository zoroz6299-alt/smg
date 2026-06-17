import { ProductionSheetData, CashMaterialsSheetData, SavedSheet } from "./types";

// Helper to format date like "10-Jun-2026"
export function formatDocumentDate(dateStr: string): string {
  if (!dateStr) return "";
  const date = new Date(dateStr);
  if (isNaN(date.getTime())) return dateStr;
  
  const day = String(date.getDate()).padStart(2, "0");
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const month = months[date.getMonth()];
  const year = date.getFullYear();
  
  return `${day}-${month}-${year}`;
}

// Convert standard HTML date input (YYYY-MM-DD) from/to printable and vice versa
export function getTodayDateString(): string {
  const today = new Date();
  const yyyy = today.getFullYear();
  const mm = String(today.getMonth() + 1).padStart(2, "0");
  const dd = String(today.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

// Calculates sums for Production Sheet
export function calculateProductionTotals(data: ProductionSheetData) {
  const itemsTotalQty = data.items.reduce((sum, item) => sum + (item.qty || 0), 0);
  
  const fixedExpensesTotals = data.fixedExpenses.reduce(
    (acc, fe) => {
      // Each fixed expense row qty is automatically equal to itemsTotalQty
      const calculatedQty = itemsTotalQty;
      acc.qty += calculatedQty;
      acc.rate += fe.rate || 0;
      acc.totalAmount += calculatedQty * (fe.rate || 0);
      return acc;
    },
    { qty: 0, rate: 0, totalAmount: 0 }
  );
  
  const salariesTotals = data.salaries.reduce(
    (acc, sal) => {
      acc.qty += sal.qty || 0;
      acc.rate += sal.rate || 0;
      acc.totalAmount += (sal.qty || 0) * (sal.rate || 0);
      return acc;
    },
    { qty: 0, rate: 0, totalAmount: 0 }
  );

  return {
    itemsTotalQty,
    fixedExpensesTotals,
    salariesTotals
  };
}

// Calculates sums for Cash Materials Sheet
export function calculateCashMaterialsTotals(data: CashMaterialsSheetData) {
  return data.materials.reduce(
    (acc, mat) => {
      acc.qty += mat.qty || 0;
      acc.rate += mat.rate || 0;
      acc.total += (mat.qty || 0) * (mat.rate || 0);
      return acc;
    },
    { qty: 0, rate: 0, total: 0 }
  );
}

// Export sheet raw data to CSV/Excel friendly format
export function downloadCSV(filename: string, content: string) {
  const blob = new Blob([content], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.setAttribute("href", url);
  link.setAttribute("download", filename);
  link.style.visibility = "hidden";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export function exportToCSV(
  sheetName: string,
  date: string,
  productionData?: ProductionSheetData,
  cashMaterialsData?: CashMaterialsSheetData
) {
  const dateFormatted = formatDocumentDate(date);
  let csvContent = `S M GARMENTS - ${sheetName}\nDate, ${dateFormatted}\n\n`;

  if (productionData) {
    csvContent += `--- ITEMS ---\nItem Name,Qty\n`;
    productionData.items.forEach(row => {
      csvContent += `"${row.itemName || "Other"}",${(row.qty || 0).toFixed(2)}\n`;
    });
    const itemsQtySum = productionData.items.reduce((sum, item) => sum + (item.qty || 0), 0);
    csvContent += `Total,${itemsQtySum.toFixed(2)}\n\n`;

    csvContent += `--- FIXED EXPENSES ---\nFixed Exp,Qty,Rate,Total Amount\n`;
    productionData.fixedExpenses.forEach(row => {
      const calculatedQty = itemsQtySum;
      const amt = calculatedQty * (row.rate || 0);
      csvContent += `"${row.name || ""}",${calculatedQty.toFixed(2)},${(row.rate || 0).toFixed(2)},${amt.toFixed(2)}\n`;
    });
    const totalsFE = calculateProductionTotals(productionData).fixedExpensesTotals;
    csvContent += `Total,${totalsFE.qty.toFixed(2)},${totalsFE.rate.toFixed(2)},${totalsFE.totalAmount.toFixed(2)}\n\n`;

    csvContent += `--- SALARIES ---\nLabour Name,Total Qty,Rate,Total Amount\n`;
    productionData.salaries.forEach(row => {
      const amt = (row.qty || 0) * (row.rate || 0);
      csvContent += `"${row.labourName || ""}",${(row.qty || 0).toFixed(2)},${(row.rate || 0).toFixed(2)},${amt.toFixed(2)}\n`;
    });
    const totalsSal = calculateProductionTotals(productionData).salariesTotals;
    csvContent += `Total,${totalsSal.qty.toFixed(2)},${totalsSal.rate.toFixed(2)},${totalsSal.totalAmount.toFixed(2)}\n`;
  }

  if (cashMaterialsData) {
    csvContent += `--- CASH MATERIALS ---\nItem Name,Unit,Qty,Rate,Total\n`;
    cashMaterialsData.materials.forEach(row => {
      const total = (row.qty || 0) * (row.rate || 0);
      csvContent += `"${row.itemName || ""}","${row.unit || ""}",${(row.qty || 0).toFixed(2)},${(row.rate || 0).toFixed(2)},${total.toFixed(2)}\n`;
    });
    const totalsMat = calculateCashMaterialsTotals(cashMaterialsData);
    csvContent += `Total,,${totalsMat.qty.toFixed(2)},${totalsMat.rate.toFixed(2)},${totalsMat.total.toFixed(2)}\n`;
  }

  downloadCSV(`SM_Garments_${sheetName.replace(/\s+/g, "_")}_${date}.csv`, csvContent);
}
