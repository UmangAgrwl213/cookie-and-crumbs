import { SkeletonBlock } from "@/components/skeletons/SkeletonBlock";

export default function CategoryLoading() {
  return (
    <div className="container-tight py-8">
      <div className="mb-6 space-y-2">
        <SkeletonBlock width={220} height={36} className="!h-9" />
        <SkeletonBlock width={380} height={18} className="!h-4" />
      </div>

      <div className="mb-8 flex flex-wrap gap-2">
        {Array.from({ length: 6 }).map((_, i) => (
          <SkeletonBlock key={i} width={88} height={32} className="!h-8 rounded-full" />
        ))}
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[280px_1fr]">
        <div className="hidden lg:block space-y-4">
          <SkeletonBlock width="100%" height={240} />
        </div>
        <div className="grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="flex flex-col gap-3">
              <SkeletonBlock width="100%" height={260} />
              <SkeletonBlock width="70%" height={16} className="!h-4" />
              <SkeletonBlock width="30%" height={14} className="!h-3.5" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
