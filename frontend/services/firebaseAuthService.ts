import {
  signInWithPopup,
  GoogleAuthProvider,
  signInWithCredential,
  UserCredential,
} from "firebase/auth";
import { auth } from "../config/firebaseConfig";
import * as Google from "expo-auth-session/providers/google";
import { makeRedirectUri } from "expo-auth-session";

const GOOGLE_CLIENT_ID =
  "314532593412-f92vj9itmdjabrui1on0hcr0t3doglu0.apps.googleusercontent.com";

export interface SocialAuthResult {
  user: {
    uid: string;
    email: string | null;
    displayName: string | null;
    photoURL: string | null;
    providerId: string;
  };
  credential: UserCredential;
}

export const signInWithGoogle = async (): Promise<SocialAuthResult> => {
  try {
    const redirectUri = makeRedirectUri({
      scheme: "musicmoblieapp",
      path: "redirect",
    });

    const [request, response, promptAsync] = Google.useAuthRequest({
      clientId: GOOGLE_CLIENT_ID,
      redirectUri,
    });

    const result = await promptAsync();

    if (result.type !== "success") {
      throw new Error("Google sign-in was cancelled or failed");
    }

    // Get the ID token from the result
    const { id_token } = result.params;

    // Create a Google credential with the token
    const credential = GoogleAuthProvider.credential(id_token);

    // Sign in to Firebase with the credential
    const userCredential = await signInWithCredential(auth, credential);

    return {
      user: {
        uid: userCredential.user.uid,
        email: userCredential.user.email,
        displayName: userCredential.user.displayName,
        photoURL: userCredential.user.photoURL,
        providerId: "google.com",
      },
      credential: userCredential,
    };
  } catch (error: any) {
    console.error("Google sign-in error:", error);
    throw new Error(error.message || "Failed to sign in with Google");
  }
};

export const signInWithGoogleWeb = async (): Promise<SocialAuthResult> => {
  try {
    const provider = new GoogleAuthProvider();
    provider.addScope("profile");
    provider.addScope("email");

    const result = await signInWithPopup(auth, provider);

    return {
      user: {
        uid: result.user.uid,
        email: result.user.email,
        displayName: result.user.displayName,
        photoURL: result.user.photoURL,
        providerId: "google.com",
      },
      credential: result,
    };
  } catch (error: any) {
    console.error("Google web sign-in error:", error);
    throw new Error(error.message || "Failed to sign in with Google");
  }
};

/**
 * Sign out from Firebase
 */
export const firebaseSignOut = async (): Promise<void> => {
  try {
    await auth.signOut();
  } catch (error: any) {
    console.error("Sign out error:", error);
    throw new Error(error.message || "Failed to sign out");
  }
};
