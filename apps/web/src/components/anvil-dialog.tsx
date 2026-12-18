"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

export function AnvilDialog({ title, children, onClose, inspector = false }: {
  title: string;
  children: ReactNode;
  onClose: () => void;
  inspector?: boolean;
}): React.ReactElement {
  const ref = useRef<HTMLDialogElement>(null);
  const [width, setWidth] = useState(480);

  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    dialog?.querySelector<HTMLElement>("[data-dialog-initial-focus]")?.focus();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-label={title}
      style={inspector ? { "--anvil-inspector-width": `${width}px` } as CSSProperties : undefined}
      className={inspector ? "anvil-dialog anvil-inspector" : "anvil-dialog"}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      <header className="anvil-dialog-header">
        <h2>{title}</h2>
        {inspector && <label>Width
          <input type="range" min={360} max={640} step={20} value={width}
            aria-label="Inspector width" aria-valuetext={`${width} pixels`}
            onChange={(event) => setWidth(event.target.valueAsNumber)} />
        </label>}
        <button type="button" className="anvil-control" onClick={onClose}>Close</button>
      </header>
      <div className="anvil-dialog-body">{children}</div>
    </dialog>
  );
}
