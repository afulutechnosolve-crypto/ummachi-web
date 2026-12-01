import Common "common";

module {
  public type SheetId = Common.SheetId;
  public type EntryId = Common.EntryId;
  public type Timestamp = Common.Timestamp;

  public type TransactionType = {
    #moneyIn;
    #moneyOut;
  };

  public type Sheet = {
    id : SheetId;
    owner : Principal;
    name : Text;
    date : Text;
    createdAt : Timestamp;
  };

  public type Entry = {
    id : EntryId;
    sheetId : SheetId;
    description : Text;
    transactionType : TransactionType;
    amount : Nat;
    createdAt : Timestamp;
  };

  public type SheetSummary = {
    id : SheetId;
    name : Text;
    date : Text;
    createdAt : Timestamp;
    totalIn : Nat;
    totalOut : Nat;
    balance : Int;
  };

  public type LedgerState = {
    var nextSheetId : Nat;
    var nextEntryId : Nat;
  };
};
