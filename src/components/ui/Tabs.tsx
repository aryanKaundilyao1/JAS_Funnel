"use client";

import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";

export interface TabItem {
  id: string;
  label: string;
  content: ReactNode;
  disabled?: boolean;
}

export interface TabsProps {
  items: readonly TabItem[];
  defaultTabId?: string;
  activeTabId?: string;
  onTabChange?: (tabId: string) => void;
  ariaLabel?: string;
  className?: string;
}

export function Tabs({
  items,
  defaultTabId,
  activeTabId,
  onTabChange,
  ariaLabel = "Section tabs",
  className = "",
}: TabsProps) {
  const baseId = useId();
  const [internalTabId, setInternalTabId] = useState<string>(
    defaultTabId ?? items[0]?.id ?? "",
  );
  const currentTabId = activeTabId ?? internalTabId;
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  function selectTab(tabId: string) {
    if (activeTabId === undefined) {
      setInternalTabId(tabId);
    }
    onTabChange?.(tabId);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const enabledIndices = items
      .map((item, idx) => (!item.disabled ? idx : -1))
      .filter((idx) => idx !== -1);
    if (enabledIndices.length === 0) return;

    const currentPos = enabledIndices.indexOf(index);
    let nextIndex: number | undefined;

    if (event.key === "ArrowRight") {
      nextIndex = enabledIndices[(currentPos + 1) % enabledIndices.length];
    } else if (event.key === "ArrowLeft") {
      nextIndex =
        enabledIndices[(currentPos - 1 + enabledIndices.length) % enabledIndices.length];
    } else if (event.key === "Home") {
      nextIndex = enabledIndices[0];
    } else if (event.key === "End") {
      nextIndex = enabledIndices[enabledIndices.length - 1];
    }

    if (nextIndex !== undefined) {
      event.preventDefault();
      const target = items[nextIndex];
      if (target) {
        selectTab(target.id);
        tabRefs.current[nextIndex]?.focus();
      }
    }
  }

  return (
    <div className={className}>
      <div
        role="tablist"
        aria-label={ariaLabel}
        className="flex flex-wrap gap-1 border-b border-[#D5D6E0]"
      >
        {items.map((item, index) => {
          const selected = item.id === currentTabId;
          const tabDomId = `${baseId}-tab-${item.id}`;
          const panelDomId = `${baseId}-panel-${item.id}`;

          return (
            <button
              key={item.id}
              ref={(el) => {
                tabRefs.current[index] = el;
              }}
              id={tabDomId}
              type="button"
              role="tab"
              aria-selected={selected}
              aria-controls={panelDomId}
              tabIndex={selected ? 0 : -1}
              disabled={item.disabled}
              onClick={() => selectTab(item.id)}
              onKeyDown={(e) => handleKeyDown(e, index)}
              className={`min-h-[44px] px-4 py-2 font-sans text-[14px] font-bold border-b-2 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F3B8F] disabled:opacity-50 ${
                selected
                  ? "border-[#1F3B8F] text-[#1F3B8F]"
                  : "border-transparent text-[#444651] hover:text-[#1A1B21]"
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      {items.map((item) => {
        const selected = item.id === currentTabId;
        const tabDomId = `${baseId}-tab-${item.id}`;
        const panelDomId = `${baseId}-panel-${item.id}`;

        return (
          <div
            key={item.id}
            id={panelDomId}
            role="tabpanel"
            aria-labelledby={tabDomId}
            hidden={!selected}
            className="pt-4"
          >
            {selected ? item.content : null}
          </div>
        );
      })}
    </div>
  );
}
