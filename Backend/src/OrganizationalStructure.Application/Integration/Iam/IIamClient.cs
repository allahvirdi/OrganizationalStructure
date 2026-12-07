namespace OrganizationalStructure.Application.Integration.Iam;

/// <summary>
/// درخواست ورود به سامانه هویت (IAM).
/// </summary>
public sealed record IamLoginRequest
{
    /// <summary>
    /// نام کاربری.
    /// </summary>
    public string UserName { get; init; } = string.Empty;

    /// <summary>
    /// رمز عبور.
    /// </summary>
    public string Password { get; init; } = string.Empty;

    /// <summary>
    /// نشست ماندگار.
    /// </summary>
    public bool RememberMe { get; init; }

    /// <summary>شناسه کپچا (در صورت الزام).</summary>
    public string? CaptchaId { get; init; }

    /// <summary>متن کپچای واردشده توسط کاربر.</summary>
    public string? CaptchaInput { get; init; }
}

/// <summary>
/// نتیجه عملیات ورود به سامانه هویت.
/// </summary>
public sealed record IamLoginResult
{
    /// <summary>
    /// موفقیت عملیات.
    /// </summary>
    public bool IsSuccess { get; init; }

    /// <summary>
    /// پیام خطا در صورت شکست.
    /// </summary>
    public string? Error { get; init; }

    /// <summary>
    /// توکن دسترسی (فقط سمت سرور نگهداری می‌شود).
    /// </summary>
    public string? AccessToken { get; init; }

    /// <summary>
    /// توکن بازآوری (فقط سمت سرور نگهداری می‌شود).
    /// </summary>
    public string? RefreshToken { get; init; }

    /// <summary>
    /// نیاز به تکمیل ورود با کد دومرحله‌ای.
    /// </summary>
    public bool RequiresMfa { get; init; }

    /// <summary>
    /// توکن کوتاه‌عمر مرحله دومرحله‌ای.
    /// </summary>
    public string? MfaChallengeToken { get; init; }

    /// <summary>الزام به تکمیل کپچا در تلاش بعدی.</summary>
    public bool RequireCaptcha { get; init; }

    /// <summary>شناسه کپچای صادرشده توسط IAM.</summary>
    public string? CaptchaId { get; init; }
}

/// <summary>
/// درخواست تکمیل ورود با کد دومرحله‌ای.
/// </summary>
public sealed record IamMfaRequest
{
    /// <summary>
    /// توکن کوتاه‌عمر مرحله اول.
    /// </summary>
    public string MfaChallengeToken { get; init; } = string.Empty;

    /// <summary>
    /// کد تأیید.
    /// </summary>
    public string Code { get; init; } = string.Empty;

    /// <summary>
    /// نشست ماندگار.
    /// </summary>
    public bool RememberMe { get; init; }

    /// <summary>شناسه کپچا (در صورت الزام).</summary>
    public string? CaptchaId { get; init; }

    /// <summary>متن کپچای واردشده توسط کاربر.</summary>
    public string? CaptchaInput { get; init; }
}

/// <summary>
/// نتیجه اعتبارسنجی توکن دسترسی در سامانه هویت.
/// </summary>
public sealed record IamValidationResult
{
    /// <summary>
    /// معتبر بودن توکن.
    /// </summary>
    public bool IsValid { get; init; }

    /// <summary>
    /// شناسه کاربر.
    /// </summary>
    public string? UserId { get; init; }

    /// <summary>
    /// شناسه مستأجر.
    /// </summary>
    public string? TenantId { get; init; }

    /// <summary>
    /// شناسه سازمان.
    /// </summary>
    public string? OrganizationId { get; init; }

    /// <summary>
    /// نقش‌های کاربر.
    /// </summary>
    public IReadOnlyList<string> Roles { get; init; } = Array.Empty<string>();

    /// <summary>
    /// دسترسی‌های کاربر (Permissionها).
    /// </summary>
    public IReadOnlyList<string> Permissions { get; init; } = Array.Empty<string>();

    /// <summary>
    /// نام کاربر (Claim اختیاری first_name توکن IAM؛ برای نمایش در UI نگه‌داری می‌شود — داده مرجع، نه Master).
    /// </summary>
    public string? FirstName { get; init; }

    /// <summary>
    /// نام خانوادگی کاربر (Claim اختیاری last_name توکن IAM؛ برای نمایش در UI نگه‌داری می‌شود — داده مرجع، نه Master).
    /// </summary>
    public string? LastName { get; init; }

    /// <summary>
    /// پیام خطا.
    /// </summary>
    public string? Error { get; init; }
}

/// <summary>
/// نتیجه تجدید توکن.
/// </summary>
public sealed record IamTokenResult
{
    /// <summary>
    /// موفقیت عملیات.
    /// </summary>
    public bool IsSuccess { get; init; }

    /// <summary>
    /// پیام خطا.
    /// </summary>
    public string? Error { get; init; }

    /// <summary>
    /// توکن دسترسی جدید.
    /// </summary>
    public string? AccessToken { get; init; }

    /// <summary>
    /// توکن بازآوری جدید.
    /// </summary>
    public string? RefreshToken { get; init; }
}

/// <summary>
/// کلاینت سروربه‌سرور سامانه هویت (فقط سمت سرور؛ مرورگر هرگز توکن IAM را نمی‌بیند).
/// </summary>
public interface IIamClient
{
    /// <summary>
    /// ورود با نام کاربری/رمز عبور.
    /// </summary>
    /// <param name="request">درخواست ورود</param>
    /// <param name="cancellationToken">توکن لغو</param>
    /// <returns>نتیجه ورود</returns>
    Task<IamLoginResult> LoginAsync(IamLoginRequest request, CancellationToken cancellationToken = default);

    /// <summary>
    /// تکمیل ورود با کد دومرحله‌ای.
    /// </summary>
    /// <param name="request">درخواست تکمیل ورود</param>
    /// <param name="cancellationToken">توکن لغو</param>
    /// <returns>نتیجه ورود</returns>
    Task<IamLoginResult> VerifyMfaAsync(IamMfaRequest request, CancellationToken cancellationToken = default);

    /// <summary>
    /// اعتبارسنجی توکن دسترسی در سامانه هویت.
    /// </summary>
    /// <param name="accessToken">توکن دسترسی</param>
    /// <param name="cancellationToken">توکن لغو</param>
    /// <returns>نتیجه اعتبارسنجی</returns>
    Task<IamValidationResult> ValidateAsync(string accessToken, CancellationToken cancellationToken = default);

    /// <summary>
    /// تجدید توکن دسترسی با توکن بازآوری.
    /// </summary>
    /// <param name="refreshToken">توکن بازآوری</param>
    /// <param name="cancellationToken">توکن لغو</param>
    /// <returns>نتیجه تجدید</returns>
    Task<IamTokenResult> RefreshAsync(string refreshToken, CancellationToken cancellationToken = default);

    /// <summary>
    /// ابطال توکن بازآوری.
    /// </summary>
    /// <param name="refreshToken">توکن بازآوری</param>
    /// <param name="cancellationToken">توکن لغو</param>
    /// <returns>درست در صورت ابطال موفق</returns>
    Task<bool> RevokeAsync(string refreshToken, CancellationToken cancellationToken = default);

    /// <summary>
    /// دریافت درخت سازمان‌ها از IAM (با توکن کاربر).
    /// </summary>
    /// <param name="accessToken">توکن دسترسی کاربر</param>
    /// <param name="cancellationToken">توکن لغو</param>
    /// <returns>ریشه‌های درخت یا خالی در صورت شکست (fail-closed در مصرف‌کننده)</returns>
    Task<IReadOnlyList<IamOrganizationNode>> GetOrganizationTreeAsync(
        string accessToken,
        CancellationToken cancellationToken = default);

    /// <summary>تغییر رمز عبور کاربر جاری در IAM.</summary>
    Task<IamOperationResult<bool>> ChangePasswordAsync(
        string accessToken,
        string currentPassword,
        string newPassword,
        CancellationToken cancellationToken = default) =>
        Task.FromResult(new IamOperationResult<bool>(false, false, "پشتیبانی نشده است.", 501));

    /// <summary>دریافت وضعیت احراز هویت دو مرحله‌ای کاربر در IAM.</summary>
    Task<IamOperationResult<IamMfaStatusDto>> GetMfaStatusAsync(
        string accessToken,
        CancellationToken cancellationToken = default) =>
        Task.FromResult(new IamOperationResult<IamMfaStatusDto>(false, null, "پشتیبانی نشده است.", 501));

    /// <summary>فعال‌سازی احراز هویت دو مرحله‌ای TOTP در IAM و دریافت QR Code.</summary>
    Task<IamOperationResult<IamEnableMfaResponseDto>> EnableTotpMfaAsync(
        string accessToken,
        CancellationToken cancellationToken = default) =>
        Task.FromResult(new IamOperationResult<IamEnableMfaResponseDto>(false, null, "پشتیبانی نشده است.", 501));

    /// <summary>غیرفعال‌سازی احراز هویت دو مرحله‌ای در IAM.</summary>
    Task<IamOperationResult<bool>> DisableMfaAsync(
        string accessToken,
        Guid mfaMethodId,
        CancellationToken cancellationToken = default) =>
        Task.FromResult(new IamOperationResult<bool>(false, false, "پشتیبانی نشده است.", 501));

    /// <summary>دریافت تصویر PNG کپچا از IAM.</summary>
    Task<byte[]?> GetCaptchaImageAsync(
        string captchaId,
        CancellationToken cancellationToken = default) =>
        Task.FromResult<byte[]?>(null);

    /// <summary>بررسی وضعیت الزام کپچا و دریافت شناسه جدید از IAM.</summary>
    Task<(bool Required, string? CaptchaId)> RefreshCaptchaAsync(
        CancellationToken cancellationToken = default) =>
        Task.FromResult<(bool, string?)>((false, null));
}

/// <summary>نتیجه استاندارد فراخوانی‌های پروفایل کاربری IAM.</summary>
public sealed record IamOperationResult<T>(bool IsSuccess, T? Value, string? Error, int StatusCode = 200);

/// <summary>وضعیت احراز هویت دو مرحله‌ای کاربر در IAM.</summary>
public sealed record IamMfaStatusDto(
    bool IsMfaEnabled,
    IReadOnlyList<IamMfaMethodDto> Methods,
    int RemainingBackupCodes = 0);

/// <summary>مشخصات یک روش فعال MFA.</summary>
public sealed record IamMfaMethodDto(
    Guid Id,
    string MethodType,
    bool IsEnabled,
    DateTimeOffset? LastVerifiedAt = null,
    bool IsVerified = false,
    DateTime? CreatedAt = null);

/// <summary>پاسخ فعال‌سازی Google Authenticator (TOTP) در IAM شامل کد QR و کلید دستی.</summary>
public sealed record IamEnableMfaResponseDto(
    string? MethodType,
    bool IsEnabled,
    string? Secret,
    string? QrCodeUri,
    string? QrCodeImage,
    Guid? MfaMethodId = null,
    string? SecretKey = null);

/// <summary>
/// گره درخت سازمان IAM (زیرمجموعه موردنیاز Scope).
/// </summary>
public sealed record IamOrganizationNode
{
    /// <summary>
    /// شناسه واحد سازمانی.
    /// </summary>
    public Guid Id { get; init; }

    /// <summary>
    /// نام نمایشی واحد سازمانی (از DTO درخت IAM).
    /// </summary>
    public string Name { get; init; } = string.Empty;

    /// <summary>
    /// کد واحد سازمانی (از DTO درخت IAM).
    /// </summary>
    public string Code { get; init; } = string.Empty;

    /// <summary>
    /// واحدهای زیرمجموعه.
    /// </summary>
    public List<IamOrganizationNode> Children { get; init; } = new();
}