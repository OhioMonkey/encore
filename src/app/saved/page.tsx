import type { Metadata } from "next";
import { SavedView } from "@/components/saved-view";

export const metadata: Metadata = { title: "Saved" };

export default function SavedPage() {
  return (
    <>
      <h1>Saved</h1>
      <p className="mb-6 mt-2 text-lg text-soft">
        Your list and checkmarks stay on this device. Nobody else can see them unless they use it too.
      </p>
      <SavedView />
    </>
  );
}
