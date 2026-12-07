using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using OrganizationalStructure.Application.Abstractions.Logging;
using OrganizationalStructure.Domain.Abstractions;

namespace OrganizationalStructure.API.Controllers;

/// <summary>
/// کنترلر ثبت ناوبری کاربر و جستجوی لاگ‌های امنیتی، کاربری و پرفورمنس در Elasticsearch.
/// </summary>
[Authorize]
[Route("api/v1/logs")]
public sealed class LogsController : ApiControllerBase
{
    private readonly IApplicationLogService _logService;
    private readonly ICurrentUser _currentUser;

    /// <summary>
    /// مقداردهی اولیه کنترلر لاگ.
    /// </summary>
    public LogsController(
        IApplicationLogService logService,
        ICurrentUser currentUser)
    {
        _logService = logService;
        _currentUser = currentUser;
    }

    /// <summary>
    /// ثبت رخداد مشاهده بخش‌ها و صفحات توسط کاربر جاری.
    /// </summary>
    [HttpPost("navigation")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> RecordNavigation(
        [FromBody] NavigationLogRequest request,
        CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(request.ViewName))
        {
            return Ok(new { recorded = false });
        }

        var ip = HttpContext.Request.Headers["X-Forwarded-For"].FirstOrDefault()?.Split(',')[0].Trim()
                 ?? HttpContext.Connection.RemoteIpAddress?.ToString()
                 ?? "unknown";

        var viewTitle = string.IsNullOrWhiteSpace(request.ViewTitle) ? request.ViewName : request.ViewTitle.Trim();
        var actionTitle = string.IsNullOrWhiteSpace(request.TargetCase)
            ? $"مشاهده بخش «{viewTitle}»"
            : $"مشاهده بخش «{viewTitle}» · {request.TargetCase}";

        await _logService.WriteAsync(
            new AppLogEntry
            {
                Category = LogCategory.UserActivity,
                EventType = "PageVisit",
                Severity = "Information",
                ActionTitle = actionTitle,
                TargetEntity = "Navigation",
                TargetCase = request.TargetCase?.Trim(),
                ViewName = request.ViewName.Trim(),
                ViewTitle = viewTitle,
                UserId = _currentUser.UserId,
                UserName = User.Identity?.Name,
                DisplayName = User.FindFirst("display_name")?.Value ?? User.Identity?.Name,
                ActiveRole = _currentUser.Roles.FirstOrDefault(),
                IpAddress = ip,
                UserAgent = HttpContext.Request.Headers.UserAgent.ToString(),
                HttpMethod = "NAV",
                Path = $"/{request.ViewName.Trim()}",
                StatusCode = StatusCodes.Status200OK,
                Detail = request.Detail?.Trim()
            },
            cancellationToken);

        return Ok(new { recorded = true });
    }

    /// <summary>
    /// دریافت لاگ رخدادهای اختصاصی کاربر احراز هویت شده جاری.
    /// </summary>
    [HttpGet("my-activity")]
    [ProducesResponseType(typeof(LogQueryResult), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetMyActivityLogs(
        [FromQuery] string? eventType,
        [FromQuery] string? search,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 50,
        CancellationToken cancellationToken = default)
    {
        var result = await _logService.QueryUserActivityLogsAsync(
            _currentUser.UserId,
            eventType,
            search,
            page,
            pageSize,
            cancellationToken);
        return Ok(result);
    }

    /// <summary>
    /// جستجو و مشاهده کامل لاگ‌های امنیتی، کاربری و پرفورمنس تمامی کاربران (مخصوص ادمین سامانه).
    /// </summary>
    [HttpGet("admin")]
    [Authorize(Roles = "Admin,SystemAdmin,مدیر سامانه,مدیر سیستم")]
    [ProducesResponseType(typeof(LogQueryResult), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> GetAdminLogs(
        [FromQuery] LogCategory? category,
        [FromQuery] Guid? userId,
        [FromQuery] string? eventType,
        [FromQuery] string? severity,
        [FromQuery] string? search,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 50,
        CancellationToken cancellationToken = default)
    {
        var result = await _logService.QueryAdminLogsAsync(
            new LogQueryFilter(category, userId, eventType, severity, search, page, pageSize),
            cancellationToken);
        return Ok(result);
    }
}

/// <summary>
/// مدل درخواست ثبت ناوبری کاربر.
/// </summary>
public sealed record NavigationLogRequest(
    string ViewName,
    string? ViewTitle,
    string? TargetCase = null,
    string? Detail = null);
