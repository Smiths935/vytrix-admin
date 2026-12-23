/**
 * Web config of the Firebase test project, used in development and preview. These values are public:
 * they ship in the page. Access is protected by Firebase sign-in and by vytrix-api.
 */
const TEST_PROJECT = {
  apiKey: 'AIzaSyBLpP6aaCt-7DMTywrhmugrWljAwOY-Ylc',
  authDomain: 'vytrix-test.firebaseapp.com',
  projectId: 'vytrix-test',
  appId: '1:969779685028:web:d793c955cf0f64e45ee831'
};

const fromEnv = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID
};

function readConfig() {
  if (fromEnv.apiKey) return fromEnv;
  // A production build must name its own project: never fall back to the test one.
  if (process.env.NEXT_PUBLIC_APP_ENV === 'production') {
    throw new Error('NEXT_PUBLIC_FIREBASE_* is required when NEXT_PUBLIC_APP_ENV=production');
  }
  return TEST_PROJECT;
}

export const firebaseConfig = readConfig();
