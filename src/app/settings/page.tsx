"use client";

import { useState } from "react";
import { clearAllData, exportAllData, importAllData, getStats } from "@/lib/storage/db";
import styles from "./page.module.css";

export default function SettingsPage() {
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(
    null
  );
  const [importing, setImporting] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [clearing, setClearing] = useState(false);

  const handleExport = async () => {
    try {
      setExporting(true);
      const data = await exportAllData();
      const blob = new Blob([data], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `english-trainer-backup-${new Date().toISOString().split("T")[0]}.json`;
      a.click();
      URL.revokeObjectURL(url);
      setMessage({ type: "success", text: "导出成功！" });
    } catch (error) {
      setMessage({ type: "error", text: "导出失败：" + String(error) });
    } finally {
      setExporting(false);
    }
  };

  const handleImport = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      setImporting(true);
      const text = await file.text();
      await importAllData(text);
      setMessage({ type: "success", text: "导入成功！" });
    } catch (error) {
      setMessage({ type: "error", text: "导入失败：" + String(error) });
    } finally {
      setImporting(false);
      event.target.value = "";
    }
  };

  const handleClear = async () => {
    const confirmed = window.confirm(
      "确定要清空所有数据吗？这将删除所有学习进度和词库，无法恢复！"
    );
    if (!confirmed) return;

    try {
      setClearing(true);
      await clearAllData();
      setMessage({ type: "success", text: "数据已清空！" });
    } catch (error) {
      setMessage({ type: "error", text: "清空失败：" + String(error) });
    } finally {
      setClearing(false);
    }
  };

  return (
    <div className={styles.container}>
      <header className={styles.header}>
        <h1>⚙️ 设置</h1>
      </header>

      {message && (
        <div className={`${styles.message} ${styles[message.type]}`}>
          {message.text}
        </div>
      )}

      <div className={styles.section}>
        <h2>数据管理</h2>

        <div className={styles.buttonGroup}>
          <button
            className={styles.btn}
            onClick={handleExport}
            disabled={exporting}
          >
            📤 {exporting ? "导出中..." : "导出备份"}
          </button>

          <label className={styles.btn}>
            📥 {importing ? "导入中..." : "导入数据"}
            <input
              type="file"
              accept=".json"
              onChange={handleImport}
              style={{ display: "none" }}
              disabled={importing}
            />
          </label>

          <button
            className={`${styles.btn} ${styles.dangerBtn}`}
            onClick={handleClear}
            disabled={clearing}
          >
            🗑️ {clearing ? "清空中..." : "清空所有数据"}
          </button>
        </div>
      </div>

      <div className={styles.section}>
        <h2>关于</h2>
        <div className={styles.about}>
          <p><strong>English Trainer</strong></p>
          <p>版本: 1.0.0</p>
          <p>国际物流英语学习App</p>
          <p className={styles.hint}>数据存储在本地浏览器中，不会上传到任何服务器。</p>
        </div>
      </div>

      <div className={styles.section}>
        <h2>使用说明</h2>
        <div className={styles.helpText}>
          <p>1. 从「课程」选择学习内容</p>
          <p>2. 完成学习后可在「复习」中巩固</p>
          <p>3. 在「词库」中查看所有学习项</p>
          <p>4. 定期复习是掌握的关键</p>
          <p>5. 记得导出备份以防数据丢失</p>
        </div>
      </div>
    </div>
  );
}