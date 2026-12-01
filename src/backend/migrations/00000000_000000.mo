import Map "mo:core/Map";
import AccessControl "mo:caffeineai-authorization/access-control";

module {
  type TransactionType = {
    #moneyIn;
    #moneyOut;
  };

  type Sheet = {
    id : Nat;
    owner : Principal;
    name : Text;
    date : Text;
    createdAt : Int;
  };

  type Entry = {
    id : Nat;
    sheetId : Nat;
    description : Text;
    transactionType : TransactionType;
    amount : Nat;
    createdAt : Int;
  };

  type LedgerState = {
    var nextSheetId : Nat;
    var nextEntryId : Nat;
  };

  public type OldActor = {};
  public type NewActor = {
    accessControlState : AccessControl.AccessControlState;
    state : LedgerState;
    sheets : Map.Map<Nat, Sheet>;
    entries : Map.Map<Nat, Entry>;
  };

  public func migration(_ : OldActor) : NewActor {
    {
      accessControlState = AccessControl.initState();
      state = { var nextSheetId = 0; var nextEntryId = 0 };
      sheets = Map.empty();
      entries = Map.empty();
    };
  };
};
