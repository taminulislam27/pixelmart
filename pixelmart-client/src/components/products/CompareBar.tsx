"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeftRight, X } from "lucide-react";
import { getCompareIds, clearCompare, compareEvent, MAX_COMPARE } from "@/lib/compare";

export default function CompareBar() {
  const [ids, setIds] = useState<string[]>([]);

  useEffect(() => {
    const update = () => setIds(getCompareIds());
    update();
    window.addEventListener(compareEvent, update);
    window.addEventListener("storage", update);
    return () => {
      window.removeEventListener(compareEvent, update);
      window.removeEventListener("storage", update);
    };
  }, []);

  if (!ids.length) return null;

  return (
    <div className="fixed bottom-4 left-1/2 z-50 flex -translate-x-1/2 items-center gap-3 rounded-full border border-ink bg-card py-2 pl-4 pr-2 shadow-lg">
      <span className="flex items-center gap-1.5 text-sm font-medium">
        <ArrowLeftRight size={15} />
        {ids.length}/{MAX_COMPARE} to compare
      </span>
      <button onClick={() => clearCompare()} aria-label="Clear comparison" className="rounded-full p-1 hover:bg-paper-2">
        <X size={15} />
      </button>
      <Link href="/compare" className="btn-primary px-4 py-1.5 text-xs">
        Compare now
      </Link>
    </div>
  );
}
