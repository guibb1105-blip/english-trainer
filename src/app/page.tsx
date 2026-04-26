"use client";

import { useEffect, useState } from "react";
import { getStats, getStreakDays, isDataInitialized } from "@/lib/storage/db";
import styles from "./page.module.css";

interface Stats {
  totalItems: number;
  newCount: number;
  learningCount: number;
  reviewingCount: number;
  masteredCount: number;
  todayReviewCount: number;
}

export default function Home() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [streak, setStreak] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadStats() {
      try {
        const [statsData, streakData] = await Promise.all([
          getStats(),
          getStreakDays(),
        ]);
        setStats(statsData);
        setStreak(streakData);
      } catch (error) {
        console.error("Failed to load stats:", error);
      } finally {
        setLoading(false);
      }
    }
    loadStats();
  }, []);

  if (loading) {
    return <div className={styles.loading}>加载中...</div>;
  }

  const totalLearned = stats
    ? stats.totalItems - stats.newCount
    : 0;

  return (
    <div className={styles.container}>
      <header className={styles.header}>
        <h1>📚 English Trainer</h1>
        <p className={styles.subtitle}>国际物流英语学习</p>
      </header>

      <div className={styles.streakCard}>
        <div className={styles.streakNumber}>{streak}</div>
        <div className={styles.streakLabel}>连续学习天数</div>
      </div>

      <div className={styles.statsGrid}>
        <div className={styles.statCard}>
          <div className={styles.statValue}>{stats?.todayReviewCount || 0}</div>
          <div className={styles.statLabel}>今日待复习</div>
        </div>
        <div className={styles.statCard}>
          <div className={styles.statValue}>{totalLearned}</div>
          <div className={styles.statLabel}>已学词句</div>
        </div>
        <div className={styles.statCard}>
          <div className={styles.statValue}>{stats?.totalItems || 0}</div>
          <div className={styles.statLabel}>词库总数</div>
        </div>
        <div className={styles.statCard}>
          <div className={styles.statValue}>{stats?.masteredCount || 0}</div>
          <div className={styles.statLabel}>已掌握</div>
        </div>
      </div>

      <div className={styles.quickActions}>
        <h2>快捷操作</h2>
        <div className={styles.actionButtons}>
          <a href="/learn" className={styles.actionBtn}>
            ✏️ 开始学习
          </a>
          <a href="/review" className={styles.actionBtn}>
            🔄 复习 ({stats?.todayReviewCount || 0})
          </a>
          <a href="/courses" className={styles.actionBtn}>
            📚 选择课程
          </a>
        </div>
      </div>

      {stats && stats.totalItems === 0 && (
        <div className={styles.emptyTip}>
          <p>词库为空，请先在设置页导入词库，或联系开发者添加初始数据。</p>
        </div>
      )}
    </div>
  );
}