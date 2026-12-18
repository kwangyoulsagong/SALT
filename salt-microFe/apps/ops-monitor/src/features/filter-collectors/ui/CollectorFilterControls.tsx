import { forwardRef } from "react";

import { SearchField } from "@repo/ui/searchField";
import { SegmentedControl } from "@repo/ui/segmentedControl";

import { ViewMode } from "../model/filter";
import { FILTER_MESSAGES } from "../model/messages";
import * as s from "./filter.css";

export interface CollectorSearchProps {
  value: string;
  onChange: (value: string) => void;
}

/** 머리 찾기 칸 — `/` 로 온다 */
export const CollectorSearch = forwardRef<HTMLInputElement, CollectorSearchProps>(function CollectorSearch(
  { value, onChange },
  ref,
) {
  return (
    <div className={s.search}>
      <SearchField
        ref={ref}
        value={value}
        onChange={onChange}
        label={FILTER_MESSAGES.searchLabel}
        placeholder={FILTER_MESSAGES.searchPlaceholder}
        className={s.field}
      />
      {value ? null : (
        <kbd className={s.kbd} aria-hidden="true">
          {FILTER_MESSAGES.shortcutHint}
        </kbd>
      )}
    </div>
  );
});
CollectorSearch.displayName = "CollectorSearch";

export interface ViewModeSwitchProps {
  value: ViewMode;
  onChange: (value: ViewMode) => void;
}

/** 전체 · 문제만 — `p` 로도 바꾼다 */
export const ViewModeSwitch = ({ value, onChange }: ViewModeSwitchProps) => (
  <SegmentedControl
    options={FILTER_MESSAGES.views.map((v) => ({ value: v.value, label: v.label }))}
    value={value}
    onChange={onChange}
    label={FILTER_MESSAGES.viewLabel}
  />
);
