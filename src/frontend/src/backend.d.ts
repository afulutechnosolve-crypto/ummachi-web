import type { Principal } from "@icp-sdk/core/principal";
export interface Some<T> {
    __kind__: "Some";
    value: T;
}
export interface None {
    __kind__: "None";
}
export type Option<T> = Some<T> | None;
export interface Cell {
    value: Value;
    name: string;
}
export interface Entry {
    id: EntryId;
    transactionType: TransactionType;
    createdAt: Timestamp;
    description: string;
    sheetId: SheetId;
    amount: bigint;
}
export type EntryId = bigint;
export type Error_ = {
    __kind__: "FrontendOriginsNotConfigured";
    FrontendOriginsNotConfigured: null;
} | {
    __kind__: "MixedSsoSources";
    MixedSsoSources: {
        otherKeys: Array<string>;
        ssoKeys: Array<string>;
    };
} | {
    __kind__: "Stale";
    Stale: {
        ageNs: bigint;
    };
} | {
    __kind__: "MalformedCandid";
    MalformedCandid: null;
} | {
    __kind__: "AmbiguousAttribute";
    AmbiguousAttribute: {
        field: string;
        sources: Array<string>;
    };
} | {
    __kind__: "NoAttributes";
    NoAttributes: null;
} | {
    __kind__: "UnknownNonce";
    UnknownNonce: null;
} | {
    __kind__: "UntrustedSsoSource";
    UntrustedSsoSource: {
        domain: string;
    };
} | {
    __kind__: "MissingField";
    MissingField: string;
} | {
    __kind__: "FrontendOriginMismatch";
    FrontendOriginMismatch: {
        got: string;
        expected: Array<string>;
    };
};
export interface Result {
    hasMore: boolean;
    rows: Array<Array<Cell>>;
}
export type Result__1 = {
    __kind__: "ok";
    ok: null;
} | {
    __kind__: "err";
    err: Error_;
};
export type SheetId = bigint;
export interface SheetSummary {
    id: SheetId;
    balance: bigint;
    date: string;
    totalIn: bigint;
    name: string;
    createdAt: Timestamp;
    totalOut: bigint;
}
export type Timestamp = bigint;
export type Value = {
    __kind__: "int";
    int: bigint;
} | {
    __kind__: "nat";
    nat: bigint;
} | {
    __kind__: "float";
    float: number;
} | {
    __kind__: "bool";
    bool: boolean;
} | {
    __kind__: "null";
    null: null;
} | {
    __kind__: "text";
    text: string;
};
export enum TransactionType {
    moneyIn = "moneyIn",
    moneyOut = "moneyOut"
}
export enum UserRole {
    admin = "admin",
    user = "user",
    guest = "guest"
}
export interface backendInterface {
    addEntry(sheetId: SheetId, description: string, transactionType: TransactionType, amount: bigint): Promise<Entry | null>;
    assignCallerUserRole(user: Principal, role: UserRole): Promise<void>;
    createSheet(name: string, date: string): Promise<SheetSummary>;
    deleteEntry(entryId: EntryId): Promise<boolean>;
    deleteSheet(sheetId: SheetId): Promise<boolean>;
    execute(qJson: string): Promise<Result>;
    getApiDoc(): Promise<string>;
    getCallerUserRole(): Promise<UserRole>;
    isCallerAdmin(): Promise<boolean>;
    listEntries(sheetId: SheetId): Promise<Array<Entry>>;
    listSheets(): Promise<Array<SheetSummary>>;
    schema(): Promise<string>;
    updateEntry(entryId: EntryId, description: string, transactionType: TransactionType, amount: bigint): Promise<Entry | null>;
    updateSheet(sheetId: SheetId, name: string, date: string): Promise<SheetSummary | null>;
}
