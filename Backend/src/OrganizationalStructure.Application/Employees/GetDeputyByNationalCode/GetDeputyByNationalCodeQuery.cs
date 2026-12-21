using MediatR;
using Microsoft.EntityFrameworkCore;
using OrganizationalStructure.Application.Common;
using OrganizationalStructure.Application.Common.Interfaces;
using OrganizationalStructure.Domain.Entities;

namespace OrganizationalStructure.Application.Employees.GetDeputyByNationalCode;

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
public sealed record DeputyInfoByNationalCodeDto(
    string DeputyName,
    string DeputyPostTitle,
    string? DeputyNationalCode,
    Guid? DeputyPostId,
    string DisplayText,
    string? UserPostTitle = null,
    string? UserDepartmentTitle = null);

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
        var employee = await _db.Employees
            .AsNoTracking()
            .FirstOrDefaultAsync(e => e.NationalCode == nc && e.IsActive && !e.IsDeleted, cancellationToken);

        if (employee == null)
        {
            return await GetFallbackDeputyAsync(cancellationToken);
        }

        var today = DateOnly.FromDateTime(DateTime.UtcNow);

        // ۲. واکشی انتساب فعال پرسنل به پست سازمانی
        var userPost = await _db.Assignments
            .AsNoTracking()
            .Where(a => a.EmployeeId == employee.Id && !a.IsDeleted && (a.ToDate == null || a.ToDate >= today))
            .OrderByDescending(a => a.IsPrimary)
            .Join(_db.Posts.Where(p => p.IsActive && !p.IsDeleted),
                a => a.PostId,
                p => p.Id,
                (a, p) => p)
            .FirstOrDefaultAsync(cancellationToken);

        if (userPost != null)
        {
            var userPostTitle = userPost.Title;
            string? userDepartmentTitle = null;

            // اگر خود پست کاربر اداره/مدیریت/دفتر است، همان را به عنوان واحد مستقیم برگردان
            if (userPost.Title.Contains("اداره") || userPost.Title.Contains("مدیریت") || userPost.Title.Contains("دفتر"))
            {
                userDepartmentTitle = userPost.Title;
            }

            // الف) اگر خود پست کارشناس، پست معاونت است
            if (userPost.Title.Contains("معاون"))
            {
                var selfName = $"{employee.FirstName} {employee.LastName}".Trim();
                return Result<DeputyInfoByNationalCodeDto>.Success(new DeputyInfoByNationalCodeDto(
                    DeputyName: selfName,
                    DeputyPostTitle: userPost.Title,
                    DeputyNationalCode: employee.NationalCode,
                    DeputyPostId: userPost.Id,
                    DisplayText: $"{selfName} ({userPost.Title})",
                    UserPostTitle: userPostTitle,
                    UserDepartmentTitle: userDepartmentTitle ?? userPostTitle));
            }

            // ب) پیمایش درخت پست‌ها به سمت بالا تا رسیدن به پست معاونت یا والد مستقیم
            var currentPost = userPost;
            Post? deputyPost = null;

            while (currentPost?.ParentId != null)
            {
                var parent = await _db.Posts
                    .AsNoTracking()
                    .FirstOrDefaultAsync(p => p.Id == currentPost.ParentId && p.IsActive && !p.IsDeleted, cancellationToken);

                if (parent == null) break;

                if (userDepartmentTitle == null &&
                    (parent.Title.Contains("اداره") || parent.Title.Contains("مدیریت") || parent.Title.Contains("دفتر") || parent.Title.Contains("کارشناسی")))
                {
                    userDepartmentTitle = parent.Title;
                }

                deputyPost = parent;
                if (parent.Title.Contains("معاون"))
                {
                    break;
                }

                currentPost = parent;
            }

            if (deputyPost != null)
            {
                // استعلام پرسنل منتسب به این پست معاونت
                var deputyEmp = await _db.Assignments
                    .AsNoTracking()
                    .Where(a => a.PostId == deputyPost.Id && !a.IsDeleted && (a.ToDate == null || a.ToDate >= today))
                    .OrderByDescending(a => a.IsPrimary)
                    .Join(_db.Employees.Where(e => e.IsActive && !e.IsDeleted),
                        a => a.EmployeeId,
                        e => e.Id,
                        (a, e) => e)
                    .FirstOrDefaultAsync(cancellationToken);

                if (deputyEmp != null)
                {
                    var fullName = $"{deputyEmp.FirstName} {deputyEmp.LastName}".Trim();
                    return Result<DeputyInfoByNationalCodeDto>.Success(new DeputyInfoByNationalCodeDto(
                        DeputyName: fullName,
                        DeputyPostTitle: deputyPost.Title,
                        DeputyNationalCode: deputyEmp.NationalCode,
                        DeputyPostId: deputyPost.Id,
                        DisplayText: $"{fullName} ({deputyPost.Title})",
                        UserPostTitle: userPostTitle,
                        UserDepartmentTitle: userDepartmentTitle ?? userPostTitle));
                }

                return Result<DeputyInfoByNationalCodeDto>.Success(new DeputyInfoByNationalCodeDto(
                    DeputyName: "معاونت مربوطه",
                    DeputyPostTitle: deputyPost.Title,
                    DeputyNationalCode: null,
                    DeputyPostId: deputyPost.Id,
                    DisplayText: $"معاونت مربوطه ({deputyPost.Title})",
                    UserPostTitle: userPostTitle,
                    UserDepartmentTitle: userDepartmentTitle ?? userPostTitle));
            }
        }

        // ۳. در صورت نبود ساختار درختی انتساب، استعلام پست معاونت فعال در همان سازمان
        var orgDeputyPost = await _db.Posts
            .AsNoTracking()
            .Where(p => p.OrganizationId == employee.OrganizationId && p.Title.Contains("معاون") && p.IsActive && !p.IsDeleted)
            .FirstOrDefaultAsync(cancellationToken);

        if (orgDeputyPost != null)
        {
            var depEmp = await _db.Assignments
                .AsNoTracking()
                .Where(a => a.PostId == orgDeputyPost.Id && !a.IsDeleted && (a.ToDate == null || a.ToDate >= today))
                .OrderByDescending(a => a.IsPrimary)
                .Join(_db.Employees.Where(e => e.IsActive && !e.IsDeleted),
                    a => a.EmployeeId,
                    e => e.Id,
                    (a, e) => e)
                .FirstOrDefaultAsync(cancellationToken);

            if (depEmp != null)
            {
                var fullName = $"{depEmp.FirstName} {depEmp.LastName}".Trim();
                return Result<DeputyInfoByNationalCodeDto>.Success(new DeputyInfoByNationalCodeDto(
                    DeputyName: fullName,
                    DeputyPostTitle: orgDeputyPost.Title,
                    DeputyNationalCode: depEmp.NationalCode,
                    DeputyPostId: orgDeputyPost.Id,
                    DisplayText: $"{fullName} ({orgDeputyPost.Title})"));
            }
        }

        return await GetFallbackDeputyAsync(cancellationToken);
    }

    private async Task<Result<DeputyInfoByNationalCodeDto>> GetFallbackDeputyAsync(CancellationToken cancellationToken)
    {
        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        var deputyPost = await _db.Posts
            .AsNoTracking()
            .Where(p => p.Title.Contains("معاون") && p.IsActive && !p.IsDeleted)
            .FirstOrDefaultAsync(cancellationToken);

        if (deputyPost != null)
        {
            var depEmp = await _db.Assignments
                .AsNoTracking()
                .Where(a => a.PostId == deputyPost.Id && !a.IsDeleted && (a.ToDate == null || a.ToDate >= today))
                .OrderByDescending(a => a.IsPrimary)
                .Join(_db.Employees.Where(e => e.IsActive && !e.IsDeleted),
                    a => a.EmployeeId,
                    e => e.Id,
                    (a, e) => e)
                .FirstOrDefaultAsync(cancellationToken);

            if (depEmp != null)
            {
                var name = $"{depEmp.FirstName} {depEmp.LastName}".Trim();
                return Result<DeputyInfoByNationalCodeDto>.Success(new DeputyInfoByNationalCodeDto(
                    DeputyName: name,
                    DeputyPostTitle: deputyPost.Title,
                    DeputyNationalCode: depEmp.NationalCode,
                    DeputyPostId: deputyPost.Id,
                    DisplayText: $"{name} ({deputyPost.Title})"));
            }
        }

        return Result<DeputyInfoByNationalCodeDto>.Failure(
            new Error("Deputy.NotFound", "اطلاعات معاونت متولی در سامانه ساختار سازمانی یافت نشد.", ErrorType.NotFound));
    }
}
