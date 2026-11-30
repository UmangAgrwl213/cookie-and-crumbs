import { SkeletonBlock } from "@/components/skeletons/SkeletonBlock";

export default function ProductLoading() {
  return (
    <div className="container-tight py-8">
      <div className="mb-6">
        <SkeletonBlock width={240} height={16} className="!h-4" />
      </div>
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-2">
        <SkeletonBlock width="100%" height={480} />
        <div className="space-y-4">
          <SkeletonBlock width="75%" height={42} className="!h-10" />
          <SkeletonBlock width={100} height={28} className="!h-7" />
          <SkeletonBlock width="100%" height={72} />
          <SkeletonBlock width="100%" height={48} />
          <SkeletonBlock width="100%" height={48} />
        </div>
      </div>
    </div>
  );
}
