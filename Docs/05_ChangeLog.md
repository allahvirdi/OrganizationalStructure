# 05 — Change Log

> ثبت تمام تغییرات مهم پروژه به ترتیب زمانی معکوس (جدیدترین بالا).

**فرمت هر ورودی:**

```
## [YYYY-MM-DD] - Session-XXXX / Phase XX
### Added
- 

### Changed
- 

### Fixed
- 

### Removed
- 

### Decisions / ADRs
- 
```

---

## [2026-12-26] - v1.2.0 (اصلاح تشخیص معاونت/مدیر حوزه ریاست، پشتیبانی از تصدی چند معاونت و حذف فالبک نام فرد دیگر)
### Added
- افزودن اندپوینت `GET /api/v1/posts/deputies` (`GetDeputiesListQuery`) برای برگرداندن فهرست واقعی معاونت‌ها و واحدهای سطح اول زیرمجموعه مستقیم ریشه (شامل «مدیر حوزه ریاست»، «مسئول حفاظت کارکنان» و معاونت‌ها) جهت مصرف در سامانه برنامه عملیاتی.
- افزودن فیلد اختیاری `ManagedDeputies` به `DeputyInfoByNationalCodeDto` برای پشتیبانی از پرسنلی که هم‌زمان متصدی بیش از یک معاونت/واحد هستند.

### Fixed
- اصلاح الگوریتم پیمایش درخت در `GetDeputyByNationalCodeQuery` تا روی نخستین واحد سطح اول زیرمجموعه ریشه (از جمله «مدیر حوزه ریاست» برای کارشناسان روابط عمومی/حوزه ریاست) متوقف شود و به اشتباه تا «رئیس مرکز حراست» بالا نرود.
- حذف `GetFallbackDeputyAsync` که در نبود انتساب، نام فرد دیگری (مانند معاونت دیگر) را به‌جای متولی کاربر برمی‌گرداند، و مدیریت امن خطای رمزگشایی نام پرسنل.
- افزودن جستجوی فارسی‌محور (نرمال‌سازی `ي/ی`، `ك/ک` و نیم‌فاصله) بر اساس نام و نام خانوادگی و نمایش ستون «پست‌های سازمانی» در صفحه پرسنل (`SearchEmployeesQueryHandler` و `employees/page.tsx`) و مدیریت امن خطای عدم تطابق `PiiEncryption__Key`.
- ارتقای جستجوی آنی و نرمال‌شده فارسی روی نام و کد پست در صفحه پست‌های سازمانی (`SearchPostsQueryHandler` و `posts/page.tsx`) و افزودن بخش «پرسنل منتسب به این پست» در صفحه جزئیات پست (`posts/[id]/page.tsx`).
- جایگزینی `Iam__ClientSecret` و `PiiEncryption__Key` در `docker-compose.yml` با متغیر محیطی (`.env` خارج از گیت) جهت جلوگیری از تداخل بین محیط تست و سرور اصلی.
- افزودن آیکون/فاوآیکون SVG اختصاصی (`app/icon.svg`) منطبق با هویت بصری سامانه ساختار سازمانی.
- ارتقای نسخه `Frontend/package.json` به `1.2.0`.

## [2026-12-21] - v1.1.1 — Enriched User Post/Department Title & Persian-Only Role Standard
### Added
- افزودن فیلدهای اختیاری `UserPostTitle` و `UserDepartmentTitle` به `DeputyInfoByNationalCodeDto` در `GetDeputyByNationalCodeQuery.cs` (کامیت `6f97a8b`) برای تأمین خودکار نام کارشناسی یا اداره کاربر در سامانه برنامه عملیاتی.
- ثبت قانون استفاده پیش‌فرض از داکر لوکال پیش از دیپلوی سرور اصلی در `GEMINI.md`.

### Changed
- هم‌راستاسازی استاندارد نمایش **تمام‌فارسی نقش‌های کاربری** (بدون کلمات انگلیسی) میان سامانه‌های ساختار سازمانی، برنامه عملیاتی و بک‌آفیس دیدبان امین.

## [2026-12-19] - v1.1.0 — SystemAdmin Releases Page & Enhanced Shared Post Deduplication
### Added
- صفحه «نگارش‌ها» (`/releases`) همراه با `Frontend/src/config/releases.ts` و آیتم منوی `systemAdminOnly` مخصوص نقش **`SystemAdmin`**.
- لینک مستقیم از نسخه فوتر سایدبار به `/releases` فقط برای `SystemAdmin`.

### Changed
- `PostsExcelParser.cs`: نرمال‌سازی حروف عربی (`ي`/`ك`)، نیم‌فاصله و فاصله‌های چندگانه هنگام مقایسه ردیف‌های تکراری پست مشترک (مثل `1039`).
- `ImportErrors.DuplicateCodeInFile`: درج عنوان‌های متعارض در پیام خطا برای عیب‌یابی سریع فایل اکسل.
- ارتقای نسخه در `Frontend/package.json` به **`1.1.0`**.
- بروزرسانی قانون سراسری `sidebar-version.md` با الزام افزایش نسخه در هر تغییر.

---

## [2026-12-19] - v1.0.1 — Shared Leaf Post Import & Multi-Employee Assignment
### Changed
- `PostsExcelParser.cs`: نرمال‌سازی ارقام فارسی/عربی کد پست و کد والد و ادغام خودکار ردیف‌های کاملاً یکسان (کد پست، عنوان و کد والد برابر، مانند پست مشترک کارشناسی `1039`) به‌جای رد کل فایل اکسل.
- `ImportErrors.DuplicateCodeInFile`: راهنمای صریح برای حالتی که کد پست با مشخصات متفاوت تکرار شده باشد (ارجاع به تب «انتساب پست و پرسنل» برای انتساب چند نفر به یک پست مشترک).
- نمایش راهنمای انتساب چندنفره به پست مشترک در تب «ساختار پست‌ها» صفحه `/import`.
- ارتقای نسخه فرانت‌اند در `package.json` به `1.0.1`.

### Tests
- افزودن ۲ تست واحد در `ImportPostsTests.cs` برای ادغام ردیف‌های یکسان پست مشترک (`1039`) و انتساب چند پرسنل مختلف به یک پست کارشناسی واحد.

---

## [2026-12-19] - Session-20261219-PostsHierarchy-OptionalEmployee-Token8h-AssignmentImport
### Added
- نمایش نسخه نرم‌افزار (`v1.0.0`) در فوتر سایدبار (`AppShell.tsx`) با خواندن مرکزی از `package.json` از طریق `NEXT_PUBLIC_APP_VERSION` در `next.config.ts`.
- `POST /api/v1/import/post-assignments` و `GET /api/v1/import/post-assignments/template` همراه `PostAssignmentsExcelParser`, `ImportPostAssignmentsCommand/Handler/Validator` و `PostAssignmentsImportPanel.tsx` برای انتساب گروهی پست و پرسنل با ورودی «کد پست» و «کد پرسنلی».
- نمای «نمودار درختی» در صفحه `/posts` با دکمه سوییچ بین جدول سلسله‌مراتبی و درخت سازمانی (`OrgChartTree`).
- دکمه‌های دانلود قالب اکسل/CSV در پنل `جدول واسط` صفحه `/import`.

### Changed
- `SearchPostsQueryHandler` پست‌ها را بر اساس عمق سلسله‌مراتب (از بالاترین مقام به پایین‌ترین مقام) و سپس کد پست مرتب می‌کند.
- فیلدهای «شماره همراه»، «تاریخ تولد (شمسی)»، «سال سابقه»، «ماه سابقه» و «موبایل پژواک» در بک‌اند (`CreateEmployee`, `UpdateEmployee`, `UpdateSupplementary`, `ImportEmployees`) و فرانت‌اند (`schemas.ts`, `/employees/new`, `/employees/[id]`) اختیاری شدند.
- اعتبارسنجی فرم‌های پرسنل در فرانت‌اند به‌صورت کامل به `zod` + `react-hook-form` (`noValidate` بدون `required` HTML5) منتقل شد.
- `IamOptions.SessionMinutes` به `480` دقیقه (۸ ساعت) تغییر یافت و `BffSessionAuthenticationHandler` هنگام انقضای Access Token (۱ ساعت) تمدید خودکار با `RefreshAsync` انجام می‌دهد.

### Validation
- `dotnet test` روی کل راه‌حل: **۲۶۲ تست سبز** (Domain 37 · Application 113 · Infrastructure 27 · Architecture 4 · Integration 81).

---

## [2026-09-20] - Session-20260920-Phase7-EmployeeImport / Phase 7
### Added
- `POST /api/v1/import/employees` — ورود دسته‌جمعی پرسنل یک سازمان از فایل `.xlsx` یا `.csv` (اتمیک، با مجوز `OrganizationStructure.Employee.Import`).
- `GET /api/v1/import/employees/template?format=xlsx|csv` — قالب فارسی با دو ردیف نمونه (CSV با BOM).
- `ImportEmployeesCommand/Handler/Validator` + `ImportEmployeeRowDto` + `ImportEmployeesResultDto` در لایه کاربرد.
- `EmployeesExcelParser` (ClosedXML — تنها پکیج موجود) و `EmployeesCsvParser` (پارسر RFC 4180 بدون وابستگی تازه).
- `EmployeesImportHeaders` — مرجع واحد سرستون‌های مشترک پارسر، قالب و تست‌ها.
- `Application/Common/PersianDigitNormalizer` — نرمال‌سازی ارقام فارسی/عربی و حذف نیم‌فاصله/nbsp/جداکننده هزارگان.
- `Application/Common/JalaliConverter` — تبدیل تاریخ شمسی به `DateOnly` میلادی با `PersianCalendar` استاندارد (بدون پکیج تازه).
- خطاهای جدید `Import.EmployeeRowInvalid`، `Import.DuplicatePersonnelCodeInFile`، `Import.DuplicateNationalCodeInFile`.
- `Frontend/src/features/import/useImportEmployees.ts` + `EmployeesImportPanel.tsx` (انتخاب سازمان با نام، آپلود، دانلود قالب).
- تست‌ها: ۳۵ تست واحد جدید (پارسر اکسل/CSV، قالب‌ها، پردازش‌گر، اعتبارسنجی ردیف، نرمال‌ساز و مبدل جلالی) + ۶ تست یکپارچگی API.

### Changed
- صفحه `/import` از تک‌فرم به **دو تب** «ساختار پست‌ها» / «پرسنل» تبدیل شد؛ هر تب فقط با مجوز خودش فعال است.
- `MenuItem` در `Frontend/src/config/menu.tsx` فیلد `anyOfPermissions` گرفت و آیتم «ورود ساختار» با OR دو مجوز نمایش داده می‌شود.
- `Frontend/src/features/import/api.ts` توابع/آدرس‌های `importEmployees` و قالب‌های پرسنل را افزود.
- `Docs/api-contracts/import.md`: بخش کامل «ورود دسته‌جمعی پرسنل» (قالب، قواعد، Endpointها، جدول خطاها).
- `Docs/Phases/Phase07.md`: Deliverables/DoD به‌روز شد (پیشرفت ۳۰٪ → ۷۰٪؛ Staging همچنان مسدود به Q-003).

### Fixed
- الزام «موبایل» در ورود پرسنل با قاعده موجود `UpdateEmployeeCommandValidator` هم‌راستا شد (ردیف بدون موبایل → خطای ردیف، نه ثبت ناقص).

### Removed
- بدون حذف.

### Validation
- `dotnet test` (Release، `UseSharedCompilation=false`): **سبز** — Domain ۳۷ · Application ۷۱ · Infrastructure ۲۴ · Architecture ۴ · API Integration ۷۶ (مجموع ۲۱۲).
- `npx tsc --noEmit` و `npx eslint . --max-warnings 0`: بدون خطا/هشدار · `npm run build`: موفق (۱۷ روت).
- `git diff --check`: بدون خطای whitespace (فقط هشدار LF→CRLF موجود `menu.tsx`).

### Decisions / ADRs
- بدون ADR جدید؛ اتکا به DEC-025 (نام مجوزها)، ADR-008 (مجوز در IAM)، ADR-006 (PII)، Q-003 (Staging) همچنان **Open**.

---

## [2026-09-20] - Session-20260920-Phase6-PezhvakStatus / Phase 6 (ادامه)
### Added
- فیلد `PezhvakIsActive` (`bool?` — غیر PII) روی Aggregate `Employee` + ستون `bit NULL` در جدول `Employees`؛ `null` = هنوز تعیین نشده.
- `UpdateSupplementaryCommand/Handler/Validator` و `UpdateSupplementaryRequest` و `EmployeeDto` به `PezhvakIsActive` گسترش یافتند (اعتبارسنجی: `NotNull`).
- `Frontend/src/lib/date/jalali.ts` — تبدیل جلالی↔میلادی بدون افزودن کتابخانه تازه به استک منجمد (ADR-001).
- `Frontend/src/components/JalaliDatePicker.tsx` — انتخابگر تاریخ شمسی با مکالمهٔ سال/ماه/روز و خروجی ISO میلادی (حذف ورودی متنی آزاد تاریخ تولد).
- `Frontend/src/features/employees/schemas.ts` — `supplementarySchema`: شماره پژواک و وضعیت فعال بودن آن اجباری + بررسی ISO/جلالی بودن `birthDate`.
- صفحهٔ پرسنل: ردیف «وضعیت شبکه پژواک» و ویرایش اجباری آن با `Select`؛ نمایش تاریخ تولد به قالب جلالی با حفظ ماسک PII.
- تست دامنه: تغییر فقط پرچم پژواک باید رویداد `EmployeeUpdated` دهد؛ پرسنل تازه‌ایجادشده باید `PezhvakIsActive = null` داشته باشد.
- `Docs/adr/ADR-013-pezhvak-network-status.md` (وضعیت: Proposed — Pending Approval).
- Migration: `20260920045347_AddEmployeePezhvakActiveFlag` (افزودن ستون + ایندکس `(TenantId, OrganizationId)` که از Session قبل کامیت‌نشده بود).

### Changed
- `Employee.UpdateSupplementaryInfo` پارامتر `pezhvakIsActive` گرفت و مقایسهٔ «بدون تغییر» را شامل آن کرد؛ `Employee.Create` پارامتر اختیاری پایانی گرفت (سازگاربه‌عقب).
- `PezhvakMobile` در ویرایش تکمیلی اجباری شد (هم در FluentValidation بک‌اند و هم Zod فرانت‌اند)؛ در `POST /api/v1/employees` همچنان اختیاری است.
- `UpdateEmployeeRequest.Mobile` از `string?` به `string` تغییر کرد (هم‌راستا با قاعدهٔ موجود «موبایل اجباری» در `UpdateEmployeeCommandValidator`) + مستند XML اضافه شد.
- فرانت‌اند: اتصال `JalaliDatePicker` و `Select` پژواک به `Controller` (حذف `watch`/`setValue` دستی)؛ پاک‌کردن `InputAdornment` بی‌استفاده و جایگزینی `useEffect` بازنشانی پیش‌نویس با هندلر `openDialog`.
- `Docs/api-contracts/employees.md`: `pezhvakIsActive` در `EmployeeDto` و بدنهٔ `PATCH .../supplementary` + جدول قواعد اعتبارسنجی ویرایش تکمیلی + `organizationId` در نمونهٔ ثبت.
- `Docs/Architecture/erd.md` و `Docs/01_Architecture.md` و `Docs/decision-log.md` به‌روزرسانی شدند.

### Fixed
- `EmployeeCommandTests.Update_MissingEmployee_ShouldReturnNotFound` با ارسال `mobile: null` روی رکوردی ساخته می‌شد که اعتبارسنج آن موبایل را اجباری می‌داند؛ مقدار معتبر جایگزین شد.

### Validation
- `npx tsc --noEmit`: بدون خطا · `npx eslint . --max-warnings 0`: بدون خطا/هشدار · `npm run build`: موفق (۱۶ روت).
- `dotnet build` (Release): ۰ خطا / ۰ هشدار · `dotnet test` (Release): همهٔ مجموعه‌ها سبز (exit 0) — Domain ۳۷، Infrastructure ۲۴، Architecture ۴، API Integration ۷۰ + Application سبز.
- `git diff --check`: تمیز.

### Decisions / ADRs
- ADR-013 تدوین شد با وضعیت **Proposed — Pending Approval**؛ DEC-029 به‌عنوان در انتظار تأیید کارفرما ثبت شد (هیچ تصمیمی بدون تأیید انسانی قطعی نیست).

---

## [2026-09-18] - Session-20260918-Phase6-OrganizationScope
### Added
- `GET /api/v1/organizations` (`OrganizationsController` + `GetOrganizationOptions` Query/Handler/Validator + `OrganizationOptionDto`) — فهرست سازمان‌های قابل انتخاب کاربر با نام/کد/والد/عمق و پرچم `isCurrent`، محدود به Scope کاربر.
- Claim چندمقداری `organization_scope_node` و `OrganizationScopeClaim` (JSON) — حمل نام/کد سازمان‌ها در نشست برای نمایش در UI.
- `OrganizationScopeResolver` — حل مشترک Scope از درخت IAM برای هندلرهای BFF و Bearer.
- `OrganizationReference` + `ICurrentUser.VisibleOrganizations` — مراجع سازمان با نام در لایه Application.
- فرانت: `src/features/organizations/{api,useOrganizations}.ts` — انتخابگر سازمان با نام و جستجو.
- تست‌ها: `OrganizationsApiTests`، `OrganizationOptionsTests`، `SystemAdminPolicyTests` و موارد جدید `OrganizationScopeTests`/`IamClientTests`/`BffHandlerTests`.
- قرارداد API: `Docs/api-contracts/organizations.md`.

### Changed
- `OrganizationScope` علاوه بر مجموعه شناسه‌ها، فهرست مراجع سازمان (نام/کد/والد/عمق) را هم محاسبه می‌کند؛ ترتیب خروجی عمق و سپس نام.
- فرم ایجاد پست به‌جای «شناسه سازمان»، سازمان را با **نام** (Autocomplete جستجوپذیر) نمایش می‌دهد، پیش‌فرض سازمان خود کاربر است و با تغییر سازمان، والد انتخاب‌شده پاک می‌شود.
- `IBffSessionStore`/`BffSession` و `IIamClient` برای نگهداری/واکنش به مراجع سازمان گسترش یافتند؛ `ClaimNames` کد جدید Claims را گرفت.
- `Docs/api-contracts/posts.md` (کد ۴۰۳ و محدوده سازمانی) و `Docs/Architecture/iam-integration.md` (Claim جدید + اجزای Scope) به‌روزرسانی شدند.

### Validation
- `tsc --noEmit`، `npm run lint`، `npm run build` موفق (بدون خطا/هشدار).
- Release: Domain ۳۵، Application ۳۹، Infrastructure ۲۴، Architecture ۴، API Integration ۶۶ — همه سبز (۱۶۸ تست).
- تست تعاملی مرورگر و اتصال به IAM واقعی انجام نشد؛ تغییرات کامیت نشده‌اند.
### Changed
- نمایش شناسه سازمان نشست در فرم ایجاد پست و جلوگیری از ثبت بدون سازمان.
- جستجو و انتخاب والد در سازمان جاری با صفحه‌بندی؛ ارسال parentId هنگام ایجاد، بدون نیاز به جابه‌جایی بعد از ثبت.
- دسترسی ایجاد/مشاهده پست برای OrganizationStructureAdmin در API، guard و منو؛ حفظ SystemAdmin، permissionهای صریح و محدوده سازمان.
- حذف attribute تکراری مجوز ایجاد؛ پشتیبانی fallback خالی در guard برای مخفی‌کردن دکمه غیرمجاز.
### Validation
- TypeScript، lint، production build و diff --check موفق؛ API: ۵۸/۵۸ و Application: ۳۲/۳۲ در Release.
- آزمون HTTP ایجاد والد/فرزند و جستجو با دو نقش بدون permission، رد سازمان خارج از محدوده و نقش غیرمجاز اضافه شد. تست قدیمی جستجو از فرض صفحه اول مستقل شد.
- تست تعاملی فرم انجام نشده؛ نام سازمان در نشست موجود نیست و فعلاً شناسه نمایش داده می‌شود. تغییرات کامیت نشده‌اند.

## [2026-09-17] - Session-20260917-Phase6-ThemeLanding
### Changed
- لندینگ `/` به فرم ورود تبدیل شد؛ مسیر قدیمی `/login` به آن هدایت می‌شود.
- تم MUI با پالت، سایه‌ها، ورودی و منوی SampleAdminPanel همسو شد؛ سازگاری استایل دکمه با MUI 9 اصلاح شد.
- داشبورد شامل اطلاعات نشست واقعی و پیوندهای صفحات است؛ ستون‌های minmax و دسترسی سریع تک‌ستونی در موبایل، سرریز ۳۲۰px را رفع کردند.
- تغییرات مجوز جداگانه در working tree: منو تنها برای نقش SystemAdmin همه صفحات را نمایش می‌دهد؛ نگهبان‌ها و policyهای بک‌اند نیز تغییر کرده‌اند (جزء کامیت محدود داشبورد نیستند).
### Validation
- TypeScript، lint و production build موفق (۱۷ مسیر).
- CDP: ۱۰ مسیر × ۴ عرض بدون سرریز سند؛ منوی موبایل راست با عرض ۲۷۲؛ چهار API خواندن پاسخ ۲۰۰. بررسی clipping جدول/برچسب و تم تیره باقی است.
- مقایسهٔ تصویر ۳۲۰×۱۰۰۰ و ۱۴۴۰×۱۰۰۰: به‌ترتیب ۳۹٫۹٪ و ۲۹٫۸٪ پیکسل‌ها با آستانهٔ ۱۶/۲۵۵ متفاوت‌اند؛ این معیار شامل محتوا است و تطابق چیدمان را تأیید نمی‌کند.
- ساختار داشبورد و ابزارهای هدر هنوز با نمونه متفاوت‌اند؛ هیچ کامیتی در این ادامه انجام نشد. عبارت «کامیت محدود» در بالا صرفاً دامنهٔ پیشنهادی است، نه کامیت انجام‌شده.

## [2026-09-17] - Session-20260917-Phase6-IamFix / Phase 6 (اشکال‌زدایی ورود)
### Added
- `IamConfigurationValidator` — بررسی خالص و قابل‌تست کامل بودن پیکربندی IAM (`BaseAddress`، `ClientId`، `ClientSecret`)
- هشدار صریح در راه‌اندازی `Program.cs` برای هر تنظیم بدون مقدار IAM (جلوگیری از شکست خاموش ورود)
- ۱۵ تست جدید: `IamConfigurationValidatorTests` (۷ تست) + `IamClientTests` (۸ تست) — مجموع ۱۲۰ تست سبز
- بخش ۶ «پیش‌نیازهای عملیاتی اتصال به IAM» در `Docs/Architecture/iam-integration.md`

### Changed
- `Iam:ClientSecret` در `appsettings.Development.json` (skip-worktree — محلی و بدون کامیت) با کلاینت `personnel-bff` سمت IAM هم‌تراز شد
- `IamClient.PostEnvelopeAsync` بدنه پاسخ IAM را در پاسخ‌های غیرموفق نیز می‌خواند تا پیام دقیق IAM حفظ شود
- `IBffSessionStore` از `AddScoped` به `AddSingleton` تغییر کرد — استور درون‌حافظه‌ای نشست BFF باید تک‌نمونه باشد
- Q-009 بسته شد (DEC-028): Master Data سازمان محیط توسعه با تأیید کارفرما از طریق API خود IAM ثبت و به کاربران Seed تخصیص یافت

### Fixed
- شکست ۴۰۱ ورود با اعتبارنامه صحیح در گام `POST /api/token/validate` با خطای `invalid_client` (علت: `ClientSecret` نادرست)
- ۴۰۱ نشست روی `/api/v1/auth/me` («نشست معتبر نیست») — علت: ثبت Scoped استور نشست؛ هر درخواست استور خالی میگرفت
- پیام رمز اشتباه از «خطا در ارتباط با سامانه هویت.» به «نام کاربری یا رمز عبور نامعتبر است.» اصلاح شد
- ۴۰۱ `Auth.NoScope` — با ثبت Organization و تخصیص `OrganizationId` در IAM (DEC-028) برطرف شد
- اعتبارسنجی سرتاسری سبز: login و `/me` روی `:5297` و پروکسی `:6300` هر دو ۲۰۰

### Removed
-

### Decisions / ADRs
- DEC-028 (Q-009: تأمین Master Data سازمان محیط توسعه از طریق API خود IAM) — Accepted؛ Q-009 بسته شد
- بدون ADR جدید؛ اتکا به DEC-018/ADR-002 و DEC-027/ADR-012
- Q-010 (قرارداد خطای Auth) باز ماند — نیازمند تصمیم کارفرما/Tech Lead

## [2026-09-16] - Frontend Shell Remediation / Phase 6
### Added
- `AppShell` همسو با قالب مرجع (سایدبار 272px، هدر، حالت تیره/روشن، دراور موبایل) + سیم‌کشی در `(protected)/layout`
- منوی فیلترشده با Permission + ریدایرکت خانه به داشبورد + `RequirePermission` (اعمال در ۵ صفحه ورودی)
- تم MUI همسو با توکن‌های قالب (ink/brand/secondary)

### Changed
- حذف RequireAuth تکراری صفحات (متمرکز در layout)

## [2026-09-16] - Session-20260916-Phase6 / Phase 6
### Added
- فرانت‌اند Next.js 16 + MUI RTL + Vazirmatn (پورت 6300) + TanStack/RHF/Zod
- API Client (rewrite + کوکی) + Auth (login/logout/me) + RequireAuth
- چارت سازمانی + صفحات Post/Employee/Responsibility/Authority + ماسک PII
- `CurrentUserDto.Permissions` در بک‌اند برای تصمیم ماسک UI

### Decisions / ADRs
- بدون تصمیم جدید؛ اتکا به DEC-003 (Next.js+MUI) و ADR-001

## [2026-09-15] - Session-20260915-Phase5 / Phase 5
### Added
- احراز Bearer مصرف‌کننده‌ها + PolicyScheme هوشمند + Resolver مشترک Scope
- سند راهنمای Integration + ۴ تست جدید (۱۰۵ سبز)

### Decisions / ADRs
- بدون تصمیم جدید؛ اتکا به DEC-027 و ADR-012

## [2026-09-15] - Session-20260915-Phase4 / Phase 4
### Added
- BFF کامل: IIamClient/IamClient، نشست سمت‌سرور، هندلر کوکی، AuthController (login/MFA/logout/me)
- OrganizationScope (خالص + Claim) با حل در ورود و تازه‌سازی دوره‌ای
- ۲۷ Policy + Fallback Deny + `[Authorize]` روی ۳۴ Endpoint
- Scope در ۱۶ هندلر + قانون مشاهده پرسنل + تست‌های 403/BFF (۱۰۱ تست سبز)

### Changed
-

### Decisions / ADRs
- بدون تصمیم جدید؛ اتکا به DEC-001..025 و ADR-001..011

## [2026-09-15] - Q-006 Approval / Permission Catalog
### Added
-

### Changed
- وضعیت Permission Catalog: `Proposed` به `Approved` (۲۷ Permission، قالب سه‌بخشی)

### Decisions / ADRs
- DEC-025 (Q-006: نام نهایی ۲۷ Permission مصوب کارفرما)؛ Q-006 بسته شد؛ ثبت در IAM اقدام مالک IAM

## [2026-09-15] - Session-20260915-Phase3-Close / Phase 3 (بستن فاز)
### Added
- بستن Phase 3: همه Sliceها کامل (پست/پرسنل/مسئولیت/اختیار) + ۸۹ تست سبز + قراردادهای API
- `Docs/SessionReports/Session-20260915-Phase3.md`

### Changed
-

### Decisions / ADRs
- بدون تصمیم جدید؛ اتکا به DEC-001..024 و ADR-001..011

## [2026-09-15] - Responsibility/Authority Separation / Phase 3 (توسعه مدل)
### Added
- Aggregateهای `Responsibility` و `Authority` + Assignmentهای تاریخ‌دار (`PostResponsibilityAssignment`/`PostAuthorityAssignment`)
- ۱۰ رویداد دامنه جدید + `AuthorityCodes.SigningAuthority` (Proposed)
- Controllers جدید `Responsibilities`/`Authorities` (CRUD + Assign/End + Queries)
- قراردادهای `responsibilities.md` و `authorities.md`
- سند `Docs/domain/responsibility-routing.md` + بخش ۱۹ Big Picture
- ۱۲ Permission پیشنهادی جدید در Permission Catalog

### Changed
- حذف `Post.HasSigningAuthority`، `Post.Responsibilities`، Responsibility VO و Endpointهای title-based قبلی
- بازنویسی `PostDto` (تفصیلی با انتساب‌ها) + `PostSummaryDto` (فهرست) + محاسبه نشان امضا از Assignment
- اسناد دامنه (BC، Aggregates، UL، Events، ERD) همگام‌سازی شد

### Decisions / ADRs
- DEC-024 + ADR-011 (تفکیک ۴ مفهوم)؛ Breaking داخلی API ثبت شد (بدون Consumer خارجی)

## [2026-09-14] - Session-20260914-Phase2-Extension / Phase 2 (توسعه مدل)
### Added
- فیلدهای تکمیلی Employee: `BirthDate` (PII Randomized)، `PezhvakMobile` (PII Deterministic)، `HerasatServiceRecord` (VO: سال+ماه، غیر PII) + متد `UpdateSupplementaryInfo`
- `Domain/ValueObjects/HerasatServiceRecord.cs` + ۳ تست جدید (۲۲→۲۵ تست سبز: ۲۱ دامنه + ۴ معماری)
- `Docs/domain/permission-catalog.md` — کاتالوگ پیشنهادی ۲۰ Permission (وضعیت Proposed/Pending Approval)
- `Docs/adr/ADR-010-employee-supplementary-fields.md`

### Changed
- `Docs/Architecture/erd.md` — ستون‌های جدید Employees

### Decisions / ADRs
- DEC-022 (Q-005: عدم حذف فیزیکی پرسنل) — Closed
- DEC-023 (Q-006: کاتالوگ پیشنهادی Permission) — Proposed / Pending Approval
- ADR-010 (Accepted)

## [2026-09-14] - Session-20260914-Phase2 / Phase 2
### Added
- Aggregate `Post` (Factory، تغییر والد، صاحب‌امضا، مسئولیت‌ها، فعال/غیرفعال) + ۷ رویداد دامنه + Value Object `Responsibility`
- Aggregate `Employee` (ثبت، ویرایش، اتصال/قطع کاربر، اصلاح کد پرسنلی، فعال/غیرفعال) + `EmployeePostAssignment` (چندپستی + اصلی/تاریخی) + ۶ رویداد دامنه
- `PiiEncryptedAttribute`/`EncryptionType` برای اعلام سیاست رمزنگاری در دامنه
- `OrganizationalStructure.Domain.UnitTests` — ۱۸ تست واحد سبز
- `Docs/Architecture/erd.md` — ERD مفهومی + منطقی

### Changed
-

### Fixed
-

### Removed
-

### Decisions / ADRs
- بدون تصمیم جدید در فاز ۲؛ اتکا به DEC-001..021 و ADR-001..009

## [2026-09-14] - Session-20260914-Phase1 / Phase 1
### Added
- اسکلت Solution با ۴ پروژه لایهای (net10.0) + وابستگیهای Clean Architecture
- Domain Common: BaseEntity/AuditableEntity/TenantEntity/FullAuditableEntity + IAuditable/ITenantScoped/IDomainEvent + EntityStatus
- Domain Abstractions: IClock/ICurrentUser/ITenantContext
- Application Common: Error/ErrorType + Result/Result{T}
- Infrastructure: DbContext با Global Filters (TenantId/IsDeleted)، AuditSaveChangesInterceptor، DbContextFactory، SystemClock، CurrentUserTenantContext، DI
- API: Program.cs (Serilog/DI/Swagger/Health)، ClaimNames، HttpContextCurrentUser (BFF)، ExceptionHandlingMiddleware (RFC 7807)، appsettings
- `Backend/tests/OrganizationalStructure.ArchitectureTests` — ۴ Fitness Function (همه سبز)

### Changed
- بهبود Global Filter مستأجر در DbContext: ارزیابی داینامیک `CurrentTenantId` در هر کوئری (بهجای قفل در ساخت مدل)

### Fixed
- خطای Build ناشی از `Microsoft.Extensions.DependencyInjection.Abstractions` ناقص در Application (با افزودن پکیج)
- خطای HealthChecks در Infrastructure (با افزودن `Microsoft.Extensions.Diagnostics.HealthChecks.EntityFrameworkCore`)

### Removed
- فایلهای نمونه `Class1.cs` از سه پروژه لایهای

### Decisions / ADRs
- Q-002 (پروتکل IAM) با الگوی BFF قطعی شد
- ⚠️ آسیب‌پذیری شناختهشده `Microsoft.OpenApi 2.3.0` (NU1903) ثبت شد — حل در Phase 8

## [2026-09-14] - Session-20260914-1040 / Phase 0
### Added
- ایجاد ساختار ریشه پروژه: `Backend/`, `Frontend/`, `.gitignore`, `.editorconfig`, `README.md`
- ایجاد پوشه‌های اسناد: `Docs/adr/`, `Docs/domain/`, `Docs/Architecture/`, `Docs/Phases/`, `Docs/SessionReports/`, `Docs/api-contracts/`
- اسناد عملیاتی `00_ProjectContext.md`, `01_Architecture.md`, `02_CodingStandards.md`, `03_Roadmap.md`, `04_Progress.md`, `05_ChangeLog.md`, `06_DevelopmentRules.md`
- `Docs/PROJECT-BASELINE-v0.1.md` (شارتر، مخصوص، Gap Analysis، Decision Log، Risk Register)
- `Docs/decision-log.md` (DEC-001..DEC-017) و `Docs/open-questions.md` (Q-001..Q-008)
- `Docs/adr/` — ADR-001 تا ADR-009
- `Docs/domain/` — vision-and-problem, bounded-contexts, ubiquitous-language, aggregates-and-entities, domain-events
- `Docs/Phases/Phase00.md` + اسکلت `Phase01..08.md`
- `Docs/Architecture/` — context-map, container-diagram, iam-integration (پیش‌نویس)
- `Docs/api-contracts/README.md`
- `Docs/SessionReports/Session-20260914-1040.md`

### Changed
- (اسناد پایه موجود از نظر سازگاری با تصمیمات بررسی شدند)

### Fixed
- 

### Removed
- 

### Decisions / ADRs
- DEC-001 تا DEC-017 — مرز IAM، Frontend/Backend، Multi-tenancy، Region، Post Tree، Employee، PII، REST-only، Import
- ADR-001 تا ADR-009 (معماری/دامنه)