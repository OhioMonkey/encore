import type { Metadata } from "next";
import { BrowseView } from "@/components/browse-view";

export const metadata: Metadata = { title: "Browse" };

export default function BrowsePage() {
  return (
    <>
      <h1 className="mb-6">Browse everything</h1>
      <BrowseView />
    </>
  );
}
