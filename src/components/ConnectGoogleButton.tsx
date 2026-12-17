import * as React from "react";
import { Button } from "./Button";

type Feature = "gmail" | "calendar" | "driveFile";

type Props = {
  feature: Feature | Feature[];
  children?: React.ReactNode;
  onConnected?: (email: string) => void;
};

export function ConnectGoogleButton({ feature, children, onConnected }: Props) {
  const openFlow = () => {
    const popup = window.open("about:blank", "google_integrations", "width=480,height=720");
    if (!popup) return;

    const listener = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      const data = event.data;
      if (data?.type === "GOOGLE_INTEGRATION_SUCCESS") {
        onConnected?.(typeof data.email === "string" ? data.email : "Google Drive connecté");
        window.removeEventListener("message", listener);
      } else if (data?.type === "GOOGLE_INTEGRATION_ERROR") {
        window.removeEventListener("message", listener);
      }
    };
    window.addEventListener("message", listener);

    const features = Array.isArray(feature) ? feature : [feature];
    fetch(`/_api/auth/google_integrations_authorize?feature=${encodeURIComponent(features.join(","))}`)
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok || !data.authorize_url) throw new Error("start_failed");
        popup.location.href = data.authorize_url;
      })
      .catch(() => {
        window.removeEventListener("message", listener);
        popup.close();
      });
  };

  return (
    <Button type="button" onClick={openFlow}>
      {children || "Connect Google"}
    </Button>
  );
}