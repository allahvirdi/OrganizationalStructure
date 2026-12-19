namespace OrganizationalStructure.Application.Import.DTOs;

/// <summary>
/// یک ردیف انتساب پرسنل به پست خوانده‌شده از فایل اکسل.
/// </summary>
/// <param name="RowNumber">شماره ردیف داده در فایل (یک‌مبنایی، پس از هدر)</param>
/// <param name="PostCode">کد پست سازمانی</param>
/// <param name="PersonnelCode">کد پرسنلی (۸ رقمی)</param>
/// <param name="IsPrimary">آیا انتساب اصلی است؟</param>
/// <param name="StartDateRaw">تاریخ شروع خام (قالب جلالی yyyy/MM/dd؛ اختیاری)</param>
public sealed record ImportPostAssignmentRowDto(
    int RowNumber,
    string PostCode,
    string PersonnelCode,
    bool IsPrimary,
    string? StartDateRaw);

/// <summary>
/// نتیجه موفق بارگذاری دسته‌جمعی انتساب پست به پرسنل.
/// </summary>
/// <param name="OrganizationId">شناسه سازمان مقصد</param>
/// <param name="ImportedCount">تعداد انتساب‌های ثبت‌شده</param>
public sealed record ImportPostAssignmentsResultDto(
    Guid OrganizationId,
    int ImportedCount);
