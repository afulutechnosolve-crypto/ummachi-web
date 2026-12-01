import Map "mo:core/Map";
import Principal "mo:core/Principal";
import AccessControl "mo:caffeineai-authorization/access-control";
import MixinAuthorization "mo:caffeineai-authorization/MixinAuthorization";
import Expose "mo:caffeineai-oql/Expose";
import OQL "mo:caffeineai-oql";
import MapEntity "mo:caffeineai-oql/MapEntity";
import Entity "mo:caffeineai-oql/Entity";
import RecordValue "mo:caffeineai-oql/RecordValue";
import NatValue "mo:caffeineai-oql/NatValue";
import TextValue "mo:caffeineai-oql/TextValue";
import PrincipalValue "mo:caffeineai-oql/PrincipalValue";
import IntValue "mo:caffeineai-oql/IntValue";
import TransactionTypeValue "types/TransactionTypeValue";
import Types "types/ledger";
import LedgerApi "mixins/ledger-api";
import ApiDocMixin "mixins/api-doc";

actor {
  let accessControlState : AccessControl.AccessControlState;
  let state : Types.LedgerState;
  let sheets : Map.Map<Types.SheetId, Types.Sheet>;
  let entries : Map.Map<Types.EntryId, Types.Entry>;

  transient let anyPrincipal = Principal.fromText("aaaaa-aa");

  func ownsSheet(caller : Principal, sheetId : OQL.Value) : Bool {
    switch (sheetId) {
      case (#nat id) {
        switch (sheets.get(id)) {
          case (?sheet) { sheet.owner == caller };
          case null { false };
        };
      };
      case _ { false };
    };
  };

  include MixinAuthorization(accessControlState, null);
  include LedgerApi(accessControlState, state, sheets, entries);
  include ApiDocMixin();
  include Expose({
    entities = [
      sheets.toEntity("sheet", "Sheet", "id")
        .sample({ id = 0; owner = anyPrincipal; name = ""; date = ""; createdAt = 0 })
        .ownedBy("owner")
        .scopedPerUser()
        .build(),
      entries.toEntity("entry", "Entry", "id")
        .sample({ id = 0; sheetId = 0; description = ""; transactionType = #moneyIn; amount = 0; createdAt = 0 })
        .ownedByWith("sheetId", ownsSheet)
        .controllerOrScoped()
        .build(),
    ];
  });
};
