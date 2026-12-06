# Firebase Firestore ও ডিপ্লয়মেন্ট গাইড (৩ মিনিটের সেটআপ)

## ১. Firebase প্রজেক্ট ও Firestore তৈরি
1. [Firebase Console](https://console.firebase.google.com/)-এ গিয়ে **Create a project** করুন।
2. বাম মেনু থেকে **Build → Firestore Database → Create database** ক্লিক করুন (Start in **production mode** সিলেক্ট করুন — কারণ আমাদের সব Read/Write নিরাপদ Next.js Server API দিয়ে হবে, ফলে কেউ সরাসরি Firestore থেকে ফোন নম্বর স্ক্র্যাপ করতে পারবে না)।
3. **Project Settings (Gear Icon) → Service accounts → Generate new private key** বাটনে ক্লিক করে JSON ফাইলটি ডাউনলোড করুন।

## ২. Environment Variables বসানো
`.env.local` (লোকাল) অথবা **Vercel Project Settings → Environment Variables**-এ নিচের ৩টি ভেরিয়েবল দিন:
- `FIREBASE_SERVICE_ACCOUNT_KEY` = ডাউনলোড করা JSON ফাইলের পুরো কন্টেন্ট (এক লাইনে) অথবা নিচের ৩টি আলাদা ভেরিয়েবল:
  - `FIREBASE_PROJECT_ID`
  - `FIREBASE_CLIENT_EMAIL`
  - `FIREBASE_PRIVATE_KEY`
- `JUNIOR_PASSCODE` = যেমন `RTEC2026` (ক্যাম্পাসের জুনিয়রদের এই কোড দেবেন)
- `ADMIN_PASSCODE` = আপনার নিজের গোপন অ্যাডমিন পাসকোড (ডুপ্লিকেট যাচাই ও ম্যানেজ করার জন্য)

## ৩. ৩টি Excel শিট ইমপোর্ট করা
প্রজেক্ট রুট থেকে নিচের কমান্ড চালালে `src/data/batches.json` আপডেট হয়ে যাবে:
```bash
python scripts/import_excel.py --batch1 path/to/batch1.xlsx --batch2 path/to/batch2.xlsx --batch3 path/to/batch3.xlsx
```

## ৪. (ঐচ্ছিক) লাইভ Google Sheet সিঙ্ক — প্রতিটি সাবমিশন অটো Google Sheet-এ জমা হওয়া
অ্যাডমিন প্যানেল থেকে যেকোনো সময় **Excel (.xlsx) ডাউনলোড** করা যাবেই। তবে আপনি চাইলে প্রতিটি সাবমিশন ও এডিট **সাথে সাথেই আপনার Google Sheet-এ** জমা করতে পারেন:
1. একটি নতুন Google Sheet খুলুন।
2. **Extensions → Apps Script**-এ গিয়ে [`scripts/google_sheet_webhook.gs`](scripts/google_sheet_webhook.gs) ফাইলের কোড পেস্ট করে Save করুন।
3. **Deploy → New deployment → Web app** সিলেক্ট করে `Execute as: Me` এবং `Who has access: Anyone` দিয়ে Deploy করুন।
4. পাওয়া Web App URL-টি `.env.local` (এবং Vercel Environment Variables)-এ `GOOGLE_SHEET_WEBHOOK_URL=...` হিসেবে বসিয়ে দিন।
