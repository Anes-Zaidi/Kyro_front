"use client";

import { useEffect, useRef, useState } from "react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

type FieldHintProps = {
  label: string;
  children: React.ReactNode;
  autoOpenOnScroll?: boolean;
};

export function FieldHint({
  label,
  children,
  autoOpenOnScroll = true,
}: FieldHintProps) {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const autoOpened = useRef(false);

  useEffect(() => {
    if (!autoOpenOnScroll || autoOpened.current) return;
    const el = triggerRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting && !autoOpened.current) {
          autoOpened.current = true;
          setOpen(true);
        }
      },
      { threshold: 0.6 },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [autoOpenOnScroll]);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        ref={triggerRef}
        type="button"
        className="field-hint-trigger"
        aria-label={`Help: ${label}`}
      >
        ?
      </PopoverTrigger>
      <PopoverContent side="top" align="start" className="field-hint-content">
        <div className="field-hint-label">{label}</div>
        <p className="field-hint-text">{children}</p>
      </PopoverContent>
    </Popover>
  );
}

export function FieldLabel({
  htmlFor,
  label,
  hint,
  children,
}: {
  htmlFor?: string;
  label: string;
  hint?: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <div className="field-label-row">
      <label htmlFor={htmlFor} className="goal-field-label">
        {label}
      </label>
      {hint}
      {children}
    </div>
  );
}
