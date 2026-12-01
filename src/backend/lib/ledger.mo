import Map "mo:core/Map";
import Nat "mo:core/Nat";
import Time "mo:core/Time";
import Types "../types/ledger";

module {
  public func listSheets(
    sheets : Map.Map<Types.SheetId, Types.Sheet>,
    entries : Map.Map<Types.EntryId, Types.Entry>,
    caller : Principal,
  ) : [Types.SheetSummary] {
    let owned = sheets.values().filter(func s = s.owner == caller).toArray();
    let sorted = owned.sort(func (a, b) = Nat.compare(b.id, a.id));
    sorted.map(func s = summarize(s, entries));
  };

  public func createSheet(
    state : Types.LedgerState,
    sheets : Map.Map<Types.SheetId, Types.Sheet>,
    caller : Principal,
    name : Text,
    date : Text,
  ) : Types.SheetSummary {
    let id = state.nextSheetId;
    state.nextSheetId := id + 1;
    let sheet : Types.Sheet = {
      id;
      owner = caller;
      name;
      date;
      createdAt = Time.now();
    };
    sheets.add(id, sheet);
    { id; name; date; createdAt = sheet.createdAt; totalIn = 0; totalOut = 0; balance = 0 };
  };

  public func updateSheet(
    sheets : Map.Map<Types.SheetId, Types.Sheet>,
    caller : Principal,
    sheetId : Types.SheetId,
    name : Text,
    date : Text,
  ) : ?Types.SheetSummary {
    switch (sheets.get(sheetId)) {
      case (?sheet) {
        if (sheet.owner != caller) { return null };
        let updated : Types.Sheet = { sheet with name; date };
        sheets.add(sheetId, updated);
        ?{ id = updated.id; name = updated.name; date = updated.date; createdAt = updated.createdAt; totalIn = 0; totalOut = 0; balance = 0 };
      };
      case null { null };
    };
  };

  public func deleteSheet(
    sheets : Map.Map<Types.SheetId, Types.Sheet>,
    entries : Map.Map<Types.EntryId, Types.Entry>,
    caller : Principal,
    sheetId : Types.SheetId,
  ) : Bool {
    switch (sheets.get(sheetId)) {
      case (?sheet) {
        if (sheet.owner != caller) { return false };
        let snapshot = entries.values().toArray();
        for (e in snapshot.values()) {
          if (e.sheetId == sheetId) { entries.remove(e.id) };
        };
        sheets.remove(sheetId);
        true;
      };
      case null { false };
    };
  };

  public func listEntries(
    sheets : Map.Map<Types.SheetId, Types.Sheet>,
    entries : Map.Map<Types.EntryId, Types.Entry>,
    caller : Principal,
    sheetId : Types.SheetId,
  ) : [Types.Entry] {
    switch (sheets.get(sheetId)) {
      case (?sheet) {
        if (sheet.owner != caller) { return [] };
        let owned = entries.values().filter(func e = e.sheetId == sheetId).toArray();
        owned.sort(func (a, b) = Nat.compare(b.id, a.id));
      };
      case null { [] };
    };
  };

  public func addEntry(
    state : Types.LedgerState,
    sheets : Map.Map<Types.SheetId, Types.Sheet>,
    entries : Map.Map<Types.EntryId, Types.Entry>,
    caller : Principal,
    sheetId : Types.SheetId,
    description : Text,
    transactionType : Types.TransactionType,
    amount : Nat,
  ) : ?Types.Entry {
    switch (sheets.get(sheetId)) {
      case (?sheet) {
        if (sheet.owner != caller) { return null };
        let id = state.nextEntryId;
        state.nextEntryId := id + 1;
        let entry : Types.Entry = {
          id;
          sheetId;
          description;
          transactionType;
          amount;
          createdAt = Time.now();
        };
        entries.add(id, entry);
        ?entry;
      };
      case null { null };
    };
  };

  public func updateEntry(
    sheets : Map.Map<Types.SheetId, Types.Sheet>,
    entries : Map.Map<Types.EntryId, Types.Entry>,
    caller : Principal,
    entryId : Types.EntryId,
    description : Text,
    transactionType : Types.TransactionType,
    amount : Nat,
  ) : ?Types.Entry {
    switch (entries.get(entryId)) {
      case (?entry) {
        switch (sheets.get(entry.sheetId)) {
          case (?sheet) {
            if (sheet.owner != caller) { return null };
            let updated : Types.Entry = { entry with description; transactionType; amount };
            entries.add(entryId, updated);
            ?updated;
          };
          case null { null };
        };
      };
      case null { null };
    };
  };

  public func deleteEntry(
    sheets : Map.Map<Types.SheetId, Types.Sheet>,
    entries : Map.Map<Types.EntryId, Types.Entry>,
    caller : Principal,
    entryId : Types.EntryId,
  ) : Bool {
    switch (entries.get(entryId)) {
      case (?entry) {
        switch (sheets.get(entry.sheetId)) {
          case (?sheet) {
            if (sheet.owner != caller) { return false };
            entries.remove(entryId);
            true;
          };
          case null { false };
        };
      };
      case null { false };
    };
  };

  func summarize(
    sheet : Types.Sheet,
    entries : Map.Map<Types.EntryId, Types.Entry>,
  ) : Types.SheetSummary {
    var totalIn : Nat = 0;
    var totalOut : Nat = 0;
    for (e in entries.values()) {
      if (e.sheetId == sheet.id) {
        switch (e.transactionType) {
          case (#moneyIn) { totalIn += e.amount };
          case (#moneyOut) { totalOut += e.amount };
        };
      };
    };
    {
      id = sheet.id;
      name = sheet.name;
      date = sheet.date;
      createdAt = sheet.createdAt;
      totalIn;
      totalOut;
      balance = totalIn.toInt() - totalOut.toInt();
    };
  };
};
