import OQL "mo:caffeineai-oql";

module {
  public func _toRow(self : { #moneyIn; #moneyOut }) : OQL.Value =
    #text(
      switch (self) {
        case (#moneyIn) "moneyIn";
        case (#moneyOut) "moneyOut";
      }
    );
};
