using FluentValidation;

namespace OrganizationalStructure.Application.Import;

/// <summary>
/// اعتبارسنج دستور بارگذاری دسته‌جمعی انتساب پست و پرسنل.
/// </summary>
public sealed class ImportPostAssignmentsCommandValidator : AbstractValidator<ImportPostAssignmentsCommand>
{
    /// <summary>
    /// تعریف قواعد اعتبارسنجی.
    /// </summary>
    public ImportPostAssignmentsCommandValidator()
    {
        RuleFor(x => x.OrganizationId)
            .NotEmpty()
            .WithMessage("شناسه سازمان الزامی است.");

        RuleFor(x => x.Rows)
            .NotEmpty()
            .WithMessage("حداقل یک ردیف برای بارگذاری لازم است.");
    }
}
