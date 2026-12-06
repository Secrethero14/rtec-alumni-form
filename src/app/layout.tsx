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
        {children}
      </body>
    </html>
  );
}
