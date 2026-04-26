import { openDB, DBSchema, IDBPDatabase } from "idb";
import { LearningItem, Exercise, ReviewState, ReviewLog } from "@/types/learning";

interface EnglishTrainerDB extends DBSchema {
  learningItems: {
    key: string;
    value: LearningItem;
    indexes: {
      "by-domain": string;
      "by-type": string;
      "by-cefr": string;
    };
  };
  exercises: {
    key: string;
    value: Exercise;
    indexes: {
      "by-item_id": string;
      "by-type": string;
    };
  };
  reviewStates: {
    key: string;
    value: ReviewState;
    indexes: {
      "by-item_id": string;
      "by-status": string;
      "by-next_review": string;
    };
  };
  reviewLogs: {
    key: string;
    value: ReviewLog;
    indexes: {
      "by-item_id": string;
      "by-reviewed_at": string;
    };
  };
}

const DB_NAME = "english-trainer";
const DB_VERSION = 1;

let dbInstance: IDBPDatabase<EnglishTrainerDB> | null = null;

export async function getDB(): Promise<IDBPDatabase<EnglishTrainerDB>> {
  if (dbInstance) return dbInstance;

  dbInstance = await openDB<EnglishTrainerDB>(DB_NAME, DB_VERSION, {
    upgrade(db) {
      // LearningItems store
      const itemStore = db.createObjectStore("learningItems", { keyPath: "id" });
      itemStore.createIndex("by-domain", "domain");
      itemStore.createIndex("by-type", "type");
      itemStore.createIndex("by-cefr", "cefr_level");

      // Exercises store
      const exerciseStore = db.createObjectStore("exercises", {
        keyPath: "id",
      });
      exerciseStore.createIndex("by-item_id", "item_id");
      exerciseStore.createIndex("by-type", "type");

      // ReviewStates store
      const reviewStateStore = db.createObjectStore("reviewStates", {
        keyPath: "id",
      });
      reviewStateStore.createIndex("by-item_id", "item_id");
      reviewStateStore.createIndex("by-status", "status");
      reviewStateStore.createIndex("by-next_review", "next_review_at");

      // ReviewLogs store
      const reviewLogStore = db.createObjectStore("reviewLogs", {
        keyPath: "id",
      });
      reviewLogStore.createIndex("by-item_id", "item_id");
      reviewLogStore.createIndex("by-reviewed_at", "reviewed_at");
    },
  });

  return dbInstance;
}

// LearningItem CRUD
export async function getAllItems(): Promise<LearningItem[]> {
  const db = await getDB();
  return db.getAll("learningItems");
}

export async function getItemById(id: string): Promise<LearningItem | undefined> {
  const db = await getDB();
  return db.get("learningItems", id);
}

export async function getItemsByDomain(
  domain: LearningItem["domain"]
): Promise<LearningItem[]> {
  const db = await getDB();
  return db.getAllFromIndex("learningItems", "by-domain", domain);
}

export async function addItem(item: LearningItem): Promise<void> {
  const db = await getDB();
  await db.put("learningItems", item);
}

export async function addItems(items: LearningItem[]): Promise<void> {
  const db = await getDB();
  const tx = db.transaction("learningItems", "readwrite");
  await Promise.all(items.map((item) => tx.store.put(item)));
  await tx.done;
}

export async function deleteItem(id: string): Promise<void> {
  const db = await getDB();
  await db.delete("learningItems", id);
}

export async function clearAllItems(): Promise<void> {
  const db = await getDB();
  await db.clear("learningItems");
}

// Exercise CRUD
export async function getAllExercises(): Promise<Exercise[]> {
  const db = await getDB();
  return db.getAll("exercises");
}

export async function getExercisesByItemId(
  itemId: string
): Promise<Exercise[]> {
  const db = await getDB();
  return db.getAllFromIndex("exercises", "by-item_id", itemId);
}

export async function addExercise(exercise: Exercise): Promise<void> {
  const db = await getDB();
  await db.put("exercises", exercise);
}

export async function addExercises(exercises: Exercise[]): Promise<void> {
  const db = await getDB();
  const tx = db.transaction("exercises", "readwrite");
  await Promise.all(exercises.map((ex) => tx.store.put(ex)));
  await tx.done;
}

export async function clearAllExercises(): Promise<void> {
  const db = await getDB();
  await db.clear("exercises");
}

// ReviewState CRUD
export async function getAllReviewStates(): Promise<ReviewState[]> {
  const db = await getDB();
  return db.getAll("reviewStates");
}

export async function getReviewStateByItemId(
  itemId: string
): Promise<ReviewState | undefined> {
  const db = await getDB();
  const states = await db.getAllFromIndex("reviewStates", "by-item_id", itemId);
  return states[0];
}

export async function getDueReviewItems(limit = 20): Promise<ReviewState[]> {
  const db = await getDB();
  const now = new Date().toISOString();
  const allStates = await db.getAll("reviewStates");

  return allStates
    .filter((state) => state.next_review_at && state.next_review_at <= now)
    .sort((a, b) => {
      // Sort by wrong_count desc, then by next_review_at asc
      if (b.wrong_count !== a.wrong_count) {
        return b.wrong_count - a.wrong_count;
      }
      return (
        new Date(a.next_review_at!).getTime() -
        new Date(b.next_review_at!).getTime()
      );
    })
    .slice(0, limit);
}

export async function upsertReviewState(state: ReviewState): Promise<void> {
  const db = await getDB();
  await db.put("reviewStates", state);
}

export async function clearAllReviewStates(): Promise<void> {
  const db = await getDB();
  await db.clear("reviewStates");
}

// ReviewLog CRUD
export async function getAllReviewLogs(): Promise<ReviewLog[]> {
  const db = await getDB();
  return db.getAll("reviewLogs");
}

export async function getReviewLogsByItemId(
  itemId: string
): Promise<ReviewLog[]> {
  const db = await getDB();
  return db.getAllFromIndex("reviewLogs", "by-item_id", itemId);
}

export async function addReviewLog(log: ReviewLog): Promise<void> {
  const db = await getDB();
  await db.put("reviewLogs", log);
}

export async function clearAllReviewLogs(): Promise<void> {
  const db = await getDB();
  await db.clear("reviewLogs");
}

// Clear all data
export async function clearAllData(): Promise<void> {
  const db = await getDB();
  await Promise.all([
    db.clear("learningItems"),
    db.clear("exercises"),
    db.clear("reviewStates"),
    db.clear("reviewLogs"),
  ]);
}

// Check if data has been initialized
export async function isDataInitialized(): Promise<boolean> {
  const db = await getDB();
  const count = await db.count("learningItems");
  return count > 0;
}

// Get statistics
export async function getStats(): Promise<{
  totalItems: number;
  newCount: number;
  learningCount: number;
  reviewingCount: number;
  masteredCount: number;
  todayReviewCount: number;
}> {
  const db = await getDB();
  const items = await db.getAll("learningItems");
  const states = await db.getAll("reviewStates");

  const now = new Date().toISOString();
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);

  const stateMap = new Map(states.map((s) => [s.item_id, s]));

  let newCount = 0;
  let learningCount = 0;
  let reviewingCount = 0;
  let masteredCount = 0;

  items.forEach((item) => {
    const state = stateMap.get(item.id);
    if (!state || state.status === "new") {
      newCount++;
    } else {
      switch (state.status) {
        case "learning":
          learningCount++;
          break;
        case "reviewing":
          reviewingCount++;
          break;
        case "mastered":
          masteredCount++;
          break;
      }
    }
  });

  const todayReviewCount = states.filter(
    (s) => s.next_review_at && s.next_review_at <= now
  ).length;

  return {
    totalItems: items.length,
    newCount,
    learningCount,
    reviewingCount,
    masteredCount,
    todayReviewCount,
  };
}

// Export all data as JSON
export async function exportAllData(): Promise<string> {
  const db = await getDB();
  const data = {
    learningItems: await db.getAll("learningItems"),
    exercises: await db.getAll("exercises"),
    reviewStates: await db.getAll("reviewStates"),
    reviewLogs: await db.getAll("reviewLogs"),
    exportedAt: new Date().toISOString(),
  };
  return JSON.stringify(data, null, 2);
}

// Import data from JSON
export async function importAllData(jsonStr: string): Promise<void> {
  const data = JSON.parse(jsonStr);

  const db = await getDB();

  // Clear existing data
  await clearAllData();

  // Import items
  if (data.learningItems?.length) {
    await addItems(data.learningItems);
  }

  // Import exercises
  if (data.exercises?.length) {
    await addExercises(data.exercises);
  }

  // Import review states
  if (data.reviewStates?.length) {
    const tx = db.transaction("reviewStates", "readwrite");
    await Promise.all(
      data.reviewStates.map((s: ReviewState) => tx.store.put(s))
    );
    await tx.done;
  }

  // Import review logs
  if (data.reviewLogs?.length) {
    const tx = db.transaction("reviewLogs", "readwrite");
    await Promise.all(data.reviewLogs.map((l: ReviewLog) => tx.store.put(l)));
    await tx.done;
  }
}

// Get streak days (consecutive days with at least one review)
export async function getStreakDays(): Promise<number> {
  const logs = await getAllReviewLogs();
  if (logs.length === 0) return 0;

  // Get unique dates
  const dates = [...new Set(logs.map((l) => l.reviewed_at.split("T")[0]))].sort(
    (a, b) => new Date(b).getTime() - new Date(a).getTime()
  );

  if (dates.length === 0) return 0;

  let streak = 0;
  let currentDate = new Date();
  currentDate.setHours(0, 0, 0, 0);

  for (const dateStr of dates) {
    const checkDate = new Date(dateStr);
    checkDate.setHours(0, 0, 0, 0);

    const diffDays = Math.floor(
      (currentDate.getTime() - checkDate.getTime()) / (1000 * 60 * 60 * 24)
    );

    if (diffDays === streak) {
      streak++;
    } else if (diffDays > streak) {
      break;
    }
  }

  return streak;
}