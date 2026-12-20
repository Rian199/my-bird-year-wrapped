"use client";
import { createContext, useContext, type ReactNode } from "react";

type Access = { signedIn: boolean; openAccount?: () => void };
export const PhotoAccess = createContext<Access>({ signedIn: false });

export function usePersonalPhotos() {
  return useContext(PhotoAccess).signedIn;
}

export function PersonalPhotos({ children }: { children: ReactNode }) {
  const { signedIn, openAccount } = useContext(PhotoAccess);
  if (signedIn) return children;
  return (
    <div className="photo-invitation">
      <p>
        Use your own bird photos with a free account. Your photos stay on this
        device.
      </p>
      {openAccount ? (
        <button type="button" className="secondary" onClick={openAccount}>
          Sign in or create an account
        </button>
      ) : (
        <p>
          Sign-in is unavailable on this version. You can still share
          illustrated cards.
        </p>
      )}
    </div>
  );
}
