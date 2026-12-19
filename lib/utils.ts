import { getRuntimePreferences } from "@/lib/preferences";
export function cn(...values: Array<string | false | null | undefined>) {
  return values.filter(Boolean).join(" ");
}

export function errorMessage(error: unknown, fallback = "Something went wrong. Try again.") {
  if (formattingLocale() === "ar-u-nu-latn") {
    if (error && typeof error === "object" && "code" in error && typeof error.code === "string") {
      const localized = AR_API_ERRORS[error.code];
      if (localized) return localized;
    }
    return fallback;
  }
  return error instanceof Error && error.message ? error.message : fallback;
}

const AR_API_ERRORS: Record<string, string> = {
  AI_INVALID_OUTPUT: "أعاد الذكاء الاصطناعي استجابة غير صالحة. حاول مرة أخرى.",
  AI_PROVIDER_ERROR: "تعذر الحصول على استجابة من مزوّد الذكاء الاصطناعي. حاول مرة أخرى.",
  AI_UNAVAILABLE: "خدمة الذكاء الاصطناعي غير متاحة مؤقتًا. حاول مرة أخرى.",
  AI_RATE_LIMITED: "يتلقى مزوّد الذكاء الاصطناعي طلبات كثيرة. انتظر ثم حاول مرة أخرى.",
  AI_TIMEOUT: "انتهت مهلة طلب الذكاء الاصطناعي. حاول مرة أخرى.",
  AI_BUDGET_EXCEEDED: "تم الوصول إلى الحد اليومي لطلبات الذكاء الاصطناعي. حاول غدًا.",
  AI_CONFIGURATION_ERROR: "لم تتم تهيئة خدمة الذكاء الاصطناعي بشكل صحيح.",
  CODEFORCES_HANDLE_REQUIRED: "أدخل معرّف Codeforces أولًا.",
  CODEFORCES_INVALID_HANDLE: "معرّف Codeforces غير صالح.",
  CODEFORCES_PROFILE_NOT_FOUND: "ملف Codeforces غير موجود.",
  CODEFORCES_HISTORY_LIMIT_EXCEEDED: "سجل Codeforces كبير جدًا بحيث لا يمكن تحليله.",
  CODEFORCES_BUSY: "Codeforces مشغول الآن. حاول بعد قليل.",
  CODEFORCES_TIMEOUT: "انتهت مهلة طلب Codeforces. حاول مرة أخرى.",
  CONFLICTING_SUBMISSION_ID: "أعادت Codeforces معرّفات إرسال متعارضة.",
  CODEFORCES_UNAVAILABLE: "Codeforces غير متاحة الآن. حاول مرة أخرى.",
  CODEFORCES_HTTP_ERROR: "أعادت Codeforces خطأ. حاول مرة أخرى.",
  CODEFORCES_INVALID_RESPONSE: "أعادت Codeforces استجابة غير صالحة.",
  CODEFORCES_RESPONSE_TOO_LARGE: "استجابة Codeforces أكبر من المسموح.",
  DATABASE_ERROR: "حدث خطأ في قاعدة البيانات. حاول مرة أخرى.",
  INTERNAL_ERROR: "حدث خطأ داخلي في الخادم. حاول مرة أخرى.",
  RATE_LIMITED: "طلبات كثيرة جدًا. انتظر ثم حاول مرة أخرى.",
  VALIDATION_ERROR: "تحقق من البيانات المدخلة وحاول مرة أخرى.",
  AUTH_REQUIRED: "سجّل الدخول للمتابعة.",
  FORBIDDEN: "ليست لديك صلاحية لهذا الإجراء.",
  NOT_FOUND: "العنصر المطلوب غير موجود.",
  CONFLICT: "حدث تعارض. حاول مرة أخرى.",
  IDEMPOTENCY_CONFLICT: "يتعارض هذا الطلب مع طلب سابق. أعد المحاولة.",
  ANALYSIS_NOT_RETRYABLE: "لم يعد هذا التحليل قابلًا لإعادة المحاولة.",
  ANALYSIS_NOT_ACTIVE: "هذا التحليل لم يعد نشطًا.",
  ANALYSIS_NOT_COMPLETED: "لم يكتمل هذا التحليل بعد.",
  ANALYSIS_IN_PROGRESS: "هذا التحليل ما زال قيد التنفيذ.",
  BAD_REQUEST: "الطلب غير صالح.",
  HTTP_ERROR: "فشل الطلب. حاول مرة أخرى.",
  INVALID_RESPONSE: "أعاد الخادم استجابة غير متوقعة.",
  NETWORK_ERROR: "تعذر الاتصال. تحقق من اتصالك وحاول مرة أخرى.",
  ACCOUNT_DEACTIVATED: "هذا الحساب معطّل.",
  ACCOUNT_NOT_DEACTIVATED: "هذا الحساب ليس معطّلًا.",
  EMAIL_VERIFICATION_REQUIRED: "تحقق من بريدك الإلكتروني أولًا.",
  INVALID_CREDENTIALS: "اسم المستخدم أو البريد أو كلمة المرور غير صحيحة.",
  EMAIL_TAKEN: "هذا البريد الإلكتروني مستخدم بالفعل.",
  USERNAME_TAKEN: "اسم المستخدم مستخدم بالفعل.",
  INVALID_VERIFICATION_CODE: "رمز التحقق غير صالح أو منتهي.",
  INVALID_TWO_FACTOR_CHALLENGE: "انتهت صلاحية تحدي التحقق بخطوتين. سجّل الدخول مرة أخرى.",
  TWO_FACTOR_ALREADY_ENABLED: "المصادقة الثنائية مفعّلة بالفعل.",
  TWO_FACTOR_NOT_ENABLED: "المصادقة الثنائية غير مفعّلة.",
  INVALID_CURRENT_PASSWORD: "كلمة المرور الحالية غير صحيحة.",
  REAUTH_REQUIRED: "أعد إدخال كلمة المرور أو سجّل الدخول بجوجل مرة أخرى ثم حاول.",
  LOCAL_PASSWORD_REQUIRED: "عيّن كلمة مرور قبل فصل Google عن حساب يعتمد على Google فقط.",
  INVALID_RESET_TOKEN: "رمز إعادة التعيين غير صالح أو منتهي.",
  EMAIL_UNCHANGED: "البريد الإلكتروني الجديد مطابق للحالي.",
  AVATAR_TOO_LARGE: "حجم الصورة يتجاوز 2 ميجابايت.",
  AVATAR_INVALID_TYPE: "اختر صورة JPEG أو PNG أو WebP.",
  TRAINING_ANALYSIS_REQUIRED: "أكمل تحليلًا قبل توليد خطة تدريب.",
  CSRF_INVALID: "انتهت صلاحية الجلسة. حاول مرة أخرى.",
  ROLE_NOT_ELIGIBLE: "يجب أن يكون الحساب موثّقًا ونشطًا لتغيير دوره.",
  COACH_LINK_NOT_ELIGIBLE: "يجب أن يكون الطالب موثّقًا ونشطًا للربط مع مدرب.",
};

export function formattingLocale(locale?: string) {
  const resolved = locale ?? (typeof document !== "undefined" ? document.documentElement.lang : "en");
  return resolved === "ar" ? "ar-u-nu-latn" : "en";
}

const DATE_FORMAT_PARTS: Record<string, (year: string, month: string, day: string) => string> = {
  mdy: (year, month, day) => `${month}/${day}/${year}`,
  dmy: (year, month, day) => `${day}/${month}/${year}`,
  ymd: (year, month, day) => `${year}-${month}-${day}`,
};

export function formatDate(value: string | null, options?: Intl.DateTimeFormatOptions, locale?: string) {
  if (!value) return "—";
  const date = new Date(value);
  const prefs = getRuntimePreferences();
  const resolved: Intl.DateTimeFormatOptions = { ...options };
  if (!resolved.timeZone && prefs?.timezone) resolved.timeZone = prefs.timezone;

  if (prefs?.dateFormat && DATE_FORMAT_PARTS[prefs.dateFormat]) {
    const parts = new Intl.DateTimeFormat(formattingLocale(locale), {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      timeZone: resolved.timeZone,
    })
      .formatToParts(date)
      .reduce<Record<string, string>>((acc, part) => {
        acc[part.type] = part.value;
        return acc;
      }, {});
    const dateText = DATE_FORMAT_PARTS[prefs.dateFormat](
      parts.year ?? "",
      parts.month ?? "",
      parts.day ?? "",
    );
    const timeStyle = resolved.timeStyle ?? (options ? undefined : "short");
    if (!timeStyle) return dateText;
    const timeText = new Intl.DateTimeFormat(formattingLocale(locale), {
      timeStyle,
      timeZone: resolved.timeZone,
    }).format(date);
    return `${dateText}, ${timeText}`;
  }

  return new Intl.DateTimeFormat(formattingLocale(locale), Object.keys(resolved).length > 0 ? resolved : {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

export function formatPercent(value: number | null) {
  return value === null ? "—" : `${Math.round(value * 100)}%`;
}

export function formatDuration(seconds: number | null) {
  if (seconds === null) return "—";
  if (seconds < 60) return `${Math.round(seconds)}s`;
  if (seconds < 3600) return `${Math.round(seconds / 60)}m`;
  return `${(seconds / 3600).toFixed(1)}h`;
}
