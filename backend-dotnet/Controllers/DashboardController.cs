using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using MongoDB.Driver;
using SaasApi.Infrastructure;
using SaasApi.Models;

namespace SaasApi.Controllers;

[ApiController]
[Route("api/dashboard")]
[Authorize]
public class DashboardController : ControllerBase
{
    private readonly MongoDbContext _db;
    private readonly CurrentUserService _userSvc;

    public DashboardController(MongoDbContext db, CurrentUserService userSvc)
    {
        _db = db;
        _userSvc = userSvc;
    }

    [HttpGet("stats")]
    public async Task<IActionResult> GetDashboardStats()
    {
        var current = await _userSvc.GetCurrentUserAsync();

        var totalProjects = await _db.Projects.CountDocumentsAsync(p => p.CompanyId == current.CompanyId);
        var activeProjects = await _db.Projects.CountDocumentsAsync(p => p.CompanyId == current.CompanyId && p.Status == "active");
        
        // Count active workers
        var filterBuilder = Builders<Worker>.Filter;
        var workerFilter = filterBuilder.Eq(w => w.CompanyId, current.CompanyId) & filterBuilder.Eq(w => w.Status, "active");
        var totalWorkers = await _db.Workers.CountDocumentsAsync(workerFilter);

        var projects = await _db.Projects.Find(p => p.CompanyId == current.CompanyId).ToListAsync();
        var totalBudget = projects.Sum(p => p.Budget);
        var totalSpent = projects.Sum(p => p.Spent);

        // For notifications and messages, assuming they exist. If not, return 0 for now.
        long unreadNotifications = 0;
        long unreadMessages = 0;
        try
        {
            var notifCollection = _db.GetCollection<Dictionary<string, object>>("notifications");
            var msgCollection = _db.GetCollection<Dictionary<string, object>>("messages");
            
            unreadNotifications = await notifCollection.CountDocumentsAsync(
                Builders<Dictionary<string, object>>.Filter.Eq("user_id", current.Id) & 
                Builders<Dictionary<string, object>>.Filter.Eq("company_id", current.CompanyId) & 
                Builders<Dictionary<string, object>>.Filter.Eq("read", false)
            );
            
            unreadMessages = await msgCollection.CountDocumentsAsync(
                Builders<Dictionary<string, object>>.Filter.Eq("receiver_id", current.Id) & 
                Builders<Dictionary<string, object>>.Filter.Eq("company_id", current.CompanyId) & 
                Builders<Dictionary<string, object>>.Filter.Eq("read", false)
            );
        }
        catch (Exception)
        {
            // Ignore if collections don't exist yet
        }

        return Ok(new
        {
            total_projects = totalProjects,
            active_projects = activeProjects,
            total_workers = totalWorkers,
            total_budget = totalBudget,
            total_spent = totalSpent,
            unread_notifications = unreadNotifications,
            unread_messages = unreadMessages
        });
    }
}
