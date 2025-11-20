/**
 * 🔥 FIREBASE CONFIGURATION
 *
 * ⚠️ File này CHỈ dùng khi build STANDALONE APP
 * ❌ KHÔNG hoạt động với Expo Go
 *
 * 📌 Khi nào cần:
 * - Build APK/IPA với EAS Build (npx eas build)
 * - Muốn dùng Firebase Authentication thay vì Backend API
 *
 * 🔧 Cách sử dụng:
 * 1. Uncomment imports trong useFirebaseSocialAuth.ts
 * 2. Uncomment APPROACH 2 (Firebase) trong useFirebaseSocialAuth.ts
 * 3. Comment APPROACH 1 (Backend API) trong useFirebaseSocialAuth.ts
 * 4. Build app với: npx eas build --platform android/ios
 */

import { initializeApp, getApps, getApp, FirebaseApp } from "firebase/app";
import { getAuth, initializeAuth, Auth } from "firebase/auth";
// import AsyncStorage from "@react-native-async-storage/async-storage"; // Uncomment nếu cần persistence

const firebaseConfig = {
  apiKey: "AIzaSyCszioGSWTuj3POXkki1OnYiuRHMeBClvU",
  authDomain: "music-app-sptunes.firebaseapp.com",
  projectId: "music-app-sptunes",
  storageBucket: "music-app-sptunes.firebasestorage.app",
  messagingSenderId: "314532593412",
  appId: "1:314532593412:android:5f4ccde9da25c5a9ba5a51",
};

// Initialize Firebase App
let app: FirebaseApp;
if (getApps().length === 0) {
  app = initializeApp(firebaseConfig);
} else {
  app = getApp();
}

// Initialize Firebase Auth
let auth: Auth;
try {
  // ⚠️ initializeAuth KHÔNG hoạt động với Expo Go
  // ✅ Chỉ hoạt động với standalone build
  auth = initializeAuth(app, {
    // 📌 UNCOMMENT dòng dưới nếu muốn lưu auth state vào AsyncStorage
    // persistence: getReactNativePersistence(AsyncStorage)
  });
} catch (error) {
  // Fallback to getAuth nếu đã khởi tạo
  auth = getAuth(app);
}

export { auth };
export default app;
