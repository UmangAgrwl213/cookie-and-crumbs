import { SkeletonBlock } from "@/components/skeletons/SkeletonBlock";

export default function AccountLoading() {
  return (
    <div className="container-tight py-12 space-y-8">
      <div className="space-y-2">
        <SkeletonBlock width={140} height={14} className="!h-3.5" />
        <SkeletonBlock width={260} height={36} className="!h-9" />
      </div>
      <div className="grid gap-8 lg:grid-cols-2">
        <SkeletonBlock width="100%" height={320} />
        <SkeletonBlock width="100%" height={320} />
      </div>
    </div>
  );
}
