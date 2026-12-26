using MediatR;
using Microsoft.EntityFrameworkCore;
using OrganizationalStructure.Application.Authorization;
using OrganizationalStructure.Application.Common;
using OrganizationalStructure.Application.Common.Interfaces;
using OrganizationalStructure.Application.Posts.DTOs;
using OrganizationalStructure.Domain.Abstractions;

namespace OrganizationalStructure.Application.Posts.SearchPosts;

/// <summary>
/// پردازش‌گر پرس‌وجوی جستجوی صفحه‌بندی‌شده پست‌ها.
/// </summary>
public sealed class SearchPostsQueryHandler : IRequestHandler<SearchPostsQuery, Result<PagedResult<PostSummaryDto>>>
{
    private readonly IAppDbContext _db;
    private readonly ICurrentUser _currentUser;

    /// <summary>
    /// مقداردهی اولیه.
    /// </summary>
    public SearchPostsQueryHandler(IAppDbContext db, ICurrentUser currentUser)
    {
        _db = db;
        _currentUser = currentUser;
    }

    /// <inheritdoc />
    public async Task<Result<PagedResult<PostSummaryDto>>> Handle(
        SearchPostsQuery request,
        CancellationToken cancellationToken)
    {
        var scope = _currentUser.VisibleOrganizationIds.ToHashSet();

        if (request.OrganizationId.HasValue)
        {
            if (!scope.Contains(request.OrganizationId.Value))
            {
                return Result<PagedResult<PostSummaryDto>>.Failure(AccessErrors.Forbidden());
            }

            scope = new HashSet<Guid> { request.OrganizationId.Value };
        }

        var query = _db.Posts
            .AsNoTracking()
            .Where(p => scope.Contains(p.OrganizationId));

        if (request.IsActive.HasValue)
        {
            query = query.Where(p => p.IsActive == request.IsActive.Value);
        }

        var allScopeNodes = await _db.Posts
            .AsNoTracking()
            .Where(p => scope.Contains(p.OrganizationId))
            .Select(p => new { p.Id, p.ParentId, p.Code })
            .ToListAsync(cancellationToken);

        var depthMap = ComputeHierarchyDepths(allScopeNodes.Select(n => (n.Id, n.ParentId)));

        var filteredPosts = await query.ToListAsync(cancellationToken);

        // جستجوی نرمال‌شده فارسی روی کد و عنوان پست (پوشش ي/ی، ك/ک و نیم‌فاصله)
        if (!string.IsNullOrWhiteSpace(request.SearchTerm))
        {
            static string Norm(string? s) => string.IsNullOrWhiteSpace(s)
                ? string.Empty
                : s.Trim().Replace('ي', 'ی').Replace('ك', 'ک').Replace('\u200c', ' ').ToLowerInvariant();
            var term = Norm(request.SearchTerm);
            filteredPosts = filteredPosts
                .Where(p => Norm(p.Code).Contains(term) || Norm(p.Title).Contains(term))
                .ToList();
        }

        var totalCount = filteredPosts.Count;

        var items = filteredPosts
            .OrderBy(p => depthMap.GetValueOrDefault(p.Id, int.MaxValue))
            .ThenBy(p => p.Code, StringComparer.Ordinal)
            .Skip((request.Page - 1) * request.PageSize)
            .Take(request.PageSize)
            .ToList();

        var organizationNames = _currentUser.VisibleOrganizations
            .ToDictionary(organization => organization.Id, organization => organization.Name);

        var postIds = items.Select(p => p.Id).ToList();

        var responsibilityTitles = await (
            from assignment in _db.ResponsibilityAssignments.AsNoTracking()
            join responsibility in _db.Responsibilities.AsNoTracking()
                on assignment.ResponsibilityId equals responsibility.Id
            where postIds.Contains(assignment.PostId) && assignment.IsActive && assignment.EndDate == null
            orderby responsibility.Code
            select new { assignment.PostId, Title = responsibility.Title })
            .GroupBy(x => x.PostId)
            .ToDictionaryAsync(group => group.Key, group => group.Select(x => x.Title).ToList(), cancellationToken);

        var authorityAssignments = await (
            from assignment in _db.AuthorityAssignments.AsNoTracking()
            join authority in _db.Authorities.AsNoTracking()
                on assignment.AuthorityId equals authority.Id
            where postIds.Contains(assignment.PostId) && assignment.IsActive && assignment.EndDate == null
            orderby authority.Code
            select new { assignment.PostId, authority.Code, authority.Title })
            .ToListAsync(cancellationToken);

        var authorityTitles = authorityAssignments
            .GroupBy(x => x.PostId)
            .ToDictionary(group => group.Key, group => group.Select(x => x.Title).ToList());

        // نشان «صاحب امضا»: پست‌هایی که حداقل یک انتساب جاری حق امضا دارند (DEC-035).
        var hasSigningAuthority = authorityAssignments
            .Select(x => x.PostId)
            .ToHashSet();

        var summaries = items.Select(post => new PostSummaryDto
        {
            Id = post.Id,
            OrganizationId = post.OrganizationId,
            OrganizationName = organizationNames.GetValueOrDefault(post.OrganizationId),
            Code = post.Code,
            Title = post.Title,
            ParentId = post.ParentId,
            IsActive = post.IsActive,
            HasSigningAuthority = hasSigningAuthority.Contains(post.Id),
            ResponsibilityTitles = responsibilityTitles.GetValueOrDefault(post.Id) ?? new List<string>(),
            AuthorityTitles = authorityTitles.GetValueOrDefault(post.Id) ?? new List<string>()
        }).ToList();

        var result = new PagedResult<PostSummaryDto>(
            summaries,
            totalCount,
            request.Page,
            request.PageSize);

        return Result<PagedResult<PostSummaryDto>>.Success(result);
    }

    private static Dictionary<Guid, int> ComputeHierarchyDepths(IEnumerable<(Guid Id, Guid? ParentId)> nodes)
    {
        var parentById = nodes.ToDictionary(n => n.Id, n => n.ParentId);
        var depths = new Dictionary<Guid, int>(parentById.Count);

        int ResolveDepth(Guid id, HashSet<Guid> visiting)
        {
            if (depths.TryGetValue(id, out var cached))
            {
                return cached;
            }

            if (!parentById.TryGetValue(id, out var parentId) || !parentId.HasValue)
            {
                depths[id] = 0;
                return 0;
            }

            if (!parentById.ContainsKey(parentId.Value) || !visiting.Add(id))
            {
                depths[id] = 0;
                return 0;
            }

            var depth = ResolveDepth(parentId.Value, visiting) + 1;
            visiting.Remove(id);
            depths[id] = depth;
            return depth;
        }

        foreach (var id in parentById.Keys)
        {
            ResolveDepth(id, new HashSet<Guid>());
        }

        return depths;
    }
}