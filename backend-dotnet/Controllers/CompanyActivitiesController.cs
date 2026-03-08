using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using MongoDB.Driver;
using SaasApi.DTOs;
using SaasApi.Infrastructure;
using SaasApi.Models;

namespace SaasApi.Controllers;

[ApiController]
[Route("api/company")]
[Authorize]
public class CompanyController : ControllerBase
{
    private readonly MongoDbContext _db;
    private readonly CurrentUserService _userSvc;

    public CompanyController(MongoDbContext db, CurrentUserService userSvc)
    {
        _db = db; _userSvc = userSvc;
    }

    [HttpGet("info")]
    [HttpGet("settings")]
    [HttpGet("/api/settings/company")] // Match frontend explicitly
    public async Task<IActionResult> GetSettings()
    {
        var current = await _userSvc.GetCurrentUserAsync();
        var settings = await _db.CompanySettingsCollection.Find(s => s.CompanyId == current.CompanyId).FirstOrDefaultAsync();
        if (settings == null)
        {
            var company = await _db.Companies.Find(c => c.Id == current.CompanyId).FirstOrDefaultAsync();
            settings = new CompanySettings { CompanyId = current.CompanyId, CompanyName = company?.CompanyName ?? "شركتي" };
        }
        return Ok(settings);
    }

    [HttpPut("settings")]
    [HttpPut("/api/settings/company")] // Match frontend explicitly
    public async Task<IActionResult> UpdateSettings([FromBody] CompanySettingsUpdateDto dto)
    {
        var current = await _userSvc.GetCurrentUserAsync();
        if (current.Role != UserRole.GeneralManager) return Forbid();

        var existing = await _db.CompanySettingsCollection.Find(s => s.CompanyId == current.CompanyId).FirstOrDefaultAsync();
        if (existing == null)
        {
            var newSettings = new CompanySettings { CompanyId = current.CompanyId, CompanyName = dto.CompanyName ?? "شركتي", CompanyLogo = dto.CompanyLogo, CompanySlogan = dto.CompanySlogan };
            await _db.CompanySettingsCollection.InsertOneAsync(newSettings);
            return Ok(newSettings);
        }

        var updates = new List<UpdateDefinition<CompanySettings>>();
        if (dto.CompanyName != null) updates.Add(Builders<CompanySettings>.Update.Set(s => s.CompanyName, dto.CompanyName));
        if (dto.CompanyLogo != null) updates.Add(Builders<CompanySettings>.Update.Set(s => s.CompanyLogo, dto.CompanyLogo));
        if (dto.CompanySlogan != null) updates.Add(Builders<CompanySettings>.Update.Set(s => s.CompanySlogan, dto.CompanySlogan));
        updates.Add(Builders<CompanySettings>.Update.Set(s => s.UpdatedAt, DateTime.UtcNow));

        await _db.CompanySettingsCollection.UpdateOneAsync(s => s.CompanyId == current.CompanyId, Builders<CompanySettings>.Update.Combine(updates));
        return Ok(new { message = "تم تحديث الإعدادات بنجاح" });
    }

    [HttpPost("/api/settings/company/logo")]
    public async Task<IActionResult> UploadLogo([FromForm] IFormFile file)
    {
        var current = await _userSvc.GetCurrentUserAsync();
        if (current.Role != UserRole.GeneralManager) return Forbid();
        
        if (file == null || file.Length == 0) return BadRequest(new { detail = "ملف غير صالح" });

        using var ms = new MemoryStream();
        await file.CopyToAsync(ms);
        var bytes = ms.ToArray();
        var base64Data = $"data:{file.ContentType};base64,{Convert.ToBase64String(bytes)}";

        var settingsCol = _db.CompanySettingsCollection;
        var existing = await settingsCol.Find(s => s.CompanyId == current.CompanyId).FirstOrDefaultAsync();

        if (existing == null)
        {
            var company = await _db.Companies.Find(c => c.Id == current.CompanyId).FirstOrDefaultAsync();
            var newSettings = new CompanySettings 
            { 
                CompanyId = current.CompanyId, 
                CompanyName = company?.CompanyName ?? "شركتي", 
                CompanyLogo = base64Data 
            };
            await settingsCol.InsertOneAsync(newSettings);
        }
        else
        {
            var update = Builders<CompanySettings>.Update
                .Set(s => s.CompanyLogo, base64Data)
                .Set(s => s.UpdatedAt, DateTime.UtcNow);
            await settingsCol.UpdateOneAsync(s => s.CompanyId == current.CompanyId, update);
        }

        return Ok(new { message = "تم رفع الشعار بنجاح", logo_url = base64Data });
    }

    [HttpGet("stats")]
    public async Task<IActionResult> GetStats()
    {
        var current = await _userSvc.GetCurrentUserAsync();
        var totalProjects = await _db.Projects.CountDocumentsAsync(p => p.CompanyId == current.CompanyId);
        var totalWorkers = await _db.Workers.CountDocumentsAsync(w => w.CompanyId == current.CompanyId);
        var totalUsers = await _db.Users.CountDocumentsAsync(u => u.CompanyId == current.CompanyId);
        var activeProjects = await _db.Projects.CountDocumentsAsync(p => p.CompanyId == current.CompanyId && p.Status == "active");
        return Ok(new { total_projects = totalProjects, total_workers = totalWorkers, total_users = totalUsers, active_projects = activeProjects });
    }
}

[ApiController]
[Route("api/activities")]
[Authorize]
public class ActivitiesController : ControllerBase
{
    private readonly MongoDbContext _db;
    private readonly CurrentUserService _userSvc;

    public ActivitiesController(MongoDbContext db, CurrentUserService userSvc)
    {
        _db = db; _userSvc = userSvc;
    }

    [HttpGet("")]
    [HttpGet("project/{projectId}")]
    public async Task<IActionResult> GetProjectActivities([FromQuery] string? project_id = null, string? projectId = null)
    {
        var current = await _userSvc.GetCurrentUserAsync();
        var pId = project_id ?? projectId;
        var filter = Builders<ActivityLog>.Filter.Eq(l => l.CompanyId, current.CompanyId);
        if (!string.IsNullOrEmpty(pId)) filter &= Builders<ActivityLog>.Filter.Eq(l => l.ProjectId, pId);

        var logs = await _db.ActivityLogs.Find(filter)
            .SortByDescending(l => l.CreatedAt).Limit(100).ToListAsync();
        return Ok(logs);
    }

    [HttpGet("/api/employee-activities")]
    [HttpGet("employee")]
    public async Task<IActionResult> GetEmployeeActivities(
        [FromQuery] string? target_type = null, 
        [FromQuery] string? action = null, 
        [FromQuery] string? user_id = null, 
        [FromQuery] int limit = 100)
    {
        var current = await _userSvc.GetCurrentUserAsync();
        if (current.Role != UserRole.GeneralManager && current.Role != UserRole.ProjectSupervisor) return Forbid();

        var filter = Builders<EmployeeActivityLog>.Filter.Eq(l => l.CompanyId, current.CompanyId);
        if (!string.IsNullOrEmpty(user_id)) filter &= Builders<EmployeeActivityLog>.Filter.Eq(l => l.UserId, user_id);
        if (!string.IsNullOrEmpty(target_type)) filter &= Builders<EmployeeActivityLog>.Filter.Eq(l => l.TargetType, target_type);
        if (!string.IsNullOrEmpty(action)) filter &= Builders<EmployeeActivityLog>.Filter.Eq(l => l.Action, action);

        var logs = await _db.EmployeeActivityLogs.Find(filter)
            .SortByDescending(l => l.CreatedAt)
            .Limit(limit).ToListAsync();
        return Ok(logs);
    }

    [HttpGet("/api/employee-activities/stats")]
    public async Task<IActionResult> GetEmployeeActivitiesStats()
    {
        var current = await _userSvc.GetCurrentUserAsync();
        if (current.Role != UserRole.GeneralManager && current.Role != UserRole.ProjectSupervisor) return Forbid();

        var logs = await _db.EmployeeActivityLogs.Find(l => l.CompanyId == current.CompanyId).ToListAsync();
        
        var stats = logs.GroupBy(l => new { l.UserId, l.UserName })
            .Select(g => new
            {
                user_id = g.Key.UserId,
                user_name = g.Key.UserName,
                total_actions = g.Count(),
                adds = g.Count(x => x.Action == "add"),
                updates = g.Count(x => x.Action == "update"),
                deletes = g.Count(x => x.Action == "delete")
            })
            .ToList();

        return Ok(stats);
    }
}
