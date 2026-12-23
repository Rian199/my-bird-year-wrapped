"use client";
import { createContext, useContext, type ReactNode } from "react";

type Access = { signedIn: boolean; owner?: string; openAccount?: () => void };
export const PhotoAccess = createContext<Access>({ signedIn: false });

export function usePersonalPhotos() {
  return useContext(PhotoAccess).signedIn;
}

export function PersonalPhotos({ children }: { children: ReactNode }) {
  const { signedIn, openAccount } = useContext(PhotoAccess);
  if (signedIn) return children;
  if (!openAccount) return null;
  return (
    <div className="photo-invitation">
      <p>
        Use your own bird photos with a free account. Photos stay on this device
        unless you choose to save or submit them.
      </p>
      <button type="button" className="secondary" onClick={openAccount}>
        Sign in or create an account
      </button>
    </div>
  );
}
