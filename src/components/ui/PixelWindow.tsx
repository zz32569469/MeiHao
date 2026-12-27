// 像素遊戲風的視窗框（外框深色、內框亮色、四角缺一格）
export default function PixelWindow({
  title,
  children,
  className = "",
  as: Tag = "section",
  titleSize,
  ...rest
}: {
  title?: string;
  titleSize?: "lg";
  children: React.ReactNode;
  className?: string;
  as?: "section" | "div" | "article";
} & React.HTMLAttributes<HTMLElement>) {
  return (
    <Tag className={`px-window ${className}`} {...rest}>
      {title && <h2 className={`px-window__title ${titleSize === "lg" ? "px-window__title--lg" : ""}`}>{title}</h2>}
      {children}
    </Tag>
  );
}
