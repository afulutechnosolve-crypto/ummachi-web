export enum TransactionType {
  moneyIn = "moneyIn",
  moneyOut = "moneyOut",
}

export interface SheetSummary {
  id: bigint;
  name: string;
  date: string;
  totalIn: bigint;
  totalOut: bigint;
  balance: bigint;
  createdAt: bigint;
  sheetType: "kadam" | "payed";
}

export interface Entry {
  id: bigint;
  sheetId: bigint;
  description: string;
  transactionType: TransactionType;
  amount: bigint;
  createdAt: bigint;
}

export interface SupabaseSheetRow {
  app_id: number;
  name: string;
  sheet_date: string;
  sheet_type: "kadam" | "payed";
  created_at: string;
}

export interface SupabaseEntryRow {
  app_id: number;
  sheet_app_id: number;
  description: string;
  transaction_type: TransactionType;
  amount: number;
  created_at: string;
}
