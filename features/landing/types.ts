import type { MouseEvent } from "react";
import type { AuthMode } from "@/features/auth/components/auth-dialog";

export type OpenAuth = (mode: AuthMode, event: MouseEvent<HTMLAnchorElement>) => void;
