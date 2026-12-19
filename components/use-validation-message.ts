import { useTranslations } from "next-intl";

const STATIC_KEYS: Record<string, string> = {
  "Username must be 3–32 letters, digits, or underscores.": "usernameSize",
  "Username must use only letters, digits, or underscores.": "usernameChars",
  "Enter a valid email address.": "emailInvalid",
  "Email must be 254 characters or fewer.": "emailMax",
  "Enter the 6-digit verification code.": "codeInvalid",
  "Password must be at least 12 characters (max 72 UTF-8 bytes).": "passwordBytes",
  "Password must be between 12 and 72 UTF-8 bytes.": "passwordBytes",
  "Password is required.": "passwordRequired",
  "Password must not exceed 72 UTF-8 bytes.": "passwordMax",
  "Confirm your password.": "confirmPassword",
  "Passwords do not match.": "passwordsMismatch",
  "Enter your username or email.": "identifierRequired",
  "Username or email must be 254 characters or fewer.": "identifierMax",
  "This reset token is invalid or expired.": "resetTokenInvalid",
  "Link must be an http(s) URL.": "httpUrl",
  "Enter a valid IANA timezone.": "timezoneInvalid",
  "Enter at least 3 characters.": "handleMin",
  "Use at most 24 characters.": "handleMax",
  "Use letters, numbers, underscores, or hyphens.": "handleChars",
  "Enter an API key.": "apiKeyRequired",
  "API key must be at least 4 characters.": "apiKeyMin",
  "Use at most 50 custom models.": "customModelsMax",
  "Use at most 512 characters.": "max512",
  "Use at most 500 characters.": "max500",
  "Use at most 80 characters.": "max80",
  "Enter a valid UUID.": "uuidInvalid",
  "Use at most 100 characters.": "max100",
  "Use at most 300 characters.": "max300",
  "Choose a JPEG, PNG, or WebP image.": "avatarFileType",
  "Image must be 2 MB or smaller.": "avatarFileSize",
  "Invalid URL": "httpUrl",
};

const PREFIX_KEYS: [string, string][] = [
  ["Missing model id in line: ", "missingModelId"],
  ['Tier must be "free" or "paid": ', "invalidTier"],
  ["Capabilities must be fast, reasoning, or coding: ", "invalidCapabilities"],
  ["Invalid model line: ", "invalidModelLine"],
];

export function useValidationMessage() {
  const t = useTranslations("Validation");

  return (message?: string) => {
    if (!message) return message;
    const key = STATIC_KEYS[message];
    if (key) return t(key);
    for (const [prefix, prefixKey] of PREFIX_KEYS) {
      if (message.startsWith(prefix)) {
        return t(prefixKey, { line: message.slice(prefix.length) });
      }
    }
    return message;
  };
}
