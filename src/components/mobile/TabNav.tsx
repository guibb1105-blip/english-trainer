"use client";

import { usePathname } from "next/navigation";
import Link from "next/link";
import styles from "./TabNav.module.css";

const tabs = [
  { path: "/", label: "首页", icon: "🏠" },
  { path: "/courses", label: "课程", icon: "📚" },
  { path: "/learn", label: "学习", icon: "✏️" },
  { path: "/review", label: "复习", icon: "🔄" },
  { path: "/library", label: "词库", icon: "📖" },
  { path: "/settings", label: "设置", icon: "⚙️" },
];

export default function TabNav() {
  const pathname = usePathname();

  return (
    <nav className={styles.tabNav}>
      {tabs.map((tab) => {
        const isActive = pathname === tab.path;
        return (
          <Link
            key={tab.path}
            href={tab.path}
            className={`${styles.tab} ${isActive ? styles.active : ""}`}
          >
            <span className={styles.icon}>{tab.icon}</span>
            <span className={styles.label}>{tab.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}