import { SkeletonBlock } from "@/components/skeletons/SkeletonBlock";

export default function CheckoutLoading() {
  return (
    <div className="container-tight py-8">
      <SkeletonBlock width={180} height={36} className="!h-9 mb-8" />
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1fr_340px]">
        <SkeletonBlock width="100%" height={360} />
        <SkeletonBlock width="100%" height={240} />
      </div>
    </div>
  );
}
