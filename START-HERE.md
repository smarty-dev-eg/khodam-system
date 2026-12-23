# ابدأ من هنا — أول تشغيل

اتنين وستين ثانية قراية، وبعدها المشروع بيشتغل.

## ١. ريبو فاضي على GitHub
اعمل ريبو جديد فاضي باسم `khodam-system` على حسابك (smarty-dev-eg)، من غير README ولا .gitignore.

## ٢. ارفع الملفات
فك ضغط الـZIP وارفع محتواه على الريبو (من غير مجلد `node_modules` ومن غير `.env.local`):

```bash
git init
git add .
git commit -m "نواة نظام إعداد الخدام"
git branch -M main
git remote add origin https://github.com/smarty-dev-eg/khodam-system.git
git push -u origin main
```

## ٣. اسمح لدومين الصفحات في Firebase
Firebase Console → Authentication → Settings → **Authorized domains** → Add domain:

```
smarty-dev-eg.github.io
```

## ٤. فعّل الدخول بالبريد
Authentication → Sign-in method → **Email/Password** → Enable.

## ٥. أنشئ Firestore
Firestore Database → Create database → **Production mode** → اختار الريجون.

بعد كده انشر القواعد والفهارس:

```bash
npm install -g firebase-tools
firebase login
firebase deploy --only firestore:rules,firestore:indexes --project khodam-system-2027
```

## ٦. زرع الإعدادات
من Project settings → Service accounts → Generate new private key، بعدها:

```bash
npm install
npm install --no-save firebase-admin
node scripts/seed.mjs --key ./serviceAccount.json --admin you@example.com 'كلمة-سر-قوية' developer
```

الأمر الأخير بيعمل أول حساب دخول (دور `developer`) وبيزرع الإعدادات والكتب والترمات والدفعة.

## بعد كده
- `.env.example` → `.env.local` واملأ القيم الستة من Project settings → Your apps.
- `npm run dev` للتطوير، و`npm run build` للنشر.
- الدخول من `/#/login`: المطور بيدخل من تبويب **الأب الكاهن**.

التفاصيل الكاملة (النشر على Pages، الإعدادات لكل ترم، اللي ناقص) في `README.md`.
