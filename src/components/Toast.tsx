"use client";

import React, { useEffect, useState } from "react";
import { useStore } from "@/store/useStore";

export function Toast() {
  const toast = useStore((s) => s.toast);
  const clearToast = useStore((s) => s.clearToast);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!toast) {
      setVisible(false);
      return;
    }
    setVisible(true);
    const hideTimer = setTimeout(() => setVisible(false), 2000);
    const clearTimer = setTimeout(() => clearToast(toast.id), 2350);
    return () => {
      clearTimeout(hideTimer);
      clearTimeout(clearTimer);
    };
  }, [toast, clearToast]);

  if (!toast) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      style={{
        position: "fixed",
        top: 80,
        left: "50%",
        transform: `translate(-50%, ${visible ? "0px" : "-14px"})`,
        opacity: visible ? 1 : 0,
        transition: "transform 0.35s var(--ease-out-expo), opacity 0.25s ease",
        zIndex: 85,
        pointerEvents: "none",
        display: "inline-flex",
        alignItems: "center",
        gap: 10,
        padding: "10px 18px",
        borderRadius: 999,
        backgroundColor: "var(--ink)",
        color: "#f2ece1",
        fontSize: 13,
        fontWeight: 600,
        boxShadow: "0 12px 28px rgba(0, 0, 0, 0.25)",
        maxWidth: "calc(100vw - 24px)",
        whiteSpace: "nowrap",
        overflow: "hidden",
        textOverflow: "ellipsis",
      }}
    >
      <span
        style={{
          width: 8,
          height: 8,
          borderRadius: 999,
          backgroundColor: "var(--accent)",
          flexShrink: 0,
        }}
      />
      <span>{toast.message}</span>
    </div>
  );
}
