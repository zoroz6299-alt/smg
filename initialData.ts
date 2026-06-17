import { ProductionSheetData, CashMaterialsSheetData } from "./types";

export const initialProductionData: ProductionSheetData = {
  items: [
    { id: "item-1", itemName: "Final Product (FGI) - A1", qty: 5.00 },
    { id: "item-2", itemName: "Final Product (FGI) - J1", qty: 5.00 },
    { id: "item-3", itemName: "Other", qty: 10.00 }
  ],
  fixedExpenses: [
    { id: "fe-1", name: "Ironing", qty: 20.00, rate: 10.00, totalAmount: 200.00 },
    { id: "fe-2", name: ".75 Commission to Master", qty: 20.00, rate: 0.75, totalAmount: 15.00 }
  ],
  salaries: [
    { id: "sal-1", labourName: "", qty: 10.00, rate: 5.00, totalAmount: 50.00 },
    { id: "sal-2", labourName: "", qty: 20.00, rate: 10.00, totalAmount: 200.00 },
    { id: "sal-3", labourName: "", qty: 0.00, rate: 0.00, totalAmount: 0.00 },
    { id: "sal-4", labourName: "", qty: 0.00, rate: 0.00, totalAmount: 0.00 },
    { id: "sal-5", labourName: "", qty: 0.00, rate: 0.00, totalAmount: 0.00 }
  ]
};

export const initialCashMaterialsData: CashMaterialsSheetData = {
  materials: [
    { id: "mat-1", itemName: "", unit: "Box", qty: 50.00, rate: 10.00, total: 500.00 },
    { id: "mat-2", itemName: "", unit: "M", qty: 205.00, rate: 5.00, total: 1025.00 },
    { id: "mat-3", itemName: "", unit: "Roll", qty: 30.00, rate: 12.00, total: 360.00 },
    { id: "mat-4", itemName: "", unit: "", qty: 0.00, rate: 0.00, total: 0.00 },
    { id: "mat-5", itemName: "", unit: "", qty: 0.00, rate: 0.00, total: 0.00 },
    { id: "mat-6", itemName: "", unit: "", qty: 0.00, rate: 0.00, total: 0.00 }
  ]
};
