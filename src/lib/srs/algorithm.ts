import { ReviewResult, SRS_INTERVALS, SRS_MULTIPLIERS } from "@/types/learning";
import { ReviewState } from "@/types/learning";
import { upsertReviewState, getReviewStateByItemId } from "@/lib/storage/db";

// Calculate next review time based on result
// interval is stored in DAYS internally
export function calculateNextReview(
  state: ReviewState,
  result: ReviewResult
): {
  interval_days: number;
  next_review_at: string;
  ease: number;
} {
  let interval_days: number;
  let ease = state.ease;

  if (result === "again") {
    // Reset to 10 minutes = 1/144 days
    interval_days = 1 / 144;
    ease = Math.max(1.3, ease - 0.2);
  } else {
    // Calculate new interval based on multiplier
    const multiplier = SRS_MULTIPLIERS[result];
    interval_days = state.interval_days * multiplier;
    // Ensure minimum interval based on result
    interval_days = Math.max(interval_days, SRS_INTERVALS[result]);

    // Adjust ease based on result
    switch (result) {
      case "hard":
        ease = Math.max(1.3, ease - 0.15);
        break;
      case "good":
        // No change
        break;
      case "easy":
        ease = Math.min(3.0, ease + 0.15);
        break;
    }
  }

  // Calculate next review time
  const next_review_at = new Date();
  const intervalMs = interval_days * 24 * 60 * 60 * 1000;
  next_review_at.setTime(next_review_at.getTime() + intervalMs);

  return {
    interval_days: Math.round(interval_days * 1000) / 1000,
    next_review_at: next_review_at.toISOString(),
    ease: Math.round(ease * 100) / 100,
  };
}

// Update review state after answering
export async function updateReviewAfterAnswer(
  itemId: string,
  result: ReviewResult,
  isCorrect: boolean
): Promise<ReviewState> {
  let state = await getReviewStateByItemId(itemId);

  if (!state) {
    // Create new review state
    state = {
      id: crypto.randomUUID(),
      item_id: itemId,
      status: "new",
      last_reviewed_at: null,
      next_review_at: null,
      ease: 2.5,
      interval_days: 1,
      correct_count: 0,
      wrong_count: 0,
    };
  }

  // Update counts
  if (isCorrect) {
    state.correct_count++;
  } else {
    state.wrong_count++;
  }

  // Calculate new review schedule
  const { interval_days, next_review_at, ease } = calculateNextReview(state, result);

  state.interval_days = interval_days;
  state.next_review_at = next_review_at;
  state.ease = ease;
  state.last_reviewed_at = new Date().toISOString();

  // Update status based on performance
  if (state.correct_count >= 3 && state.wrong_count <= 1) {
    state.status = "reviewing";
  }
  if (state.correct_count >= 6 && state.wrong_count === 0) {
    state.status = "mastered";
  }
  if (state.correct_count === 0 && state.wrong_count > 0) {
    state.status = "new";
  }

  await upsertReviewState(state);
  return state;
}

// Get initial review state for a new item
export function getInitialReviewState(itemId: string): ReviewState {
  return {
    id: crypto.randomUUID(),
    item_id: itemId,
    status: "new",
    last_reviewed_at: null,
    next_review_at: null,
    ease: 2.5,
    interval_days: 1,
    correct_count: 0,
    wrong_count: 0,
  };
}

// Determine SRS result from correctness
export function resultFromCorrect(isCorrect: boolean): ReviewResult {
  return isCorrect ? "good" : "again";
}