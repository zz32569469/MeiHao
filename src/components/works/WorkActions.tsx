import Link from "next/link";
import type { Work } from "@/lib/works";

// 作品的按鈕列：主要按鈕只有一顆（試玩、進去玩或站內頁面），其他是次要按鈕
export default function WorkActions({ work, showDetail = true }: { work: Work; showDetail?: boolean }) {
  return (
    <div className="flex flex-wrap gap-3">
      {work.page && (
        <Link href={work.page.href} className="px-btn px-btn--primary">
          {work.page.label}
        </Link>
      )}
      {work.play && showDetail && (
        <Link href={`/works/${work.slug}`} className="px-btn px-btn--primary">
          進去玩
        </Link>
      )}
      {work.demo && (
        <a href={work.demo} target="_blank" rel="noopener noreferrer" className="px-btn px-btn--primary">
          試玩
        </a>
      )}
      {showDetail && !work.page && !work.play && (
        <Link href={`/works/${work.slug}`} className="px-btn">
          詳細
        </Link>
      )}
      {work.repo && (
        <a href={work.repo} target="_blank" rel="noopener noreferrer" className="px-btn">
          原始碼
        </a>
      )}
    </div>
  );
}
