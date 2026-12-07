namespace OrganizationalStructure.Application.Abstractions.Logging;

/// <summary>
/// دسته‌بندی سه‌گانه لاگ‌های سامانه برای جداسازی ایندکس‌ها در Elasticsearch.
/// </summary>
public enum LogCategory
{
    /// <summary>لاگ‌های امنیتی (ورود موفق/ناموفق، خطاهای ۴۰۱/۴۰۳/۴۲۹، تغییر رمز، MFA).</summary>
    Security = 1,

    /// <summary>لاگ‌های رخداد کاربری (بازدید صفحات، ورود و خروج، ثبت و تغییر داده‌ها).</summary>
    UserActivity = 2,

    /// <summary>لاگ‌های پرفورمنس و زمان پاسخ‌دهی درخواست‌های HTTP.</summary>
    Performance = 3
}

/// <summary>
/// مدل استاندارد یک رکورد لاگ ساختاریافته برای ثبت و جستجو در Elasticsearch.
/// </summary>
public sealed record AppLogEntry
{
    /// <summary>شناسه یکتای رکورد.</summary>
    public string Id { get; init; } = Guid.NewGuid().ToString("N");

    /// <summary>زمان ثبت به UTC.</summary>
    public DateTime TimestampUtc { get; init; } = DateTime.UtcNow;

    /// <summary>دسته‌بندی لاگ.</summary>
    public LogCategory Category { get; init; }

    /// <summary>نام متنی دسته‌بندی.</summary>
    public string CategoryName => Category.ToString();

    /// <summary>نوع رویداد.</summary>
    public string EventType { get; init; } = string.Empty;

    /// <summary>شدت رویداد (Information / Warning / Error).</summary>
    public string Severity { get; init; } = "Information";

    /// <summary>عنوان عملیات.</summary>
    public string ActionTitle { get; init; } = string.Empty;

    /// <summary>موجودیت هدف.</summary>
    public string? TargetEntity { get; init; }

    /// <summary>شناسه یا عنوان مورد هدف.</summary>
    public string? TargetCase { get; init; }

    /// <summary>نام صفحه یا نما.</summary>
    public string? ViewName { get; init; }

    /// <summary>عنوان فارسی صفحه.</summary>
    public string? ViewTitle { get; init; }

    /// <summary>شناسه کاربر.</summary>
    public Guid? UserId { get; init; }

    /// <summary>نام کاربری یا کد پرسنلی.</summary>
    public string? UserName { get; init; }

    /// <summary>نام نمایشی کاربر.</summary>
    public string? DisplayName { get; init; }

    /// <summary>نقش فعال کاربر.</summary>
    public string? ActiveRole { get; init; }

    /// <summary>آدرس IP کلاینت.</summary>
    public string? IpAddress { get; init; }

    /// <summary>User-Agent کلاینت.</summary>
    public string? UserAgent { get; init; }

    /// <summary>متد HTTP.</summary>
    public string? HttpMethod { get; init; }

    /// <summary>مسیر درخواست.</summary>
    public string? Path { get; init; }

    /// <summary>کد وضعیت HTTP.</summary>
    public int? StatusCode { get; init; }

    /// <summary>مدت زمان پردازش بر حسب میلی‌ثانیه.</summary>
    public long? ElapsedMs { get; init; }

    /// <summary>جزئیات تکمیلی.</summary>
    public string? Detail { get; init; }
}

/// <summary>
/// فیلتر جستجوی لاگ‌ها برای پنل ادمین.
/// </summary>
public sealed record LogQueryFilter(
    LogCategory? Category = null,
    Guid? UserId = null,
    string? EventType = null,
    string? Severity = null,
    string? Search = null,
    int Page = 1,
    int PageSize = 50);

/// <summary>
/// نتیجه صفحه‌بندی‌شده جستجوی لاگ‌ها به همراه آمار تفکیکی ایندکس‌ها.
/// </summary>
public sealed record LogQueryResult(
    IReadOnlyList<AppLogEntry> Items,
    long TotalCount,
    long SecurityCount,
    long ActivityCount,
    long PerformanceCount,
    string Source);

/// <summary>
/// سرویس متمرکز ثبت و جستجوی لاگ‌های امنیتی، رخداد کاربری و پرفورمنس در ایندکس‌های مجزای Elasticsearch.
/// </summary>
public interface IApplicationLogService
{
    /// <summary>ثبت ناهمگام یک رویداد لاگ.</summary>
    Task WriteAsync(AppLogEntry entry, CancellationToken cancellationToken = default);

    /// <summary>جستجو و مشاهده کامل لاگ‌های تمامی کاربران (مخصوص ادمین سامانه).</summary>
    Task<LogQueryResult> QueryAdminLogsAsync(LogQueryFilter filter, CancellationToken cancellationToken = default);

    /// <summary>جستجو و مشاهده لاگ رخدادهای اختصاصی کاربر جاری.</summary>
    Task<LogQueryResult> QueryUserActivityLogsAsync(
        Guid userId,
        string? eventType = null,
        string? search = null,
        int page = 1,
        int pageSize = 50,
        CancellationToken cancellationToken = default);
}
