import type { Metadata, Viewport } from "next";
import { ToastProvider } from "@/components/ui/ToastProvider";
import "./globals.css";

export const metadata: Metadata = {
  title: "SpendWise",
  description: "Track income, expenses and budgets in one place.",
};

export const viewport: Viewport = {
  themeColor: "#0B0E14",
};

// Runs before first paint: applies the saved Night/Morning mode with no flash and
// remembers the visitor's timezone so the server knows which month it is for them.
const themeScript = `(function(){try{var t=localStorage.getItem('spendwise-theme');document.documentElement.dataset.theme=t==='light'?'light':'dark';}catch(e){document.documentElement.dataset.theme='dark';}try{var z=Intl.DateTimeFormat().resolvedOptions().timeZone;if(z&&document.cookie.indexOf('sw-tz='+z)<0){document.cookie='sw-tz='+z+';path=/;max-age=31536000;samesite=lax';}}catch(e){}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
