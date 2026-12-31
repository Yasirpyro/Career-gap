"use client";

import { useEffect, useState } from "react";
import { ThinkingOrb, type OrbState } from "thinking-orbs";

export function ThinkingStatus({
  label,
  state,
}: {
  label: string;
  state: OrbState;
}) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => setVisible(true), 2000);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <>
      {visible && (
        <ThinkingOrb
          aria-hidden="true"
          size={20}
          state={state}
          theme="light"
        />
      )}
      {label}
    </>
  );
}
