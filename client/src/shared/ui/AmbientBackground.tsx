export function AmbientBackground() {
  return (
    <div className="pointer-events-none fixed inset-0 overflow-hidden">
      <div className="absolute -top-32 -left-24 w-[520px] h-[520px] rounded-full bg-purple-600/25 blur-[130px] animate-pulse" />
      <div className="absolute top-1/3 -right-32 w-[480px] h-[480px] rounded-full bg-fuchsia-600/20 blur-[140px]" />
      <div className="absolute -bottom-40 left-1/3 w-[560px] h-[560px] rounded-full bg-indigo-600/20 blur-[150px]" />
    </div>
  );
}
