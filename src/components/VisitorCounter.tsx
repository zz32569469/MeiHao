"use client";

import { useEffect, useState } from "react";

const COUNTER_KEY = "meihao-personal-site-visits";
const DIGITS = 6;
const SESSION_KEY = "visitor-count";

export default function VisitorCounter() {
  const [count, setCount] = useState<number | null>(null);

  // 網站改成多頁後，每換一頁都會重新掛上計數器；一次造訪只計一次，之後用記下的數字
  useEffect(() => {
    const cached = sessionStorage.getItem(SESSION_KEY);
    const load =
      cached !== null
        ? Promise.resolve(Number(cached))
        : fetch(`https://countapi.mileshilliard.com/api/v1/hit/${COUNTER_KEY}`)
            .then((res) => res.json())
            .then((data) => {
              const value = Number(data.value);
              sessionStorage.setItem(SESSION_KEY, String(value));
              return value;
            });
    load.then(setCount).catch(() => setCount(null));
  }, []);

  if (count === null) return null;

  const digits = String(count).padStart(DIGITS, "0").split("");

  return (
    <div className="flex items-center gap-2 text-xs text-muted">
      <span className="text-sm">訪客數</span>
      <div className="flex gap-0.5">
        {digits.map((digit, i) => (
          <span
            key={i}
            className="flex h-5 w-4 items-center justify-center border border-line bg-surface text-ink tabular-nums"
          >
            {digit}
          </span>
        ))}
      </div>
    </div>
  );
}
