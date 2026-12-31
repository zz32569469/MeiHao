import StudioStage from "@/components/studio/StudioStage";

// 地圖、作品集、關於我、ALICe 共用一間 3D 工作室：畫布放在這一層，在這幾頁之間換頁不會重建
export default function StudioLayout({ children }: { children: React.ReactNode }) {
  return <StudioStage>{children}</StudioStage>;
}
