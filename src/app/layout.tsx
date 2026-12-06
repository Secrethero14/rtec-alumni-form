import type { Metadata } from "next";
import { Hind_Siliguri, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const hindSiliguri = Hind_Siliguri({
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
  title: "RTEC অ্যালামনাই নেটওয়ার্ক | তথ্য ফর্ম ও ডিরেক্টরি",
  description:
    "RTEC ক্যাম্পাসের প্রাক্তন ভাইদের ক্যারিয়ার, গাইডলাইন ও যোগাযোগের কাস্টম ফর্ম এবং ডিরেক্টরি।",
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
      className={`${hindSiliguri.variable} ${plusJakarta.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-full flex flex-col bg-[#F7F6F2] text-slate-900 dark:bg-[#090D16] dark:text-slate-100 selection:bg-teal-100 selection:text-teal-900 dark:selection:bg-teal-900 dark:selection:text-teal-100 transition-colors">
        <div className="flex-1 flex flex-col">{children}</div>
        <footer className="border-t border-slate-200/80 dark:border-slate-800/80 bg-white/70 dark:bg-slate-900/70 py-4 px-4 text-center text-xs text-slate-600 dark:text-slate-400">
          <p className="leading-relaxed">
            Any suggestion? Feedback? Error? Feel free to knock{" "}
            <a
              href="tel:01873275283"
              className="font-semibold text-teal-700 dark:text-teal-400 hover:underline"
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
