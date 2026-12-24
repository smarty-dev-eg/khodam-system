import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

/**
 * إعداد خادم التقاط الشاشات فقط: بيستبدل Firebase ببديل ثابت
 * (src/screens/mock-firebase.ts) وبيمرر إعدادات وهمية عشان الشاشات تتفتح
 * من غير حساب حقيقي. عمره ما بيُستعمل في بناء التطبيق ولا في النشر.
 */
const mock = new URL('./src/screens/mock-firebase.ts', import.meta.url).pathname;

const env = (v: string) => JSON.stringify(v);

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: [
      { find: /^firebase\/app$/, replacement: mock },
      { find: /^firebase\/auth$/, replacement: mock },
      { find: /^firebase\/firestore$/, replacement: mock },
    ],
  },
  define: {
    'import.meta.env.VITE_FIREBASE_API_KEY': env('mock'),
    'import.meta.env.VITE_FIREBASE_AUTH_DOMAIN': env('mock'),
    'import.meta.env.VITE_FIREBASE_PROJECT_ID': env('mock'),
    'import.meta.env.VITE_FIREBASE_STORAGE_BUCKET': env('mock'),
    'import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID': env('mock'),
    'import.meta.env.VITE_FIREBASE_APP_ID': env('mock'),
    'import.meta.env.VITE_USE_EMULATORS': env('false'),
  },
  server: { port: 5201, strictPort: true, host: '127.0.0.1' },
  optimizeDeps: { entries: ['index.html'] },
});
