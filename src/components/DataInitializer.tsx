"use client";

import { useEffect, useState } from "react";
import { isDataInitialized, addItems } from "@/lib/storage/db";
import itemsLogistics from "@/data/seed/items.logistics.json";
import { LearningItem } from "@/types/learning";

export default function DataInitializer({
  children,
}: {
  children: React.ReactNode;
}) {
  const [initialized, setInitialized] = useState(false);

  useEffect(() => {
    async function init() {
      const alreadyInitialized = await isDataInitialized();

      if (!alreadyInitialized) {
        // Import seed data
        const items = itemsLogistics as LearningItem[];
        await addItems(items);
        console.log(`Initialized with ${items.length} items`);
      }

      setInitialized(true);
    }

    init();
  }, []);

  if (!initialized) {
    return (
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          height: "100vh",
          fontSize: "16px",
          color: "#6b7280",
        }}
      >
        加载数据中...
      </div>
    );
  }

  return <>{children}</>;
}