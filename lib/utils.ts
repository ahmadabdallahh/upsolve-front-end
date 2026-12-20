import { getRuntimePreferences } from "@/lib/preferences";
import { aiQuotaDetailsSchema } from "@/lib/api/contracts";

export function cn(...values: Array<string | false | null | undefined>) {
  return values.filter(Boolean).join(" ");
}

const EN_API_ERRORS: Record<string, string> = {
  AI_USER_BUDGET_EXCEEDED:
    "Daily server AI section request limit reached. Add your own API key in Settings → AI to bypass the server quota, or wait for the reset.",
  AI_KEY_INVALID: "The API key was rejected by the provider. Check it and try again.",
  AI_BASE_URL_INVALID: "The custom base URL is invalid.",
  AI_BASE_URL_REQUIRED: "Enter a base URL for the custom provider.",
  AI_MODEL_INVALID: "The selected model is not available for this provider.",
  EMAIL_IN_USE: "This email address is already in use.",
  CONFLICT: "This username is already taken.",
  COMPARE_INCOMPATIBLE: "These analyses use incompatible metrics or versions.",
  ANALYSIS_SELECTION_EMPTY: "Choose at least one contest or a date range.",
  TRAINING_GENERATION_IN_PROGRESS:
    "A training plan is already being generated. Wait and try again.",
  TRAINING_INSUFFICIENT_PROBLEMS: "Not enough suitable problems were found for this week.",
  LAST_ADMIN_REQUIRED: "At least one admin account must remain.",
  STORED_REPORT_INVALID: "The stored report is invalid. Run a new analysis.",
  PAYLOAD_TOO_LARGE: "The submitted data is too large.",
  TIMEOUT: "The request timed out. Try again.",
};

const AR_API_ERRORS: Record<string, string> = {
  AI_INVALID_OUTPUT: "أعاد الذكاء الاصطناعي استجابة غير صالحة. حاول مرة أخرى.",
  AI_RATE_LIMITED: "يتلقى مزوّد الذكاء الاصطناعي طلبات كثيرة. انتظر ثم حاول مرة أخرى.",
  AI_USER_BUDGET_EXCEEDED:
    "تم الوصول إلى الحد اليومي لطلبات أقسام الذكاء الاصطناعي على الخادم. أضف مفتاح API خاصًا بك من الإعدادات ← الذكاء الاصطناعي لتجاوز حصة الخادم، أو انتظر إعادة التعيين.",
  AI_BUDGET_EXCEEDED:
    "تم الوصول إلى الحد اليومي لطلبات أقسام الذكاء الاصطناعي. انتظر إعادة التعيين أو أضف مفتاح API خاصًا بك من الإعدادات ← الذكاء الاصطناعي.",
  AI_CONFIGURATION_ERROR: "لم تتم تهيئة خدمة الذكاء الاصطناعي بشكل صحيح.",
  AI_KEY_INVALID: "رفض المزوّد مفتاح API. تحقق منه وحاول مرة أخرى.",
  AI_BASE_URL_INVALID: "عنوان URL الأساسي للمزوّد المخصص غير صالح.",
  AI_BASE_URL_REQUIRED: "أدخل عنوان URL الأساسي للمزوّد المخصص.",
  AI_MODEL_INVALID: "النموذج المحدد غير متاح لهذا المزوّد.",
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
  CONFLICT: "اسم المستخدم مستخدم بالفعل.",
  IDEMPOTENCY_CONFLICT: "يتعارض هذا الطلب مع طلب سابق. أعد المحاولة.",
  ANALYSIS_NOT_RETRYABLE: "لم يعد هذا التحليل قابلًا لإعادة المحاولة.",
  ANALYSIS_NOT_ACTIVE: "هذا التحليل لم يعد نشطًا.",
  ANALYSIS_NOT_COMPLETED: "لم يكتمل هذا التحليل بعد.",
  ANALYSIS_IN_PROGRESS: "هذا التحليل ما زال قيد التنفيذ.",
  ANALYSIS_SELECTION_EMPTY: "اختر مسابقة واحدة على الأقل أو نطاق تاريخ.",
  BAD_REQUEST: "الطلب غير صالح.",
  HTTP_ERROR: "فشل الطلب. حاول مرة أخرى.",
  TIMEOUT: "انتهت مهلة الطلب. حاول مرة أخرى.",
  INVALID_RESPONSE: "أعاد الخادم استجابة غير متوقعة.",
  NETWORK_ERROR: "تعذر الاتصال. تحقق من اتصالك وحاول مرة أخرى.",
  ACCOUNT_DEACTIVATED: "هذا الحساب معطّل.",
  ACCOUNT_NOT_DEACTIVATED: "هذا الحساب ليس معطّلًا.",
  EMAIL_VERIFICATION_REQUIRED: "تحقق من بريدك الإلكتروني أولًا.",
  INVALID_CREDENTIALS: "اسم المستخدم أو البريد أو كلمة المرور غير صحيحة.",
  EMAIL_IN_USE: "هذا البريد الإلكتروني مستخدم بالفعل.",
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
  TRAINING_GENERATION_IN_PROGRESS: "يجري توليد خطة تدريب بالفعل. انتظر ثم حاول مرة أخرى.",
  TRAINING_INSUFFICIENT_PROBLEMS: "لم يتم العثور على مشاكل مناسبة كافية لهذا الأسبوع.",
  CSRF_INVALID: "انتهت صلاحية الجلسة. حاول مرة أخرى.",
  ROLE_NOT_ELIGIBLE: "يجب أن يكون الحساب موثّقًا ونشطًا لتغيير دوره.",
  COACH_LINK_NOT_ELIGIBLE: "يجب أن يكون الطالب موثّقًا ونشطًا للربط مع مدرب.",
  COMPARE_INCOMPATIBLE: "هذان التحليلان يستخدمان مقاييس أو إصدارات غير متوافقة.",
  LAST_ADMIN_REQUIRED: "يجب أن يبقى حساب مدير واحد على الأقل.",
  STORED_REPORT_INVALID: "التقرير المخزّن غير صالح. نفّذ تحليلًا جديدًا.",
  PAYLOAD_TOO_LARGE: "البيانات المرسلة كبيرة جدًا.",
};

function quotaErrorMessage(details: unknown, arabic: boolean) {
  const parsed = aiQuotaDetailsSchema.safeParse(details);
  if (!parsed.success) return null;
  const { limit, used, remaining, resetAt, byokEndpoint } = parsed.data;
  const reset = (() => {
    const date = new Date(resetAt);
    if (Number.isNaN(date.getTime())) return resetAt;
    try {
      return new Intl.DateTimeFormat(formattingLocale(), {
        dateStyle: "medium",
        timeStyle: "short",
      }).format(date);
    } catch {
      return resetAt;
    }
  })();
  return arabic
    ? `تم الوصول إلى الحد اليومي لطلبات أقسام الذكاء الاصطناعي: استُخدم ${used} من ${limit} (${remaining} متبقٍ). يعود الحد في ${reset}. أضف مفتاح API خاصًا بك عبر ${byokEndpoint} لتجاوز الحصة. المقاييس الحتمية لا تتأثر.`
    : `Daily AI section request limit reached: ${used} of ${limit} used (${remaining} remaining). Quota resets ${reset}. Add your own API key via ${byokEndpoint} to bypass the server quota. Deterministic metrics are unaffected.`;
}

export function errorMessage(error: unknown, fallback = "Something went wrong. Try again.") {
  const arabic = formattingLocale() === "ar-u-nu-latn";
  if (error && typeof error === "object" && "code" in error && typeof error.code === "string") {
    if (error.code === "AI_USER_BUDGET_EXCEEDED" && "details" in error) {
      const detailed = quotaErrorMessage(error.details, arabic);
      if (detailed) return detailed;
    }
    const map = arabic ? AR_API_ERRORS : EN_API_ERRORS;
    const localized = map[error.code];
    if (localized) return localized;
    if (arabic) return fallback;
  }
  if (arabic) return fallback;
  return error instanceof Error && error.message ? error.message : fallback;
}

export function formattingLocale(locale?: string) {
  const resolved =
    locale ?? (typeof document !== "undefined" ? document.documentElement.lang : "en");
  return resolved === "ar" ? "ar-u-nu-latn" : "en";
}

const DATE_FORMAT_PARTS: Record<string, (year: string, month: string, day: string) => string> = {
  mdy: (year, month, day) => `${month}/${day}/${year}`,
  dmy: (year, month, day) => `${day}/${month}/${year}`,
  ymd: (year, month, day) => `${year}-${month}-${day}`,
};

function isValidTimeZone(timeZone: string | undefined) {
  if (!timeZone) return false;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone }).format();
    return true;
  } catch {
    return false;
  }
}

export function formatDate(
  value: string | null,
  options?: Intl.DateTimeFormatOptions,
  locale?: string,
) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  const prefs = getRuntimePreferences();
  const resolved: Intl.DateTimeFormatOptions = { ...options };
  if (!resolved.timeZone && prefs?.timezone && isValidTimeZone(prefs.timezone))
    resolved.timeZone = prefs.timezone;

  try {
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

    return new Intl.DateTimeFormat(
      formattingLocale(locale),
      Object.keys(resolved).length > 0
        ? resolved
        : {
            dateStyle: "medium",
            timeStyle: "short",
          },
    ).format(date);
  } catch {
    try {
      const fallback = { ...resolved };
      delete fallback.timeZone;
      return new Intl.DateTimeFormat(
        "en",
        Object.keys(fallback).length > 0
          ? fallback
          : {
              dateStyle: "medium",
              timeStyle: "short",
            },
      ).format(date);
    } catch {
      return "—";
    }
  }
}

export function formatPercent(value: number | null) {
  return value === null ? "—" : `${Math.round(value * 100)}%`;
}

export function formatDuration(seconds: number | null) {
  if (seconds === null) return "—";
  const ar = formattingLocale() === "ar-u-nu-latn";
  if (seconds < 60) return `${Math.round(seconds)}${ar ? " ث" : "s"}`;
  if (seconds < 3600) return `${Math.round(seconds / 60)}${ar ? " د" : "m"}`;
  return `${(seconds / 3600).toFixed(1)}${ar ? " س" : "h"}`;
}
