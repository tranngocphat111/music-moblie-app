import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth, initializeAuth, Auth } from "firebase/auth";
import AsyncStorage from "@react-native-async-storage/async-storage";

const firebaseConfig = {
  apiKey: "AIzaSyCszioGSWTuj3POXkki1OnYiuRHMeBClvU",
  authDomain: "music-app-sptunes.firebaseapp.com",
  projectId: "music-app-sptunes",
  storageBucket: "music-app-sptunes.firebasestorage.app",
  messagingSenderId: "314532593412",
  appId: "1:314532593412:android:5f4ccde9da25c5a9ba5a51",
};

// Initialize Firebase
let app;
if (getApps().length === 0) {
  app = initializeApp(firebaseConfig);
} else {
  app = getApp();
}

let auth: Auth;
try {
  auth = initializeAuth(app);
} catch (error) {
  auth = getAuth(app); 
}

export { auth };
export default app;
