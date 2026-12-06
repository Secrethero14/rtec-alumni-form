import type { Metadata } from "next";
import { Noto_Sans_Bengali, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const notoSansBengali = Noto_Sans_Bengali({
  variable: "--font-bangla",
  subsets: ["bengali", "latin"],
  weight: ["400", "500", "600", "700"],
});

const plusJakarta = Plus_Jakarta_Sans({
  variable: "--font-latin",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "RTEC অ্যালামনাই তথ্য ফর্ম",
  description:
    "RTEC-এর ৩টি ব্যাচের গ্র্যাজুয়েটদের বর্তমান কর্মস্থল, অভিজ্ঞতা ও যোগাযোগের তথ্য সংগ্রহ ফর্ম।",
};

const themeScript = `(function(){try{var t=localStorage.getItem('rtec_theme');var d=t==='dark'||(!t&&window.matchMedia('(prefers-color-scheme: dark)').matches);if(d){document.documentElement.classList.add('dark');}}catch(e){}})();`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="bn"
      suppressHydrationWarning
      className={`${notoSansBengali.variable} ${plusJakarta.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-full flex flex-col bg-[#F6F5F0] text-slate-900 dark:bg-[#0B0F17] dark:text-slate-100 selection:bg-teal-100 selection:text-teal-900 dark:selection:bg-teal-900 dark:selection:text-teal-100 transition-colors">
        <div className="flex-1 flex flex-col">{children}</div>
        <footer className="border-t border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 py-4 px-4 text-center text-xs text-slate-600 dark:text-slate-400">
          <p className="leading-relaxed">
            Any suggestion? Feedback? Error? Feel free to knock{" "}
            <a
              href="tel:01873275283"
              className="font-semibold text-teal-800 dark:text-teal-400 hover:underline"
            >
              01873275283
            </a>{" "}
            (
            <a
              href="https://wa.me/8801873275283"
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-emerald-700 dark:text-emerald-400 hover:underline"
            >
              WhatsApp
            </a>
            {" / "}
            <a
              href="https://t.me/+8801873275283"
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-sky-700 dark:text-sky-400 hover:underline"
            >
              Telegram
            </a>
            )
          </p>
        </footer>
      </body>
    </html>
  );
}
