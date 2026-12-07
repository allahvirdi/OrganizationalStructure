using System.Diagnostics;
using OrganizationalStructure.Application.Abstractions.Logging;
using OrganizationalStructure.Domain.Abstractions;

namespace OrganizationalStructure.API.Middleware;

/// <summary>
/// میان‌افزار ثبت متمرکز لاگ‌های پرفورمنس، رخدادهای امنیتی (۴۰۱/۴۰۳/۴۲۹) و تغییرات کاربری در Elasticsearch.
/// </summary>
public sealed class RequestLoggingMiddleware
{
    private readonly RequestDelegate _next;

    /// <summary>
    /// مقداردهی اولیه میان‌افزار ثبت لاگ.
    /// </summary>
    public RequestLoggingMiddleware(RequestDelegate next)
    {
        _next = next;
    }

    /// <summary>
    /// اجرای میان‌افزار و ثبت لاگ متناسب با کد وضعیت و متد HTTP.
    /// </summary>
    public async Task InvokeAsync(HttpContext context, IApplicationLogService logService, ICurrentUser currentUser)
    {
        var path = context.Request.Path.Value ?? string.Empty;
        if (path.StartsWith("/health", StringComparison.OrdinalIgnoreCase) ||
            path.StartsWith("/api/v1/logs", StringComparison.OrdinalIgnoreCase))
        {
            await _next(context);
            return;
        }

        var sw = Stopwatch.StartNew();
        await _next(context);
        sw.Stop();

        var statusCode = context.Response.StatusCode;
        var method = context.Request.Method;
        var ip = context.Request.Headers["X-Forwarded-For"].FirstOrDefault()?.Split(',')[0].Trim()
                 ?? context.Connection.RemoteIpAddress?.ToString()
                 ?? "unknown";

        var userId = currentUser.IsAuthenticated ? currentUser.UserId : (Guid?)null;
        var userName = context.User.Identity?.Name;
        var displayName = context.User.FindFirst("display_name")?.Value ?? userName;
        var role = currentUser.Roles.FirstOrDefault();
        var userAgent = context.Request.Headers.UserAgent.ToString();

        if (statusCode is StatusCodes.Status401Unauthorized or StatusCodes.Status403Forbidden or StatusCodes.Status429TooManyRequests)
        {
            await logService.WriteAsync(new AppLogEntry
            {
                Category = LogCategory.Security,
                EventType = statusCode switch
                {
                    401 => "UnauthorizedAccess",
                    403 => "ForbiddenAccess",
                    _ => "RateLimitExceeded"
                },
                Severity = "Warning",
                ActionTitle = $"رویداد امنیتی HTTP {statusCode} در {method} {path}",
                TargetEntity = "HttpSecurity",
                UserId = userId,
                UserName = userName,
                DisplayName = displayName,
                ActiveRole = role,
                IpAddress = ip,
                UserAgent = userAgent,
                HttpMethod = method,
                Path = path,
                StatusCode = statusCode,
                ElapsedMs = sw.ElapsedMilliseconds,
                Detail = $"پاسخ {statusCode} از سرور"
            });
        }
        else if (currentUser.IsAuthenticated &&
                 (HttpMethods.IsPost(method) || HttpMethods.IsPut(method) || HttpMethods.IsPatch(method) || HttpMethods.IsDelete(method)) &&
                 !path.StartsWith("/api/v1/auth", StringComparison.OrdinalIgnoreCase))
        {
            await logService.WriteAsync(new AppLogEntry
            {
                Category = LogCategory.UserActivity,
                EventType = "DataMutation",
                Severity = statusCode >= 400 ? "Warning" : "Information",
                ActionTitle = $"عملیات {method} روی {path}",
                TargetEntity = "ApiMutation",
                UserId = userId,
                UserName = userName,
                DisplayName = displayName,
                ActiveRole = role,
                IpAddress = ip,
                UserAgent = userAgent,
                HttpMethod = method,
                Path = path,
                StatusCode = statusCode,
                ElapsedMs = sw.ElapsedMilliseconds,
                Detail = statusCode >= 400 ? $"ناموفق با کد {statusCode}" : "انجام موفق عملیات"
            });
        }

        await logService.WriteAsync(new AppLogEntry
        {
            Category = LogCategory.Performance,
            EventType = "HttpRequest",
            Severity = sw.ElapsedMilliseconds >= 1000 ? "Warning" : "Information",
            ActionTitle = $"{method} {path} ({sw.ElapsedMilliseconds} ms)",
            TargetEntity = "Performance",
            UserId = userId,
            UserName = userName,
            DisplayName = displayName,
            ActiveRole = role,
            IpAddress = ip,
            HttpMethod = method,
            Path = path,
            StatusCode = statusCode,
            ElapsedMs = sw.ElapsedMilliseconds
        });
    }
}
