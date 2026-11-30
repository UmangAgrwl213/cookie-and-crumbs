import { SkeletonBlock } from "@/components/skeletons/SkeletonBlock";

export default function AdminLoading() {
  return (
    <div className="container-tight py-10 space-y-6">
      <div className="space-y-2">
        <SkeletonBlock width={120} height={14} className="!h-3.5" />
        <SkeletonBlock width={280} height={36} className="!h-9" />
      </div>
      <SkeletonBlock width="100%" height={420} />
    </div>
  );
}
