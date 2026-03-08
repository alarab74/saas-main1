using System.Security.Claims;
using MongoDB.Driver;
using SaasApi.Models;

namespace SaasApi.Infrastructure;

public class CurrentUserService
{
    private readonly MongoDbContext _db;
    private readonly IHttpContextAccessor _httpContextAccessor;

    public CurrentUserService(MongoDbContext db, IHttpContextAccessor httpContextAccessor)
    {
        _db = db;
        _httpContextAccessor = httpContextAccessor;
    }

    public async Task<User> GetCurrentUserAsync()
    {
        var httpContext = _httpContextAccessor.HttpContext
            ?? throw new UnauthorizedAccessException("No HTTP context");

        var principal = httpContext.User;
        var userId = principal.FindFirst("sub")?.Value
                  ?? principal.FindFirst(ClaimTypes.NameIdentifier)?.Value;

        if (string.IsNullOrEmpty(userId))
            throw new UnauthorizedAccessException("Invalid token: no user id");

        // Check support token
        var isSupport = principal.FindFirst("is_support")?.Value == "true";
        if (isSupport)
        {
            var companyId = principal.FindFirst("company_id")?.Value ?? "";
            return new User
            {
                Id = userId,
                Email = "support@system.admin",
                FullName = "دعم النظام",
                Role = UserRole.GeneralManager,
                CompanyId = companyId
            };
        }

        // Get user from DB
        var user = await _db.Users
            .Find(u => u.Id == userId)
            .FirstOrDefaultAsync()
            ?? throw new UnauthorizedAccessException("المستخدم غير موجود");

        if (user.Status == "suspended")
            throw new UnauthorizedAccessException("تم تعليق حسابك. يرجى التواصل مع المدير");

        // Check subscription
        var company = await _db.Companies
            .Find(c => c.Id == user.CompanyId)
            .FirstOrDefaultAsync();

        if (company != null)
        {
            if (company.SubscriptionEnd < DateTime.UtcNow)
            {
                await _db.Companies.UpdateOneAsync(
                    c => c.Id == company.Id,
                    Builders<Company>.Update.Set(c => c.SubscriptionStatus, "expired")
                );
                throw new UnauthorizedAccessException("انتهى اشتراكك. يرجى تجديد الاشتراك");
            }

            if (company.SubscriptionStatus == "suspended")
                throw new ForbiddenException("حسابك معلق. يرجى التواصل مع الدعم");
        }

        return user;
    }
}

public class ForbiddenException : Exception
{
    public ForbiddenException(string message) : base(message) { }
}
