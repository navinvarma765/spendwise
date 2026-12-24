import Image from "next/image";

export function AuthHeader({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div className="mb-5">
      <Image src="/brand/wordmark.png" alt="SpendWise" width={717} height={152} priority className="h-7 w-auto" />
      <h1 className="mt-2 text-3xl font-bold tracking-tight text-[#141414]">{title}</h1>
      {subtitle && <p className="mt-1 text-xs text-[#2a2a2a]">{subtitle}</p>}
    </div>
  );
}
