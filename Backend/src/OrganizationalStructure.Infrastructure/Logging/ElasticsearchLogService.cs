using System.Collections.Concurrent;
using System.Net.Http.Json;
using System.Text;
using System.Text.Json;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;
using OrganizationalStructure.Application.Abstractions.Logging;

namespace OrganizationalStructure.Infrastructure.Logging;

/// <summary>
/// پیاده‌سازی سرویس متمرکز ثبت و جستجوی لاگ‌های امنیتی، کاربری و پرفورمنس در ایندکس‌های مجزای Elasticsearch.
/// </summary>
public sealed class ElasticsearchLogService : IApplicationLogService
{
    /// <summary>ایندکس لاگ‌های امنیتی سامانه ساختار.</summary>
    public const string SecurityIndexName = "sakhtar-security-logs";

    /// <summary>ایندکس لاگ‌های رخداد کاربری سامانه ساختار.</summary>
    public const string ActivityIndexName = "sakhtar-activity-logs";

    /// <summary>ایندکس لاگ‌های پرفورمنس سامانه ساختار.</summary>
    public const string PerformanceIndexName = "sakhtar-performance-logs";

    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        PropertyNamingPolicy = JsonNamingPolicy.CamelCase,
        PropertyNameCaseInsensitive = true
    };

    private static readonly IReadOnlyDictionary<LogCategory, string> IndexByCategory =
        new Dictionary<LogCategory, string>
        {
            [LogCategory.Security] = SecurityIndexName,
            [LogCategory.UserActivity] = ActivityIndexName,
            [LogCategory.Performance] = PerformanceIndexName
        };

    private readonly IHttpClientFactory _httpClientFactory;
    private readonly ILogger<ElasticsearchLogService> _logger;
    private readonly string? _elasticsearchUrl;
    private readonly ConcurrentQueue<AppLogEntry> _memoryBuffer = new();
    private readonly ConcurrentDictionary<string, bool> _initializedIndices = new(StringComparer.OrdinalIgnoreCase);
    private const int MaxMemoryEntries = 4000;

    /// <summary>
    /// سازنده سرویس لاگ متمرکز Elasticsearch.
    /// </summary>
    public ElasticsearchLogService(
        IHttpClientFactory httpClientFactory,
        IConfiguration configuration,
        ILogger<ElasticsearchLogService> logger)
    {
        _httpClientFactory = httpClientFactory;
        _logger = logger;
        var configuredUrl = configuration["Elasticsearch:Url"];
        _elasticsearchUrl = string.IsNullOrWhiteSpace(configuredUrl)
            ? null
            : configuredUrl.TrimEnd('/');
    }

    /// <inheritdoc />
    public async Task WriteAsync(AppLogEntry entry, CancellationToken cancellationToken = default)
    {
        EnqueueInMemory(entry);

        if (string.IsNullOrWhiteSpace(_elasticsearchUrl))
        {
            return;
        }

        var indexName = GetIndexName(entry.Category);
        try
        {
            var client = _httpClientFactory.CreateClient("Elasticsearch");
            await EnsureIndexAsync(client, indexName, cancellationToken);

            var payload = JsonSerializer.Serialize(entry, JsonOptions);
            using var content = new StringContent(payload, Encoding.UTF8, "application/json");
            using var response = await client.PostAsync($"{_elasticsearchUrl}/{indexName}/_doc/{entry.Id}", content, cancellationToken);
            if (!response.IsSuccessStatusCode)
            {
                _logger.LogWarning("ثبت لاگ در Elasticsearch ناموفق بود ({StatusCode}).", response.StatusCode);
            }
        }
        catch (Exception ex)
        {
            _logger.LogDebug(ex, "عدم دسترسی به Elasticsearch برای ثبت لاگ؛ رکورد در بافر حافظه نگهداری شد.");
        }
    }

    /// <inheritdoc />
    public async Task<LogQueryResult> QueryAdminLogsAsync(LogQueryFilter filter, CancellationToken cancellationToken = default)
    {
        var page = Math.Max(1, filter.Page);
        var pageSize = Math.Clamp(filter.PageSize, 1, 200);

        if (!string.IsNullOrWhiteSpace(_elasticsearchUrl))
        {
            try
            {
                var client = _httpClientFactory.CreateClient("Elasticsearch");
                var targetIndex = filter.Category.HasValue
                    ? GetIndexName(filter.Category.Value)
                    : $"{SecurityIndexName},{ActivityIndexName},{PerformanceIndexName}";

                var must = BuildMustClauses(filter.UserId, filter.EventType, filter.Severity, filter.Search);
                var query = new
                {
                    from = (page - 1) * pageSize,
                    size = pageSize,
                    sort = new object[] { new { timestampUtc = new { order = "desc" } } },
                    query = must.Count == 0
                        ? (object)new { match_all = new { } }
                        : new { @bool = new { must } }
                };

                using var content = new StringContent(JsonSerializer.Serialize(query, JsonOptions), Encoding.UTF8, "application/json");
                using var response = await client.PostAsync($"{_elasticsearchUrl}/{targetIndex}/_search", content, cancellationToken);
                if (response.IsSuccessStatusCode)
                {
                    var doc = await response.Content.ReadFromJsonAsync<JsonElement>(JsonOptions, cancellationToken);
                    var items = ParseHits(doc, out var total);
                    var secCount = await CountIndexAsync(client, SecurityIndexName, cancellationToken);
                    var actCount = await CountIndexAsync(client, ActivityIndexName, cancellationToken);
                    var perfCount = await CountIndexAsync(client, PerformanceIndexName, cancellationToken);
                    return new LogQueryResult(items, total, secCount, actCount, perfCount, "Elasticsearch");
                }
            }
            catch (Exception ex)
            {
                _logger.LogDebug(ex, "خطا در جستجوی لاگ‌های Elasticsearch؛ استفاده از بافر حافظه.");
            }
        }

        return QueryInMemory(filter, page, pageSize);
    }

    /// <inheritdoc />
    public Task<LogQueryResult> QueryUserActivityLogsAsync(
        Guid userId,
        string? eventType = null,
        string? search = null,
        int page = 1,
        int pageSize = 50,
        CancellationToken cancellationToken = default)
    {
        var filter = new LogQueryFilter(
            Category: LogCategory.UserActivity,
            UserId: userId,
            EventType: eventType,
            Search: search,
            Page: page,
            PageSize: pageSize);
        return QueryAdminLogsAsync(filter, cancellationToken);
    }

    private static string GetIndexName(LogCategory category) =>
        IndexByCategory.TryGetValue(category, out var idx) ? idx : ActivityIndexName;

    private void EnqueueInMemory(AppLogEntry entry)
    {
        _memoryBuffer.Enqueue(entry);
        while (_memoryBuffer.Count > MaxMemoryEntries && _memoryBuffer.TryDequeue(out _))
        {
        }
    }

    private async Task EnsureIndexAsync(HttpClient client, string indexName, CancellationToken cancellationToken)
    {
        if (_initializedIndices.ContainsKey(indexName))
        {
            return;
        }

        using var headResp = await client.SendAsync(new HttpRequestMessage(HttpMethod.Head, $"{_elasticsearchUrl}/{indexName}"), cancellationToken);
        if (!headResp.IsSuccessStatusCode)
        {
            var mapping = new
            {
                mappings = new
                {
                    properties = new
                    {
                        timestampUtc = new { type = "date" },
                        category = new { type = "integer" },
                        categoryName = new { type = "keyword" },
                        eventType = new { type = "keyword" },
                        severity = new { type = "keyword" },
                        userId = new { type = "keyword" },
                        userName = new { type = "keyword" },
                        displayName = new { type = "text" },
                        actionTitle = new { type = "text" },
                        detail = new { type = "text" },
                        path = new { type = "keyword" },
                        httpMethod = new { type = "keyword" },
                        ipAddress = new { type = "keyword" }
                    }
                }
            };
            using var content = new StringContent(JsonSerializer.Serialize(mapping, JsonOptions), Encoding.UTF8, "application/json");
            await client.PutAsync($"{_elasticsearchUrl}/{indexName}", content, cancellationToken);
        }

        _initializedIndices.TryAdd(indexName, true);
    }

    private async Task<long> CountIndexAsync(HttpClient client, string indexName, CancellationToken cancellationToken)
    {
        try
        {
            using var resp = await client.GetAsync($"{_elasticsearchUrl}/{indexName}/_count", cancellationToken);
            if (!resp.IsSuccessStatusCode)
            {
                return 0;
            }
            var json = await resp.Content.ReadFromJsonAsync<JsonElement>(JsonOptions, cancellationToken);
            return json.TryGetProperty("count", out var countProp) ? countProp.GetInt64() : 0;
        }
        catch
        {
            return 0;
        }
    }

    private static List<object> BuildMustClauses(Guid? userId, string? eventType, string? severity, string? search)
    {
        var must = new List<object>();
        if (userId.HasValue && userId.Value != Guid.Empty)
        {
            must.Add(new { term = new { userId = userId.Value.ToString() } });
        }
        if (!string.IsNullOrWhiteSpace(eventType))
        {
            must.Add(new { term = new { eventType = eventType.Trim() } });
        }
        if (!string.IsNullOrWhiteSpace(severity))
        {
            must.Add(new { term = new { severity = severity.Trim() } });
        }
        if (!string.IsNullOrWhiteSpace(search))
        {
            must.Add(new
            {
                multi_match = new
                {
                    query = search.Trim(),
                    fields = new[] { "actionTitle", "detail", "displayName", "userName", "path", "viewTitle", "targetCase" }
                }
            });
        }
        return must;
    }

    private static List<AppLogEntry> ParseHits(JsonElement root, out long total)
    {
        total = 0;
        var list = new List<AppLogEntry>();
        if (!root.TryGetProperty("hits", out var hitsObj))
        {
            return list;
        }
        if (hitsObj.TryGetProperty("total", out var totalObj) && totalObj.TryGetProperty("value", out var val))
        {
            total = val.GetInt64();
        }
        if (!hitsObj.TryGetProperty("hits", out var arr) || arr.ValueKind != JsonValueKind.Array)
        {
            return list;
        }
        foreach (var hit in arr.EnumerateArray())
        {
            if (hit.TryGetProperty("_source", out var src))
            {
                var item = JsonSerializer.Deserialize<AppLogEntry>(src.GetRawText(), JsonOptions);
                if (item is not null)
                {
                    list.Add(item);
                }
            }
        }
        return list;
    }

    private LogQueryResult QueryInMemory(LogQueryFilter filter, int page, int pageSize)
    {
        var snapshot = _memoryBuffer.ToArray();
        var secCount = snapshot.LongCount(e => e.Category == LogCategory.Security);
        var actCount = snapshot.LongCount(e => e.Category == LogCategory.UserActivity);
        var perfCount = snapshot.LongCount(e => e.Category == LogCategory.Performance);

        IEnumerable<AppLogEntry> query = snapshot;
        if (filter.Category.HasValue)
        {
            query = query.Where(e => e.Category == filter.Category.Value);
        }
        if (filter.UserId.HasValue && filter.UserId.Value != Guid.Empty)
        {
            query = query.Where(e => e.UserId == filter.UserId.Value);
        }
        if (!string.IsNullOrWhiteSpace(filter.EventType))
        {
            query = query.Where(e => string.Equals(e.EventType, filter.EventType.Trim(), StringComparison.OrdinalIgnoreCase));
        }
        if (!string.IsNullOrWhiteSpace(filter.Severity))
        {
            query = query.Where(e => string.Equals(e.Severity, filter.Severity.Trim(), StringComparison.OrdinalIgnoreCase));
        }
        if (!string.IsNullOrWhiteSpace(filter.Search))
        {
            var term = filter.Search.Trim();
            query = query.Where(e =>
                (e.ActionTitle?.Contains(term, StringComparison.OrdinalIgnoreCase) ?? false) ||
                (e.Detail?.Contains(term, StringComparison.OrdinalIgnoreCase) ?? false) ||
                (e.DisplayName?.Contains(term, StringComparison.OrdinalIgnoreCase) ?? false) ||
                (e.UserName?.Contains(term, StringComparison.OrdinalIgnoreCase) ?? false) ||
                (e.Path?.Contains(term, StringComparison.OrdinalIgnoreCase) ?? false));
        }

        var ordered = query.OrderByDescending(e => e.TimestampUtc).ToList();
        var paged = ordered.Skip((page - 1) * pageSize).Take(pageSize).ToList();
        return new LogQueryResult(paged, ordered.Count, secCount, actCount, perfCount, "MemoryBuffer");
    }
}
