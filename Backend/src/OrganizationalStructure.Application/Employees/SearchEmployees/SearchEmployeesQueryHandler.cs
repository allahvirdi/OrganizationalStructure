using System.Security.Cryptography;
using MediatR;
using Microsoft.EntityFrameworkCore;
using OrganizationalStructure.Application.Common;
using OrganizationalStructure.Application.Common.Interfaces;
using OrganizationalStructure.Application.Employees.DTOs;
using OrganizationalStructure.Domain.Abstractions;

namespace OrganizationalStructure.Application.Employees.SearchEmployees;

/// <summary>
/// پردازش‌گر پرس‌وجوی جستجوی صفحه‌بندی‌شده پرسنل.
/// </summary>
/// <remarks>
/// پشتیبانی از جستجو بر اساس نام و نام خانوادگی (پس از رمزگشایی امن در حافظه با نرمال‌سازی حروف فارسی)،
/// کد پرسنلی و کد ملی، همراه با برگرداندن عناوین پست‌های فعال منتسب به هر پرسنل.
/// </remarks>
public sealed class SearchEmployeesQueryHandler
    : IRequestHandler<SearchEmployeesQuery, Result<PagedResult<EmployeeDto>>>
{
    private readonly IAppDbContext _db;
    private readonly ICurrentUser _currentUser;

    /// <summary>
    /// مقداردهی اولیه.
    /// </summary>
    public SearchEmployeesQueryHandler(IAppDbContext db, ICurrentUser currentUser)
    {
        _db = db;
        _currentUser = currentUser;
    }

    private static string NormalizeFa(string? text)
    {
        if (string.IsNullOrWhiteSpace(text)) return string.Empty;
        return text
            .Trim()
            .Replace('ي', 'ی')
            .Replace('ك', 'ک')
            .Replace('\u200c', ' ')
            .ToLowerInvariant();
    }

    /// <inheritdoc />
    public async Task<Result<PagedResult<EmployeeDto>>> Handle(
        SearchEmployeesQuery request,
        CancellationToken cancellationToken)
    {
        var scope = _currentUser.VisibleOrganizationIds.ToHashSet();
        var scopeList = scope.ToList();

        var query = _db.Employees
            .AsNoTracking()
            .Where(e => scopeList.Contains(e.OrganizationId))
            .AsQueryable();

        if (!string.IsNullOrWhiteSpace(request.PersonnelCode))
        {
            var pc = request.PersonnelCode.Trim();
            query = query.Where(e => e.PersonnelCode.Contains(pc));
        }

        if (!string.IsNullOrWhiteSpace(request.NationalCode))
        {
            var nc = request.NationalCode.Trim();
            query = query.Where(e => e.NationalCode == nc);
        }

        if (request.OrganizationId.HasValue)
        {
            query = query.Where(e => e.OrganizationId == request.OrganizationId.Value);
        }

        if (request.IsActive.HasValue)
        {
            query = query.Where(e => e.IsActive == request.IsActive.Value);
        }

        int totalCount;
        List<EmployeeDto> items;

        try
        {
            if (!string.IsNullOrWhiteSpace(request.SearchTerm))
            {
                // نام و نام خانوادگی در دیتابیس رمزنگاری شده‌اند؛ برای جستجو، ابتدا رکوردهای داخل محدوده رمزگشایی و سپس نرمال‌سازی و فیلتر می‌شوند.
                var normalizedTerm = NormalizeFa(request.SearchTerm);
                var allScoped = await query
                    .OrderBy(e => e.PersonnelCode)
                    .Select(e => new EmployeeDto
                    {
                        Id = e.Id,
                        OrganizationId = e.OrganizationId,
                        OrganizationName = null,
                        PersonnelCode = e.PersonnelCode,
                        FirstName = e.FirstName,
                        LastName = e.LastName,
                        NationalCode = e.NationalCode,
                        Mobile = e.Mobile,
                        BirthDate = e.BirthDate,
                        ServiceYears = e.ServiceRecord != null ? e.ServiceRecord.Years : null,
                        ServiceMonths = e.ServiceRecord != null ? e.ServiceRecord.Months : null,
                        PezhvakMobile = e.PezhvakMobile,
                        PezhvakIsActive = e.PezhvakIsActive,
                        UserId = e.UserId,
                        IsActive = e.IsActive
                    })
                    .ToListAsync(cancellationToken);

                var filtered = allScoped.Where(e =>
                {
                    var fn = NormalizeFa(e.FirstName);
                    var ln = NormalizeFa(e.LastName);
                    var full = $"{fn} {ln}".Trim();
                    return fn.Contains(normalizedTerm)
                        || ln.Contains(normalizedTerm)
                        || full.Contains(normalizedTerm)
                        || e.PersonnelCode.Contains(normalizedTerm)
                        || e.NationalCode.Contains(normalizedTerm);
                }).ToList();

                totalCount = filtered.Count;
                items = filtered
                    .Skip((request.Page - 1) * request.PageSize)
                    .Take(request.PageSize)
                    .ToList();
            }
            else
            {
                totalCount = await query.CountAsync(cancellationToken);
                items = await query
                    .OrderBy(e => e.PersonnelCode)
                    .Skip((request.Page - 1) * request.PageSize)
                    .Take(request.PageSize)
                    .Select(e => new EmployeeDto
                    {
                        Id = e.Id,
                        OrganizationId = e.OrganizationId,
                        OrganizationName = null,
                        PersonnelCode = e.PersonnelCode,
                        FirstName = e.FirstName,
                        LastName = e.LastName,
                        NationalCode = e.NationalCode,
                        Mobile = e.Mobile,
                        BirthDate = e.BirthDate,
                        ServiceYears = e.ServiceRecord != null ? e.ServiceRecord.Years : null,
                        ServiceMonths = e.ServiceRecord != null ? e.ServiceRecord.Months : null,
                        PezhvakMobile = e.PezhvakMobile,
                        PezhvakIsActive = e.PezhvakIsActive,
                        UserId = e.UserId,
                        IsActive = e.IsActive
                    })
                    .ToListAsync(cancellationToken);
            }
        }
        catch (CryptographicException)
        {
            return Result<PagedResult<EmployeeDto>>.Failure(
                new Error(
                    "Employee.DecryptionFailed",
                    "کلید رمزگشایی اطلاعات پرسنل (PiiEncryption__Key) با داده‌های پایگاه داده مطابقت ندارد. لطفاً کلید صحیح محیط را در تنظیمات سرور تنظیم کنید.",
                    ErrorType.Validation));
        }

        // پر کردن نام سازمان و پست‌های فعال منتسب به هر پرسنل در یک کوئری گروهی (بدون N+1)
        var empIds = items.Select(i => i.Id).ToList();
        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        var postsByEmployee = new Dictionary<Guid, List<string>>();

        if (empIds.Count > 0)
        {
            var assignments = await _db.Assignments
                .AsNoTracking()
                .Where(a => empIds.Contains(a.EmployeeId) && !a.IsDeleted && (a.ToDate == null || a.ToDate >= today))
                .OrderByDescending(a => a.IsPrimary)
                .Join(
                    _db.Posts.AsNoTracking().Where(p => p.IsActive && !p.IsDeleted),
                    a => a.PostId,
                    p => p.Id,
                    (a, p) => new { a.EmployeeId, p.Title, p.Code })
                .ToListAsync(cancellationToken);

            foreach (var group in assignments.GroupBy(a => a.EmployeeId))
            {
                postsByEmployee[group.Key] = group
                    .Select(x => x.Title)
                    .Distinct()
                    .ToList();
            }
        }

        var orgRefs = _currentUser.VisibleOrganizations;
        for (var i = 0; i < items.Count; i++)
        {
            var orgRef = orgRefs.FirstOrDefault(o => o.Id == items[i].OrganizationId);
            var postTitles = postsByEmployee.TryGetValue(items[i].Id, out var titles)
                ? titles
                : new List<string>();

            items[i] = items[i] with
            {
                OrganizationName = orgRef?.Name ?? items[i].OrganizationName,
                PostTitles = postTitles
            };
        }

        var result = new PagedResult<EmployeeDto>(items, totalCount, request.Page, request.PageSize);
        return Result<PagedResult<EmployeeDto>>.Success(result);
    }
}
