import Map "mo:core/Map";
import Runtime "mo:core/Runtime";
import AccessControl "mo:caffeineai-authorization/access-control";
import Types "../types/ledger";
import LedgerLib "../lib/ledger";

mixin (
  accessControlState : AccessControl.AccessControlState,
  state : Types.LedgerState,
  sheets : Map.Map<Types.SheetId, Types.Sheet>,
  entries : Map.Map<Types.EntryId, Types.Entry>,
) {
  func requireSignedIn(caller : Principal) {
    if (caller.isAnonymous()) {
      Runtime.trap("Sign in to use the ledger");
    };
  };

  func validateSheet(name : Text, date : Text) {
    if (name.trim(#text " ") == "") {
      Runtime.trap("Sheet name cannot be empty");
    };
    if (date.trim(#text " ") == "") {
      Runtime.trap("Sheet date cannot be empty");
    };
  };

  func validateEntry(description : Text, amount : Nat) {
    if (description.trim(#text " ") == "") {
      Runtime.trap("Description cannot be empty");
    };
    if (amount == 0) {
      Runtime.trap("Amount must be greater than zero");
    };
  };

  public query ({ caller }) func listSheets() : async [Types.SheetSummary] {
    ignore accessControlState;
    requireSignedIn(caller);
    LedgerLib.listSheets(sheets, entries, caller);
  };

  public shared ({ caller }) func createSheet(name : Text, date : Text) : async Types.SheetSummary {
    ignore accessControlState;
    requireSignedIn(caller);
    validateSheet(name, date);
    LedgerLib.createSheet(state, sheets, caller, name, date);
  };

  public shared ({ caller }) func updateSheet(sheetId : Types.SheetId, name : Text, date : Text) : async ?Types.SheetSummary {
    ignore accessControlState;
    requireSignedIn(caller);
    validateSheet(name, date);
    LedgerLib.updateSheet(sheets, caller, sheetId, name, date);
  };

  public shared ({ caller }) func deleteSheet(sheetId : Types.SheetId) : async Bool {
    ignore accessControlState;
    requireSignedIn(caller);
    LedgerLib.deleteSheet(sheets, entries, caller, sheetId);
  };

  public query ({ caller }) func listEntries(sheetId : Types.SheetId) : async [Types.Entry] {
    ignore accessControlState;
    requireSignedIn(caller);
    LedgerLib.listEntries(sheets, entries, caller, sheetId);
  };

  public shared ({ caller }) func addEntry(
    sheetId : Types.SheetId,
    description : Text,
    transactionType : Types.TransactionType,
    amount : Nat,
  ) : async ?Types.Entry {
    ignore accessControlState;
    requireSignedIn(caller);
    validateEntry(description, amount);
    LedgerLib.addEntry(state, sheets, entries, caller, sheetId, description, transactionType, amount);
  };

  public shared ({ caller }) func updateEntry(
    entryId : Types.EntryId,
    description : Text,
    transactionType : Types.TransactionType,
    amount : Nat,
  ) : async ?Types.Entry {
    ignore accessControlState;
    requireSignedIn(caller);
    validateEntry(description, amount);
    LedgerLib.updateEntry(sheets, entries, caller, entryId, description, transactionType, amount);
  };

  public shared ({ caller }) func deleteEntry(entryId : Types.EntryId) : async Bool {
    ignore accessControlState;
    requireSignedIn(caller);
    LedgerLib.deleteEntry(sheets, entries, caller, entryId);
  };
};
