using ClosedXML.Excel;
using OrganizationalStructure.Application.Common;
using OrganizationalStructure.Application.Import.DTOs;

namespace OrganizationalStructure.Application.Import;

/// <summary>
/// پارسر فایل اکسل انتساب پرسنل به پست (جدول واسط با کد پست و کد پرسنلی).
/// </summary>
/// <remarks>
/// ستون‌ها: کد پست | کد پرسنلی | نوع انتساب (اصلی/فرعی) | تاریخ شروع (شمسی).
/// دو ستون آخر اختیاری هستند (پیش‌فرض: اصلی و بدون تاریخ شروع).
/// </remarks>
public sealed class PostAssignmentsExcelParser
{
    /// <summary>حداکثر تعداد ردیف داده مجاز در هر بارگذاری.</summary>
    public const int MaxRows = 1000;

    /// <summary>حداکثر حجم فایل مجاز (بایت) — ۵ مگابایت.</summary>
    public const long MaxFileSizeBytes = 5 * 1024 * 1024;

    private static readonly string[] ColumnHeaders =
    {
        "کد پست",
        "کد پرسنلی",
        "نوع انتساب (اصلی/فرعی)",
        "تاریخ شروع (شمسی)"
    };

    /// <summary>
    /// ساخت فایل قالب نمونه با هدر فارسی و دو ردیف نمونه.
    /// </summary>
    public static byte[] BuildTemplate()
    {
        using var workbook = new XLWorkbook();
        var worksheet = workbook.Worksheets.Add("انتساب پست و پرسنل");

        for (var i = 0; i < ColumnHeaders.Length; i++)
        {
            worksheet.Cell(1, i + 1).Value = ColumnHeaders[i];
        }

        worksheet.Cell(2, 1).Value = "1001";
        worksheet.Cell(2, 2).Value = "00000001";
        worksheet.Cell(2, 3).Value = "اصلی";
        worksheet.Cell(2, 4).Value = "1404/01/01";

        worksheet.Cell(3, 1).Value = "1002";
        worksheet.Cell(3, 2).Value = "00000002";
        worksheet.Cell(3, 3).Value = "فرعی";
        worksheet.Cell(3, 4).Value = "";

        var widths = new[] { 16, 16, 24, 20 };
        for (var i = 0; i < widths.Length; i++)
        {
            worksheet.Column(i + 1).Width = widths[i];
        }

        using var stream = new MemoryStream();
        workbook.SaveAs(stream);
        return stream.ToArray();
    }

    /// <summary>
    /// خواندن ردیف‌های انتساب از جریان فایل اکسل.
    /// </summary>
    public Result<IReadOnlyList<ImportPostAssignmentRowDto>> Parse(Stream stream)
    {
        if (stream is null || stream.Length == 0)
        {
            return FileFailure("فایل خالی است.");
        }

        if (stream.Length > MaxFileSizeBytes)
        {
            return FileFailure("حجم فایل از ۵ مگابایت بیشتر است.");
        }

        XLWorkbook workbook;
        try
        {
            workbook = new XLWorkbook(stream);
        }
        catch
        {
            return FileFailure("فایل اکسل معتبر نیست یا آسیب دیده است.");
        }

        using (workbook)
        {
            var worksheet = workbook.Worksheets.FirstOrDefault();
            if (worksheet is null)
            {
                return FileFailure("فایل حاوی شیت نیست.");
            }

            var lastRow = worksheet.LastRowUsed();
            if (lastRow is null || lastRow.RowNumber() < 2)
            {
                return FileFailure("فایل حاوی ردیف داده نیست (فقط هدر).");
            }

            if (lastRow.RowNumber() - 1 > MaxRows)
            {
                return Result<IReadOnlyList<ImportPostAssignmentRowDto>>.Failure(
                    ImportErrors.RowLimitExceeded(MaxRows));
            }

            var rows = new List<ImportPostAssignmentRowDto>();
            var pairs = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
            var dataRow = 0;

            for (var excelRow = 2; excelRow <= lastRow.RowNumber(); excelRow++)
            {
                dataRow++;
                var row = worksheet.Row(excelRow);

                var postCode = PersianDigitNormalizer.NormalizeAndTrim(row.Cell(1).GetString());
                var personnelCode = PersianDigitNormalizer.NormalizeAndTrim(row.Cell(2).GetString());
                var typeText = row.Cell(3).GetString().Trim();
                var startDate = PersianDigitNormalizer.NormalizeAndTrim(row.Cell(4).GetString());

                if (string.IsNullOrEmpty(postCode) && string.IsNullOrEmpty(personnelCode))
                {
                    continue;
                }

                if (string.IsNullOrEmpty(postCode))
                {
                    return RowFailure(dataRow, "کد پست خالی است.");
                }

                if (string.IsNullOrEmpty(personnelCode))
                {
                    return RowFailure(dataRow, "کد پرسنلی خالی است.");
                }

                var isPrimary = ParseIsPrimary(typeText);
                if (isPrimary is null)
                {
                    return RowFailure(dataRow, "نوع انتساب باید «اصلی» یا «فرعی» (یا خالی) باشد.");
                }

                var pairKey = $"{postCode}::{personnelCode}";
                if (!pairs.Add(pairKey))
                {
                    return RowFailure(dataRow, $"انتساب کد پست {postCode} و کد پرسنلی {personnelCode} در فایل تکراری است.");
                }

                rows.Add(new ImportPostAssignmentRowDto(
                    dataRow,
                    postCode,
                    personnelCode,
                    isPrimary.Value,
                    string.IsNullOrEmpty(startDate) ? null : startDate));
            }

            if (rows.Count == 0)
            {
                return FileFailure("هیچ ردیف داده معتبری در فایل یافت نشد.");
            }

            return Result<IReadOnlyList<ImportPostAssignmentRowDto>>.Success(rows);
        }
    }

    private static bool? ParseIsPrimary(string? value)
    {
        if (string.IsNullOrWhiteSpace(value))
        {
            return true;
        }

        return value.Trim().ToLowerInvariant() switch
        {
            "اصلی" or "primary" or "true" or "1" or "بله" => true,
            "فرعی" or "secondary" or "false" or "0" or "خیر" => false,
            _ => null
        };
    }

    private static Result<IReadOnlyList<ImportPostAssignmentRowDto>> FileFailure(string detail) =>
        Result<IReadOnlyList<ImportPostAssignmentRowDto>>.Failure(ImportErrors.InvalidFile(detail));

    private static Result<IReadOnlyList<ImportPostAssignmentRowDto>> RowFailure(int row, string detail) =>
        Result<IReadOnlyList<ImportPostAssignmentRowDto>>.Failure(ImportErrors.EmployeeRowError(row, detail));
}
