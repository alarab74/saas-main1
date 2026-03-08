using MongoDB.Driver;
using SaasApi.Models;

namespace SaasApi.Infrastructure;

public class ActivityService
{
    private readonly MongoDbContext _db;

    public ActivityService(MongoDbContext db)
    {
        _db = db;
    }

    public async Task LogActivityAsync(string? projectId, string userId, string companyId, string action, string description)
    {
        var log = new ActivityLog
        {
            ProjectId = projectId,
            UserId = userId,
            CompanyId = companyId,
            Action = action,
            Description = description
        };
        await _db.ActivityLogs.InsertOneAsync(log);
    }

    public async Task LogEmployeeActivityAsync(
        string companyId,
        User user,
        string action,
        string targetType,
        string targetId,
        string targetName,
        Dictionary<string, object?>? details = null)
    {
        var log = new EmployeeActivityLog
        {
            CompanyId = companyId,
            UserId = user.Id,
            UserName = user.FullName,
            UserRole = user.Role,
            Action = action,
            TargetType = targetType,
            TargetId = targetId,
            TargetName = targetName,
            Details = details
        };
        await _db.EmployeeActivityLogs.InsertOneAsync(log);
    }

    public async Task CreateNotificationAsync(string userId, string companyId, string title, string message)
    {
        var notification = new Notification
        {
            UserId = userId,
            CompanyId = companyId,
            Title = title,
            MessageText = message,
            Type = "info"
        };
        await _db.Notifications.InsertOneAsync(notification);
    }
}
