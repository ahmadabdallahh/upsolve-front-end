let adminStepUpPassword = "";

export function setAdminStepUpPassword(value: string): void {
  adminStepUpPassword = value;
}

export function getAdminStepUpPassword(): string {
  return adminStepUpPassword.trim();
}

export function adminStepUpBody(): { password?: string } {
  const password = getAdminStepUpPassword();
  return password ? { password } : {};
}
