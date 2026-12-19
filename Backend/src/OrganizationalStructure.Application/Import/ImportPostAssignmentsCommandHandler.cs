using MediatR;
using Microsoft.EntityFrameworkCore;
using OrganizationalStructure.Application.Authorization;
using OrganizationalStructure.Application.Common;
using OrganizationalStructure.Application.Common.Interfaces;
using OrganizationalStructure.Application.Import.DTOs;
using OrganizationalStructure.Domain.Abstractions;

namespace OrganizationalStructure.Application.Import;

/// <summary>
/// پردازش‌گر بارگذاری دسته‌جمعی انتساب پرسنل به پست از فایل اکسل.
/// </summary>
/// <remarks>
/// کد پست و کد پرسنلی را دریافت کرده، شناسه‌ها را در نرم‌افزار حل می‌کند و انتساب را ثبت می‌نماید.
/// عملیات اتمیک است: در صورت خطا در هر ردیف، هیچ رکوردی ذخیره نمی‌شود.
/// </remarks>
public sealed class ImportPostAssignmentsCommandHandler
    : IRequestHandler<ImportPostAssignmentsCommand, Result<ImportPostAssignmentsResultDto>>
{
    private readonly IAppDbContext _db;
    private readonly IClock _clock;
    private readonly ICurrentUser _currentUser;

    /// <summary>
    /// مقداردهی اولیه.
    /// </summary>
    public ImportPostAssignmentsCommandHandler(
        IAppDbContext db,
        IClock clock,
        ICurrentUser currentUser)
    {
        _db = db;
        _clock = clock;
        _currentUser = currentUser;
    }

    /// <inheritdoc />
    public async Task<Result<ImportPostAssignmentsResultDto>> Handle(
        ImportPostAssignmentsCommand request,
        CancellationToken cancellationToken)
    {
        if (!_currentUser.VisibleOrganizationIds.Contains(request.OrganizationId))
        {
            return Result<ImportPostAssignmentsResultDto>.Failure(AccessErrors.Forbidden());
        }

        var posts = await _db.Posts
            .AsNoTracking()
            .Where(p => p.OrganizationId == request.OrganizationId)
            .Select(p => new { p.Id, p.Code })
            .ToListAsync(cancellationToken);

        var postsByCode = posts.ToDictionary(p => p.Code, p => p.Id, StringComparer.OrdinalIgnoreCase);

        var employees = await _db.Employees
            .Include(e => e.Assignments)
            .Where(e => e.OrganizationId == request.OrganizationId)
            .ToListAsync(cancellationToken);

        var employeesByCode = employees.ToDictionary(
            e => e.PersonnelCode,
            e => e,
            StringComparer.OrdinalIgnoreCase);

        foreach (var row in request.Rows)
        {
            if (!postsByCode.TryGetValue(row.PostCode, out var postId))
            {
                return Result<ImportPostAssignmentsResultDto>.Failure(
                    ImportErrors.EmployeeRowError(
                        row.RowNumber,
                        $"کد پست «{row.PostCode}» در این سازمان یافت نشد."));
            }

            if (!employeesByCode.TryGetValue(row.PersonnelCode, out var employee))
            {
                return Result<ImportPostAssignmentsResultDto>.Failure(
                    ImportErrors.EmployeeRowError(
                        row.RowNumber,
                        $"کد پرسنلی «{row.PersonnelCode}» در این سازمان یافت نشد."));
            }

            DateOnly? startDate = null;
            if (!string.IsNullOrWhiteSpace(row.StartDateRaw))
            {
                startDate = JalaliConverter.ParseToGregorian(row.StartDateRaw);
                if (startDate is null)
                {
                    return Result<ImportPostAssignmentsResultDto>.Failure(
                        ImportErrors.EmployeeRowError(row.RowNumber, "تاریخ شروع شمسی معتبر نیست."));
                }
            }

            try
            {
                var assignment = employee.AssignToPost(
                    postId,
                    startDate,
                    null,
                    row.IsPrimary,
                    _clock.UtcNow);

                _db.Assignments.Add(assignment);
            }
            catch (InvalidOperationException ex)
            {
                return Result<ImportPostAssignmentsResultDto>.Failure(
                    ImportErrors.EmployeeRowError(row.RowNumber, ex.Message));
            }
        }

        await _db.SaveChangesAsync(cancellationToken);

        return Result<ImportPostAssignmentsResultDto>.Success(
            new ImportPostAssignmentsResultDto(request.OrganizationId, request.Rows.Count));
    }
}
