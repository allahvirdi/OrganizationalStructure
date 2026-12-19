import { z } from "zod";
import { isoToJalali, isValidJalali } from "../../lib/date/jalali";

/**
 * بررسی اعتبار کد ملی ایران (الگوریتم چک‌سام رسمی).
 * ۱۰ رقم: ارقام ۱ تا ۹ در ضرایب ۱۰ تا ۲ ضرب، مد ۱۱، مقایسه با رقم دهم.
 */
function isValidIranianNationalCode(value: string): boolean {
  const digits = value.trim();
  if (digits.length !== 10 || !/^\d{10}$/.test(digits)) return false;
  if (new Set(digits).size === 1) return false; // تمام ارقام یکسان

  let sum = 0;
  for (let i = 0; i < 9; i++) {
    sum += Number(digits[i]) * (10 - i);
  }
  const remainder = sum % 11;
  const checkDigit = Number(digits[9]);
  const expected = remainder < 2 ? remainder : 11 - remainder;
  return checkDigit === expected;
}

const optionalIranianMobileSchema = z
  .string()
  .optional()
  .or(z.literal(""))
  .refine(
    (value) => !value || value.trim() === "" || /^09[0-9]{9}$/.test(value.trim()),
    "شماره همراه باید فرمت ایرانی معتبر داشته باشد (مانند 09121234567).",
  );

const optionalJalaliIsoSchema = z
  .string()
  .optional()
  .or(z.literal(""))
  .refine(
    (value) => {
      const iso = (value ?? "").trim();
      if (iso === "") {
        return true;
      }
      const jalali = isoToJalali(iso);
      return jalali !== null && isValidJalali(jalali);
    },
    "تاریخ تولد معتبر نیست.",
  );

/**
 * اعتبارسنجی فرم پرسنل (همسو با Backend: سازمان اجباری، کد ۸ رقمی، چک‌سام کد ملی، فیلدهای تکمیلی اختیاری).
 */
export const employeeBaseSchema = z.object({
  organizationId: z
    .string()
    .min(1, "انتخاب سازمان الزامی است."),
  personnelCode: z
    .string()
    .regex(/^[0-9]{8}$/, "کد پرسنلی باید عدد ۸ رقمی باشد."),
  firstName: z
    .string()
    .min(1, "نام الزامی است.")
    .max(200, "نام حداکثر ۲۰۰ کاراکتر است."),
  lastName: z
    .string()
    .min(1, "نام خانوادگی الزامی است.")
    .max(200, "نام خانوادگی حداکثر ۲۰۰ کاراکتر است."),
  nationalCode: z
    .string()
    .min(1, "کد ملی الزامی است.")
    .refine(isValidIranianNationalCode, "کد ملی معتبر نیست."),
  mobile: optionalIranianMobileSchema,
  birthDate: optionalJalaliIsoSchema,
  serviceYears: z
    .string()
    .regex(/^\d{1,3}$/, "سال سابقه باید عدد نامنفی باشد.")
    .optional()
    .or(z.literal("")),
  serviceMonths: z
    .string()
    .regex(/^(?:[0-9]|1[01])$/, "ماه سابقه باید بین ۰ تا ۱۱ باشد.")
    .optional()
    .or(z.literal("")),
  pezhvakMobile: z
    .string()
    .optional()
    .or(z.literal(""))
    .refine(
      (value) => !value || value.trim() === "" || /^09[0-9]{9}$/.test(value.trim()),
      "شماره پژواک باید فرمت موبایل ایرانی معتبر داشته باشد (مانند 09191234567).",
    ),
});

export const employeeSchema = employeeBaseSchema.refine(
  (v) => (v.serviceYears || "") === "" === ((v.serviceMonths || "") === ""),
  {
    message: "سال و ماه سابقه باید با هم وارد شوند.",
    path: ["serviceMonths"],
  },
);

export type EmployeeForm = z.infer<typeof employeeSchema>;

/**
 * اعتبارسنجی ویرایش اطلاعات پایه پرسنل (بدون سازمان و کد پرسنلی).
 */
export const updateEmployeeBasicSchema = employeeBaseSchema.pick({
  firstName: true,
  lastName: true,
  nationalCode: true,
  mobile: true,
});

export type EmployeeBasicForm = z.infer<typeof updateEmployeeBasicSchema>;

/**
 * اعتبارسنجی اطلاعات تکمیلی پرسنل.
 *
 * @remarks
 * - birthDate: خروجی دیت‌پیکر جلالی همیشه ISO میلادی است؛ خالی مجاز است.
 * - سال و ماه سابقه فقط با هم وارد می‌شوند (هر دو یا هیچ‌کدام).
 * - شماره پژواک و وضعیت فعال بودن آن اختیاری هستند.
 */
export const supplementarySchema = z
  .object({
    birthDate: optionalJalaliIsoSchema,
    serviceYears: z
      .string()
      .regex(/^\d{1,3}$/, "سال سابقه باید عدد نامنفی باشد.")
      .optional()
      .or(z.literal("")),
    serviceMonths: z
      .string()
      .regex(/^(?:[0-9]|1[01])$/, "ماه سابقه باید بین ۰ تا ۱۱ باشد.")
      .optional()
      .or(z.literal("")),
    pezhvakMobile: z
      .string()
      .optional()
      .or(z.literal(""))
      .refine(
        (value) => !value || value.trim() === "" || /^09[0-9]{9}$/.test(value.trim()),
        "شماره پژواک باید فرمت موبایل ایرانی معتبر داشته باشد (مانند 09191234567).",
      ),
    pezhvakIsActive: z.string().optional().or(z.literal("")),
  })
  .refine(
    (v) => (v.serviceYears || "") === "" === ((v.serviceMonths || "") === ""),
    {
      message: "سال و ماه سابقه باید با هم وارد شوند.",
      path: ["serviceMonths"],
    },
  );

export type SupplementaryForm = z.infer<typeof supplementarySchema>;
