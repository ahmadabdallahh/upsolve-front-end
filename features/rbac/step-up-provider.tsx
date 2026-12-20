"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useSessionQuery } from "@/features/auth/hooks";
import { bindStepUpPassword } from "./step-up";

interface StepUpValue {
  password: string;
  setPassword: (value: string) => void;
  clear: () => void;
}

const StepUpContext = createContext<StepUpValue | null>(null);

export function StepUpProvider({ children }: { children: ReactNode }) {
  const [password, setPassword] = useState("");
  const passwordRef = useRef("");
  useEffect(() => {
    passwordRef.current = password;
  }, [password]);
  const { data: user } = useSessionQuery();
  const clear = useCallback(() => {
    passwordRef.current = "";
    setPassword("");
  }, []);

  useEffect(() => {
    return bindStepUpPassword(() => passwordRef.current, clear);
  }, [clear]);

  // A logout or an account switch must never inherit the previous admin's password.
  useEffect(() => {
    queueMicrotask(clear);
  }, [user?.id, clear]);

  return (
    <StepUpContext.Provider value={{ password, setPassword, clear }}>
      {children}
    </StepUpContext.Provider>
  );
}

export function useAdminStepUp(): StepUpValue {
  const value = useContext(StepUpContext);
  if (!value) throw new Error("useAdminStepUp must be used inside StepUpProvider");
  return value;
}
