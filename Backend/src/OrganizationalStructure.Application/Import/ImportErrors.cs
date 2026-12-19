using OrganizationalStructure.Application.Common;

namespace OrganizationalStructure.Application.Import;

/// <summary>
/// کدهای خطای ورود ساختار سازمانی از فایل برای Error Contract یکپارچه.
/// </summary>
public static class ImportErrors
{
    /// <summary>
    /// ساخت خطای «فایل نامعتبر» (خالی، فرمت نادرست، بدون ردیف داده یا خراب).
    /// </summary>
    /// <param name="detail">توضیح تکمیلی علت نامعتبر بودن</param>
    public static Error InvalidFile(string detail) => new(
        "Import.InvalidFile",
        $"فایل بارگذاری‌شده معتبر نیست: {detail}",
        ErrorType.Validation);

    /// <summary>
    /// ساخت خطای «کد تکراری در فایل».
    /// </summary>
    /// <param name="code">کد تکراری</param>
    /// <param name="existingTitle">عنوان ردیف اول (اختیاری)</param>
    /// <param name="duplicateTitle">عنوان ردیف متعارض (اختیاری)</param>
    public static Error DuplicateCodeInFile(
        string code,
        string? existingTitle = null,
        string? duplicateTitle = null) => new(
        "Import.DuplicateCodeInFile",
        !string.IsNullOrWhiteSpace(existingTitle) && !string.IsNullOrWhiteSpace(duplicateTitle)
            ? $"کد پست {code} بیش از یک بار با مشخصات متفاوت در فایل آمده است («{existingTitle}» و «{duplicateTitle}»). برای انتساب چند نفر به یک پست مشترک (مانند کارشناسی)، پست را یک‌بار در تب «ساختار پست‌ها» تعریف کرده و افراد را در تب «انتساب پست و پرسنل» به آن کد پست منتسب کنید."
            : $"کد پست {code} بیش از یک بار با مشخصات متفاوت در فایل آمده است. برای انتساب چند نفر به یک پست مشترک (مانند کارشناسی)، پست را یک‌بار در تب «ساختار پست‌ها» تعریف کرده و افراد را در تب «انتساب پست و پرسنل» به آن کد پست منتسب کنید.",
        ErrorType.Validation);

    /// <summary>
    /// ساخت خطای «کد والد یافت نشد» (نه در فایل و نه در دیتابیس).
    /// </summary>
    /// <param name="row">شماره ردیف داده (یک‌مبنایی، پس از هدر)</param>
    /// <param name="parentCode">کد والد ناموجود</param>
    public static Error ParentNotFound(int row, string parentCode) => new(
        "Import.ParentNotFound",
        $"ردیف {row}: کد پست والد «{parentCode}» نه در فایل و نه در پست‌های موجود این سازمان یافت نشد.",
        ErrorType.Validation);

    /// <summary>
    /// ساخت خطای «بیش از حد مجاز ردیف».
    /// </summary>
    /// <param name="maxRows">حداکثر تعداد ردیف مجاز</param>
    public static Error RowLimitExceeded(int maxRows) => new(
        "Import.RowLimitExceeded",
        $"تعداد ردیف‌های فایل از حداکثر مجاز ({maxRows}) بیشتر است.",
        ErrorType.Validation);

    /// <summary>
    /// ساخت خطای «ردیف پرسنل نامعتبر».
    /// </summary>
    /// <param name="row">شماره ردیف داده (یک‌مبنایی، پس از هدر)</param>
    /// <param name="detail">توضیح علت نامعتبر بودن</param>
    public static Error EmployeeRowError(int row, string detail) => new(
        "Import.EmployeeRowInvalid",
        $"ردیف {row}: {detail}",
        ErrorType.Validation);

    /// <summary>
    /// ساخت خطای «کد پرسنلی تکراری در فایل».
    /// </summary>
    /// <param name="row">شماره ردیف داده</param>
    /// <param name="code">کد پرسنلی تکراری</param>
    public static Error DuplicatePersonnelCodeInFile(int row, string code) => new(
        "Import.DuplicatePersonnelCodeInFile",
        $"ردیف {row}: کد پرسنلی {code} بیش از یک بار در فایل آمده است.",
        ErrorType.Validation);

    /// <summary>
    /// ساخت خطای «کد ملی تکراری در فایل» (بدون افشای مقدار حساس).
    /// </summary>
    /// <param name="row">شماره ردیف داده</param>
    public static Error DuplicateNationalCodeInFile(int row) => new(
        "Import.DuplicateNationalCodeInFile",
        $"ردیف {row}: کد ملی بیش از یک بار در فایل آمده است.",
        ErrorType.Validation);
}