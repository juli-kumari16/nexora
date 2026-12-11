export default function ProductSkeleton() {
  return (
    <div className="rounded-xl border border-[#E5E7EB] bg-white p-4 animate-pulse">
      <div className="aspect-square rounded-lg bg-[#F5F7FA] mb-4" />
      <div className="h-3 w-16 rounded bg-[#E5E7EB] mb-2" />
      <div className="h-4 w-3/4 rounded bg-[#E5E7EB] mb-2" />
      <div className="h-3.5 w-24 rounded bg-[#E5E7EB] mb-4" />
      <div className="flex items-center justify-between pt-2 border-t border-[#E5E7EB]">
        <div className="h-5 w-20 rounded bg-[#E5E7EB]" />
        <div className="h-9 w-24 rounded-lg bg-[#E5E7EB]" />
      </div>
    </div>
  )
}
