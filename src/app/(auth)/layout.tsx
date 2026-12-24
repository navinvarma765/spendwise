import Image from "next/image";

/**
 * Login, register and password pages share this look: a dark page, a grey card,
 * the form on the left and the illustration on the right (hidden on small screens).
 */
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="auth-theme flex min-h-screen items-center justify-center px-4 py-8">
      <div className="w-full max-w-[1000px] overflow-hidden rounded-3xl bg-[#646462] shadow-2xl shadow-black/60 md:grid md:min-h-[540px] md:grid-cols-[384px_1fr]">
        <div className="flex items-center justify-center p-4 md:justify-start md:py-[60px] md:pl-[66px] md:pr-0">
          <div className="flex w-full max-w-[340px] flex-col rounded-3xl bg-[#adacac] px-8 py-9 text-[#141414] shadow-lg md:w-[318px] md:px-10">
            {children}
          </div>
        </div>
        <div className="relative hidden md:block" aria-hidden>
          <Image
            src="/brand/login-illustration.jpg"
            alt=""
            fill
            sizes="620px"
            className="object-cover [mask-image:linear-gradient(to_right,transparent,black_22%)]"
          />
        </div>
      </div>
    </main>
  );
}
