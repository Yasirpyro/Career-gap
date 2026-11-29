"use client";
import { Button } from "./ui/button";
export function PrintReport() {
  function printReport() {
    const details = Array.from(
      document.querySelectorAll<HTMLDetailsElement>("details"),
    );
    const states = details.map((detail) => detail.open);
    details.forEach((detail) => {
      detail.open = true;
    });
    window.addEventListener(
      "afterprint",
      () =>
        details.forEach((detail, index) => {
          detail.open = states[index];
        }),
      { once: true },
    );
    window.print();
  }
  return (
    <Button variant="secondary" className="no-print" onClick={printReport}>
      Print / Save PDF
    </Button>
  );
}
