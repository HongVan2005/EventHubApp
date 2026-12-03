import { useEffect } from "react";
import * as WebBrowser from "expo-web-browser";
import * as Google from "expo-auth-session/providers/google";
import * as AuthSession from "expo-auth-session";
import { GOOGLE_WEB_CLIENT_ID, FACEBOOK_APP_ID } from "../oauthConfig";
import api from "../api/client";

WebBrowser.maybeCompleteAuthSession();

const FACEBOOK_DISCOVERY = {
  authorizationEndpoint: "https://www.facebook.com/v19.0/dialog/oauth",
  tokenEndpoint: "https://graph.facebook.com/v19.0/oauth/access_token",
};

/**
 * useGoogleAuth() — trả về { promptGoogleSignIn, googleReady }
 * Gọi promptGoogleSignIn() khi bấm nút "Login with Google".
 */
export function useGoogleAuth(onSuccess, onError) {
  const configured = !!GOOGLE_WEB_CLIENT_ID;

  const [request, response, promptAsync] = Google.useAuthRequest({
    webClientId: GOOGLE_WEB_CLIENT_ID,
    androidClientId: GOOGLE_WEB_CLIENT_ID,
  });

  useEffect(() => {
    if (!configured) return;
    if (response?.type === "success") {
      const { authentication } = response;
      handleGoogleToken(authentication.accessToken);
    } else if (response?.type === "error") {
      onError?.(new Error("Đăng nhập Google thất bại hoặc bị huỷ."));
    }
  }, [response]);

  const handleGoogleToken = async (accessToken) => {
    try {
      const profileRes = await fetch("https://www.googleapis.com/userinfo/v2/me", {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      const profile = await profileRes.json();
      const { data } = await api.post("/auth/oauth", {
        provider: "google",
        email: profile.email,
        full_name: profile.name,
        avatar_url: profile.picture,
      });
      onSuccess?.(data);
    } catch (err) {
      onError?.(err);
    }
  };

  const promptGoogleSignIn = () => {
    if (!configured) {
      onError?.(
        new Error(
          "Chưa cấu hình Google Client ID. Mở file src/oauthConfig.js và làm theo hướng dẫn để lấy Client ID miễn phí từ Google Cloud Console."
        )
      );
      return;
    }
    promptAsync();
  };

  return { promptGoogleSignIn, googleReady: !!request };
}

/**
 * useFacebookAuth() — trả về { promptFacebookSignIn }
 */
export function useFacebookAuth(onSuccess, onError) {
  const configured = !!FACEBOOK_APP_ID;
  const redirectUri = AuthSession.makeRedirectUri();

  const [request, response, promptAsync] = AuthSession.useAuthRequest(
    {
      clientId: FACEBOOK_APP_ID,
      scopes: ["public_profile", "email"],
      redirectUri,
      responseType: AuthSession.ResponseType.Token,
    },
    FACEBOOK_DISCOVERY
  );

  useEffect(() => {
    if (!configured) return;
    if (response?.type === "success") {
      handleFacebookToken(response.params.access_token);
    } else if (response?.type === "error") {
      onError?.(new Error("Đăng nhập Facebook thất bại hoặc bị huỷ."));
    }
  }, [response]);

  const handleFacebookToken = async (accessToken) => {
    try {
      const profileRes = await fetch(
        `https://graph.facebook.com/me?fields=id,name,email,picture.type(large)&access_token=${accessToken}`
      );
      const profile = await profileRes.json();
      const { data } = await api.post("/auth/oauth", {
        provider: "facebook",
        email: profile.email || `${profile.id}@facebook.eventhub`,
        full_name: profile.name,
        avatar_url: profile.picture?.data?.url,
      });
      onSuccess?.(data);
    } catch (err) {
      onError?.(err);
    }
  };

  const promptFacebookSignIn = () => {
    if (!configured) {
      onError?.(
        new Error(
          "Chưa cấu hình Facebook App ID. Mở file src/oauthConfig.js và làm theo hướng dẫn để lấy App ID miễn phí từ Meta for Developers."
        )
      );
      return;
    }
    promptAsync();
  };

  return { promptFacebookSignIn };
}
