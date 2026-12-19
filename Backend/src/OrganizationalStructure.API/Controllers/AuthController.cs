using FluentValidation;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using OrganizationalStructure.API.Security;
using OrganizationalStructure.Application.Abstractions.Logging;
using OrganizationalStructure.Application.Integration.Iam;
using OrganizationalStructure.Domain.Abstractions;
using OrganizationalStructure.Infrastructure.Security;

namespace OrganizationalStructure.API.Controllers;

/// <summary>
/// احراز هویت BFF: ورود/خروج/نشست جاری (مرورگر هرگز توکن IAM را نمی‌بیند).
/// </summary>
[Route("api/v1/auth")]
public sealed class AuthController : ApiControllerBase
{
    private readonly IIamClient _iam;
    private readonly IBffSessionStore _sessions;
    private readonly IClock _clock;
    private readonly IamOptions _options;
    private readonly IValidator<LoginRequest> _loginValidator;
    private readonly IValidator<VerifyMfaRequest> _mfaValidator;
    private readonly IApplicationLogService? _logService;

    /// <summary>
    /// مقداردهی اولیه.
    /// </summary>
    public AuthController(
        IIamClient iam,
        IBffSessionStore sessions,
        IClock clock,
        Microsoft.Extensions.Options.IOptions<IamOptions> options,
        IValidator<LoginRequest> loginValidator,
        IValidator<VerifyMfaRequest> mfaValidator,
        IApplicationLogService? logService = null)
    {
        _iam = iam;
        _sessions = sessions;
        _clock = clock;
        _options = options.Value;
        _loginValidator = loginValidator;
        _mfaValidator = mfaValidator;
        _logService = logService;
    }

    /// <summary>
    /// ورود با نام کاربری و رمز عبور.
    /// </summary>
    [HttpPost("login")]
    [AllowAnonymous]
    [EnableRateLimiting("auth")]
    [ProducesResponseType(typeof(LoginResultDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    public async Task<ActionResult<LoginResultDto>> Login(
        [FromBody] LoginRequest request,
        CancellationToken cancellationToken)
    {
        var validation = await _loginValidator.ValidateAsync(request, cancellationToken);
        if (!validation.IsValid)
        {
            return BadRequest(new ProblemDetails
            {
                Title = "Validation.Failed",
                Detail = string.Join("؛ ", validation.Errors.Select(e => e.ErrorMessage)),
                Status = StatusCodes.Status400BadRequest
            });
        }

        var login = await _iam.LoginAsync(
            new IamLoginRequest
            {
                UserName = request.UserName,
                Password = request.Password,
                RememberMe = request.RememberMe,
                CaptchaId = request.CaptchaId,
                CaptchaInput = request.CaptchaInput
            },
            cancellationToken);

        if (!login.IsSuccess)
        {
            var problem = new ProblemDetails
            {
                Title = "Auth.LoginFailed",
                Detail = login.Error ?? "ورود ناموفق بود.",
                Status = StatusCodes.Status401Unauthorized
            };
            if (login.RequireCaptcha || !string.IsNullOrWhiteSpace(login.CaptchaId))
            {
                problem.Extensions["requireCaptcha"] = true;
                if (!string.IsNullOrWhiteSpace(login.CaptchaId))
                {
                    problem.Extensions["captchaId"] = login.CaptchaId;
                }
            }
            await WriteSecurityLogAsync(
                login.RequireCaptcha ? "LoginFailedCaptcha" : "LoginFailed",
                "Warning",
                $"تلاش ناموفق برای ورود ({request.UserName})",
                "/api/v1/auth/login",
                StatusCodes.Status401Unauthorized,
                cancellationToken);
            return Unauthorized(problem);
        }

        if (login.RequiresMfa)
        {
            return Ok(new LoginResultDto(
                RequiresMfa: true,
                MfaChallengeToken: login.MfaChallengeToken,
                UserId: null,
                ExpiresAt: null));
        }

        return await CompleteLoginAsync(
            login.AccessToken!, login.RefreshToken!, cancellationToken);
    }

    /// <summary>
    /// تکمیل ورود با کد دومرحله‌ای.
    /// </summary>
    [HttpPost("verify-mfa")]
    [AllowAnonymous]
    [EnableRateLimiting("auth")]
    [ProducesResponseType(typeof(LoginResultDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    public async Task<ActionResult<LoginResultDto>> VerifyMfa(
        [FromBody] VerifyMfaRequest request,
        CancellationToken cancellationToken)
    {
        var validation = await _mfaValidator.ValidateAsync(request, cancellationToken);
        if (!validation.IsValid)
        {
            return BadRequest(new ProblemDetails
            {
                Title = "Validation.Failed",
                Detail = string.Join("؛ ", validation.Errors.Select(e => e.ErrorMessage)),
                Status = StatusCodes.Status400BadRequest
            });
        }

        var login = await _iam.VerifyMfaAsync(
            new IamMfaRequest
            {
                MfaChallengeToken = request.MfaChallengeToken,
                Code = request.Code,
                RememberMe = request.RememberMe
            },
            cancellationToken);

        if (!login.IsSuccess || string.IsNullOrWhiteSpace(login.AccessToken))
        {
            return Unauthorized(new ProblemDetails
            {
                Title = "Auth.LoginFailed",
                Detail = login.Error ?? "تأیید دومرحله‌ای ناموفق بود.",
                Status = StatusCodes.Status401Unauthorized
            });
        }

        return await CompleteLoginAsync(
            login.AccessToken, login.RefreshToken!, cancellationToken);
    }

    /// <summary>
    /// خروج: ابطال توکن و حذف نشست سمت‌سرور + کوکی.
    /// </summary>
    [HttpPost("logout")]
    [Authorize]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<ActionResult> Logout(CancellationToken cancellationToken)
    {
        if (Request.Cookies.TryGetValue(
                BffSessionAuthenticationHandler.SessionCookieName, out var sessionId)
            && !string.IsNullOrWhiteSpace(sessionId))
        {
            var session = await _sessions.GetAsync(sessionId, cancellationToken);
            if (session is not null && !string.IsNullOrWhiteSpace(session.RefreshToken))
            {
                await _iam.RevokeAsync(session.RefreshToken, cancellationToken);
            }

            await _sessions.RemoveAsync(sessionId, cancellationToken);
        }

        Response.Cookies.Delete(BffSessionAuthenticationHandler.SessionCookieName);
        return NoContent();
    }

    /// <summary>
    /// اطلاعات کاربر جاری از نشست معتبر (بررسی نشست).
    /// </summary>
    /// <remarks>
    /// نبودِ نشست یک «وضعیت عادی» است، نه خطا: برای کاربر ناشناس `204 No Content` برگردانده
    /// می‌شود تا رابط کاربری بودن/نبودن نشست را بدون خطای ۴۰۱ در مرورگر تشخیص دهد.
    /// اگر کوکی نشست ارسال شده ولی نامعتبر/منقضی باشد، همان کوکی پاک می‌شود تا تکرار نشود.
    /// سایر Endpointها همان رفتار ۴۰۱ (fail-closed) را حفظ می‌کنند.
    /// </remarks>
    [HttpGet("me")]
    [AllowAnonymous]
    [ProducesResponseType(typeof(CurrentUserDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public ActionResult<CurrentUserDto> Me()
    {
        var user = HttpContext.User;
        var userId = user.FindFirst(ClaimNames.UserId)?.Value;

        if (user.Identity?.IsAuthenticated != true || string.IsNullOrWhiteSpace(userId))
        {
            if (Request.Cookies.ContainsKey(BffSessionAuthenticationHandler.SessionCookieName))
            {
                Response.Cookies.Delete(BffSessionAuthenticationHandler.SessionCookieName);
            }

            return NoContent();
        }

        return Ok(new CurrentUserDto(
            userId,
            user.FindFirst(ClaimNames.TenantId)?.Value,
            user.FindFirst(ClaimNames.OrganizationId)?.Value,
            user.FindFirst(ClaimNames.FirstName)?.Value,
            user.FindFirst(ClaimNames.LastName)?.Value,
            user.FindAll(ClaimNames.Role).Select(c => c.Value).ToArray(),
            user.FindAll("permission").Select(c => c.Value).ToArray()));
    }

    private async Task<ActionResult<LoginResultDto>> CompleteLoginAsync(
        string accessToken,
        string refreshToken,
        CancellationToken cancellationToken)
    {
        var validation = await _iam.ValidateAsync(accessToken, cancellationToken);
        if (!validation.IsValid)
        {
            return Unauthorized(new ProblemDetails
            {
                Title = "Auth.LoginFailed",
                Detail = validation.Error ?? "توکن نامعتبر است.",
                Status = StatusCodes.Status401Unauthorized
            });
        }

        var scope = await ResolveScopeAsync(accessToken, validation.OrganizationId, cancellationToken);
        if (scope.Count == 0)
        {
            return Unauthorized(new ProblemDetails
            {
                Title = "Auth.NoScope",
                Detail = "محدوده سازمانی کاربر قابل تشخیص نیست.",
                Status = StatusCodes.Status401Unauthorized
            });
        }

        var now = _clock.UtcNow;
        var minutes = _options.SessionMinutes <= 0 ? 480 : _options.SessionMinutes;
        var sessionId = Guid.NewGuid().ToString("N");

        await _sessions.SaveAsync(new BffSession
        {
            SessionId = sessionId,
            AccessToken = accessToken,
            RefreshToken = refreshToken,
            ExpiresAt = now.AddMinutes(minutes),
            ValidatedAt = now,
            UserId = validation.UserId,
            TenantId = validation.TenantId,
            OrganizationId = validation.OrganizationId,
            Roles = validation.Roles,
            Permissions = validation.Permissions,
            FirstName = validation.FirstName,
            LastName = validation.LastName,
            VisibleOrganizationIds = scope.Select(organization => organization.Id).ToArray(),
            VisibleOrganizations = scope
        }, cancellationToken);

        Response.Cookies.Append(
            BffSessionAuthenticationHandler.SessionCookieName,
            sessionId,
            new CookieOptions
            {
                HttpOnly = true,
                Secure = Request.IsHttps,
                SameSite = SameSiteMode.Lax,
                Path = "/",
                Expires = now.AddMinutes(minutes)
            });

        return Ok(new LoginResultDto(
            RequiresMfa: false,
            MfaChallengeToken: null,
            UserId: validation.UserId,
            ExpiresAt: now.AddMinutes(minutes)));
    }

    /// <summary>
    /// حل محدوده سازمانی از درخت IAM؛ خالی یعنی عدم امکان ورود (fail-closed).
    /// </summary>
    private async Task<IReadOnlyList<OrganizationReference>> ResolveScopeAsync(
        string accessToken,
        string? organizationId,
        CancellationToken cancellationToken)
    {
        if (!Guid.TryParse(organizationId, out var orgId))
        {
            return Array.Empty<OrganizationReference>();
        }

        var tree = await _iam.GetOrganizationTreeAsync(accessToken, cancellationToken);
        return Application.Authorization.OrganizationScope
            .ComputeVisibleOrganizations(tree, orgId);
    }

    /// <summary>
    /// پروکسی دریافت تصویر کپچای ورود از سامانه IAM.
    /// </summary>
    [HttpGet("captcha/{captchaId}")]
    [AllowAnonymous]
    [ProducesResponseType(typeof(FileContentResult), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetCaptchaImage(string captchaId, CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(captchaId) ||
            !System.Text.RegularExpressions.Regex.IsMatch(captchaId, "^[a-zA-Z0-9\\-_]{1,64}$"))
        {
            return BadRequest(new { message = "شناسه کپچا نامعتبر است." });
        }

        var bytes = await _iam.GetCaptchaImageAsync(captchaId, cancellationToken);
        return bytes is null ? NotFound() : File(bytes, "image/png");
    }

    /// <summary>
    /// دریافت یا نوسازی وضعیت کپچای ورود از IAM.
    /// </summary>
    [HttpGet("captcha/refresh")]
    [AllowAnonymous]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> RefreshCaptcha(CancellationToken cancellationToken)
    {
        var (required, captchaId) = await _iam.RefreshCaptchaAsync(cancellationToken);
        return Ok(new { required, captchaId });
    }

    /// <summary>
    /// تغییر رمز عبور کاربر جاری با ارث‌بری مستقیم از سیاست‌های رمز عبور IAM.
    /// </summary>
    [HttpPost("change-password")]
    [Authorize]
    [EnableRateLimiting("auth")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    public async Task<IActionResult> ChangePassword(
        [FromBody] ChangePasswordRequest request,
        CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(request.CurrentPassword) || string.IsNullOrWhiteSpace(request.NewPassword))
        {
            return BadRequest(new ProblemDetails
            {
                Title = "Validation.Failed",
                Detail = "رمز عبور فعلی و رمز عبور جدید الزامی است.",
                Status = StatusCodes.Status400BadRequest
            });
        }

        var token = await GetIamAccessTokenAsync(cancellationToken);
        if (string.IsNullOrWhiteSpace(token))
        {
            return Unauthorized(new ProblemDetails { Title = "Auth.Unauthorized", Detail = "نشست فعال یافت نشد.", Status = 401 });
        }

        var res = await _iam.ChangePasswordAsync(token, request.CurrentPassword, request.NewPassword, cancellationToken);
        await WriteSecurityLogAsync(
            res.IsSuccess ? "PasswordChanged" : "PasswordChangeFailed",
            res.IsSuccess ? "Information" : "Warning",
            res.IsSuccess ? "تغییر موفق رمز عبور در IAM" : "تلاش ناموفق برای تغییر رمز عبور",
            "/api/v1/auth/change-password",
            res.StatusCode,
            cancellationToken);

        return res.IsSuccess
            ? Ok(new { changed = true, message = "رمز عبور با موفقیت تغییر یافت." })
            : StatusCode(res.StatusCode, new ProblemDetails { Title = "Iam.Error", Detail = res.Error, Status = res.StatusCode });
    }

    /// <summary>
    /// دریافت وضعیت احراز هویت دو مرحله‌ای (Google Authenticator) کاربر از IAM.
    /// </summary>
    [HttpGet("mfa/status")]
    [Authorize]
    [ProducesResponseType(typeof(IamMfaStatusDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetMfaStatus(CancellationToken cancellationToken)
    {
        var token = await GetIamAccessTokenAsync(cancellationToken);
        if (string.IsNullOrWhiteSpace(token))
        {
            return Unauthorized(new ProblemDetails { Title = "Auth.Unauthorized", Detail = "نشست فعال یافت نشد.", Status = 401 });
        }

        var res = await _iam.GetMfaStatusAsync(token, cancellationToken);
        return res.IsSuccess
            ? Ok(res.Value)
            : StatusCode(res.StatusCode, new ProblemDetails { Title = "Iam.Error", Detail = res.Error, Status = res.StatusCode });
    }

    /// <summary>
    /// فعال‌سازی ورود دو مرحله‌ای با Google Authenticator (TOTP) در IAM و دریافت QR Code.
    /// </summary>
    [HttpPost("mfa/enable")]
    [Authorize]
    [ProducesResponseType(typeof(IamEnableMfaResponseDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> EnableTotpMfa(CancellationToken cancellationToken)
    {
        var token = await GetIamAccessTokenAsync(cancellationToken);
        if (string.IsNullOrWhiteSpace(token))
        {
            return Unauthorized(new ProblemDetails { Title = "Auth.Unauthorized", Detail = "نشست فعال یافت نشد.", Status = 401 });
        }

        var res = await _iam.EnableTotpMfaAsync(token, cancellationToken);
        if (res.IsSuccess)
        {
            await WriteSecurityLogAsync("MfaEnabled", "Information", "فعال‌سازی ورود دو مرحله‌ای (Google Authenticator)", "/api/v1/auth/mfa/enable", 200, cancellationToken);
        }

        return res.IsSuccess
            ? Ok(res.Value)
            : StatusCode(res.StatusCode, new ProblemDetails { Title = "Iam.Error", Detail = res.Error, Status = res.StatusCode });
    }

    /// <summary>
    /// غیرفعال‌سازی ورود دو مرحله‌ای (Google Authenticator) در IAM.
    /// </summary>
    [HttpPost("mfa/disable")]
    [Authorize]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> DisableMfa([FromBody] DisableMfaRequest request, CancellationToken cancellationToken)
    {
        if (request.MfaMethodId == Guid.Empty)
        {
            return BadRequest(new ProblemDetails { Title = "Validation.Failed", Detail = "شناسه روش احراز هویت دو مرحله‌ای الزامی است.", Status = 400 });
        }

        var token = await GetIamAccessTokenAsync(cancellationToken);
        if (string.IsNullOrWhiteSpace(token))
        {
            return Unauthorized(new ProblemDetails { Title = "Auth.Unauthorized", Detail = "نشست فعال یافت نشد.", Status = 401 });
        }

        var res = await _iam.DisableMfaAsync(token, request.MfaMethodId, cancellationToken);
        if (res.IsSuccess)
        {
            await WriteSecurityLogAsync("MfaDisabled", "Warning", "غیرفعال‌سازی ورود دو مرحله‌ای (Google Authenticator)", "/api/v1/auth/mfa/disable", 200, cancellationToken);
        }

        return res.IsSuccess
            ? Ok(new { disabled = true })
            : StatusCode(res.StatusCode, new ProblemDetails { Title = "Iam.Error", Detail = res.Error, Status = res.StatusCode });
    }

    private async Task<string?> GetIamAccessTokenAsync(CancellationToken cancellationToken)
    {
        if (Request.Cookies.TryGetValue(BffSessionAuthenticationHandler.SessionCookieName, out var sessionId) &&
            !string.IsNullOrWhiteSpace(sessionId))
        {
            var session = await _sessions.GetAsync(sessionId, cancellationToken);
            if (!string.IsNullOrWhiteSpace(session?.AccessToken))
            {
                return session.AccessToken;
            }
        }

        var authHeader = Request.Headers.Authorization.ToString();
        if (authHeader.StartsWith("Bearer ", StringComparison.OrdinalIgnoreCase))
        {
            return authHeader["Bearer ".Length..].Trim();
        }

        return null;
    }

    private async Task WriteSecurityLogAsync(
        string eventType,
        string severity,
        string actionTitle,
        string path,
        int statusCode,
        CancellationToken cancellationToken)
    {
        if (_logService is null)
        {
            return;
        }

        var ip = HttpContext.Request.Headers["X-Forwarded-For"].FirstOrDefault()?.Split(',')[0].Trim()
                 ?? HttpContext.Connection.RemoteIpAddress?.ToString()
                 ?? "unknown";

        Guid.TryParse(User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value, out var uid);
        await _logService.WriteAsync(new AppLogEntry
        {
            Category = LogCategory.Security,
            EventType = eventType,
            Severity = severity,
            ActionTitle = actionTitle,
            TargetEntity = "Auth",
            UserId = uid == Guid.Empty ? null : uid,
            UserName = User.Identity?.Name,
            DisplayName = User.FindFirst("display_name")?.Value ?? User.Identity?.Name,
            IpAddress = ip,
            HttpMethod = "POST",
            Path = path,
            StatusCode = statusCode
        }, cancellationToken);
    }
}

/// <summary>مدل درخواست تغییر رمز عبور.</summary>
public sealed record ChangePasswordRequest(string CurrentPassword, string NewPassword);

/// <summary>مدل درخواست غیرفعال‌سازی MFA.</summary>
public sealed record DisableMfaRequest(Guid MfaMethodId);

/// <summary>
/// بدنه درخواست ورود.
/// </summary>
/// <param name="UserName">نام کاربری</param>
/// <param name="Password">رمز عبور</param>
/// <param name="RememberMe">نشست ماندگار</param>
public sealed record LoginRequest(
    string UserName,
    string Password,
    bool RememberMe,
    string? CaptchaId = null,
    string? CaptchaInput = null);

/// <summary>
/// بدنه درخواست تأیید دومرحله‌ای.
/// </summary>
/// <param name="MfaChallengeToken">توکن چالش مرحله اول</param>
/// <param name="Code">کد تأیید</param>
/// <param name="RememberMe">نشست ماندگار</param>
public sealed record VerifyMfaRequest(string MfaChallengeToken, string Code, bool RememberMe);

/// <summary>
/// پاسخ ورود.
/// </summary>
/// <param name="RequiresMfa">نیاز به دومرحله‌ای</param>
/// <param name="MfaChallengeToken">توکن چالش (در صورت نیاز)</param>
/// <param name="UserId">شناسه کاربر (پس از تکمیل)</param>
/// <param name="ExpiresAt">انقضای نشست (پس از تکمیل)</param>
public sealed record LoginResultDto(
    bool RequiresMfa,
    string? MfaChallengeToken,
    string? UserId,
    DateTimeOffset? ExpiresAt);

/// <summary>
/// اطلاعات کاربر جاری.
/// </summary>
/// <param name="UserId">شناسه کاربر</param>
/// <param name="TenantId">شناسه مستأجر</param>
/// <param name="OrganizationId">شناسه سازمان</param>
/// <param name="FirstName">نام کاربر (Claim اختیاری first_name توکن IAM؛ فقط برای نمایش)</param>
/// <param name="LastName">نام خانوادگی کاربر (Claim اختیاری last_name توکن IAM؛ فقط برای نمایش)</param>
/// <param name="Roles">نقش‌ها</param>
/// <param name="Permissions">دسترسی‌ها (برای تصمیم‌های نمایشی UI مانند ماسک PII؛ enforce اصلی سمت سرور است)</param>
public sealed record CurrentUserDto(
    string? UserId,
    string? TenantId,
    string? OrganizationId,
    string? FirstName,
    string? LastName,
    string[] Roles,
    string[] Permissions);

/// <summary>
/// اعتبارسنج درخواست ورود.
/// </summary>
public sealed class LoginRequestValidator : AbstractValidator<LoginRequest>
{
    /// <summary>
    /// تعریف قواعد اعتبارسنجی.
    /// </summary>
    public LoginRequestValidator()
    {
        RuleFor(x => x.UserName)
            .NotEmpty()
            .WithMessage("نام کاربری الزامی است.");

        RuleFor(x => x.Password)
            .NotEmpty()
            .WithMessage("رمز عبور الزامی است.");
    }
}

/// <summary>
/// اعتبارسنج درخواست تأیید دومرحله‌ای.
/// </summary>
public sealed class VerifyMfaRequestValidator : AbstractValidator<VerifyMfaRequest>
{
    /// <summary>
    /// تعریف قواعد اعتبارسنجی.
    /// </summary>
    public VerifyMfaRequestValidator()
    {
        RuleFor(x => x.MfaChallengeToken)
            .NotEmpty()
            .WithMessage("توکن چالش الزامی است.");

        RuleFor(x => x.Code)
            .NotEmpty()
            .WithMessage("کد تأیید الزامی است.");
    }
}