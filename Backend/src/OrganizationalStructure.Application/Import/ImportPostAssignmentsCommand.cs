using MediatR;
using OrganizationalStructure.Application.Common;
using OrganizationalStructure.Application.Import.DTOs;

namespace OrganizationalStructure.Application.Import;

/// <summary>
/// دستور بارگذاری دسته‌جمعی انتساب پرسنل به پست با کد پست و کد پرسنلی.
/// </summary>
public sealed record ImportPostAssignmentsCommand(
    Guid OrganizationId,
    IReadOnlyList<ImportPostAssignmentRowDto> Rows) : IRequest<Result<ImportPostAssignmentsResultDto>>;
