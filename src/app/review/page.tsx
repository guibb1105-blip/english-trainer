"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import {
  getDueReviewItems,
  getItemById,
  addReviewLog,
} from "@/lib/storage/db";
import { LearningItem, ReviewState } from "@/types/learning";
import { updateReviewAfterAnswer } from "@/lib/srs/algorithm";
import styles from "./page.module.css";

export default function ReviewPage() {
  const [reviewItems, setReviewItems] = useState<
    { state: ReviewState; item: LearningItem }[]
  >([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [showResult, setShowResult] = useState(false);
  const [loading, setLoading] = useState(true);
  const [finished, setFinished] = useState(false);
  const [resultCounts, setResultCounts] = useState({
    again: 0,
    hard: 0,
    good: 0,
    easy: 0,
  });

  useEffect(() => {
    async function loadReviewItems() {
      const dueStates = await getDueReviewItems(20);

      const itemsWithState = await Promise.all(
        dueStates.map(async (state) => {
          const item = await getItemById(state.item_id);
          return item ? { state, item } : null;
        })
      );

      const validItems = itemsWithState.filter(Boolean) as {
        state: ReviewState;
        item: LearningItem;
      }[];

      setReviewItems(validItems);
      setLoading(false);
    }

    loadReviewItems();
  }, []);

  const current = reviewItems[currentIndex];

  const handleResult = useCallback(
    async (result: "again" | "hard" | "good" | "easy") => {
      if (!current || showResult) return;

      setShowResult(true);

      const isCorrect = result === "good" || result === "easy";

      // Save review log
      const log = {
        id: crypto.randomUUID(),
        item_id: current.item.id,
        exercise_id: "",
        result,
        answer_text: "",
        is_correct: isCorrect,
        reviewed_at: new Date().toISOString(),
      };

      await addReviewLog(log);

      // Update review state using SRS algorithm
      await updateReviewAfterAnswer(current.item.id, result, isCorrect);

      // Update result counts for summary
      setResultCounts((prev) => ({
        ...prev,
        [result]: prev[result] + 1,
      }));
    },
    [current, showResult]
  );

  const handleNext = () => {
    if (currentIndex < reviewItems.length - 1) {
      setCurrentIndex((i) => i + 1);
      setShowResult(false);
    } else {
      setFinished(true);
    }
  };

  if (loading) {
    return <div className={styles.loading}>加载中...</div>;
  }

  if (finished) {
    return (
      <div className={styles.container}>
        <div className={styles.finishedCard}>
          <div className={styles.celebration}>✅</div>
          <h1>复习完成!</h1>
          <p>今日已复习 {reviewItems.length} 条</p>
          <div className={styles.summaryGrid}>
            <div className={styles.summaryItem}>
              <span className={styles.summaryEmoji}>😓</span>
              <span>{resultCounts.again} 条</span>
            </div>
            <div className={styles.summaryItem}>
              <span className={styles.summaryEmoji}>🤔</span>
              <span>{resultCounts.hard} 条</span>
            </div>
            <div className={styles.summaryItem}>
              <span className={styles.summaryEmoji}>😊</span>
              <span>{resultCounts.good} 条</span>
            </div>
            <div className={styles.summaryItem}>
              <span className={styles.summaryEmoji}>😎</span>
              <span>{resultCounts.easy} 条</span>
            </div>
          </div>
          <div className={styles.finishedActions}>
            <Link href="/" className={styles.primaryBtn}>
              返回首页
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (reviewItems.length === 0) {
    return (
      <div className={styles.container}>
        <div className={styles.emptyCard}>
          <div className={styles.emptyIcon}>🎉</div>
          <h2>今日复习已完成</h2>
          <p>没有待复习的内容，明天再来吧!</p>
          <Link href="/" className={styles.primaryBtn}>
            返回首页
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <div className={styles.progress}>
        <div className={styles.progressBar}>
          <div
            className={styles.progressFill}
            style={{
              width: `${((currentIndex + 1) / reviewItems.length) * 100}%`,
            }}
          />
        </div>
        <span className={styles.progressText}>
          {currentIndex + 1} / {reviewItems.length}
        </span>
      </div>

      <div className={styles.reviewCard}>
        <div className={styles.itemType}>{current.item.type}</div>
        <h2 className={styles.itemText}>{current.item.text_en}</h2>
        <p className={styles.itemZh}>{current.item.text_zh}</p>

        {!showResult && (
          <div className={styles.resultButtons}>
            <button
              className={`${styles.resultBtn} ${styles.againBtn}`}
              onClick={() => handleResult("again")}
            >
              <span className={styles.btnEmoji}>😓</span>
              <span className={styles.btnText}>不认识</span>
              <span className={styles.btnHint}>10分钟后</span>
            </button>
            <button
              className={`${styles.resultBtn} ${styles.hardBtn}`}
              onClick={() => handleResult("hard")}
            >
              <span className={styles.btnEmoji}>🤔</span>
              <span className={styles.btnText}>有点难</span>
              <span className={styles.btnHint}>1天后</span>
            </button>
            <button
              className={`${styles.resultBtn} ${styles.goodBtn}`}
              onClick={() => handleResult("good")}
            >
              <span className={styles.btnEmoji}>😊</span>
              <span className={styles.btnText}>认识</span>
              <span className={styles.btnHint}>3天后</span>
            </button>
            <button
              className={`${styles.resultBtn} ${styles.easyBtn}`}
              onClick={() => handleResult("easy")}
            >
              <span className={styles.btnEmoji}>😎</span>
              <span className={styles.btnText}>很熟悉</span>
              <span className={styles.btnHint}>7天后</span>
            </button>
          </div>
        )}

        {showResult && (
          <div className={styles.showResultArea}>
            <div className={styles.selectedResult}>
              {current.state.next_review_at &&
                `下次复习: ${new Date(
                  current.state.next_review_at
                ).toLocaleString("zh-CN", {
                  month: "numeric",
                  day: "numeric",
                  hour: "numeric",
                  minute: "2-digit",
                })}`}
            </div>
            <button className={styles.nextBtn} onClick={handleNext}>
              {currentIndex < reviewItems.length - 1 ? "下一题" : "完成"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}