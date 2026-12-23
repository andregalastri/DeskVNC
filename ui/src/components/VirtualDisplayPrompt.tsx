import type { ReactNode } from "react";
import { Dialog } from "./primitives";

export function VirtualDisplayPrompt({ onChoose, onCancel }: {
  onChoose: (enabled: boolean) => void;
  onCancel: () => void;
}): ReactNode {
  return (
    <Dialog title="Use virtual display?" onClose={onCancel} width={480}>
      <div className="space-y-4 p-4">
        <p>Would you like to connect using a virtual display?</p>
        <p className="text-sm text-secondary">
          The UltraVNC virtual display driver must be installed on the remote computer.
        </p>
        <div className="flex justify-end gap-2">
          <button type="button" className="btn-secondary" onClick={() => onChoose(false)}>
            Connect normally
          </button>
          <button type="button" className="btn-primary" data-autofocus onClick={() => onChoose(true)}>
            Use virtual display
          </button>
        </div>
      </div>
    </Dialog>
  );
}
