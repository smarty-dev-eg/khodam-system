# نظام خدمة إعداد الخدام

تطبيق ويب عربي (RTL، موبايل أول) لنظام خدمة إعداد الخدام — كنيسة السيدة العذراء ومار يوحنا الحبيب، فيصل.
مبني بـ React + Vite + TypeScript، وFirebase (Auth + Firestore).

**المشروع:** `khodam-system-2027` · **الريبو المقترح:** `smarty-dev-eg/khodam-system`

> المرحلة الحالية = النواة: صفحة تعريفية عامة، دخول بالفئات الستة، إدارة الدارسين،
> تسجيل حضور السبت، والنوتة الروحية. أعمال السنة والامتحانات والاعتماد لسه.

---

## ١. التشغيل السريع

```bash
npm install
cp .env.example .env.local     # واملأ القيم من Firebase Console
npm run dev                    # http://localhost:5173
```

البناء للإنتاج:

```bash
npm run build                  # بيطلع dist/
npm run preview                # معاينة الـ build محليًا
```

`npm run build` بيعمل `tsc -b` الأول (فحص أنواع) وبعدها `vite build`. لو فيه خطأ أنواع، البناء بيقف.

### متغيرات البيئة

كل إعدادات Firebase بتتقرأ من `import.meta.env` — **مفيش أي مفتاح مكتوب في الكود**.
انسخ `.env.example` لـ `.env.local` وحط القيم الستة. الملف ده في `.gitignore`.

| المتغير | من فين |
| --- | --- |
| `VITE_FIREBASE_API_KEY` | Project settings → Your apps → Web app |
| `VITE_FIREBASE_AUTH_DOMAIN` | نفس المكان |
| `VITE_FIREBASE_PROJECT_ID` | نفس المكان |
| `VITE_FIREBASE_STORAGE_BUCKET` | نفس المكان |
| `VITE_FIREBASE_MESSAGING_SENDER_ID` | نفس المكان |
| `VITE_FIREBASE_APP_ID` | نفس المكان |
| `VITE_USE_EMULATORS` | `true` للتشغيل المحلي على المحاكيات |

المفاتيح دي عامة بطبيعتها (بتظهر في المتصفح زي أي تطبيق Firebase ويب). الحماية الحقيقية في
`firestore.rules`، مش في إخفاء المفتاح.

---

## ٢. تجهيز Firebase (مرة واحدة)

1. **Authentication → Sign-in method → Email/Password: مفعّل.**
2. **Firestore Database:** أنشئ قاعدة البيانات واختار الريجون (مش بيتغير بعد كده).
3. **صلاحيات النشر:** على GitHub Pages أو Hosting، ضيف الدومين في
   **Authentication → Settings → Authorized domains** (التفاصيل في القسم ٦).
4. **الإعدادات والبيانات الأولية:** شغّل سكربت الزرع (القسم ٣).
5. **قواعد الأمان والفهارس:** انشرهم (القسم ٤).

---

## ٣. تهيئة النظام (من جوه التطبيق — الطريقة الأساسية)

أول ما المطور أو الأب الكاهن يدخل والنظام لسه مفيهوش إعدادات، بتظهر شاشة
**«تهيئة النظام»** (`/#/app/setup`): بتعرض بالتفصيل إيه اللي هيتكتب، وزرار تأكيد واحد.

بتكتب:

- `settings/system` — الحضور والأسئلة ٥٠/٥٠، والمحاضرة ٢٥ + ٢٥، وخمسة مكوّنات أعمال سنة × ٢٠٪،
  والحرمان بعد ٣ شهور من غير نوتة.
- `settings/policies` — نص السياسات (نسخة أولية).
- `books/book-1..4` — الكتب الأربعة ومواد المنهج.
- `terms/2026-T1` و`terms/2027-T2` — الترمين بتواريخهم.
- `batches/batch-current` — الدفعة الأولى.

**آمنة للتكرار:** كل مستند باسم ثابت، والشاشة بتقرا الموجود وتكتب الناقص بس، فالتشغيل
التاني مش بيضيف ولا بيغيّر حاجة. القواعد بتسمح بالكتابة دي للأب الكاهن والمطور بس
(`settings`, `books`, `terms`, `batches`).

## ٣.١ سكربت الزرع (اختياري)

لو حد فضّل الطرفية، السكربت لسه موجود — التطبيق مش بيعتمد عليه.

الإعدادات كلها في `settings/system` في Firestore. القيم الافتراضية في
`scripts/default-settings.json` (بيانات، مش كود — التطبيق بيقرأها من Firestore ومش بيعرفها).

**على المشروع الحقيقي** (محتاج Service Account key من
Project settings → Service accounts → Generate new private key):

```bash
npm install --no-save firebase-admin
node scripts/seed.mjs --key ./serviceAccount.json
```

**على المحاكيات** (محلي، من غير مفاتيح):

```bash
npx firebase emulators:start --only auth,firestore
# في تيرمنال تاني:
FIRESTORE_EMULATOR_HOST=127.0.0.1:8080 GCLOUD_PROJECT=khodam-system-2027 node scripts/seed.mjs
```

**أول حساب دخول** (المطور، اللي بيعمل منه حساب الأب الكاهن):

```bash
node scripts/seed.mjs --key ./serviceAccount.json --admin you@example.com 'كلمة-سر-قوية' developer
```

السكربت بيكتب: `settings/system`، `settings/policies`، ٤ كتب، ترمين (٢٠٢٦/١ و٢٠٢٧/٢)،
ودفعة واحدة اسمها «الدفعة الحالية» عشان شاشة الحضور تشتغل من أول يوم.

> الدارسين الحقيقيين **مش** بينزلوا بالسكربت. الاستيراد بيتم بعد موافقة سامي على مشروعه،
> وكل عيّنات التجربة أسماء وهمية.

---

### اختبار قواعد الأمان

`tests/rules.test.mjs` بيختبر الإسناد على محاكي Firestore: خادم مسند يقرا، وخادم مش مسند
بيترفض، والأمين والأب بيفضلوا شايفين الكل. التشغيل محتاج أدوات مؤقتة:

```bash
mkdir /tmp/rt && cd /tmp/rt && npm init -y
npm install --legacy-peer-deps firebase@10.14.1 @firebase/rules-unit-testing@3 firebase-tools@13
cp <repo>/tests/rules.test.mjs .
npx firebase emulators:exec --only firestore --project demo-khodam "node rules.test.mjs"
```

## ٤. قواعد الأمان والفهارس

```bash
firebase deploy --only firestore:rules,firestore:indexes --project khodam-system-2027
```

(الأمر ده **مش** اتنفذ في المرحلة دي — الرفع قرارك.)

`firestore.rules` مبني على جدول الصلاحيات في الخطة:

- القاعدة العامة: كل حاجة ممنوعة إلا اللي مكتوب إنها مسموحة.
- الدور: `request.auth.token.role` لو موجود (custom claim)، وإلا مستند `users/{uid}`.
- الكلاينت ممنوع يكتب الحقول المحسوبة، وممنوع يغيّر كود الدارس بعد إنشائه.
- النوتة: الدارس بيكتب على مستنده هو بس، وفي حدود يومين (بمقارنة `dayTs` بـ `request.time`)،
  ومش بيعدّل نوتة معتمدة.
- الحضور: التعديل بعد ٤٨ ساعة من التسجيل للأمين والأب بس.
- الإسناد: الخادم بيقرا حضور ونوتة الدارسين اللي في `servantIds` بتاعهم أو `servantIds`
  بتاع دفتهم بس. غير كده ممنوع — وده متختبر في `tests/rules.test.mjs`.
- `auditLog` و`studentRecords`: الكتابة من السيرفر بس (المرحلة الجاية بـ Cloud Functions).

`firestore.indexes.json` فيه الفهارس المركّبة اللي الشاشات بتستخدمها
(الدارسين بالدفعة، الحضور بالجلسة، النوتة بالحالة، الجلسات بالعرض، المحاولات بالدارس).

---

## ٥. هيكل المشروع

```
khodam-system/
├── index.html                # عربي RTL + خط Cairo
├── firebase.json             # Hosting + emulators + rules/indexes
├── .firebaserc               # المشروع الافتراضي
├── firestore.rules
├── firestore.indexes.json
├── .env.example
├── scripts/
│   ├── seed.mjs              # زرع الإعدادات والكتب والترمات
│   └── default-settings.json # القيم الافتراضية (بيانات)
└── src/
    ├── main.tsx              # HashRouter + AuthProvider
    ├── App.tsx               # المسارات
    ├── lib/
    │   ├── firebase.ts       # التهيئة من env + المحاكيات
    │   ├── auth.tsx          # الجلسة والدور وصلاحيات الواجهة
    │   ├── types.ts          # الفئات والمستندات
    │   ├── settings.ts       # قراءة الإعدادات + دمج إعدادات الترم
    │   ├── attendance.ts     # وحدات الغياب ونسبة الحضور (من الإعدادات)
    │   ├── codes.ts          # توليد الكود الشخصي الفريد
    │   ├── data.ts           # عمليات Firestore
    │   └── dates.ts          # تواريخ القاهرة
    ├── components/Layout.tsx
    └── pages/
        ├── Landing.tsx       # الصفحة التعريفية العامة
        ├── ApplyPlaceholder.tsx  # طلب الالتحاق (مرحلة جاية)
        ├── Login.tsx         # دخول واحد بخمسة تبويبات
        ├── Home.tsx          # لوحة كل فئة
        ├── Students.tsx      # قائمة وبحث
        ├── StudentEditor.tsx # إضافة/تعديل + كود تلقائي
        ├── Attendance.tsx    # تسجيل حضور السبت
        ├── NoteEntry.tsx     # النوتة (اليوم وأمس)
        ├── NotesReview.tsx   # مراجعة واعتماد
        └── SettingsView.tsx  # تعديل الأوزان والحدود من الشاشة
```

### المسارات

| المسار | مين | إيه |
| --- | --- | --- |
| `/#/` | الكل | الصفحة التعريفية |
| `/#/apply` | الكل | طلب الالتحاق (بديل مؤقت) |
| `/#/login` | الكل | دخول بخمسة تبويبات |
| `/#/app` | المسجلين | لوحة الفئة |
| `/#/app/students` | أمين/مساعد/أب/مطور | الدارسين |
| `/#/app/attendance` | خادم/أمين/مساعد | حضور السبت |
| `/#/app/note` | دارس | النوتة الروحية |
| `/#/app/review` | خادم/أمين/مساعد | مراجعة النوتة |
| `/#/app/settings` | أب/مطور | الإعدادات |

المسارات بتستخدم `HashRouter` عشان الصفحة تشتغل على GitHub Pages من غير أي إعداد إضافي
للـ 404، وعلى Firebase Hosting كمان.

---

## ٦. النشر

### GitHub Pages

```bash
# مرة واحدة
git init
git add .
git commit -m "نواة نظام إعداد الخدام"
git branch -M main
git remote add origin https://github.com/smarty-dev-eg/khodam-system.git
git push -u origin main
```

الطريقة الأسهل: **Settings → Pages → Source: GitHub Actions**، وأضف workflow بيبني وينشر
`dist`. أو من غير Actions:

```bash
npm run build
npx gh-pages -d dist        # بينشر dist على فرع gh-pages
```

ثم **Settings → Pages → Branch: gh-pages**. الرابط بيبقى:

```
https://smarty-dev-eg.github.io/khodam-system/
```

`vite.config.ts` فيه `base: './'` عشان المسارات النسبية تشتغل تحت اسم الريبو من غير تعديل.

### إضافة دومين الصفحات في Firebase Auth (خطوة إلزامية)

الدخول مش هيشتغل من GitHub Pages غير لما الدومين يبقى مسموح:

**Firebase Console → Authentication → Settings → Authorized domains → Add domain**

```
smarty-dev-eg.github.io
```

- حط الدومين من غير `https://` ومن غير أي مسار.
- `localhost` و`khodam-system-2027.firebaseapp.com` موجودين افتراضيًا — متشيلهمش.
- لو حطيت دومين مخصص بعدين (مثلًا `khodam.example.com`)، ضيفه هو كمان.
- `authDomain` في `.env.local` يفضل `khodam-system-2027.firebaseapp.com` حتى مع GitHub Pages،
  لأن ده اللي بيعمل إعادة توجيه تسجيل الدخول.

### Firebase Hosting (بديل)

```bash
npm run build
firebase deploy --only hosting --project khodam-system-2027
```

`firebase.json` مضبوط على `dist` مع rewrite لكل المسارات لـ `index.html`.

---

## ٧. الأرقام: كلها من الإعدادات

**مفيش نسبة ولا وزن ولا حد مكتوب في الكود.** كلهم في `settings/system`:

| المفتاح | معناه |
| --- | --- |
| `lateRules` | قواعد التأخير: من كام دقيقة، ووحدات غياب كل محاضرة |
| `attendanceWeights` | وزن الحضور ووزن الأسئلة |
| `questionsMaxScore` | درجة الأسئلة العظمى لكل سبت |
| `absenceLimits` | حد الغياب المتقطع والمتواصل |
| `thresholds` | أقل نسبة حضور وأقل نسبة أعمال سنة |
| `lectureWeights` | نصيب المحاضرة الواحدة: ٢٥ حضور + ٢٥ أسئلة (فالمحاضرة الأولى ٥٠٪ والتانية ٥٠٪) |
| `notes.*` | شروط النوتة (النسبة، الأيام، الاعتراف، التناول، شهور عدم التسليم، أيام الرجوع) |
| `work.components` | مكوّنات أعمال السنة الخمسة وأوزانها ودرجاتها العظمى |
| `work.adjustment` | سطر البونص/الخصم المنفصل بعد مجموع المكوّنات |
| `studentCode` | شكل الكود الشخصي (بادئة، عدد الأرقام، طول الجزء العشوائي) |
| `terms` | شهور الترم الأول والثاني |

### إعدادات لكل ترم

- `settings/system` = الأساس لكل الترامات.
- `settings/term_<termId>` = استثناء لترم واحد بس (زي `settings/term_2027-T2`).
  التطبيق بيقرأ الاتنين ويدمجهم، والترم بيغطي الأساس.

الأب الكاهن والمطور بيعدّلوا القيم من شاشة **الإعدادات** جوه النظام — من غير أي تعديل كود.

---

## ٨. القواعد المحسوبة اللي اتنفذت

### وحدات الغياب

وقت النزول بيتحوّل لدقايق من بداية اليوم الدراسي، وبعدين لقاعدة من `lateRules`:

| وقت النزول | المحاضرة الأولى | المحاضرة التانية |
| --- | --- | --- |
| ٦:٠٠ – ٦:٣٠ | حاضر | حاضر |
| ٦:٣٠ – ٧:٠٠ | ربع غياب (٠٫٢٥) | حاضر |
| ٧:٠٠ – ٨:٠٠ | غياب كامل | حاضر |
| بعد ٨:٠٠ | غياب كامل | غياب كامل |

### نسبة الحضور

كل محاضرة بتتحسب لوحدها: نصيب الحضور ونصيب الأسئلة من `lectureWeights`
(٢٥ حضور + ٢٥ أسئلة = ٥٠ للمحاضرة)، والمحاضرتين = ١٠٠.

```
درجة المحاضرة = (وزن حضور × (١ − وحدات الغياب) + وزن أسئلة × (الدرجة ÷ الأقصى))
                 ÷ (وزن الحضور + وزن الأسئلة) × ١٠٠
النسبة        = متوسط درجات المحاضرات المسجّلة
```

درجة الأسئلة بتتسجل **لكل محاضرة** في شاشة الحضور، والأقصى من `questionsMaxScore`.

### الكود الشخصي

`KH-27-0001-X7Q` — بادئة + سنة + رقم مسلسل من عدّاد في Firestore + جزء عشوائي.
بيتحفظ في `codes/{code}` عشان يبقى فريد، ومش بيتغير بعد الإنشاء.

---

## ٩. اللي لسه ناقص (بصراحة)

| البند | الحالة |
| --- | --- |
| الأهلية والنجاح والرسوب والدرجات المنشورة | **متعمد مش متحسب** — القواعد المفتوحة تحت لسه محتاجة قرار سامي |
| مكوّنات أعمال السنة (الرصد) | الإعدادات موجودة، شاشة الرصد لسه |
| الامتحانات والاعتماد والسجل الموحد | المرحلة ٣ |
| المحاولات (`enrollments`) وربط الدارس بالعرض | النواة بتستخدم `batchId` مباشرة؛ المحاولة لسه |
| طلب الالتحاق ورمز المتابعة | صفحة بديلة واضحة في `/#/apply` |
| الأخبار | هيكل جاهز في الصفحة الرئيسية، المحتوى من الإدارة |
| الواجبات والأبحاث والتنبيهات والطلبات | المرحلة ٤ |
| الحساب على السيرفر (Cloud Functions) | الحساب حاليًا في الكلاينت عند القراءة؛ الحقول المحسوبة مش بتتخزن |
| custom claims | القواعد بتقرأ الدور من `users/{uid}`؛ الـ claims خطوة تقوية بعدين |
| بحث الدارسين | بحث في الكلاينت على القايمة المحمّلة (Firestore مفيهاش substring search) |

### قرارات اتحددت (٢٤ ديسمبر ٢٠٢٦)

1. **الحضور والأسئلة:** ٥٠٪ / ٥٠٪، وعلى مستوى المحاضرة ٢٥ حضور + ٢٥ أسئلة، يعني
   المحاضرة الأولى ٥٠٪ والتانية ٥٠٪. محفوظة في `attendanceWeights` و`lectureWeights`.
2. **أعمال السنة:** خمسة مكوّنات × ٢٠٪، بالترتيب ده: مسابقة الكتاب المقدس، مسابقة المنهج
   الدراسي، تحضير دروس الخدمة، مسابقة تسميع المزامير، مسابقة اللغة القبطية. والبونص/الخصم
   سطر منفصل بيتضاف أو بيتخصم بعد الجمع، مش مكوّن سادس.
3. **الحرمان من النوتة:** ٣ **شهور** من غير تسليم، مش ٣ نوتات — النوتة شهرية
   (`notes.maxMissingNoteMonths`).

### قرار مفتوح لسه (بيمنع أي حساب نتائج)

**درجة النجاح:** سامي بيقول نجاح الكتاب ١٠٠٪، وامتحان كل مادة من ١٠٠ درجة — بيتوضح
معاه. لحد ما يتحدد، الأهلية والنجاح والرسوب مش بيتحسبوا ومش بيتعرضوا في النظام.

### ملاحظة على دخول الدارس

الخطة بتقول الدارس بيدخل بكوده وبريده. Firebase Auth محتاج بريد وكلمة سر، فالصفحة بتطلب
التلاتة: بريد + كلمة سر + الكود الشخصي، والكود بيتطابق مع مستند الدارس بعد الدخول —
مش مطابق ← الحساب بيتقفل. لو عايز دخول بكود بس من غير كلمة سر، ده محتاج Cloud Function
بتطلع custom token (مرحلة جاية).

---

## ١٠. أوامر مفيدة

```bash
npm run dev            # تطوير
npm run build          # بناء + فحص أنواع
npm run preview        # معاينة البناء
npm run seed           # زرع الإعدادات (محتاج مفتاح)
npm run emulators      # محاكيات Auth + Firestore + UI
```

للتشغيل على المحاكيات: `VITE_USE_EMULATORS=true` في `.env.local`، وشغّل
`npx firebase emulators:start --only auth,firestore` في تيرمنال تاني.
