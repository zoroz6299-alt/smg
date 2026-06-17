import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  FileText, 
  Printer, 
  Download, 
  RotateCcw, 
  Trash2, 
  Plus, 
  Calendar, 
  Save, 
  Check, 
  AlertCircle, 
  Eye, 
  HelpCircle,
  BookOpen,
  Settings,
  Languages,
  X,
  FileSpreadsheet,
  ChevronRight,
  Calculator,
  AlertTriangle
} from "lucide-react";

import { 
  ItemRow, 
  FixedExpRow, 
  SalaryRow, 
  CashMaterialRow, 
  ProductionSheetData, 
  CashMaterialsSheetData,
  SavedSheet
} from "./types";

import { 
  initialProductionData, 
  initialCashMaterialsData 
} from "./initialData";

import { 
  formatDocumentDate, 
  getTodayDateString, 
  calculateProductionTotals, 
  calculateCashMaterialsTotals,
  exportToCSV 
} from "./utils";

import SMGarmentsLogo from "./SMGarmentsLogo";

export default function App() {
  // State for active Sheet Tab: "production" vs "cash_materials" vs "presets_manager"
  const [activeTab, setActiveTab] = useState<"production" | "cash_materials" | "presets_manager">("production");
  
  // State for Global Date (initially matching today's local date dynamically)
  const [docDate, setDocDate] = useState<string>(getTodayDateString());
  
  // Sheet 1 (Production & Salaries) State
  const [productionData, setProductionData] = useState<ProductionSheetData>(initialProductionData);
  
  // Sheet 2 (Cash Materials) State
  const [cashMaterialsData, setCashMaterialsData] = useState<CashMaterialsSheetData>(initialCashMaterialsData);

  // Saved states history
  const [savedSheets, setSavedSheets] = useState<SavedSheet[]>([]);
  const [sheetName, setSheetName] = useState<string>("");
  const [showNotification, setShowNotification] = useState<{ message: string; type: "success" | "info" | "error" } | null>(null);
  
  // UI States
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(() => {
    if (typeof window !== "undefined") {
      return window.innerWidth >= 768;
    }
    return true;
  });

  // Custom confirmation modal bypass
  const [confirmModal, setConfirmModal] = useState<{
    title: string;
    message: string;
    confirmText: string;
    cancelText: string;
    onConfirm: () => void;
  } | null>(null);

  // Print iframe fallback notice modal
  const [showPrintIframeModal, setShowPrintIframeModal] = useState<boolean>(false);

  // Preset dictionary lists
  const [presetItemNames, setPresetItemNames] = useState<string[]>(() => {
    try {
      const stored = localStorage.getItem("sm_garments_preset_item_names");
      if (stored) return JSON.parse(stored);
    } catch (e) {
      console.error(e);
    }
    return [
      "Final Product (FGI) - A1", 
      "Final Product (FGI) - J1", 
      "Other", 
      "Thread", 
      "Carton", 
      "Polyester", 
      "Label", 
      "Buttons", 
      "Zipper"
    ];
  });

  const [presetFixedExpenses, setPresetFixedExpenses] = useState<string[]>(() => {
    try {
      const stored = localStorage.getItem("sm_garments_preset_fixed_expenses");
      if (stored) return JSON.parse(stored);
    } catch (e) {
      console.error(e);
    }
    return ["Ironing", ".75 Commission to Master", "Packaging", "Commission", "Transport"];
  });

  const [presetLabourNames, setPresetLabourNames] = useState<string[]>(() => {
    try {
      const stored = localStorage.getItem("sm_garments_preset_labour_names");
      if (stored) return JSON.parse(stored);
    } catch (e) {
      console.error(e);
    }
    return ["أحمد", "محمد", "علي", "محمود", "سيد"];
  });

  // Sync dictionary states to local storage
  useEffect(() => {
    localStorage.setItem("sm_garments_preset_item_names", JSON.stringify(presetItemNames));
  }, [presetItemNames]);

  useEffect(() => {
    localStorage.setItem("sm_garments_preset_fixed_expenses", JSON.stringify(presetFixedExpenses));
  }, [presetFixedExpenses]);

  useEffect(() => {
    localStorage.setItem("sm_garments_preset_labour_names", JSON.stringify(presetLabourNames));
  }, [presetLabourNames]);

  // Safe preset auto-add functions
  const maybeAddPresetItemName = (name: string) => {
    const trimmed = name.trim();
    if (trimmed && !presetItemNames.some(item => item.toLowerCase() === trimmed.toLowerCase())) {
      const confirmed = window.confirm(`⚠️ تنبيه: الصنف "${trimmed}" جديد وغير موجود في القاموس مسبقاً.\nهل أنت متأكد من رغبتك في إضافة هذا الصنف الجديد؟`);
      if (confirmed) {
        setPresetItemNames(prev => [...prev, trimmed]);
        triggerNotification(`تمت إضافة "${trimmed}" تلقائياً إلى قاموس الأصناف!`, "success");
      }
    }
  };

  const maybeAddPresetFixedExpense = (name: string) => {
    const trimmed = name.trim();
    if (trimmed && !presetFixedExpenses.some(item => item.toLowerCase() === trimmed.toLowerCase())) {
      const confirmed = window.confirm(`⚠️ تنبيه: بند المصروف "${trimmed}" جديد وغير موجود في القاموس مسبقاً.\nهل أنت متأكد من رغبتك في إضافة هذا البند الجديد؟`);
      if (confirmed) {
        setPresetFixedExpenses(prev => [...prev, trimmed]);
        triggerNotification(`تمت إضافة "${trimmed}" تلقائياً إلى قاموس المصاريف!`, "success");
      }
    }
  };

  const maybeAddPresetLabourName = (name: string) => {
    const trimmed = name.trim();
    if (trimmed && !presetLabourNames.some(item => item.toLowerCase() === trimmed.toLowerCase())) {
      const confirmed = window.confirm(`⚠️ تنبيه: العامل "${trimmed}" جديد وغير موجود في القاموس مسبقاً.\nهل أنت متأكد من رغبتك في إضافة هذا الاسم الجديد للعمال؟`);
      if (confirmed) {
        setPresetLabourNames(prev => [...prev, trimmed]);
        triggerNotification(`تمت إضافة "${trimmed}" تلقائياً إلى قاموس أسماء العمال!`, "success");
      }
    }
  };

  // Load saved sheets from localStorage on mount and filter out sheets older than 30 days
  useEffect(() => {
    try {
      const stored = localStorage.getItem("sm_garments_saved_sheets");
      if (stored) {
        const parsed: SavedSheet[] = JSON.parse(stored);
        
        // 30 days in milliseconds
        const thirtyDaysMs = 30 * 24 * 60 * 60 * 1000;
        const now = Date.now();
        
        const activeSheets = parsed.filter(sheet => {
          try {
            // Check report date or creation date
            const reportTime = new Date(sheet.date).getTime();
            const createdTime = sheet.createdAt || now;
            
            const isReportRecent = (now - reportTime) <= thirtyDaysMs;
            const isCreatedRecent = (now - createdTime) <= thirtyDaysMs;
            
            // Keep report if it is within 30 days
            return isReportRecent || isCreatedRecent;
          } catch {
            return true; // Safe fallback
          }
        });

        setSavedSheets(activeSheets);
        
        // Update local storage if any old sheets were removed
        if (activeSheets.length !== parsed.length) {
          localStorage.setItem("sm_garments_saved_sheets", JSON.stringify(activeSheets));
        }
      }
      
      // Load and update with today's dynamically calculated local date dynamically
      setDocDate(getTodayDateString());
    } catch (e) {
      console.error("Failed to load data from localStorage", e);
    }
  }, []);

  // Sync state to local storage when changes happen helper
  const triggerNotification = (message: string, type: "success" | "info" | "error" = "success") => {
    setShowNotification({ message, type });
    setTimeout(() => {
      setShowNotification(null);
    }, 4000);
  };

  // --- ACTIONS ---

  // Reset current active page to starting template
  const handleResetToPresets = () => {
    setConfirmModal({
      title: "إعادة تعيين للوضع الافتراضي",
      message: "هل أنت متأكد من إعادة تعيين الجداول إلى القوالب الأساسية؟ ستفقد أي تغييرات غير محفوظة حالياً.",
      confirmText: "إعادة تعيين",
      cancelText: "إلغاء",
      onConfirm: () => {
        setProductionData(JSON.parse(JSON.stringify(initialProductionData)));
        setCashMaterialsData(JSON.parse(JSON.stringify(initialCashMaterialsData)));
        setDocDate(getTodayDateString());
        triggerNotification("تمت إعادة تعيين الجداول للوضع الافتراضي بنجاح!", "info");
        setConfirmModal(null);
      }
    });
  };

  // Set all spreadsheet inputs to empty/zero
  const handleClearAll = () => {
    setConfirmModal({
      title: "تصفير كافة القيم والمدخلات",
      message: "هل أنت متأكد من تصفير جميع القيم والكميات لإنشاء تقرير فارغ؟ سيتم تعيين كافة الأرقام إلى 0 لنفس العمال والأصناف الحالية.",
      confirmText: "نعم، تصفير",
      cancelText: "إلغاء",
      onConfirm: () => {
        // Clear production
        setProductionData({
          items: productionData.items.map(i => ({ ...i, qty: 0 })),
          fixedExpenses: productionData.fixedExpenses.map(f => ({ ...f, qty: 0, rate: 0, totalAmount: 0 })),
          salaries: productionData.salaries.map(s => ({ ...s, qty: 0, rate: 0, totalAmount: 0 }))
        });
        // Clear materials
        setCashMaterialsData({
          materials: cashMaterialsData.materials.map(m => ({ ...m, qty: 0, rate: 0, total: 0 }))
        });
        triggerNotification("تم تصفير جميع المدخلات بنجاح.", "info");
        setConfirmModal(null);
      }
    });
  };

  // Save layout state to localStorage with automatic 30 days timestamp validation
  const handleSaveSheet = (e: React.FormEvent) => {
    e.preventDefault();
    const name = sheetName.trim() || `Report ${formatDocumentDate(docDate)}`;
    
    // Create new saved list
    const newSaved: SavedSheet = {
      id: "saved-" + Date.now(),
      clientName: name,
      date: docDate,
      productionData: JSON.parse(JSON.stringify(productionData)),
      cashMaterialsData: JSON.parse(JSON.stringify(cashMaterialsData)),
      createdAt: Date.now()
    };

    // Filter list to keep only within 30 days
    const thirtyDaysMs = 30 * 24 * 60 * 60 * 1000;
    const now = Date.now();
    const currentSheetsFiltered = savedSheets.filter(sheet => {
      try {
        const reportTime = new Date(sheet.date).getTime();
        return (now - reportTime) <= thirtyDaysMs || (now - (sheet.createdAt || now)) <= thirtyDaysMs;
      } catch {
        return true;
      }
    });

    const updated = [newSaved, ...currentSheetsFiltered];
    setSavedSheets(updated);
    localStorage.setItem("sm_garments_saved_sheets", JSON.stringify(updated));
    setSheetName("");
    triggerNotification(`تم حفظ التقرير "${name}" في الأرشيف بنجاح!`, "success");
  };

  // Load a sheet from history with robust properties fallback merging
  const handleLoadSheet = (sheet: SavedSheet, triggerPrint: boolean = false) => {
    try {
      if (!sheet) return;

      // Verbatim parse copy to prevent mutations
      if (sheet.productionData) {
        setProductionData(JSON.parse(JSON.stringify(sheet.productionData)));
      }
      if (sheet.cashMaterialsData) {
        setCashMaterialsData(JSON.parse(JSON.stringify(sheet.cashMaterialsData)));
      }
      if (sheet.date) {
        setDocDate(sheet.date);
      }

      triggerNotification(`تم تحميل واستعراض تقرير "${sheet.clientName}" بنجاح!`, "success");
      
      if (triggerPrint) {
        setTimeout(() => {
          window.print();
        }, 500);
      }
    } catch (err) {
      console.error(err);
      triggerNotification("خطأ أثناء استيراد البيانات للتقرير المحدد.", "error");
    }
  };

  // Delete a saved list
  const handleDeleteSaved = (id: string, name: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setConfirmModal({
      title: "حذف التقرير المحفوظ",
      message: `هل أنت متأكد من حذف تقرير "${name}" نهائياً من الأرشيف والمحفوظات؟ لا يمكن استرجاعه بعد الحذف.`,
      confirmText: "حذف نهائي",
      cancelText: "إلغاء",
      onConfirm: () => {
        const filtered = savedSheets.filter(s => s.id !== id);
        setSavedSheets(filtered);
        localStorage.setItem("sm_garments_saved_sheets", JSON.stringify(filtered));
        triggerNotification("تم حذف التقرير بنجاح.", "info");
        setConfirmModal(null);
      }
    });
  };

  // Export current active sheet to CSV
  const handleExportCSV = () => {
    if (activeTab === "production") {
      exportToCSV("Production and Salaries", docDate, productionData, undefined);
      triggerNotification("CSV exported for Production & Salaries Summary", "success");
    } else {
      exportToCSV("Cash Materials", docDate, undefined, cashMaterialsData);
      triggerNotification("CSV exported for Cash Materials Summary", "success");
    }
  };

  // Print system handler
  const handlePrint = () => {
    try {
      const isInIframe = window.self !== window.top;
      if (isInIframe) {
        setShowPrintIframeModal(true);
      } else {
        window.print();
      }
    } catch (e) {
      console.warn("Printing blocked or failed, showing helpful guide modal.", e);
      setShowPrintIframeModal(true);
    }
  };


  // --- CELL RECALCULATION & EDITS ---

  // Sheet 1 Table 1: Items table
  const handleItemCellChange = (id: string, field: keyof ItemRow, val: any) => {
    setProductionData(prev => ({
      ...prev,
      items: prev.items.map(item => {
        if (item.id === id) {
          const updated = { ...item, [field]: val };
          if (field === "qty") {
            updated.qty = Number(val) || 0;
          }
          return updated;
        }
        return item;
      })
    }));
  };

  // Add Item Row
  const addItemRow = () => {
    const newId = "item-" + Date.now();
    setProductionData(prev => ({
      ...prev,
      items: [...prev.items, { id: newId, itemName: "New Product", qty: 0.00 }]
    }));
  };

  const deleteItemRow = (id: string) => {
    setProductionData(prev => ({
      ...prev,
      items: prev.items.filter(i => i.id !== id)
    }));
  };

  // Sheet 1 Table 2: Fixed Exp
  const handleFixedExpCellChange = (id: string, field: keyof FixedExpRow, val: any) => {
    setProductionData(prev => ({
      ...prev,
      fixedExpenses: prev.fixedExpenses.map(row => {
        if (row.id === id) {
          const updated = { ...row, [field]: val };
          if (field === "qty") updated.qty = Number(val) || 0;
          if (field === "rate") updated.rate = Number(val) || 0;
          updated.totalAmount = updated.qty * updated.rate;
          return updated;
        }
        return row;
      })
    }));
  };

  const addFixedExpRow = () => {
    const newId = "fe-" + Date.now();
    setProductionData(prev => ({
      ...prev,
      fixedExpenses: [...prev.fixedExpenses, { id: newId, name: "New Fixed Exp", qty: 0.00, rate: 0.00, totalAmount: 0.00 }]
    }));
  };

  const deleteFixedExpRow = (id: string) => {
    setProductionData(prev => ({
      ...prev,
      fixedExpenses: prev.fixedExpenses.filter(r => r.id !== id)
    }));
  };

  // Sheet 1 Table 3: Salaries
  const handleSalaryCellChange = (id: string, field: keyof SalaryRow, val: any) => {
    setProductionData(prev => ({
      ...prev,
      salaries: prev.salaries.map(row => {
        if (row.id === id) {
          const updated = { ...row, [field]: val };
          if (field === "qty") updated.qty = Number(val) || 0;
          if (field === "rate") updated.rate = Number(val) || 0;
          updated.totalAmount = updated.qty * updated.rate;
          return updated;
        }
        return row;
      })
    }));
  };

  const addSalaryRow = () => {
    const newId = "sal-" + Date.now();
    setProductionData(prev => ({
      ...prev,
      salaries: [...prev.salaries, { id: newId, labourName: "", qty: 0.00, rate: 0.00, totalAmount: 0.00 }]
    }));
  };

  const deleteSalaryRow = (id: string) => {
    setProductionData(prev => ({
      ...prev,
      salaries: prev.salaries.filter(r => r.id !== id)
    }));
  };

  // Sheet 2: Cash Materials
  const handleMaterialCellChange = (id: string, field: keyof CashMaterialRow, val: any) => {
    setCashMaterialsData(prev => ({
      ...prev,
      materials: prev.materials.map(row => {
        if (row.id === id) {
          const updated = { ...row, [field]: val };
          if (field === "qty") updated.qty = Number(val) || 0;
          if (field === "rate") updated.rate = Number(val) || 0;
          updated.total = updated.qty * updated.rate;
          return updated;
        }
        return row;
      })
    }));
  };

  const addMaterialRow = () => {
    const newId = "mat-" + Date.now();
    setCashMaterialsData(prev => ({
      ...prev,
      materials: [...prev.materials, { id: newId, itemName: "", unit: "", qty: 0.00, rate: 0.00, total: 0.00 }]
    }));
  };

  const deleteMaterialRow = (id: string) => {
    setCashMaterialsData(prev => ({
      ...prev,
      materials: prev.materials.filter(r => r.id !== id)
    }));
  };

  // Totals calculations
  const { itemsTotalQty, fixedExpensesTotals, salariesTotals } = calculateProductionTotals(productionData);
  const materialsTotals = calculateCashMaterialsTotals(cashMaterialsData);

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col font-sans" id="app-root-container">
      {/* Dynamic Toast Notification Panel */}
      <AnimatePresence>
        {showNotification && (
          <motion.div
            initial={{ opacity: 0, y: -20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.95 }}
            className="fixed top-4 right-4 z-50 flex items-center gap-3 bg-slate-900 border-l-4 border-[#C5A059] text-white px-5 py-4 rounded-xl shadow-2xl max-w-sm no-print"
            id="toast-notification"
          >
            {showNotification.type === "success" && <Check className="text-emerald-400 h-5 w-5 shrink-0" />}
            {showNotification.type === "info" && <AlertCircle className="text-amber-400 h-5 w-5 shrink-0" />}
            {showNotification.type === "error" && <AlertCircle className="text-red-400 h-5 w-5 shrink-0" />}
            <p className="text-sm font-medium">{showNotification.message}</p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* App Main Header — Standard Desktop Bar (Hidden in print) */}
      <header className="no-print bg-slate-900 border-b border-slate-800 text-white shrink-0 shadow-lg px-4 py-3.5" id="app-main-header">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="bg-gradient-to-br from-[#DFBA73] to-[#926E30] p-2 rounded-lg text-slate-900">
              <Calculator className="h-6 w-6 font-bold" />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight bg-gradient-to-r from-amber-200 via-amber-100 to-white bg-clip-text text-transparent">
                S M GARMENTS
              </h1>
              <span className="text-[10px] text-slate-400 uppercase tracking-widest block font-medium">Bilingual Sheet & Invoice Creator</span>
            </div>
          </div>

          {/* Interactive Date Select & Primary Actions */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 focus-within:ring-2 focus-within:ring-[#C5A059] transition-all">
              <Calendar className="h-4 w-4 text-amber-500 mr-2" />
              <input 
                type="date" 
                value={docDate}
                onChange={(e) => {
                  setDocDate(e.target.value);
                  localStorage.setItem("sm_garments_active_date", e.target.value);
                  triggerNotification(`Date updated to: ${formatDocumentDate(e.target.value)}`, "info");
                }}
                className="bg-transparent text-xs text-amber-100 font-mono focus:outline-none cursor-pointer"
                title="Change global report date"
                id="global-date-picker"
              />
            </div>

            <button 
              onClick={handlePrint}
              className="flex items-center gap-1.5 bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-semibold px-4 py-2 rounded-lg transition-all shadow-md active:scale-95"
              id="print-btn-main"
            >
              <Printer className="h-3.5 w-3.5" />
              طباعة / تصدير PDF
            </button>

            <button 
              onClick={handleExportCSV}
              className="flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-semibold px-3 py-2 rounded-lg transition-all border border-slate-700"
              id="csv-btn-main"
            >
              <Download className="h-3.5 w-3.5 text-amber-400" />
              تصدير EXCEL / CSV
            </button>

            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="bg-slate-800 hover:bg-slate-700 text-slate-300 p-2 rounded-lg border border-slate-700 transition"
              title="Toggle Sidebar Panel"
              id="sidebar-toggle-btn"
            >
              <Settings className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>



      {/* Workspace Wrapper */}
      <div className="flex-1 flex flex-col md:flex-row max-w-[1700px] w-full mx-auto" id="workspace-layout">
        
        {/* SIDEBAR/EDIT PANEL - Hidden in print */}
        <AnimatePresence>
          {sidebarOpen && (
            <motion.aside 
              initial={{ width: 0, opacity: 0 }}
              animate={{ width: sidebarOpen ? 300 : 0, opacity: 1 }}
              exit={{ width: 0, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="no-print w-full md:w-[300px] bg-white border-b md:border-b-0 md:border-r border-slate-200 flex flex-col shrink-0 text-slate-800"
              id="app-sidebar-controls"
            >
              <div className="p-4 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between">
                <h3 className="font-semibold text-sm flex items-center gap-2 text-slate-900">
                  <Settings className="h-4 w-4 text-slate-500" />
                  خيارات وأدوات التحكم
                </h3>
                <button 
                  onClick={() => setSidebarOpen(false)}
                  className="md:hidden text-slate-400 hover:text-slate-600 p-1"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-6">
                
                {/* Save Current Session Block */}
                <div className="space-y-2 bg-slate-50 p-3 rounded-lg border border-slate-100">
                  <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block">
                    💾 حفظ التقرير الحالي بالأرشيف
                  </label>
                  <form onSubmit={handleSaveSheet} className="space-y-2">
                    <input 
                      type="text"
                      placeholder="اسم النسخة (مثال: أسبوع الإنتاج أ)"
                      value={sheetName}
                      onChange={(e) => setSheetName(e.target.value)}
                      className="w-full text-xs p-2 bg-white border border-slate-300 rounded focus:border-[#C5A059] focus:outline-none"
                    />
                    <button 
                      type="submit"
                      className="w-full bg-[#C5A059] hover:bg-[#b08b46] text-slate-950 font-semibold text-xs py-2 px-3 rounded transition flex items-center justify-center gap-1.5"
                    >
                      <Save className="h-3.5 w-3.5" />
                      حفظ كنسخة محفوظة
                    </button>
                  </form>
                </div>

                {/* Templates and Global Operations */}
                <div className="space-y-2">
                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                    📝 العمليات والبيانات الأولية
                  </h4>
                  <div className="grid grid-cols-1 gap-2">
                    <button 
                      onClick={handleClearAll}
                      className="w-full flex items-center justify-start gap-2 bg-white hover:bg-slate-50 border border-slate-200 text-slate-750 text-slate-700 text-xs py-2 px-3 rounded text-left transition"
                    >
                      <Trash2 className="h-3.5 w-3.5 text-red-500" />
                      تصفير كافة مدخلات الأوراق الحالية
                    </button>
                  </div>
                </div>

                {/* Saved Sheets History List */}
                <div className="space-y-2">
                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center justify-between">
                    <span>🗂️ التقارير المحفوظة ({savedSheets.length})</span>
                  </h4>
                  
                  {savedSheets.length === 0 ? (
                    <div className="text-center p-6 bg-slate-50 rounded-lg border border-dashed border-slate-200 text-slate-400 text-xs">
                      لا توجد نسخ محفوظة حالياً. اكتب اسماً في الأعلى لحفظ التعديلات.
                    </div>
                  ) : (
                    <div className="space-y-1.5 max-h-[220px] overflow-y-auto pr-1">
                      {savedSheets.map((sheet) => (
                        <div 
                          key={sheet.id}
                          onClick={() => handleLoadSheet(sheet, false)}
                          className="group text-left p-2 bg-white hover:bg-amber-50/10 border border-slate-200 rounded-lg cursor-pointer transition flex items-center justify-between"
                          title="انقر لفتح التقرير وعرضه"
                        >
                          <div className="min-w-0 pr-1 flex-1">
                            <span className="font-semibold text-xs text-slate-800 block truncate leading-tight">
                              {sheet.clientName}
                            </span>
                            <span className="text-[10px] text-slate-400 font-mono block mt-1">
                              {formatDocumentDate(sheet.date)}
                            </span>
                          </div>
                          
                          <div className="flex items-center gap-1 shrink-0 ml-1">
                            {/* Open and Print Directly as PDF */}
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleLoadSheet(sheet, true);
                              }}
                              className="p-1 rounded text-amber-600 hover:text-amber-700 hover:bg-amber-50 transition"
                              title="فتح وتحميل التقرير كـ PDF"
                            >
                              <Printer className="h-3.5 w-3.5" />
                            </button>

                            {/* Delete backup */}
                            <button
                              onClick={(e) => handleDeleteSaved(sheet.id, sheet.clientName, e)}
                              className="p-1 rounded text-slate-400 hover:text-red-500 hover:bg-slate-50 transition"
                              title="حذف الأرشيف"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

              </div>

              <div className="p-4 border-t border-slate-100 bg-slate-50 text-[10px] text-slate-400 text-center select-none">
                S M GARMENTS © 2026 • Billing System
              </div>
            </motion.aside>
          )}
        </AnimatePresence>

        {/* CENTRAL WORKSPACE */}
        <main className="flex-grow flex flex-col min-w-0" id="main-central-workspace">
          
          {/* SHEET TAB TOGGLE STICK (Excel bottom style but positioned at the top for desktop / mobile view) */}
          <div className="no-print bg-slate-200/70 border-b border-slate-200 px-4 py-2 flex flex-wrap items-center justify-between shadow-inner shrink-0 gap-2" id="tab-strip-control">
            <div className="flex flex-wrap items-center gap-1 bg-slate-300/60 p-1 rounded-lg">
              <button
                onClick={() => setActiveTab("production")}
                className={`px-3 sm:px-4 py-1.5 rounded-md text-xs font-semibold flex items-center gap-2 transition ${
                  activeTab === "production" 
                    ? "bg-white text-slate-900 shadow-sm" 
                    : "text-slate-600 hover:text-slate-900 hover:bg-white/40"
                }`}
                id="tab-btn-production"
              >
                <FileSpreadsheet className="h-3.5 w-3.5 text-amber-500" />
                <span>الورقة الأولى: الإنتاج والرواتب</span>
                <span className="bg-[#555] text-white text-[9px] px-1.5 py-0.5 rounded-full ml-1 select-none">Sheet 1</span>
              </button>
              
              <button
                onClick={() => setActiveTab("cash_materials")}
                className={`px-3 sm:px-4 py-1.5 rounded-md text-xs font-semibold flex items-center gap-2 transition ${
                  activeTab === "cash_materials" 
                    ? "bg-white text-slate-900 shadow-sm" 
                    : "text-slate-600 hover:text-slate-900 hover:bg-white/40"
                }`}
                id="tab-btn-materials"
              >
                <FileSpreadsheet className="h-3.5 w-3.5 text-blue-500" />
                <span>الورقة الثانية: المواد النقدية</span>
                <span className="bg-[#555] text-white text-[9px] px-1.5 py-0.5 rounded-full ml-1 select-none">Sheet 2</span>
              </button>

              <button
                onClick={() => setActiveTab("presets_manager")}
                className={`px-3 sm:px-4 py-1.5 rounded-md text-xs font-semibold flex items-center gap-2 transition ${
                  activeTab === "presets_manager" 
                    ? "bg-[#C5A059] text-slate-950 font-bold shadow-sm" 
                    : "text-slate-600 hover:text-slate-900 hover:bg-white/40"
                }`}
                id="tab-btn-presets"
              >
                <Settings className={`h-3.5 w-3.5 ${activeTab === "presets_manager" ? "text-slate-950" : "text-slate-500"}`} />
                <span>⚙️ إدارة المسميات والقاموس</span>
              </button>
            </div>

            <div className="hidden lg:flex items-center gap-2 text-slate-500 text-xs">
              <Eye className="h-3.5 w-3.5 text-slate-400" />
              <span>معاينة ومزامنة تلقائية للمكتبة</span>
            </div>
          </div>

          {/* ACTIVE SHEET EDITOR STAGE */}
          <div className="flex-1 overflow-auto p-2 sm:p-4 md:p-8 flex items-start justify-center bg-slate-100" id="editor-stage">
            
            {activeTab === "presets_manager" ? (
              /* PRESETS DICTIONARY WORKSPACE */
              <div className="w-full max-w-4xl bg-white rounded-xl border border-slate-200 shadow-xl p-6 sm:p-8 no-print text-right" dir="rtl" id="presets-dictionary-block">
                <div className="flex items-center gap-3 border-b border-slate-100 pb-5 mb-6">
                  <div className="bg-[#C5A059] p-2.5 rounded-xl text-slate-950">
                    <Settings className="h-6 w-6" />
                  </div>
                  <div className="text-right">
                    <h2 className="text-xl font-bold text-slate-950">قائمة إدارة الكلمات والمسميات والقاموس</h2>
                    <p className="text-xs text-slate-500 mt-1">تتيح لك هذه الصفحة التحكم في قوائم الكلمات والمسميات المقترحة للمخزن والعمال والمصاريف. أي اسم جديد تكتبه في الجداول الرئيسية سينحفظ تلقائياً في هذه القائمة.</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {/* Column 1: Items List */}
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex flex-col h-[520px] min-w-0">
                    <div className="flex items-center justify-between mb-3 shrink-0 gap-2">
                      <span className="font-bold text-xs sm:text-sm text-slate-800 truncate">📦 أسماء المنتجات والأصناف</span>
                      <span className="bg-amber-100 text-amber-850 text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0">{presetItemNames.length} صنف</span>
                    </div>
                    <div className="flex gap-1.5 mb-3 shrink-0">
                      <input 
                        type="text" 
                        id="add-item-preset-input"
                        placeholder="اسم صنف جديد..." 
                        className="flex-1 min-w-0 text-xs border border-slate-200 bg-white rounded-lg p-2 outline-none focus:ring-1 focus:ring-amber-500 text-right"
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            const el = e.currentTarget;
                            if (el.value.trim()) {
                              maybeAddPresetItemName(el.value);
                              el.value = "";
                            }
                          }
                        }}
                      />
                      <button
                        onClick={() => {
                          const el = document.getElementById("add-item-preset-input") as HTMLInputElement;
                          if (el && el.value.trim()) {
                            maybeAddPresetItemName(el.value);
                            el.value = "";
                          }
                        }}
                        className="bg-slate-900 text-[#DFBA73] rounded-lg px-3 text-xs font-bold hover:bg-slate-800 transition py-1 shrink-0"
                      >
                        إضافة
                      </button>
                    </div>
                    <div className="flex-1 overflow-y-auto space-y-1 pl-1">
                      {presetItemNames.map((name, idx) => (
                        <div key={idx} className="flex items-center justify-between bg-white px-3 py-2 rounded-lg border border-slate-100 hover:border-amber-200 transition gap-2">
                          <span className="text-xs font-medium text-slate-700 font-sans truncate">{name}</span>
                          <button 
                            onClick={() => setPresetItemNames(prev => prev.filter(x => x !== name))}
                            className="text-slate-400 hover:text-red-500 hover:bg-red-50 p-1 rounded transition shrink-0"
                            title="حذف من القاموس"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Column 2: Fixed Expenses List */}
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex flex-col h-[520px] min-w-0">
                    <div className="flex items-center justify-between mb-3 shrink-0 gap-2">
                      <span className="font-bold text-xs sm:text-sm text-slate-800 truncate">💸 بند المصاريف الثابتة</span>
                      <span className="bg-amber-100 text-amber-850 text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0">{presetFixedExpenses.length} بند</span>
                    </div>
                    <div className="flex gap-1.5 mb-3 shrink-0">
                      <input 
                        type="text" 
                        id="add-fixed-preset-input"
                        placeholder="بند مصروف جديد..." 
                        className="flex-1 min-w-0 text-xs border border-slate-200 bg-white rounded-lg p-2 outline-none focus:ring-1 focus:ring-amber-500 text-right"
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            const el = e.currentTarget;
                            if (el.value.trim()) {
                              maybeAddPresetFixedExpense(el.value);
                              el.value = "";
                            }
                          }
                        }}
                      />
                      <button
                        onClick={() => {
                          const el = document.getElementById("add-fixed-preset-input") as HTMLInputElement;
                          if (el && el.value.trim()) {
                            maybeAddPresetFixedExpense(el.value);
                            el.value = "";
                          }
                        }}
                        className="bg-slate-900 text-[#DFBA73] rounded-lg px-3 text-xs font-bold hover:bg-slate-800 transition py-1 shrink-0"
                      >
                        إضافة
                      </button>
                    </div>
                    <div className="flex-1 overflow-y-auto space-y-1 pl-1">
                      {presetFixedExpenses.map((name, idx) => (
                        <div key={idx} className="flex items-center justify-between bg-white px-3 py-2 rounded-lg border border-slate-100 hover:border-amber-200 transition gap-2">
                          <span className="text-xs font-medium text-slate-700 font-sans truncate">{name}</span>
                          <button 
                            onClick={() => setPresetFixedExpenses(prev => prev.filter(x => x !== name))}
                            className="text-slate-400 hover:text-red-500 hover:bg-red-50 p-1 rounded transition shrink-0"
                            title="حذف من القاموس"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Column 3: Labour List */}
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex flex-col h-[520px] min-w-0 md:col-span-2 lg:col-span-1">
                    <div className="flex items-center justify-between mb-3 shrink-0 gap-2">
                      <span className="font-bold text-xs sm:text-sm text-slate-800 truncate">🧑‍🔧 أسماء العمال والرواتب</span>
                      <span className="bg-amber-100 text-amber-850 text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0">{presetLabourNames.length} عامل</span>
                    </div>
                    <div className="flex gap-1.5 mb-3 shrink-0">
                      <input 
                        type="text" 
                        id="add-labour-preset-input"
                        placeholder="اسم عامل جديد..." 
                        className="flex-1 min-w-0 text-xs border border-slate-200 bg-white rounded-lg p-2 outline-none focus:ring-1 focus:ring-amber-500 text-right"
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            const el = e.currentTarget;
                            if (el.value.trim()) {
                              maybeAddPresetLabourName(el.value);
                              el.value = "";
                            }
                          }
                        }}
                      />
                      <button
                        onClick={() => {
                          const el = document.getElementById("add-labour-preset-input") as HTMLInputElement;
                          if (el && el.value.trim()) {
                            maybeAddPresetLabourName(el.value);
                            el.value = "";
                          }
                        }}
                        className="bg-slate-900 text-[#DFBA73] rounded-lg px-3 text-xs font-bold hover:bg-slate-800 transition py-1 shrink-0"
                      >
                        إضافة
                      </button>
                    </div>
                    <div className="flex-1 overflow-y-auto space-y-1 pl-1">
                      {presetLabourNames.map((name, idx) => (
                        <div key={idx} className="flex items-center justify-between bg-white px-3 py-2 rounded-lg border border-slate-100 hover:border-amber-200 transition gap-2">
                          <span className="text-xs font-medium text-slate-700 font-sans truncate">{name}</span>
                          <button 
                            onClick={() => setPresetLabourNames(prev => prev.filter(x => x !== name))}
                            className="text-slate-400 hover:text-red-500 hover:bg-red-50 p-1 rounded transition shrink-0"
                            title="حذف من القاموس"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              /* CONTAINER THAT WRAPS DOCUMENT FORMAT. Prints flawlessly */
              <div className="bg-white p-3 sm:p-6 md:p-12 w-full max-w-[210mm] min-h-[297mm] shadow-xl border border-slate-300 relative print-page print:hidden flex flex-col justify-start" id="printable-area">
              
              {/* SHEET 1: PRODUCTION & SALARIES */}
              {activeTab === "production" && (
                <div className="space-y-8" id="sheet-production-wrapper">
                  
                  {/* DOCUMENT BRAND HEADER */}
                  <div className="flex items-center justify-between border-b pb-4 mb-4" id="sheet1-brand-header">
                    <SMGarmentsLogo size="sm" />
                    <div className="text-right" id="sheet1-date-section">
                      <div className="inline-flex items-center gap-1 text-slate-700 text-xs font-mono pr-1 font-semibold">
                        <span>Date:</span>
                        <span className="underline decoration-dotted block">{formatDocumentDate(docDate)}</span>
                      </div>
                    </div>
                  </div>

                  {/* TABLE 1: ITEMS SUMMARY */}
                  <div className="space-y-2" id="grid-group-items">
                    <div className="flex items-center justify-between no-print">
                      <span className="text-xs font-bold text-amber-600 uppercase tracking-widest flex items-center gap-1">
                        📦 جدول المنتجات (Items Table)
                      </span>
                      <button 
                        onClick={addItemRow}
                        className="text-[10px] bg-slate-900 hover:bg-slate-800 text-amber-400 px-3 py-1 rounded flex items-center gap-1 font-bold transition shadow-sm"
                        id="add-item-row-btn"
                      >
                        <Plus className="h-3 w-3" />
                        إضافة صنف
                      </button>
                    </div>

                    <div className="overflow-x-auto border border-slate-300/90 print:border-black rounded-xl shadow-xs" id="table-items-viewport">
                      <table className="w-full text-sm font-sans" id="table-items-element">
                        <thead>
                          <tr className="bg-gradient-to-r from-slate-700 to-slate-800 text-white text-[12px] uppercase tracking-wider border-b border-slate-300 print:bg-[#555555] print:border-black">
                            <th className="py-2.5 px-3 border-r border-slate-600/40 print:border-black/50 text-left font-semibold">Item Name</th>
                            <th className="py-2.5 px-3 border-r border-slate-600/40 print:border-black/50 text-right font-semibold w-1/3">Qty</th>
                            <th className="no-print py-2 px-1 text-center font-semibold w-12 bg-slate-800 text-amber-400 border-l border-slate-700/80"></th>
                          </tr>
                        </thead>
                        <tbody>
                          {productionData.items.map((row) => (
                            <tr key={row.id} className="border-b border-slate-200/95 print:border-b-black hover:bg-amber-50/10 transition-all">
                              <td className="p-1.5 border-r border-slate-200/90 print:border-r-black/60 text-left">
                                <input
                                  type="text"
                                  value={row.itemName}
                                  onChange={(e) => handleItemCellChange(row.id, "itemName", e.target.value)}
                                  onBlur={(e) => maybeAddPresetItemName(e.target.value)}
                                  list="preset-item-names"
                                  className="cell-input w-full p-1 bg-transparent hover:bg-slate-50 outline-none text-left font-medium focus:bg-slate-50 focus:ring-1 focus:ring-amber-500 rounded"
                                  placeholder="Type item name..."
                                />
                              </td>
                              <td className="p-1.5 border-r border-slate-200/90 print:border-r-black/60 text-right">
                                <input
                                  type="number"
                                  step="0.01"
                                  value={row.qty === 0 ? "" : row.qty}
                                  onChange={(e) => handleItemCellChange(row.id, "qty", e.target.value)}
                                  className="cell-input w-full p-1 bg-transparent hover:bg-slate-50 outline-none text-right font-mono focus:bg-slate-50 focus:ring-1 focus:ring-amber-500 rounded"
                                  placeholder="0.00"
                                />
                              </td>
                              <td className="no-print p-0.5 text-center">
                                <button
                                  onClick={() => deleteItemRow(row.id)}
                                  className="text-slate-400 hover:text-red-500 p-1 rounded hover:bg-slate-50"
                                  title="Delete item row"
                                >
                                  <Trash2 className="h-3 w-3" />
                                </button>
                              </td>
                            </tr>
                          ))}

                          {/* TOTAL ROW */}
                          <tr className="bg-slate-100 text-slate-800 font-bold select-none border-t border-slate-300 print:bg-[#8b8b8b] print:text-white print:border-black">
                            <td className="py-2.5 px-3 border-r border-slate-200/90 print:border-r-black text-left uppercase tracking-wider text-[11px] font-semibold">Total</td>
                            <td className="py-2.5 px-3 border-r border-slate-200/90 print:border-r-black text-right font-mono text-sm tracking-wide">
                              {itemsTotalQty.toFixed(2)}
                            </td>
                            <td className="no-print bg-slate-100/90"></td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* TABLE 2: FIXED EXPENSES */}
                  <div className="space-y-2" id="grid-group-fixedexp">
                    <div className="flex items-center justify-between no-print">
                      <span className="text-xs font-bold text-amber-600 uppercase tracking-widest flex items-center gap-1">
                        📊 جدول المصاريف الثابتة (Fixed Exp)
                      </span>
                      <button 
                        onClick={addFixedExpRow}
                        className="text-[10px] bg-slate-900 hover:bg-slate-800 text-amber-400 px-3 py-1 rounded flex items-center gap-1 font-bold transition shadow-sm"
                        id="add-fe-row-btn"
                      >
                        <Plus className="h-3 w-3" />
                        إضافة بند
                      </button>
                    </div>

                    <div className="overflow-x-auto border border-slate-300/90 print:border-black rounded-xl shadow-xs" id="table-fe-viewport">
                      <table className="w-full text-sm font-sans" id="table-fe-element">
                        <thead>
                          <tr className="bg-gradient-to-r from-slate-700 to-slate-800 text-white text-[12px] uppercase tracking-wider border-b border-slate-300 print:bg-[#555555] print:border-black">
                            <th className="py-2.5 px-3 border-r border-slate-600/40 print:border-black/50 text-left font-semibold">Fixed Exp</th>
                            <th className="py-2.5 px-3 border-r border-slate-600/40 print:border-black/50 text-right font-semibold w-24">Qty</th>
                            <th className="py-2.5 px-3 border-r border-slate-600/40 print:border-black/50 text-right font-semibold w-24">Rate.</th>
                            <th className="py-2.5 px-3 border-r border-slate-600/40 print:border-black/50 text-right font-semibold w-32">Total Amount</th>
                            <th className="no-print py-2 px-1 text-center font-semibold w-12 bg-slate-800 text-amber-400 border-l border-slate-700/80"></th>
                          </tr>
                        </thead>
                        <tbody>
                          {productionData.fixedExpenses.map((row) => (
                            <tr key={row.id} className="border-b border-slate-200/95 print:border-b-black hover:bg-amber-50/10 transition-all">
                              <td className="p-1.5 border-r border-slate-200/90 print:border-r-black/60 text-left">
                                <input
                                  type="text"
                                  value={row.name}
                                  onChange={(e) => handleFixedExpCellChange(row.id, "name", e.target.value)}
                                  onBlur={(e) => maybeAddPresetFixedExpense(e.target.value)}
                                  list="preset-fixed-expenses"
                                  className="cell-input w-full p-1 bg-transparent hover:bg-slate-50 outline-none text-left font-medium focus:bg-slate-50 focus:ring-1 focus:ring-amber-500 rounded"
                                  placeholder="Ironing, Commission..."
                                />
                              </td>
                              <td className="p-1.5 border-r border-slate-200/90 print:border-r-black/60 text-right select-none bg-amber-50/5">
                                <span className="block p-1 font-mono text-slate-700 font-medium" title="Calculated automatically from Items Total">
                                  {itemsTotalQty.toFixed(2)}
                                </span>
                              </td>
                              <td className="p-1.5 border-r border-slate-200/90 print:border-r-black/60 text-right">
                                <input
                                  type="text"
                                  value={row.rate === 0 ? "" : row.rate}
                                  onChange={(e) => handleFixedExpCellChange(row.id, "rate", e.target.value)}
                                  className="cell-input w-full p-1 bg-transparent hover:bg-slate-50 outline-none text-right font-mono focus:bg-slate-50 focus:ring-1 focus:ring-amber-500 rounded"
                                  placeholder="0.00"
                                />
                              </td>
                              <td className="p-2.5 border-r border-slate-200/90 print:border-r-black/60 text-right font-mono text-slate-800 tracking-wide select-none">
                                {(itemsTotalQty * (row.rate || 0)).toFixed(2)}
                              </td>
                              <td className="no-print p-0.5 text-center">
                                <button
                                  onClick={() => deleteFixedExpRow(row.id)}
                                  className="text-slate-400 hover:text-red-500 p-1 rounded hover:bg-slate-50"
                                  title="Delete expense row"
                                >
                                  <Trash2 className="h-3 w-3" />
                                </button>
                              </td>
                            </tr>
                          ))}

                          {/* TOTAL ROW */}
                          <tr className="bg-slate-100 text-slate-800 font-bold select-none border-t border-slate-300 print:bg-[#8b8b8b] print:text-white print:border-black">
                            <td className="py-2.5 px-3 border-r border-slate-200/90 print:border-r-black text-left uppercase tracking-wider text-[11px] font-semibold">Total</td>
                            <td className="py-2.5 px-3 border-r border-slate-200/90 print:border-r-black text-right font-mono text-sm">
                              {fixedExpensesTotals.qty.toFixed(2)}
                            </td>
                            <td className="py-2.5 px-3 border-r border-slate-200/90 print:border-r-black text-right font-mono text-sm">
                              {fixedExpensesTotals.rate.toFixed(2)}
                            </td>
                            <td className="py-2.5 px-3 border-r border-slate-200/90 print:border-r-black text-right font-mono text-sm">
                              {fixedExpensesTotals.totalAmount.toFixed(2)}
                            </td>
                            <td className="no-print bg-slate-100/90"></td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* TABLE 3: SALARIES */}
                  <div className="space-y-2" id="grid-group-salaries">
                    <div className="flex items-center justify-between no-print">
                      <span className="text-xs font-bold text-amber-600 uppercase tracking-widest flex items-center gap-1">
                        💼 جدول رواتب ومجاميع العمال (Salaries Summary)
                      </span>
                      <button 
                        onClick={addSalaryRow}
                        className="text-[10px] bg-slate-900 hover:bg-slate-800 text-amber-400 px-3 py-1 rounded flex items-center gap-1 font-bold transition shadow-sm"
                        id="add-sal-row-btn"
                      >
                        <Plus className="h-3 w-3" />
                        إضافة عامل / حقل
                      </button>
                    </div>

                    {/* Centered Grey Header Label "Salaries" exactly styled like the screenshot! */}
                    <div className="bg-gradient-to-r from-slate-600 to-slate-700 text-white font-bold text-center text-xs py-2.5 uppercase tracking-widest rounded-t border-t border-x border-slate-300 print:border-black shadow-xs select-none">
                      Salaries
                    </div>

                    <div className="overflow-x-auto border-x border-b border-slate-300 print:border-black rounded-b shadow-xs" id="table-salaries-viewport">
                      <table className="w-full text-sm font-sans" id="table-salaries-element">
                        <thead>
                          <tr className="bg-gradient-to-r from-slate-700 to-slate-800 text-white text-[12px] uppercase tracking-wider border-b border-slate-300 print:bg-[#555555] print:border-black">
                            <th className="py-2.5 px-3 border-r border-slate-600/40 print:border-black/50 text-left font-semibold">Labour Name</th>
                            <th className="py-2.5 px-3 border-r border-slate-600/40 print:border-black/50 text-right font-semibold w-24">Total Qty</th>
                            <th className="py-2.5 px-3 border-r border-slate-600/40 print:border-black/50 text-right font-semibold w-24">Rate.</th>
                            <th className="py-2.5 px-3 border-r border-slate-600/40 print:border-black/50 text-right font-semibold w-32">Total Amount</th>
                            <th className="no-print py-2 px-1 text-center font-semibold w-12 bg-slate-800 text-amber-400 border-l border-slate-700/80"></th>
                          </tr>
                        </thead>
                        <tbody>
                          {productionData.salaries.map((row) => (
                            <tr key={row.id} className="border-b border-slate-200/95 print:border-b-black hover:bg-amber-50/10 transition-all">
                              <td className="p-1.5 border-r border-slate-200/95 print:border-r-black/60 text-left">
                                <input
                                  type="text"
                                  value={row.labourName}
                                  onChange={(e) => handleSalaryCellChange(row.id, "labourName", e.target.value)}
                                  onBlur={(e) => maybeAddPresetLabourName(e.target.value)}
                                  list="preset-labour-names"
                                  className="cell-input w-full p-1 bg-transparent hover:bg-slate-50 outline-none text-left font-medium focus:bg-slate-50 focus:ring-1 focus:ring-amber-500 rounded"
                                  placeholder="..."
                                />
                              </td>
                              <td className="p-1.5 border-r border-slate-200/95 print:border-r-black/60 text-right">
                                <input
                                  type="number"
                                  step="0.01"
                                  value={row.qty === 0 ? "" : row.qty}
                                  onChange={(e) => handleSalaryCellChange(row.id, "qty", e.target.value)}
                                  className="cell-input w-full p-1 bg-transparent hover:bg-slate-50 outline-none text-right font-mono focus:bg-slate-50 focus:ring-1 focus:ring-amber-500 rounded"
                                  placeholder="0.00"
                                />
                              </td>
                              <td className="p-1.5 border-r border-slate-200/95 print:border-r-black/60 text-right">
                                <input
                                  type="number"
                                  step="0.01"
                                  value={row.rate === 0 ? "" : row.rate}
                                  onChange={(e) => handleSalaryCellChange(row.id, "rate", e.target.value)}
                                  className="cell-input w-full p-1 bg-transparent hover:bg-slate-50 outline-none text-right font-mono focus:bg-slate-50 focus:ring-1 focus:ring-amber-500 rounded"
                                  placeholder="0.00"
                                />
                              </td>
                              <td className="p-2.5 border-r border-slate-200/95 print:border-r-black/60 text-right font-mono text-slate-800 tracking-wide select-none">
                                {((row.qty || 0) * (row.rate || 0)).toFixed(2)}
                              </td>
                              <td className="no-print p-0.5 text-center">
                                <button
                                  onClick={() => deleteSalaryRow(row.id)}
                                  className="text-slate-400 hover:text-red-500 p-1 rounded hover:bg-slate-50"
                                  title="Delete salary row"
                                >
                                  <Trash2 className="h-3 w-3" />
                                </button>
                              </td>
                            </tr>
                          ))}

                          {/* TOTAL ROW */}
                          <tr className="bg-slate-100 text-slate-800 font-bold select-none border-t border-slate-300 print:bg-[#8b8b8b] print:text-white print:border-black">
                            <td className="py-2.5 px-3 border-r border-slate-200/90 print:border-r-black text-left uppercase tracking-wider text-[11px] font-semibold">Total</td>
                            <td className="py-2.5 px-3 border-r border-slate-200/90 print:border-r-black text-right font-mono text-sm">
                              {salariesTotals.qty.toFixed(2)}
                            </td>
                            <td className="py-2.5 px-3 border-r border-slate-200/90 print:border-r-black text-right font-mono text-sm">
                              {salariesTotals.rate.toFixed(2)}
                            </td>
                            <td className="py-2.5 px-3 border-r border-slate-200/90 print:border-r-black text-right font-mono text-sm">
                              {salariesTotals.totalAmount.toFixed(2)}
                            </td>
                            <td className="no-print bg-slate-100/90"></td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* COMBINED TOTAL OF FIXED EXPENSES & SALARIES */}
                  <div className="mt-6 p-3 sm:p-4 bg-slate-50 border border-slate-200/60 rounded-xl flex flex-col sm:flex-row items-center justify-between gap-3 font-sans no-print" id="combined-expenses-salaries-summary" dir="rtl">
                    <div className="flex items-center gap-2.5 w-full sm:w-auto">
                      <div className="p-1.5 bg-amber-50 text-amber-700 border border-amber-200/30 rounded-lg shrink-0">
                        <Calculator className="h-4 w-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest block leading-tight">
                          Combined Total Cost / إجمالي التكاليف والمصاريف
                        </span>
                        <h4 className="text-xs sm:text-sm font-bold text-slate-800 mt-0.5 leading-tight flex flex-wrap items-center gap-x-1.5">
                          <span>إجمالي المصاريف الثابتة والرواتب</span>
                          <span className="text-[10px] sm:text-[11px] text-slate-500 font-normal font-mono">(Fixed Exp + Salaries)</span>
                        </h4>
                      </div>
                    </div>
                    <div className="bg-slate-900 border border-slate-850 text-amber-400 px-4 py-2 rounded-lg text-base sm:text-lg font-bold font-mono tracking-wide shadow-xs shrink-0 self-stretch sm:self-auto flex items-center justify-center">
                      {(fixedExpensesTotals.totalAmount + salariesTotals.totalAmount).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </div>
                  </div>

                </div>
              )}


              {/* SHEET 2: CASH MATERIALS */}
              {activeTab === "cash_materials" && (
                <div className="space-y-8" id="sheet-materials-wrapper">
                  
                  {/* DOCUMENT BRAND HEADER */}
                  <div className="flex items-center justify-between border-b pb-4 mb-4" id="sheet2-brand-header">
                    <SMGarmentsLogo size="sm" />
                    <div className="text-right" id="sheet2-date-section">
                      <div className="inline-flex items-center gap-1 text-slate-700 text-xs font-mono pr-1 font-semibold">
                        <span>Date:</span>
                        <span className="underline decoration-dotted block">{formatDocumentDate(docDate)}</span>
                      </div>
                    </div>
                  </div>

                  {/* GRAY MAIN BANNER: CASH MATERIALS */}
                  <div className="space-y-2" id="grid-group-materials">
                    <div className="flex items-center justify-between no-print">
                      <span className="text-xs font-bold text-amber-600 uppercase tracking-widest flex items-center gap-1">
                        📦 جدول المواد النقدية (Cash Materials)
                      </span>
                      <button 
                        onClick={addMaterialRow}
                        className="text-[10px] bg-slate-900 hover:bg-slate-800 text-amber-400 px-3 py-1 rounded flex items-center gap-1 font-bold transition shadow-sm"
                        id="add-material-row-btn"
                      >
                        <Plus className="h-3 w-3" />
                        إضافة مادة
                      </button>
                    </div>

                    {/* Centered Grey Header Label "Cash Materials" exactly styled like the screenshot! */}
                    <div className="bg-gradient-to-r from-slate-600 to-slate-700 text-white font-bold text-center text-xs py-2.5 uppercase tracking-widest rounded-t border-t border-x border-slate-300 print:border-black shadow-xs select-none">
                      Cash Materials
                    </div>

                    <div className="overflow-x-auto border-x border-b border-slate-300 print:border-black rounded-b shadow-xs" id="table-materials-viewport">
                      <table className="w-full text-sm font-sans" id="table-materials-element">
                        <thead>
                          <tr className="bg-gradient-to-r from-slate-700 to-slate-800 text-white text-[12px] uppercase tracking-wider border-b border-slate-300 print:bg-[#555555] print:border-black">
                            <th className="py-2.5 px-3 border-r border-slate-600/40 print:border-black/50 text-left font-semibold">Item Name</th>
                            <th className="py-2.5 px-3 border-r border-slate-600/40 print:border-black/50 text-left font-semibold w-24">Unit</th>
                            <th className="py-2.5 px-3 border-r border-slate-600/40 print:border-black/50 text-right font-semibold w-24">Qty</th>
                            <th className="py-2.5 px-3 border-r border-slate-600/40 print:border-black/50 text-right font-semibold w-24">Rate.</th>
                            <th className="py-2.5 px-3 border-r border-slate-600/40 print:border-black/50 text-right font-semibold w-32">Total</th>
                            <th className="no-print py-2 px-1 text-center font-semibold w-12 bg-slate-800 text-amber-400 border-l border-slate-700/80"></th>
                          </tr>
                        </thead>
                        <tbody>
                          {cashMaterialsData.materials.map((row) => (
                            <tr key={row.id} className="border-b border-slate-200/95 print:border-b-black hover:bg-amber-50/10 transition-all">
                              <td className="p-1.5 border-r border-slate-200/95 print:border-r-black/60 text-left">
                                <input
                                  type="text"
                                  value={row.itemName}
                                  onChange={(e) => handleMaterialCellChange(row.id, "itemName", e.target.value)}
                                  onBlur={(e) => maybeAddPresetItemName(e.target.value)}
                                  list="preset-item-names"
                                  className="cell-input w-full p-1 bg-transparent hover:bg-slate-50 outline-none text-left font-medium focus:bg-slate-50 focus:ring-1 focus:ring-amber-500 rounded"
                                  placeholder="..."
                                />
                              </td>
                              <td className="p-1.5 border-r border-slate-200/95 print:border-r-black/60 text-left">
                                <input
                                  type="text"
                                  value={row.unit}
                                  onChange={(e) => handleMaterialCellChange(row.id, "unit", e.target.value)}
                                  className="cell-input w-full p-1 bg-transparent hover:bg-slate-50 outline-none text-left font-mono font-medium focus:bg-slate-50 focus:ring-1 focus:ring-amber-500 rounded"
                                  placeholder="..."
                                />
                              </td>
                              <td className="p-1.5 border-r border-slate-200/95 print:border-r-black/60 text-right">
                                <input
                                  type="number"
                                  step="0.01"
                                  value={row.qty === 0 ? "" : row.qty}
                                  onChange={(e) => handleMaterialCellChange(row.id, "qty", e.target.value)}
                                  className="cell-input w-full p-1 bg-transparent hover:bg-slate-50 outline-none text-right font-mono focus:bg-slate-50 focus:ring-1 focus:ring-amber-500 rounded"
                                  placeholder="0.00"
                                />
                              </td>
                              <td className="p-1.5 border-r border-slate-200/95 print:border-r-black/60 text-right">
                                <input
                                  type="number"
                                  step="0.01"
                                  value={row.rate === 0 ? "" : row.rate}
                                  onChange={(e) => handleMaterialCellChange(row.id, "rate", e.target.value)}
                                  className="cell-input w-full p-1 bg-transparent hover:bg-slate-50 outline-none text-right font-mono focus:bg-slate-50 focus:ring-1 focus:ring-amber-500 rounded"
                                  placeholder="0.00"
                                />
                              </td>
                              <td className="p-2.5 border-r border-slate-200/95 print:border-r-black/60 text-right font-mono text-slate-800 tracking-wide select-none">
                                {((row.qty || 0) * (row.rate || 0)).toFixed(2)}
                              </td>
                              <td className="no-print p-0.5 text-center">
                                <button
                                  onClick={() => deleteMaterialRow(row.id)}
                                  className="text-slate-400 hover:text-red-500 p-1 rounded hover:bg-slate-50"
                                  title="Delete material row"
                                >
                                  <Trash2 className="h-3 w-3" />
                                </button>
                              </td>
                            </tr>
                          ))}

                          {/* TOTAL ROW */}
                          <tr className="bg-slate-100 text-slate-800 font-bold select-none border-t border-slate-300 print:bg-[#8b8b8b] print:text-white print:border-black">
                            <td className="py-2.5 px-3 border-r border-slate-200/90 print:border-r-black text-left uppercase tracking-wider text-[11px] font-semibold">Total</td>
                            <td className="py-2.5 px-4 border-r border-slate-200/90 print:border-r-black text-left font-mono text-sm">0.00</td>
                            <td className="py-2.5 px-3 border-r border-slate-200/90 print:border-r-black text-right font-mono text-sm">
                              {materialsTotals.qty.toFixed(2)}
                            </td>
                            <td className="py-2.5 px-3 border-r border-slate-200/90 print:border-r-black text-right font-mono text-sm">
                              {materialsTotals.rate.toFixed(2)}
                            </td>
                            <td className="py-2.5 px-3 border-r border-slate-200/90 print:border-r-black text-right font-mono text-sm">
                              {materialsTotals.total.toFixed(2)}
                            </td>
                            <td className="no-print bg-slate-100/90"></td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  </div>

                </div>
              )}

              {/* WARNING SECTION ON SCREEN (UNDER CONTENT, ABOVE SIGNATURE) */}
              {activeTab === "production" && Math.abs(itemsTotalQty - salariesTotals.qty) >= 0.01 && (
                <div className="mt-6 p-3.5 bg-amber-50/55 border border-amber-200/70 rounded-xl text-right font-sans no-print flex items-start gap-2.5" dir="rtl" id="qty-mismatch-warning">
                  <AlertTriangle className="h-4.5 w-4.5 shrink-0 text-amber-600 mt-0.5" />
                  <div className="flex-1 space-y-1 min-w-0">
                    <div className="flex items-center gap-1.5 text-amber-800 font-bold text-xs">
                      <span>⚠️ تنبيه: عدم تطابق الكميات الإجمالية!</span>
                      <span className="text-[10px] text-amber-600 font-mono font-normal tracking-wide">(Quantity Mismatch Alert)</span>
                    </div>
                    <p className="text-[11px] text-slate-650 leading-relaxed">
                      إجمالي كمية جدول المنتجات (<span className="font-mono font-bold text-amber-950">{itemsTotalQty.toFixed(2)}</span>) لا يتطابق مع إجمالي كمية جدول الرواتب (<span className="font-mono font-bold text-amber-950">{salariesTotals.qty.toFixed(2)}</span>). يرجى تعديلها ومراجعتها.
                    </p>
                  </div>
                </div>
              )}

              {/* FOOTER: SIGNATURE LINES */}
              <div className="mt-12 mb-4 flex flex-col items-center justify-end text-center" id="authorized-signature-section">
                <span className="text-xs font-semibold text-slate-800 tracking-wider font-sans" id="sig-text-label">
                  Authorized Signature
                </span>
                <span className="text-slate-400 font-mono tracking-widest mt-1.5 block select-none">
                  -------------------------
                </span>
              </div>

            </div>
            )}

          </div>

          {/* BACKWARD COMPATIBLE PRINT ALL PAGES WRAPPER (This is hidden on screen, but active for print to output BOTH sheets on separate A4 pages as requested!!!!) */}
          <div className="hidden print:block" id="all-pages-print-bundle">
            
            {/* FORCE PAGE 1: PRODUCTION */}
            <div className="print-page bg-white p-12 w-full max-w-[210mm] min-h-[297mm] flex flex-col justify-start">
              <div className="space-y-8">
                
                <div className="flex items-center justify-between border-b pb-4 mb-4">
                  <SMGarmentsLogo size="sm" />
                  <div className="text-right">
                    <div className="inline-flex items-center gap-1 text-slate-700 text-xs font-mono font-semibold">
                      <span>Date:</span>
                      <span className="underline decoration-dotted block">{formatDocumentDate(docDate)}</span>
                    </div>
                  </div>
                </div>

                {/* TABLE 1: ITEMS */}
                <div className="overflow-x-auto border border-black rounded">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="bg-[#444] text-white text-[12px] uppercase">
                        <th className="py-2 px-3 text-left border-r border-[#333]">Item Name</th>
                        <th className="py-2 px-3 text-right w-1/3 border-r border-[#333]">Qty</th>
                      </tr>
                    </thead>
                    <tbody>
                      {productionData.items.map((row) => (
                        <tr key={row.id} className="border-b border-black">
                          <td className="p-2 border-r border-black/85 text-left font-medium">{row.itemName || "Other"}</td>
                          <td className="p-2 border-r border-black/85 text-right font-mono">{row.qty.toFixed(2)}</td>
                        </tr>
                      ))}
                      <tr className="bg-[#777] text-white font-bold">
                        <td className="py-2 px-3 border-r border-black text-left uppercase text-[12px]">Total</td>
                        <td className="py-2 px-3 border-r border-black text-right font-mono">{itemsTotalQty.toFixed(2)}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                {/* TABLE 2: FIXED EXP */}
                <div className="overflow-x-auto border border-black rounded">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="bg-[#444] text-white text-[12px] uppercase">
                        <th className="py-2 px-3 text-left border-r border-[#333]">Fixed Exp</th>
                        <th className="py-2 px-3 text-right w-24 border-r border-[#333]">Qty</th>
                        <th className="py-2 px-3 text-right w-24 border-r border-[#333]">Rate.</th>
                        <th className="py-2 px-3 text-right w-32 border-r border-[#333]">Total Amount</th>
                      </tr>
                    </thead>
                    <tbody>
                      {productionData.fixedExpenses.map((row) => (
                        <tr key={row.id} className="border-b border-black">
                          <td className="p-2 border-r border-black/85 text-left font-medium">{row.name}</td>
                          <td className="p-2 border-r border-black/85 text-right font-mono">{row.qty.toFixed(2)}</td>
                          <td className="p-2 border-r border-black/85 text-right font-mono">{row.rate.toFixed(2)}</td>
                          <td className="p-2 border-r border-black/85 text-right font-mono">{((row.qty || 0) * (row.rate || 0)).toFixed(2)}</td>
                        </tr>
                      ))}
                      <tr className="bg-[#777] text-white font-bold">
                        <td className="py-2 px-3 border-r border-black text-left uppercase text-[12px]">Total</td>
                        <td className="py-2 px-3 border-r border-black text-right font-mono">{fixedExpensesTotals.qty.toFixed(2)}</td>
                        <td className="py-2 px-3 border-r border-black text-right font-mono">{fixedExpensesTotals.rate.toFixed(2)}</td>
                        <td className="py-2 px-3 border-r border-black text-right font-mono">{fixedExpensesTotals.totalAmount.toFixed(2)}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                {/* TABLE 3: SALARIES */}
                <div className="bg-[#555] text-white font-semibold text-center text-xs py-2 uppercase rounded-t border-t border-x border-black">
                  Salaries
                </div>
                <div className="overflow-x-auto border-x border-b border-black rounded-b">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="bg-[#444] text-white text-[12px] uppercase">
                        <th className="py-2 px-3 text-left border-r border-[#333]">Labour Name</th>
                        <th className="py-2 px-3 text-right w-24 border-r border-[#333]">Total Qty</th>
                        <th className="py-2 px-3 text-right w-24 border-r border-[#333]">Rate.</th>
                        <th className="py-2 px-3 text-right w-32 border-r border-[#333]">Total Amount</th>
                      </tr>
                    </thead>
                    <tbody>
                      {productionData.salaries.map((row) => (
                        <tr key={row.id} className="border-b border-black">
                          <td className="p-2 border-r border-black/85 text-left font-medium">{row.labourName || "   "}</td>
                          <td className="p-2 border-r border-black/85 text-right font-mono">{row.qty.toFixed(2)}</td>
                          <td className="p-2 border-r border-black/85 text-right font-mono">{row.rate.toFixed(2)}</td>
                          <td className="p-2 border-r border-black/85 text-right font-mono">{((row.qty || 0) * (row.rate || 0)).toFixed(2)}</td>
                        </tr>
                      ))}
                      <tr className="bg-[#777] text-white font-bold">
                        <td className="py-2 px-3 border-r border-black text-left uppercase text-[12px]">Total</td>
                        <td className="py-2 px-3 border-r border-black text-right font-mono">{salariesTotals.qty.toFixed(2)}</td>
                        <td className="py-2 px-3 border-r border-black text-right font-mono">{salariesTotals.rate.toFixed(2)}</td>
                        <td className="py-2 px-3 border-r border-black text-right font-mono">{salariesTotals.totalAmount.toFixed(2)}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                {/* PRINT VERSION OF COMBINED TOTAL FOR FIXED EXPENSES & SALARIES */}
                <div className="mt-4 p-3 border border-black rounded flex items-center justify-between font-sans">
                  <div className="text-left font-sans">
                    <span className="font-bold text-xs text-black">إجمالي المصاريف الثابتة والرواتب / Total Fixed Expenses & Salaries</span>
                  </div>
                  <div className="text-right font-mono font-bold text-sm text-black">
                    {(fixedExpensesTotals.totalAmount + salariesTotals.totalAmount).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </div>
                </div>

                {/* PRINT VERSION OF MISMATCH QTY WARNING */}
                {Math.abs(itemsTotalQty - salariesTotals.qty) >= 0.01 && (
                  <div className="mt-4 p-3 border border-red-500 bg-red-50/10 text-black space-y-1 text-right font-sans rounded" dir="rtl">
                    <div className="font-bold text-xs text-red-700">
                      ⚠️ تنبيه: عدم تطابق الكميات الإجمالية! (Quantity Mismatch Alert)
                    </div>
                    <p className="text-[11px] leading-relaxed">
                      إجمالي كمية جدول المنتجات (<span className="font-mono font-bold">{itemsTotalQty.toFixed(2)}</span>) لا يتطابق مع إجمالي كمية جدول الرواتب للعمال (<span className="font-mono font-bold">{salariesTotals.qty.toFixed(2)}</span>). يرجى مراجعة قيم المدخلات لضمان تطابق الأرقام.
                    </p>
                  </div>
                )}

              </div>

              <div className="mt-12 mb-4 flex flex-col items-center justify-end text-center">
                <span className="text-xs font-semibold text-slate-800 tracking-wider">Authorized Signature</span>
                <span className="text-slate-400 font-mono tracking-widest mt-1.5 block">-------------------------</span>
              </div>
            </div>

            {/* FORCE PAGE 2: CASH MATERIALS */}
            <div className="print-page bg-white p-12 w-full max-w-[210mm] min-h-[297mm] flex flex-col justify-start">
              <div className="space-y-8">
                
                <div className="flex items-center justify-between border-b pb-4 mb-4">
                  <SMGarmentsLogo size="sm" />
                  <div className="text-right">
                    <div className="inline-flex items-center gap-1 text-slate-700 text-xs font-mono font-semibold">
                      <span>Date:</span>
                      <span className="underline decoration-dotted block">{formatDocumentDate(docDate)}</span>
                    </div>
                  </div>
                </div>

                <div className="bg-[#555] text-white font-semibold text-center text-sm py-2.5 uppercase tracking-widest rounded-t border-t border-x border-black">
                  Cash Materials
                </div>

                <div className="overflow-x-auto border-x border-b border-black rounded-b">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="bg-[#444] text-white text-[12px] uppercase">
                        <th className="py-2 px-3 text-left border-r border-[#333]">Item Name</th>
                        <th className="py-2 px-3 text-left w-24 border-r border-[#333]">Unit</th>
                        <th className="py-2 px-3 text-right w-24 border-r border-[#333]">Qty</th>
                        <th className="py-2 px-3 text-right w-24 border-r border-[#333]">Rate.</th>
                        <th className="py-2 px-3 text-right w-32 border-r border-[#333]">Total</th>
                      </tr>
                    </thead>
                    <tbody>
                      {cashMaterialsData.materials.map((row) => (
                        <tr key={row.id} className="border-b border-black">
                          <td className="p-2 border-r border-black/85 text-left font-medium">{row.itemName || "   "}</td>
                          <td className="p-2 border-r border-black/85 text-left font-mono">{row.unit || "   "}</td>
                          <td className="p-2 border-r border-black/85 text-right font-mono">{row.qty.toFixed(2)}</td>
                          <td className="p-2 border-r border-black/85 text-right font-mono">{row.rate.toFixed(2)}</td>
                          <td className="p-2 border-r border-black/85 text-right font-mono">{((row.qty || 0) * (row.rate || 0)).toFixed(2)}</td>
                        </tr>
                      ))}
                      <tr className="bg-[#777] text-white font-bold">
                        <td className="py-2 px-3 border-r border-black text-left uppercase text-[12px]">Total</td>
                        <td className="py-2 px-4 border-r border-black text-left font-mono">0.00</td>
                        <td className="py-2 px-3 border-r border-black text-right font-mono">{materialsTotals.qty.toFixed(2)}</td>
                        <td className="py-2 px-3 border-r border-black text-right font-mono">{materialsTotals.rate.toFixed(2)}</td>
                        <td className="py-2 px-3 border-r border-black text-right font-mono">{materialsTotals.total.toFixed(2)}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>

              </div>

              <div className="mt-12 mb-4 flex flex-col items-center justify-end text-center">
                <span className="text-xs font-semibold text-slate-800 tracking-wider">Authorized Signature</span>
                <span className="text-slate-400 font-mono tracking-widest mt-1.5 block">-------------------------</span>
              </div>
            </div>

          </div>

        </main>
      </div>

      {/* Dictionary Datalists For Table Autocomplete UI */}
      <datalist id="preset-item-names">
        {presetItemNames.map((name, i) => (
          <option key={i} value={name} />
        ))}
      </datalist>

      <datalist id="preset-fixed-expenses">
        {presetFixedExpenses.map((name, i) => (
          <option key={i} value={name} />
        ))}
      </datalist>

      <datalist id="preset-labour-names">
        {presetLabourNames.map((name, i) => (
          <option key={i} value={name} />
        ))}
      </datalist>

      {/* --- CUSTOM MODALS OVERLAYS --- */}
      <AnimatePresence>
        {confirmModal && (
          <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs no-print" dir="rtl">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-xl shadow-2xl border border-slate-200 max-w-md w-full p-6 text-right overflow-hidden"
            >
              <div className="flex items-center gap-3 text-red-600 mb-4 justify-start">
                <AlertCircle className="h-6 w-6 shrink-0" />
                <h3 className="text-lg font-bold text-slate-900">{confirmModal.title}</h3>
              </div>
              <p className="text-xs sm:text-sm text-slate-600 mb-6 leading-relaxed">
                {confirmModal.message}
              </p>
              <div className="flex items-center justify-end gap-3 font-sans">
                <button
                  type="button"
                  onClick={() => setConfirmModal(null)}
                  className="px-4 py-2 border border-slate-250 text-slate-600 hover:text-slate-800 hover:bg-slate-50 rounded-lg text-xs font-semibold cursor-pointer transition"
                >
                  {confirmModal.cancelText || "إلغاء"}
                </button>
                <button
                  type="button"
                  onClick={confirmModal.onConfirm}
                  className="px-4 py-2 bg-red-655 bg-red-600 hover:bg-red-700 text-white rounded-lg text-xs font-semibold cursor-pointer shadow-sm transition"
                >
                  {confirmModal.confirmText}
                </button>
              </div>
            </motion.div>
          </div>
        )}

        {showPrintIframeModal && (
          <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs no-print" dir="rtl">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-xl shadow-2xl border border-slate-200 max-w-lg w-full p-6 text-right overflow-hidden"
            >
              <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
                <div className="flex items-center gap-2.5 text-amber-600">
                  <Printer className="h-5 w-5" />
                  <h3 className="text-base font-bold text-slate-950">تنبيه لطباعة وتحميل تقرير PDF</h3>
                </div>
                <button 
                  onClick={() => setShowPrintIframeModal(false)}
                  className="p-1 rounded-md text-slate-400 hover:bg-slate-50 hover:text-slate-600 transition"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              
              <div className="space-y-4 text-xs sm:text-sm text-slate-600 leading-relaxed">
                <p>
                  نظراً لأنك تستعرض التطبيق حالياً في نافذة معاينة مغلقة ومؤمنة (iFrame)، فإن متصفح الإنترنت يمنع فتح نافذة الطباعة الافتراضية تلقائياً لأسباب أمنية.
                </p>
                
                <div className="bg-amber-50 border border-amber-200 text-amber-950 p-3.5 rounded-xl space-y-2">
                  <span className="font-bold block text-amber-950">💡 الحل السهل والسريع للطباعة:</span>
                  <ul className="list-decimal list-inside space-y-1.5 text-xs leading-relaxed text-right">
                    <li>اضغط على زر <span className="font-bold underline text-amber-900">"فتح في نافذة جديدة" (Open in New Tab)</span> والموجود في الزاوية العلوية اليمنى من صفحة المعاينة.</li>
                    <li>بعد فتح التطبيق في المتصفح الخارجي، اضغط على زر <span className="font-bold text-amber-900">"طباعة / تصدير PDF"</span> وستظهر لك نافذة الطباعة والتصدير كملف PDF بشكل رائع ومباشر!</li>
                  </ul>
                </div>
              </div>

              <div className="flex justify-end pt-5 mt-5 border-t border-slate-100">
                <button
                  onClick={() => setShowPrintIframeModal(false)}
                  className="px-5 py-2.5 bg-slate-950 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition shadow-md cursor-pointer"
                >
                  حسناً، فهمت ذلك
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
