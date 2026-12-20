import React from "react";
import { ClerkProvider, useAuth, useClerk, useUser } from "@clerk/react";
import Page from "./page";
function Workspace() {
  const { isLoaded, isSignedIn, sessionId, userId, getToken } = useAuth();
  const { user, isLoaded: userLoaded } = useUser();
  const ready =
    isLoaded && (!isSignedIn || (userLoaded && user?.id === userId));
  const clerk = useClerk();
  const [timeout, expire] = React.useState(false);
  React.useEffect(() => {
    if (ready) return;
    const timer = setTimeout(() => expire(true), 8000);
    return () => clearTimeout(timer);
  }, [ready]);
  if (timeout) return <Page unavailable />;
  if (!ready)
    return (
      <p role="status" className="wrap">
        Opening your workspace…
      </p>
    );
  if (!isSignedIn)
    return (
      <Page
        key="visitor"
        login={() => clerk.openSignIn()}
        signup={() => clerk.openSignUp()}
      />
    );
  const linked = user?.externalAccounts?.find(
    (a) => a.emailAddress === user.primaryEmailAddress?.emailAddress,
  );
  const googlePhoto = user?.externalAccounts?.find(
    (a) =>
      a.provider === "google" &&
      a.emailAddress === user.primaryEmailAddress?.emailAddress,
  )?.imageUrl;
  const contact = {
    name:
      user?.fullName?.trim() ||
      [user?.firstName || linked?.firstName, user?.lastName || linked?.lastName]
        .filter(Boolean)
        .join(" ")
        .trim(),
    email: user?.primaryEmailAddress?.emailAddress || "",
    phone: user?.primaryPhoneNumber?.phoneNumber || "",
  };
  return (
    <Page
      key={sessionId}
      account={{
        sessionId,
        getToken,
        contact,
        photo: (user?.hasImage && user.imageUrl) || googlePhoto || "",
        canResetPhoto: !!user?.hasImage,
        googlePhoto,
        changePhoto: async (file: File | null) => {
          if (!user || user.id !== userId || clerk.session?.id !== sessionId)
            throw Error("Session changed");
          const image = await user.setProfileImage({ file });
          const url = file
            ? image?.publicUrl || user.imageUrl
            : googlePhoto || "";
          await user.reload().catch(() => undefined);
          return url;
        },
        label: contact.email || contact.name || "Signed in",
        settings: () => clerk.openUserProfile(),
        logout: () => clerk.signOut({ redirectUrl: window.location.origin }),
      }}
    />
  );
}
export default function Login({ pk }: { pk: string }) {
  return (
    <ClerkProvider publishableKey={pk}>
      <Workspace />
    </ClerkProvider>
  );
}
