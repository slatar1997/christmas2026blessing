"use client";

import { useEffect, useRef, type ComponentPropsWithoutRef } from "react";

type ModalDialogProps = ComponentPropsWithoutRef<"dialog"> & {
  onDismiss: () => void;
  dismissOnBackdrop?: boolean;
};

export function ModalDialog({ onDismiss, dismissOnBackdrop = false, ...props }: ModalDialogProps) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    const origin = document.activeElement;
    dialog.showModal();

    return () => {
      dialog.close();
      if (origin instanceof HTMLElement && origin.isConnected) {
        origin.focus({ preventScroll: true });
      }
    };
  }, []);

  return (
    <dialog
      {...props}
      ref={ref}
      data-festival-dialog=""
      onClick={(event) => {
        if (!dismissOnBackdrop || event.target !== event.currentTarget) return;
        const { top, right, bottom, left } = event.currentTarget.getBoundingClientRect();
        if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) {
          onDismiss();
        }
      }}
      onCancel={(event) => {
        event.preventDefault();
        onDismiss();
      }}
    />
  );
}
