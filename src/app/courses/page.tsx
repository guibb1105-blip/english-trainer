"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { getItemsByDomain } from "@/lib/storage/db";
import { LearningItem } from "@/types/learning";
import styles from "./page.module.css";

const courseConfig = [
  {
    id: "logistics",
    name: "国际物流英语",
    description: "物流报价、派送、异常件沟通",
    icon: "🚢",
    domain: "logistics" as const,
  },
  {
    id: "daily",
    name: "日常英语",
    description: "日常生活常用表达",
    icon: "🏠",
    domain: "daily" as const,
  },
  {
    id: "business",
    name: "商务沟通",
    description: "邮件、报价、协商",
    icon: "💼",
    domain: "business" as const,
  },
  {
    id: "general",
    name: "通用高频词",
    description: "高频词汇和短语",
    icon: "📝",
    domain: "general" as const,
  },
];

export default function CoursesPage() {
  const [courseStats, setCourseStats] = useState<
    Record<string, { total: number; learned: number }>
  >({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadCourseStats() {
      const stats: Record<string, { total: number; learned: number }> = {};

      for (const course of courseConfig) {
        const items = await getItemsByDomain(course.domain);
        // For now, just count total - learned calculation would need review state
        stats[course.id] = {
          total: items.length,
          learned: 0,
        };
      }

      setCourseStats(stats);
      setLoading(false);
    }

    loadCourseStats();
  }, []);

  if (loading) {
    return <div className={styles.loading}>加载中...</div>;
  }

  return (
    <div className={styles.container}>
      <header className={styles.header}>
        <h1>📚 课程</h1>
        <p className={styles.subtitle}>选择学习内容</p>
      </header>

      <div className={styles.courseList}>
        {courseConfig.map((course) => (
          <Link
            key={course.id}
            href={`/learn?domain=${course.domain}`}
            className={styles.courseCard}
          >
            <div className={styles.courseIcon}>{course.icon}</div>
            <div className={styles.courseInfo}>
              <h3>{course.name}</h3>
              <p>{course.description}</p>
              <span className={styles.courseCount}>
                {courseStats[course.id]?.total || 0} 条学习项
              </span>
            </div>
            <div className={styles.arrow}>›</div>
          </Link>
        ))}
      </div>

      <div className={styles.tip}>
        <p>💡 从课程进入后将随机抽取10道题进行学习</p>
      </div>
    </div>
  );
}