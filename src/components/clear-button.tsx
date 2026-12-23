"use client";

import { clearEverything } from "@/lib/browser-store";
import { toast } from "./toast";

export function ClearButton() {
  return (
    <button
      className="btn"
      onClick={() => {
        clearEverything();
        toast("Cleared from this browser");
      }}
    >
      Clear everything on this device
    </button>
  );
}
