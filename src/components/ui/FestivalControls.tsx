import { LoaderCircle } from "lucide-react";
import type { ComponentPropsWithoutRef, ReactNode } from "react";

export function IconButton({ label, children, className = "", type = "button", ...props }: ComponentPropsWithoutRef<"button"> & { label: string }) {
  return (
    <button {...props} type={type} aria-label={label} className={`festival-icon-button ${className}`}>
      {children}
      <span className="festival-tooltip" aria-hidden="true">{label}</span>
    </button>
  );
}

export function LoadingSpinner() {
  return <LoaderCircle aria-hidden="true" size={16} className="shrink-0 motion-safe:animate-spin" />;
}

export function Feedback({ children, tone = "info" }: { children: ReactNode; tone?: "info" | "success" | "error" }) {
  return <p role={tone === "error" ? "alert" : "status"} data-tone={tone} className="festival-feedback">{children}</p>;
}


export function ToastNotification({ children }: { children: ReactNode }) {
  return <div className="festival-toast"><Feedback tone="success">{children}</Feedback></div>;
}
