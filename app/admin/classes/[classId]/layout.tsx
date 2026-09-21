export default function ClassRoomLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // بدون AdminLayout wrapper - VideoRoom خودش fullscreen است
  return <>{children}</>;
}

