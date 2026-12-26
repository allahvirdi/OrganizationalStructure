using MediatR;
using Microsoft.EntityFrameworkCore;
using OrganizationalStructure.Application.Common;
using OrganizationalStructure.Application.Common.Interfaces;
using OrganizationalStructure.Domain.Entities;

namespace OrganizationalStructure.Application.Employees.GetDeputyByNationalCode;

/// <summary>
/// مشخصات یک معاونت / واحد هم‌تراز تحت مدیریت یا متبوع کاربر.
/// </summary>
/// <param name="DeputyPostId">شناسه پست معاونت یا واحد مستقل زیرمجموعه رئیس</param>
/// <param name="DeputyPostTitle">عنوان پست معاونت یا واحد</param>
/// <param name="DeputyName">نام متصدی (در صورت انتساب)</param>
/// <param name="DisplayText">متن نمایشی ترکیبی</param>
/// <param name="IsPrimary">آیا انتساب اصلی کاربر است؟</param>
public sealed record ManagedDeputyDto(
    Guid DeputyPostId,
    string DeputyPostTitle,
    string DeputyName,
    string DisplayText,
    bool IsPrimary = false);

/// <summary>
/// مدل خروجی مشخصات معاونت متولی و بررسی‌کننده استعلام‌شده از ساختار سازمانی.
/// </summary>
/// <param name="DeputyName">نام و نام خانوادگی معاون</param>
/// <param name="DeputyPostTitle">عنوان سمت سازمانی معاونت</param>
/// <param name="DeputyNationalCode">کد ملی معاون</param>
/// <param name="DeputyPostId">شناسه یکتای پست معاونت</param>
/// <param name="DisplayText">متن کامل نمایشی ترکیبی نام و سمت</param>
/// <param name="UserPostTitle">عنوان پست سازمانی فعلی کاربر (کارشناسی / سمت)</param>
/// <param name="UserDepartmentTitle">نام اداره یا واحد سازمانی مستقیم کاربر</param>
/// <param name="ManagedDeputies">فهرست تمامی معاونت‌ها / واحدهای هم‌ترازی که کاربر متصدی یا عضو آن‌ها است</param>
public sealed record DeputyInfoByNationalCodeDto(
    string DeputyName,
    string DeputyPostTitle,
    string? DeputyNationalCode,
    Guid? DeputyPostId,
    string DisplayText,
    string? UserPostTitle = null,
    string? UserDepartmentTitle = null,
    IReadOnlyList<ManagedDeputyDto>? ManagedDeputies = null);

/// <summary>
/// مدل خروجی فهرست معاونت‌ها و واحدهای مستقل زیرمجموعه مستقیم رئیس مرکز.
/// </summary>
public sealed record OrgDeputyUnitDto(
    Guid Id,
    string Code,
    string Title,
    Guid? ParentId,
    string? HeadName);

/// <summary>
/// پرس‌وجوی دریافت لیست تمامی معاونت‌ها و واحدهای مستقل مستقیم زیرمجموعه ریشه ساختار سازمانی.
/// </summary>
public sealed record GetDeputiesListQuery : IRequest<Result<IReadOnlyList<OrgDeputyUnitDto>>>;

/// <summary>
/// پردازش‌گر پرس‌وجوی فهرست معاونت‌ها و واحدهای مستقل ساختار سازمانی.
/// </summary>
public sealed class GetDeputiesListQueryHandler
    : IRequestHandler<GetDeputiesListQuery, Result<IReadOnlyList<OrgDeputyUnitDto>>>
{
    private readonly IAppDbContext _db;

    /// <summary>
    /// مقداردهی اولیه پردازش‌گر.
    /// </summary>
    public GetDeputiesListQueryHandler(IAppDbContext db)
    {
        _db = db;
    }

    /// <inheritdoc />
    public async Task<Result<IReadOnlyList<OrgDeputyUnitDto>>> Handle(
        GetDeputiesListQuery request,
        CancellationToken cancellationToken)
    {
        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        var activePosts = await _db.Posts
            .AsNoTracking()
            .Where(p => p.IsActive && !p.IsDeleted)
            .OrderBy(p => p.Code)
            .ToListAsync(cancellationToken);

        var rootIds = activePosts
            .Where(p => p.ParentId == null)
            .Select(p => p.Id)
            .ToHashSet();

        // واحدهای سطح اول زیرمجموعه ریشه (شامل معاونت‌ها، مدیر حوزه ریاست، مسئول حفاظت کارکنان و ...)
        var topLevelPosts = activePosts
            .Where(p => p.ParentId.HasValue && rootIds.Contains(p.ParentId.Value))
            .OrderBy(p => p.Code)
            .ToList();

        if (topLevelPosts.Count == 0)
        {
            topLevelPosts = activePosts
                .Where(p => p.Title.Contains("معاون") || p.Title.Contains("مدیر حوزه"))
                .OrderBy(p => p.Code)
                .ToList();
        }

        var postIds = topLevelPosts.Select(p => p.Id).ToHashSet();
        var headNameByPost = new Dictionary<Guid, string>();

        try
        {
            var assignments = await _db.Assignments
                .AsNoTracking()
                .Where(a => postIds.Contains(a.PostId) && !a.IsDeleted && (a.ToDate == null || a.ToDate >= today))
                .OrderByDescending(a => a.IsPrimary)
                .Select(a => new { a.PostId, a.EmployeeId })
                .ToListAsync(cancellationToken);

            var empIds = assignments.Select(a => a.EmployeeId).Distinct().ToList();
            if (empIds.Count > 0)
            {
                var employees = await _db.Employees
                    .AsNoTracking()
                    .Where(e => empIds.Contains(e.Id) && e.IsActive && !e.IsDeleted)
                    .ToListAsync(cancellationToken);

                var empLookup = employees.ToDictionary(e => e.Id);
                foreach (var a in assignments)
                {
                    if (!headNameByPost.ContainsKey(a.PostId) && empLookup.TryGetValue(a.EmployeeId, out var emp))
                    {
                        var full = $"{emp.FirstName} {emp.LastName}".Trim();
                        if (!string.IsNullOrWhiteSpace(full))
                        {
                            headNameByPost[a.PostId] = full;
                        }
                    }
                }
            }
        }
        catch
        {
            // در صورت خطای رمزگشایی نام متصدی، لیست پست‌ها بدون نام متصدی برگردانده می‌شود
        }

        var list = topLevelPosts
            .Select(p => new OrgDeputyUnitDto(
                p.Id,
                p.Code,
                p.Title,
                p.ParentId,
                headNameByPost.TryGetValue(p.Id, out var head) ? head : null))
            .ToList();

        return Result<IReadOnlyList<OrgDeputyUnitDto>>.Success(list);
    }
}

/// <summary>
/// پرس‌وجوی استعلام معاونت متولی کارشناس بر اساس کد ملی در سلسله‌مراتب ساختار سازمانی.
/// </summary>
/// <param name="NationalCode">کد ملی کاربر یا کارشناس</param>
public sealed record GetDeputyByNationalCodeQuery(string NationalCode) : IRequest<Result<DeputyInfoByNationalCodeDto>>;

/// <summary>
/// پردازش‌گر پرس‌وجوی دریافت معاونت متولی بر اساس کد ملی.
/// </summary>
public sealed class GetDeputyByNationalCodeQueryHandler
    : IRequestHandler<GetDeputyByNationalCodeQuery, Result<DeputyInfoByNationalCodeDto>>
{
    private readonly IAppDbContext _db;

    /// <summary>
    /// مقداردهی اولیه پردازش‌گر.
    /// </summary>
    public GetDeputyByNationalCodeQueryHandler(IAppDbContext db)
    {
        _db = db;
    }

    private static bool IsDeputyOrTopLevelUnit(Post post, HashSet<Guid> rootIds)
    {
        if (post.ParentId.HasValue && rootIds.Contains(post.ParentId.Value))
        {
            return true;
        }

        return post.Title.Contains("معاون") || post.Title.Contains("مدیر حوزه");
    }

    /// <inheritdoc />
    public async Task<Result<DeputyInfoByNationalCodeDto>> Handle(
        GetDeputyByNationalCodeQuery request,
        CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(request.NationalCode))
        {
            return Result<DeputyInfoByNationalCodeDto>.Failure(
                new Error("Validation.NationalCodeRequired", "کد ملی الزامی است.", ErrorType.Validation));
        }

        var nc = request.NationalCode.Trim();

        // ۱. جستجوی پرسنل بر مبنای کد ملی (با Decryption خودکار ValueConverter)
        Employee? employee = null;
        try
        {
            employee = await _db.Employees
                .AsNoTracking()
                .FirstOrDefaultAsync(e => e.NationalCode == nc && e.IsActive && !e.IsDeleted, cancellationToken);
        }
        catch
        {
            return Result<DeputyInfoByNationalCodeDto>.Failure(
                new Error("Deputy.LookupError", "امکان رمزگشایی یا استعلام اطلاعات پرسنل از ساختار سازمانی وجود ندارد.", ErrorType.NotFound));
        }

        if (employee == null)
        {
            // هرگز شخص تصادفی/فالبک دیگری به جای کاربر برگردانده نمی‌شود
            return Result<DeputyInfoByNationalCodeDto>.Failure(
                new Error("Deputy.NotFound", "اطلاعات معاونت متولی در سامانه ساختار سازمانی یافت نشد.", ErrorType.NotFound));
        }

        var today = DateOnly.FromDateTime(DateTime.UtcNow);

        // ۲. واکشی همه پست‌های فعال برای پیمایش دقیق و سریع بدون کوئری‌های تکراری
        var activePosts = await _db.Posts
            .AsNoTracking()
            .Where(p => p.IsActive && !p.IsDeleted)
            .ToListAsync(cancellationToken);

        var postById = activePosts.ToDictionary(p => p.Id);
        var rootIds = activePosts
            .Where(p => p.ParentId == null)
            .Select(p => p.Id)
            .ToHashSet();

        // ۳. واکشی تمامی انتساب‌های فعال پرسنل (برای پشتیبانی از تصدی هم‌زمان دو معاونت / واحد)
        var userAssignments = await _db.Assignments
            .AsNoTracking()
            .Where(a => a.EmployeeId == employee.Id && !a.IsDeleted && (a.ToDate == null || a.ToDate >= today))
            .OrderByDescending(a => a.IsPrimary)
            .Select(a => new { a.PostId, a.IsPrimary })
            .ToListAsync(cancellationToken);

        var selfName = $"{employee.FirstName} {employee.LastName}".Trim();
        var managedDeputies = new List<ManagedDeputyDto>();
        var seenDeputyIds = new HashSet<Guid>();

        string? primaryUserPostTitle = null;
        string? primaryUserDeptTitle = null;
        Post? primaryDeputyPost = null;
        bool primaryIsSelf = false;

        foreach (var assignment in userAssignments)
        {
            if (!postById.TryGetValue(assignment.PostId, out var userPost))
            {
                continue;
            }

            string? localDeptTitle = null;
            if (userPost.Title.Contains("اداره") || userPost.Title.Contains("مدیریت") || userPost.Title.Contains("دفتر") || userPost.Title.Contains("حوزه"))
            {
                localDeptTitle = userPost.Title;
            }

            Post? resolvedDeputy = null;
            bool isSelfDeputy = false;

            if (IsDeputyOrTopLevelUnit(userPost, rootIds))
            {
                resolvedDeputy = userPost;
                isSelfDeputy = true;
            }
            else
            {
                // پیمایش درخت پست‌ها به سمت بالا تا اولین واحد سطح اول زیرمجموعه ریشه (مثل «معاون» یا «مدیر حوزه ریاست»)
                var currentPost = userPost;
                var visited = new HashSet<Guid> { currentPost.Id };

                while (currentPost.ParentId.HasValue && postById.TryGetValue(currentPost.ParentId.Value, out var parent))
                {
                    if (!visited.Add(parent.Id))
                    {
                        break;
                    }

                    if (localDeptTitle == null &&
                        (parent.Title.Contains("اداره") || parent.Title.Contains("مدیریت") || parent.Title.Contains("دفتر") || parent.Title.Contains("کارشناسی") || parent.Title.Contains("حوزه")))
                    {
                        localDeptTitle = parent.Title;
                    }

                    // اگر والد، خود ریشه (رئیس مرکز حراست) باشد، واحد مستقیم فعلی به عنوان متولی انتخاب می‌شود
                    if (parent.ParentId == null)
                    {
                        resolvedDeputy ??= currentPost;
                        break;
                    }

                    resolvedDeputy = parent;
                    if (IsDeputyOrTopLevelUnit(parent, rootIds))
                    {
                        break;
                    }

                    currentPost = parent;
                }
            }

            if (primaryUserPostTitle == null)
            {
                primaryUserPostTitle = userPost.Title;
                primaryUserDeptTitle = localDeptTitle ?? userPost.Title;
                primaryDeputyPost = resolvedDeputy;
                primaryIsSelf = isSelfDeputy;
            }

            if (resolvedDeputy != null && seenDeputyIds.Add(resolvedDeputy.Id))
            {
                var headName = isSelfDeputy
                    ? selfName
                    : await TryGetPostHeadNameAsync(resolvedDeputy.Id, today, cancellationToken) ?? resolvedDeputy.Title;

                managedDeputies.Add(new ManagedDeputyDto(
                    DeputyPostId: resolvedDeputy.Id,
                    DeputyPostTitle: resolvedDeputy.Title,
                    DeputyName: headName,
                    DisplayText: resolvedDeputy.Title,
                    IsPrimary: assignment.IsPrimary || managedDeputies.Count == 0));
            }
        }

        if (primaryDeputyPost != null)
        {
            string deputyDisplayPerson;
            string? deputyNationalCode = null;

            if (primaryIsSelf)
            {
                deputyDisplayPerson = selfName;
                deputyNationalCode = employee.NationalCode;
            }
            else
            {
                var headEmp = await TryGetPostHeadEmployeeAsync(primaryDeputyPost.Id, today, cancellationToken);
                deputyDisplayPerson = headEmp != null
                    ? $"{headEmp.FirstName} {headEmp.LastName}".Trim()
                    : primaryDeputyPost.Title;
                deputyNationalCode = headEmp?.NationalCode;
            }

            return Result<DeputyInfoByNationalCodeDto>.Success(new DeputyInfoByNationalCodeDto(
                DeputyName: deputyDisplayPerson,
                DeputyPostTitle: primaryDeputyPost.Title,
                DeputyNationalCode: deputyNationalCode,
                DeputyPostId: primaryDeputyPost.Id,
                DisplayText: primaryDeputyPost.Title,
                UserPostTitle: primaryUserPostTitle,
                UserDepartmentTitle: primaryUserDeptTitle,
                ManagedDeputies: managedDeputies));
        }

        return Result<DeputyInfoByNationalCodeDto>.Failure(
            new Error("Deputy.NotFound", "اطلاعات معاونت متولی در سامانه ساختار سازمانی یافت نشد.", ErrorType.NotFound));
    }

    private async Task<Employee?> TryGetPostHeadEmployeeAsync(Guid postId, DateOnly today, CancellationToken cancellationToken)
    {
        try
        {
            return await _db.Assignments
                .AsNoTracking()
                .Where(a => a.PostId == postId && !a.IsDeleted && (a.ToDate == null || a.ToDate >= today))
                .OrderByDescending(a => a.IsPrimary)
                .Join(_db.Employees.Where(e => e.IsActive && !e.IsDeleted),
                    a => a.EmployeeId,
                    e => e.Id,
                    (a, e) => e)
                .FirstOrDefaultAsync(cancellationToken);
        }
        catch
        {
            return null;
        }
    }

    private async Task<string?> TryGetPostHeadNameAsync(Guid postId, DateOnly today, CancellationToken cancellationToken)
    {
        var emp = await TryGetPostHeadEmployeeAsync(postId, today, cancellationToken);
        if (emp == null) return null;
        var full = $"{emp.FirstName} {emp.LastName}".Trim();
        return string.IsNullOrWhiteSpace(full) ? null : full;
    }
}
