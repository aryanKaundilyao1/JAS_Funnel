"use client";

import { Button, Checkbox, ModalDrawer } from "@/components/ui";

export interface SettingsDrawerProps {
  open: boolean;
  onClose: () => void;
  saveLocallyEnabled: boolean;
  onToggleSaveLocally: (enabled: boolean) => void;
  onClearStoredData: () => void;
}

/**
 * Calculator privacy & device-only persistence drawer.
 * `localStorage` persistence is strictly opt-in and disabled by default.
 */
export function SettingsDrawer({
  open,
  onClose,
  saveLocallyEnabled,
  onToggleSaveLocally,
  onClearStoredData,
}: SettingsDrawerProps) {
  return (
    <ModalDrawer
      open={open}
      onClose={onClose}
      variant="drawer"
      title="Calculator settings"
      description="Control how your calculator inputs are handled on this device."
    >
      <div className="flex flex-col justify-between gap-6">
        <div className="flex flex-col gap-4">
          <p className="text-[14px] leading-[20px] text-[#444651]">
            All calculator inputs and funnel calculations run strictly in your browser by default.
            Nothing is sent to JAS servers unless you explicitly submit a requirement or contribute
            banded research ranges.
          </p>

          <div className="p-4 rounded-[8px] bg-[#F4F3F8] border border-[#D5D6E0]">
            <Checkbox
              label="Remember inputs on this device"
              description="Stores your calculator assumptions in browser localStorage only. Never transmitted."
              checked={saveLocallyEnabled}
              onChange={(e) => onToggleSaveLocally(e.target.checked)}
            />
          </div>

          <div className="pt-2">
            <Button type="button" variant="secondary" size="sm" onClick={onClearStoredData}>
              Clear stored device data
            </Button>
          </div>
        </div>

        <div className="pt-4 border-t border-[#E5E4EC]">
          <Button type="button" variant="primary" className="w-full" onClick={onClose}>
            Done
          </Button>
        </div>
      </div>
    </ModalDrawer>
  );
}
