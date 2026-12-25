import React from "react";
import { ReviewCardsScreen } from "../../screens/ReviewCardsScreen";
import { useFocusKey } from "../../components/useFocusKey";

export default function ReviewCardsRoute() {
  return <ReviewCardsScreen focusKey={useFocusKey()} />;
}
