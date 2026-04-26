"use client";

import { useEffect, useState, useCallback, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { getItemsByDomain, addReviewLog } from "@/lib/storage/db";
import { LearningItem, Exercise, ReviewResult } from "@/types/learning";
import {
  updateReviewAfterAnswer,
  resultFromCorrect,
} from "@/lib/srs/algorithm";
import styles from "./page.module.css";

const EXERCISE_COUNT = 10;

function generateExercise(
  item: LearningItem,
  index: number,
  allItems: LearningItem[]
): Exercise {
  const types: Exercise["type"][] = [
    "choice_en_to_zh",
    "choice_zh_to_en",
    "spelling",
    "choice_en_to_zh",
    "choice_zh_to_en",
    "spelling",
    "choice_en_to_zh",
    "choice_zh_to_en",
    "spelling",
    "spelling",
  ];

  const type = types[index % types.length];

  if (type === "choice_en_to_zh") {
    return {
      id: crypto.randomUUID(),
      item_id: item.id,
      type,
      question: `What does "${item.text_en}" mean?`,
      answer: item.text_zh,
      options: generateOptions(item.text_zh, allItems, false),
    };
  } else if (type === "choice_zh_to_en") {
    return {
      id: crypto.randomUUID(),
      item_id: item.id,
      type,
      question: `"${item.text_zh}" in English is?`,
      answer: item.text_en,
      options: generateOptions(item.text_en, allItems, true),
    };
  } else {
    return {
      id: crypto.randomUUID(),
      item_id: item.id,
      type: "spelling",
      question: `Spell the English word: ${item.text_zh}`,
      answer: item.text_en,
    };
  }
}

function generateOptions(
  correctAnswer: string,
  domainItems: LearningItem[],
  isEnglish: boolean
): string[] {
  const otherItems = domainItems.filter((item) => {
    const text = isEnglish ? item.text_zh : item.text_en;
    return text !== correctAnswer;
  });

  const shuffled = otherItems.sort(() => Math.random() - 0.5);
  const distractors = shuffled
    .slice(0, 3)
    .map((item) => (isEnglish ? item.text_zh : item.text_en));

  while (distractors.length < 3) {
    distractors.push(`选项${distractors.length + 1}`);
  }

  const options = [correctAnswer, ...distractors];
  return options.sort(() => Math.random() - 0.5);
}

function LearnContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const domain = searchParams.get("domain") as LearningItem["domain"] | null;

  const [items, setItems] = useState<LearningItem[]>([]);
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [showResult, setShowResult] = useState(false);
  const [correctCount, setCorrectCount] = useState(0);
  const [inputAnswer, setInputAnswer] = useState("");
  const [loading, setLoading] = useState(true);
  const [finished, setFinished] = useState(false);

  useEffect(() => {
    async function loadItems() {
      if (!domain) {
        router.push("/courses");
        return;
      }

      const domainItems = await getItemsByDomain(domain);

      if (domainItems.length === 0) {
        alert("该分类暂无词库，请先导入数据");
        router.push("/courses");
        return;
      }

      const shuffled = [...domainItems].sort(() => Math.random() - 0.5);
      const selected = shuffled.slice(
        0,
        Math.min(EXERCISE_COUNT, shuffled.length)
      );

      setItems(selected);

      const generatedExercises = selected.map((item, idx) =>
        generateExercise(item, idx, domainItems)
      );

      setExercises(generatedExercises);
      setLoading(false);
    }

    loadItems();
  }, [domain, router]);

  const currentExercise = exercises[currentIndex];

  const handleAnswer = useCallback(
    async (answer: string) => {
      if (showResult || !currentExercise) return;

      setSelectedAnswer(answer);
      setShowResult(true);

      const isCorrect = answer === currentExercise.answer;

      if (isCorrect) {
        setCorrectCount((c) => c + 1);
      }

      const result = resultFromCorrect(isCorrect);

      // Save review log
      const log = {
        id: crypto.randomUUID(),
        item_id: currentExercise.item_id,
        exercise_id: currentExercise.id,
        result,
        answer_text: answer,
        is_correct: isCorrect,
        reviewed_at: new Date().toISOString(),
      };

      await addReviewLog(log);

      // Update review state using SRS algorithm
      await updateReviewAfterAnswer(currentExercise.item_id, result, isCorrect);
    },
    [currentExercise, showResult]
  );

  const handleSpellingSubmit = useCallback(async () => {
    if (showResult || !currentExercise || !inputAnswer.trim()) return;

    const isCorrect =
      inputAnswer.trim().toLowerCase() ===
      currentExercise.answer.toLowerCase();

    setSelectedAnswer(inputAnswer);
    setShowResult(true);

    if (isCorrect) {
      setCorrectCount((c) => c + 1);
    }

    const result = resultFromCorrect(isCorrect);

    // Save review log
    const log = {
      id: crypto.randomUUID(),
      item_id: currentExercise.item_id,
      exercise_id: currentExercise.id,
      result,
      answer_text: inputAnswer,
      is_correct: isCorrect,
      reviewed_at: new Date().toISOString(),
    };

    await addReviewLog(log);

    // Update review state using SRS algorithm
    await updateReviewAfterAnswer(currentExercise.item_id, result, isCorrect);
  }, [currentExercise, inputAnswer, showResult]);

  const handleNext = () => {
    if (currentIndex < exercises.length - 1) {
      setCurrentIndex((i) => i + 1);
      setSelectedAnswer(null);
      setShowResult(false);
      setInputAnswer("");
    } else {
      setFinished(true);
    }
  };

  const handleRetry = () => {
    router.push("/courses");
  };

  if (loading) {
    return <div className={styles.loading}>加载题目中...</div>;
  }

  if (finished) {
    const accuracy = Math.round((correctCount / exercises.length) * 100);
    return (
      <div className={styles.container}>
        <div className={styles.finishedCard}>
          <div className={styles.celebration}>🎉</div>
          <h1>学习完成!</h1>
          <div className={styles.resultStats}>
            <div className={styles.resultItem}>
              <span className={styles.resultValue}>
                {correctCount}/{exercises.length}
              </span>
              <span className={styles.resultLabel}>正确</span>
            </div>
            <div className={styles.resultItem}>
              <span className={styles.resultValue}>{accuracy}%</span>
              <span className={styles.resultLabel}>正确率</span>
            </div>
          </div>
          <div className={styles.finishedActions}>
            <button className={styles.primaryBtn} onClick={handleRetry}>
              返回课程
            </button>
            <a href="/review" className={styles.secondaryBtn}>
              去复习
            </a>
          </div>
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
              width: `${((currentIndex + 1) / exercises.length) * 100}%`,
            }}
          />
        </div>
        <span className={styles.progressText}>
          {currentIndex + 1} / {exercises.length}
        </span>
      </div>

      <div className={styles.questionCard}>
        <div className={styles.questionType}>
          {currentExercise.type === "choice_en_to_zh" && "英文选中文"}
          {currentExercise.type === "choice_zh_to_en" && "中文选英文"}
          {currentExercise.type === "spelling" && "拼写"}
        </div>

        <h2 className={styles.questionText}>{currentExercise.question}</h2>

        {currentExercise.type === "spelling" ? (
          <div className={styles.spellingArea}>
            <input
              type="text"
              className={styles.spellingInput}
              value={inputAnswer}
              onChange={(e) => setInputAnswer(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSpellingSubmit()}
              disabled={showResult}
              placeholder="输入英文..."
              autoFocus
            />
            {!showResult && (
              <button
                className={styles.submitBtn}
                onClick={handleSpellingSubmit}
                disabled={!inputAnswer.trim()}
              >
                确认
              </button>
            )}
          </div>
        ) : (
          <div className={styles.options}>
            {currentExercise.options?.map((option, idx) => {
              let optionClass = styles.option;
              if (showResult) {
                if (option === currentExercise.answer) {
                  optionClass += ` ${styles.correct}`;
                } else if (option === selectedAnswer) {
                  optionClass += ` ${styles.wrong}`;
                }
              }

              return (
                <button
                  key={idx}
                  className={optionClass}
                  onClick={() => handleAnswer(option)}
                  disabled={showResult}
                >
                  {option}
                </button>
              );
            })}
          </div>
        )}

        {showResult && (
          <div className={styles.resultArea}>
            <div
              className={`${styles.resultBadge} ${
                selectedAnswer === currentExercise.answer
                  ? styles.correctBadge
                  : styles.wrongBadge
              }`}
            >
              {selectedAnswer === currentExercise.answer
                ? "✓ 正确"
                : "✗ 错误"}
            </div>
            {selectedAnswer !== currentExercise.answer && (
              <p className={styles.correctAnswer}>
                正确答案: {currentExercise.answer}
              </p>
            )}
            <button className={styles.nextBtn} onClick={handleNext}>
              {currentIndex < exercises.length - 1 ? "下一题" : "完成"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default function LearnPage() {
  return (
    <Suspense fallback={<div className={styles.loading}>加载中...</div>}>
      <LearnContent />
    </Suspense>
  );
}