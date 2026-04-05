"use client";
import { useState, createContext, useContext } from "react";
import SignupModal from "./SignupModal";

const SignupContext = createContext<() => void>(() => {});
export const useSignupModal = () => useContext(SignupContext);

export default function LandingWrapper({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);

  return (
    <SignupContext.Provider value={() => setOpen(true)}>
      {children}
      <SignupModal open={open} onClose={() => setOpen(false)} />
    </SignupContext.Provider>
  );
}
