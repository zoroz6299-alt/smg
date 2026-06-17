export interface ItemRow {
  id: string;
  itemName: string;
  qty: number;
}

export interface FixedExpRow {
  id: string;
  name: string;
  qty: number;
  rate: number;
  totalAmount: number;
}

export interface SalaryRow {
  id: string;
  labourName: string;
  qty: number;
  rate: number;
  totalAmount: number;
}

export interface CashMaterialRow {
  id: string;
  itemName: string;
  unit: string;
  qty: number;
  rate: number;
  total: number;
}

export interface ProductionSheetData {
  items: ItemRow[];
  fixedExpenses: FixedExpRow[];
  salaries: SalaryRow[];
}

export interface CashMaterialsSheetData {
  materials: CashMaterialRow[];
}

export interface SavedSheet {
  id: string;
  clientName: string;
  date: string;
  productionData: ProductionSheetData;
  cashMaterialsData: CashMaterialsSheetData;
  notes?: string;
  createdAt: number;
}
