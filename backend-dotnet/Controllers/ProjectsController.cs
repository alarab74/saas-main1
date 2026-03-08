using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using MongoDB.Driver;
using SaasApi.DTOs;
using SaasApi.Infrastructure;
using SaasApi.Models;

namespace SaasApi.Controllers;

[ApiController]
[Route("api/projects")]
[Authorize]
public class ProjectsController : ControllerBase
{
    private readonly MongoDbContext _db;
    private readonly CurrentUserService _userSvc;
    private readonly ActivityService _activity;

    public ProjectsController(MongoDbContext db, CurrentUserService userSvc, ActivityService activity)
    {
        _db = db; _userSvc = userSvc; _activity = activity;
    }

    [HttpGet("")]
    public async Task<IActionResult> GetProjects()
    {
        var current = await _userSvc.GetCurrentUserAsync();
        var projects = await _db.Projects.Find(p => p.CompanyId == current.CompanyId).ToListAsync();
        return Ok(projects);
    }

    [HttpPost("")]
    public async Task<IActionResult> CreateProject([FromBody] ProjectCreateDto dto)
    {
        var current = await _userSvc.GetCurrentUserAsync();
        if (current.Role != UserRole.GeneralManager && current.Role != UserRole.ProjectSupervisor)
            return Forbid();

        var project = new Project
        {
            Name = dto.Name, Description = dto.Description, StartDate = dto.StartDate,
            EndDate = dto.EndDate, Budget = dto.Budget, ManagerId = dto.ManagerId,
            CompanyId = current.CompanyId, Currency = dto.Currency ?? "IQD",
            Status = dto.Status ?? "active", ContractStatus = dto.ContractStatus,
            ContractType = dto.ContractType, ContractNumber = dto.ContractNumber, ContractDate = dto.ContractDate
        };
        await _db.Projects.InsertOneAsync(project);
        await _activity.LogActivityAsync(project.Id, current.Id, current.CompanyId, "create_project", $"تم إنشاء مشروع جديد: {project.Name}");
        await _activity.CreateNotificationAsync(project.ManagerId, current.CompanyId, "مشروع جديد", $"تم إضافتك كمدير للمشروع: {project.Name}");
        return Ok(project);
    }

    [HttpGet("{projectId}")]
    public async Task<IActionResult> GetProject(string projectId)
    {
        var current = await _userSvc.GetCurrentUserAsync();
        var project = await _db.Projects.Find(p => p.Id == projectId && p.CompanyId == current.CompanyId).FirstOrDefaultAsync();
        if (project == null) return NotFound(new { detail = "المشروع غير موجود" });
        return Ok(project);
    }

    [HttpPut("{projectId}")]
    public async Task<IActionResult> UpdateProject(string projectId, [FromBody] ProjectUpdateDto dto)
    {
        var current = await _userSvc.GetCurrentUserAsync();
        var project = await _db.Projects.Find(p => p.Id == projectId && p.CompanyId == current.CompanyId).FirstOrDefaultAsync();
        if (project == null) return NotFound(new { detail = "المشروع غير موجود" });

        var updates = new List<UpdateDefinition<Project>>();
        if (dto.Name != null) updates.Add(Builders<Project>.Update.Set(p => p.Name, dto.Name));
        if (dto.Description != null) updates.Add(Builders<Project>.Update.Set(p => p.Description, dto.Description));
        if (dto.StartDate != null) updates.Add(Builders<Project>.Update.Set(p => p.StartDate, dto.StartDate));
        if (dto.EndDate != null) updates.Add(Builders<Project>.Update.Set(p => p.EndDate, dto.EndDate));
        if (dto.Budget.HasValue) updates.Add(Builders<Project>.Update.Set(p => p.Budget, dto.Budget.Value));
        if (dto.ManagerId != null) updates.Add(Builders<Project>.Update.Set(p => p.ManagerId, dto.ManagerId));
        if (dto.Currency != null) updates.Add(Builders<Project>.Update.Set(p => p.Currency, dto.Currency));
        if (dto.Status != null) updates.Add(Builders<Project>.Update.Set(p => p.Status, dto.Status));
        if (dto.ContractStatus != null) updates.Add(Builders<Project>.Update.Set(p => p.ContractStatus, dto.ContractStatus));
        if (dto.ContractType != null) updates.Add(Builders<Project>.Update.Set(p => p.ContractType, dto.ContractType));
        if (dto.ContractNumber != null) updates.Add(Builders<Project>.Update.Set(p => p.ContractNumber, dto.ContractNumber));
        if (dto.ContractDate != null) updates.Add(Builders<Project>.Update.Set(p => p.ContractDate, dto.ContractDate));

        if (updates.Any())
            await _db.Projects.UpdateOneAsync(p => p.Id == projectId && p.CompanyId == current.CompanyId,
                Builders<Project>.Update.Combine(updates));

        await _activity.LogActivityAsync(projectId, current.Id, current.CompanyId, "update_project", "تم تحديث بيانات المشروع");
        var updated = await _db.Projects.Find(p => p.Id == projectId).FirstOrDefaultAsync();
        return Ok(updated);
    }

    [HttpPut("{projectId}/progress")]
    public async Task<IActionResult> UpdateProgress(string projectId, [FromQuery] double progress)
    {
        var current = await _userSvc.GetCurrentUserAsync();
        if (current.Role != UserRole.GeneralManager)
            return Forbid();

        var project = await _db.Projects.Find(p => p.Id == projectId && p.CompanyId == current.CompanyId).FirstOrDefaultAsync();
        if (project == null) return NotFound(new { detail = "المشروع غير موجود" });

        await _db.Projects.UpdateOneAsync(p => p.Id == projectId && p.CompanyId == current.CompanyId,
            Builders<Project>.Update.Set(p => p.Progress, progress));
        await _activity.LogActivityAsync(projectId, current.Id, current.CompanyId, "update_progress", $"تم تحديث نسبة الإنجاز إلى {progress}%");
        return Ok(new { message = "تم تحديث نسبة الإنجاز بنجاح", progress });
    }

    [HttpDelete("{projectId}")]
    public async Task<IActionResult> DeleteProject(string projectId)
    {
        var current = await _userSvc.GetCurrentUserAsync();
        if (current.Role != UserRole.GeneralManager) return Forbid();

        await _db.Projects.DeleteOneAsync(p => p.Id == projectId && p.CompanyId == current.CompanyId);
        await _activity.LogActivityAsync(projectId, current.Id, current.CompanyId, "delete_project", "تم حذف المشروع");
        return Ok(new { message = "تم حذف المشروع بنجاح" });
    }

    [HttpGet("{projectId}/files")]
    public async Task<IActionResult> GetProjectFiles(string projectId)
    {
        var current = await _userSvc.GetCurrentUserAsync();
        var project = await _db.Projects.Find(p => p.Id == projectId && p.CompanyId == current.CompanyId).FirstOrDefaultAsync();
        if (project == null) return NotFound(new { detail = "المشروع غير موجود" });

        // Files are stored as project_files collection
        var files = await _db.GetCollection<Dictionary<string, object>>("project_files")
            .Find(Builders<Dictionary<string, object>>.Filter.Eq("project_id", projectId))
            .ToListAsync();
        return Ok(files);
    }
}
