import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';

const firebaseConfig = {
  apiKey:            process.env.NEXT_PUBLIC_FIREBASE_API_KEY            || '',
  authDomain:        process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN        || '',
  projectId:         process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID         || '',
  storageBucket:     process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET     || '',
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || '',
  appId:             process.env.NEXT_PUBLIC_FIREBASE_APP_ID             || '',
};

/**
 * Startup-time environment variable guard for Firebase Client SDK.
 * Checks explicit static property references so Next.js build-time inlining works correctly.
 */
export function validateFirebaseConfig(): boolean {
  if (typeof window === 'undefined') return true;

  const checks = [
    { key: 'NEXT_PUBLIC_FIREBASE_API_KEY', val: firebaseConfig.apiKey },
    { key: 'NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN', val: firebaseConfig.authDomain },
    { key: 'NEXT_PUBLIC_FIREBASE_PROJECT_ID', val: firebaseConfig.projectId },
    { key: 'NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET', val: firebaseConfig.storageBucket },
    { key: 'NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID', val: firebaseConfig.messagingSenderId },
    { key: 'NEXT_PUBLIC_FIREBASE_APP_ID', val: firebaseConfig.appId },
  ];

  const missing = checks.filter(({ val }) => !val || val.trim() === '' || val.includes('your_') || val.includes('DemoKey'));

  if (missing.length > 0) {
    console.error(
      `🚨 [Firebase Config Error] Missing or invalid Firebase Client Environment Variables:\n` +
      missing.map(({ key, val }) => `  - ${key}: ${val ? `"${val}" (invalid)` : 'undefined'}`).join('\n') +
      `\n\nPlease check your .env.local file in the hospital panel root directory and ensure all NEXT_PUBLIC_FIREBASE_* keys are populated.`
    );
    return false;
  }
  return true;
}

export const getFirebaseApp = () => {
  validateFirebaseConfig();
  if (getApps().length > 0) return getApp();
  return initializeApp(firebaseConfig);
};

export const getFirebaseAuth = () => {
  return getAuth(getFirebaseApp());
};
