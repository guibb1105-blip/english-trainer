"use client";

import { useEffect, useState } from "react";
import { getAllItems, getAllReviewStates } from "@/lib/storage/db";
import { LearningItem, ReviewState } from "@/types/learning";
import styles from "./page.module.css";

type FilterType = "all" | "new" | "learning" | "reviewing" | "mastered";
type DomainFilter = "all" | "general" | "logistics" | "daily" | "business" | "listening";

export default function LibraryPage() {
  const [items, setItems] = useState<LearningItem[]>([]);
  const [reviewStates, setReviewStates] = useState<Map<string, ReviewState>>(
    new Map()
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [filterStatus, setFilterStatus] = useState<FilterType>("all");
  const [filterDomain, setFilterDomain] = useState<DomainFilter>("all");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadData() {
      const [allItems, allStates] = await Promise.all([
        getAllItems(),
        getAllReviewStates(),
      ]);

      setItems(allItems);
      setReviewStates(new Map(allStates.map((s) => [s.item_id, s])));
      setLoading(false);
    }

    loadData();
  }, []);

  const filteredItems = items.filter((item) => {
    // Search filter
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      if (
        !item.text_en.toLowerCase().includes(query) &&
        !item.text_zh.includes(query)
      ) {
        return false;
      }
    }

    // Status filter
    if (filterStatus !== "all") {
      const state = reviewStates.get(item.id);
      if (filterStatus === "new" && state) return false;
      if (filterStatus !== "new" && (!state || state.status !== filterStatus)) {
        return false;
      }
    }

    // Domain filter
    if (filterDomain !== "all" && item.domain !== filterDomain) {
      return false;
    }

    return true;
  });

  const getStatusLabel = (item: LearningItem) => {
    const state = reviewStates.get(item.id);
    if (!state) return "新词";
    switch (state.status) {
      case "learning":
        return "学习中";
      case "reviewing":
        return "复习中";
      case "mastered":
        return "已掌握";
      default:
        return "新词";
    }
  };

  const getStatusClass = (item: LearningItem) => {
    const state = reviewStates.get(item.id);
    if (!state) return styles.statusNew;
    switch (state.status) {
      case "learning":
        return styles.statusLearning;
      case "reviewing":
        return styles.statusReviewing;
      case "mastered":
        return styles.statusMastered;
      default:
        return styles.statusNew;
    }
  };

  if (loading) {
    return <div className={styles.loading}>加载中...</div>;
  }

  return (
    <div className={styles.container}>
      <header className={styles.header}>
        <h1>📖 词句库</h1>
        <p className={styles.subtitle}>共 {items.length} 条</p>
      </header>

      <div className={styles.searchArea}>
        <input
          type="text"
          className={styles.searchInput}
          placeholder="搜索英文或中文..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
      </div>

      <div className={styles.filters}>
        <select
          className={styles.filterSelect}
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value as FilterType)}
        >
          <option value="all">全部状态</option>
          <option value="new">新词</option>
          <option value="learning">学习中</option>
          <option value="reviewing">复习中</option>
          <option value="mastered">已掌握</option>
        </select>

        <select
          className={styles.filterSelect}
          value={filterDomain}
          onChange={(e) => setFilterDomain(e.target.value as DomainFilter)}
        >
          <option value="all">全部分类</option>
          <option value="logistics">物流</option>
          <option value="daily">日常</option>
          <option value="business">商务</option>
          <option value="general">通用</option>
          <option value="listening">听力</option>
        </select>
      </div>

      <div className={styles.itemList}>
        {filteredItems.length === 0 ? (
          <div className={styles.empty}>没有找到匹配的词句</div>
        ) : (
          filteredItems.map((item) => (
            <div key={item.id} className={styles.itemCard}>
              <div className={styles.itemHeader}>
                <span className={`${styles.status} ${getStatusClass(item)}`}>
                  {getStatusLabel(item)}
                </span>
                <span className={styles.domain}>{item.domain}</span>
              </div>
              <div className={styles.itemText}>{item.text_en}</div>
              <div className={styles.itemZh}>{item.text_zh}</div>
              <div className={styles.itemMeta}>
                <span>{item.type}</span>
                {item.cefr_level && <span>CEFR: {item.cefr_level}</span>}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}