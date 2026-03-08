using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using MongoDB.Driver;
using SaasApi.DTOs;
using SaasApi.Infrastructure;
using SaasApi.Models;

namespace SaasApi.Controllers;

[ApiController]
[Route("api/groups")]
[Authorize]
public class GroupsController : ControllerBase
{
    private readonly MongoDbContext _db;
    private readonly CurrentUserService _userSvc;
    private readonly ActivityService _activity;

    public GroupsController(MongoDbContext db, CurrentUserService userSvc, ActivityService activity)
    {
        _db = db; _userSvc = userSvc; _activity = activity;
    }

    [HttpGet("")]
    public async Task<IActionResult> GetGroups([FromQuery] string? project_id = null, [FromQuery] string? projectId = null)
    {
        var current = await _userSvc.GetCurrentUserAsync();
        var queryStr = HttpContext.Request.QueryString.ToString();
        var pid = project_id ?? projectId ?? HttpContext.Request.Query["project_id"].ToString() ?? HttpContext.Request.Query["projectId"].ToString();
        
        // Logs for debugging
        Console.WriteLine($"[GROUPS_DEBUG] Time: {DateTime.Now:HH:mm:ss}, User: {current.Email}");
        Console.WriteLine($"[GROUPS_DEBUG] Request: {HttpContext.Request.Path}{queryStr}");
        Console.WriteLine($"[GROUPS_DEBUG] Pid: '{pid}'");

        if (string.IsNullOrEmpty(pid) || pid == "null" || pid == "undefined")
        {
            Console.WriteLine("[GROUPS_DEBUG] Result: Empty list (Invalid PID)");
            return Ok(new List<object>());
        }

        var filter = Builders<WorkerGroup>.Filter.Eq(g => g.CompanyId, current.CompanyId);
        if (pid != "all") 
        {
            filter &= Builders<WorkerGroup>.Filter.Eq(g => g.ProjectId, pid);
        }

        var groups = await _db.WorkerGroups.Find(filter).ToListAsync();
        Console.WriteLine($"[GROUPS_DEBUG] Result: {groups.Count} groups found.");
        var result = new List<object>();

        foreach (var group in groups)
        {
            object? supervisor = null;
            if (!string.IsNullOrEmpty(group.SupervisorId))
            {
                var sup = await _db.Users.Find(u => u.Id == group.SupervisorId).FirstOrDefaultAsync();
                if (sup != null) { sup.Password = null; supervisor = sup; }
            }
            
            var members = new List<object>();
            if (group.Members.Any())
            {
                var workers = await _db.Workers.Find(w => group.Members.Contains(w.Id)).ToListAsync();
                var users = await _db.Users.Find(u => group.Members.Contains(u.Id)).ToListAsync();
                
                foreach (var w in workers) members.Add(new { id = w.Id, name = w.Name, role = w.Role, type = "worker" });
                foreach (var u in users) members.Add(new { id = u.Id, name = u.FullName, role = u.Role, type = "user" });
            }

            result.Add(new { id = group.Id, project_id = group.ProjectId, company_id = group.CompanyId, name = group.Name, description = group.Description, supervisor_id = group.SupervisorId, supervisor, members = group.Members, member_count = group.Members.Count, member_details = members, progress = group.Progress, start_date = group.StartDate, estimated_end_date = group.EstimatedEndDate, actual_end_date = group.ActualEndDate, status = group.Status, created_at = group.CreatedAt, updated_at = group.UpdatedAt });
        }
        return Ok(result);
    }

    [HttpGet("{groupId}")]
    public async Task<IActionResult> GetGroup(string groupId)
    {
        var current = await _userSvc.GetCurrentUserAsync();
        var group = await _db.WorkerGroups.Find(g => g.Id == groupId && g.CompanyId == current.CompanyId).FirstOrDefaultAsync();
        if (group == null) return NotFound(new { detail = "الكروب غير موجود" });

        object? supervisor = null;
        if (!string.IsNullOrEmpty(group.SupervisorId))
        {
            var sup = await _db.Users.Find(u => u.Id == group.SupervisorId).FirstOrDefaultAsync();
            if (sup != null) { sup.Password = null; supervisor = sup; }
        }
        
        var members = new List<object>();
        if (group.Members.Any())
        {
            var workers = await _db.Workers.Find(w => group.Members.Contains(w.Id)).ToListAsync();
            var users = await _db.Users.Find(u => group.Members.Contains(u.Id)).ToListAsync();
            
            foreach (var w in workers) members.Add(new { id = w.Id, name = w.Name, role = w.Role, type = "worker" });
            foreach (var u in users) members.Add(new { id = u.Id, name = u.FullName, role = u.Role, type = "user" });
        }

        return Ok(new { id = group.Id, project_id = group.ProjectId, company_id = group.CompanyId, name = group.Name, description = group.Description, supervisor_id = group.SupervisorId, supervisor, members = group.Members, member_count = group.Members.Count, member_details = members, progress = group.Progress, start_date = group.StartDate, estimated_end_date = group.EstimatedEndDate, actual_end_date = group.ActualEndDate, status = group.Status, created_at = group.CreatedAt, updated_at = group.UpdatedAt });
    }

    [HttpPost("")]
    public async Task<IActionResult> CreateGroup([FromBody] WorkerGroupCreateDto dto)
    {
        var current = await _userSvc.GetCurrentUserAsync();
        if (current.Role != UserRole.GeneralManager && current.Role != UserRole.ProjectSupervisor && current.Role != UserRole.WorkSupervisor)
            return Forbid();

        var group = new WorkerGroup
        {
            ProjectId = dto.ProjectId, CompanyId = current.CompanyId, Name = dto.Name,
            Description = dto.Description, SupervisorId = dto.SupervisorId,
            Members = dto.Members ?? new(), StartDate = dto.StartDate, EstimatedEndDate = dto.EstimatedEndDate
        };
        await _db.WorkerGroups.InsertOneAsync(group);
        await _activity.LogActivityAsync(group.ProjectId, current.Id, current.CompanyId, "create_group", $"تم إنشاء كروب جديد: {group.Name}");
        return Ok(new { id = group.Id, message = "تم إنشاء الكروب بنجاح" });
    }

    [HttpPut("{groupId}")]
    public async Task<IActionResult> UpdateGroup(string groupId, [FromBody] WorkerGroupUpdateDto dto)
    {
        var current = await _userSvc.GetCurrentUserAsync();
        if (current.Role != UserRole.GeneralManager && current.Role != UserRole.ProjectSupervisor && current.Role != UserRole.WorkSupervisor)
            return Forbid();

        var group = await _db.WorkerGroups.Find(g => g.Id == groupId && g.CompanyId == current.CompanyId).FirstOrDefaultAsync();
        if (group == null) return NotFound(new { detail = "الكروب غير موجود" });

        var updates = new List<UpdateDefinition<WorkerGroup>>();
        if (dto.Name != null) updates.Add(Builders<WorkerGroup>.Update.Set(g => g.Name, dto.Name));
        if (dto.Description != null) updates.Add(Builders<WorkerGroup>.Update.Set(g => g.Description, dto.Description));
        if (dto.SupervisorId != null) updates.Add(Builders<WorkerGroup>.Update.Set(g => g.SupervisorId, dto.SupervisorId));
        if (dto.Status != null) updates.Add(Builders<WorkerGroup>.Update.Set(g => g.Status, dto.Status));
        if (dto.StartDate != null) updates.Add(Builders<WorkerGroup>.Update.Set(g => g.StartDate, dto.StartDate));
        if (dto.EstimatedEndDate != null) updates.Add(Builders<WorkerGroup>.Update.Set(g => g.EstimatedEndDate, dto.EstimatedEndDate));
        if (dto.ActualEndDate != null) updates.Add(Builders<WorkerGroup>.Update.Set(g => g.ActualEndDate, dto.ActualEndDate));
        updates.Add(Builders<WorkerGroup>.Update.Set(g => g.UpdatedAt, DateTime.UtcNow));

        await _db.WorkerGroups.UpdateOneAsync(g => g.Id == groupId, Builders<WorkerGroup>.Update.Combine(updates));
        await _activity.LogActivityAsync(group.ProjectId, current.Id, current.CompanyId, "update_group", "تم تحديث الكروب");
        return Ok(new { message = "تم تحديث الكروب بنجاح" });
    }

    [HttpDelete("{groupId}")]
    public async Task<IActionResult> DeleteGroup(string groupId)
    {
        var current = await _userSvc.GetCurrentUserAsync();
        if (current.Role != UserRole.GeneralManager && current.Role != UserRole.ProjectSupervisor && current.Role != UserRole.WorkSupervisor)
            return Forbid();

        var group = await _db.WorkerGroups.Find(g => g.Id == groupId && g.CompanyId == current.CompanyId).FirstOrDefaultAsync();
        if (group != null)
        {
            await _db.WorkerGroups.DeleteOneAsync(g => g.Id == groupId);
            await _activity.LogActivityAsync(group.ProjectId, current.Id, current.CompanyId, "delete_group", "تم حذف الكروب");
        }
        return Ok(new { message = "تم حذف الكروب بنجاح" });
    }

    [HttpPost("{groupId}/members/{memberId}")]
    public async Task<IActionResult> AddMember(string groupId, string memberId)
    {
        var current = await _userSvc.GetCurrentUserAsync();
        if (current.Role != UserRole.GeneralManager && current.Role != UserRole.ProjectSupervisor && current.Role != UserRole.WorkSupervisor)
            return Forbid();

        var group = await _db.WorkerGroups.Find(g => g.Id == groupId && g.CompanyId == current.CompanyId).FirstOrDefaultAsync();
        if (group == null) return NotFound(new { detail = "الكروب غير موجود" });

        // 1. تحديد نوع العضو والبحث عنه
        var worker = await _db.Workers.Find(w => w.Id == memberId && w.CompanyId == current.CompanyId).FirstOrDefaultAsync();
        var user = (worker == null) ? await _db.Users.Find(u => u.Id == memberId && u.CompanyId == current.CompanyId).FirstOrDefaultAsync() : null;

        if (worker == null && user == null)
            return NotFound(new { detail = "العضو غير موجود أو ليس لديه صلاحية" });

        // 2. التحقق مما إذا كان العضو في مجموعة أخرى في مشروع مختلف
        // نبحث في جميع المجموعات التي ينتمي إليها هذا العضو
        var otherGroups = await _db.WorkerGroups.Find(g => g.Members.Contains(memberId) && g.CompanyId == current.CompanyId).ToListAsync();
        
        foreach (var og in otherGroups)
        {
            if (og.ProjectId != group.ProjectId)
            {
                var memberName = worker != null ? worker.Name : user.FullName;
                return BadRequest(new { detail = $"لا يمكن إضافة {memberName} لأنه مرتبط بكروب ({og.Name}) في مشروع آخر" });
            }
        }

        // 3. تحديث مشروع العامل إذا كان مختلفاً (إذا لم يكن في مجموعة أخرى)
        if (worker != null && worker.ProjectId != group.ProjectId)
        {
            await _db.Workers.UpdateOneAsync(
                w => w.Id == memberId,
                Builders<Worker>.Update.Set(w => w.ProjectId, group.ProjectId));
        }

        // 4. الإضافة للمجموعة الحالية
        if (group.Members.Contains(memberId))
            return BadRequest(new { detail = "العضو موجود بالفعل في هذا الكروب" });

        await _db.WorkerGroups.UpdateOneAsync(
            g => g.Id == groupId,
            Builders<WorkerGroup>.Update
                .Push(g => g.Members, memberId)
                .Set(g => g.UpdatedAt, DateTime.UtcNow));

        await _activity.LogActivityAsync(group.ProjectId, current.Id, current.CompanyId, "add_group_member", $"تم إضافة عضو للكروب {group.Name}");
        return Ok(new { message = "تمت الإضافة بنجاح" });
    }

    [HttpDelete("{groupId}/members/{memberId}")]
    public async Task<IActionResult> RemoveMember(string groupId, string memberId)
    {
        var current = await _userSvc.GetCurrentUserAsync();
        var group = await _db.WorkerGroups.Find(g => g.Id == groupId && g.CompanyId == current.CompanyId).FirstOrDefaultAsync();
        if (group == null) return NotFound(new { detail = "الكروب غير موجود" });

        if (group.Members.Contains(memberId))
        {
            await _db.WorkerGroups.UpdateOneAsync(g => g.Id == groupId,
                Builders<WorkerGroup>.Update
                    .Pull(g => g.Members, memberId)
                    .Set(g => g.UpdatedAt, DateTime.UtcNow));
        }
        return Ok(new { message = "تم إزالة العضو من الكروب بنجاح" });
    }

    [HttpPut("{groupId}/progress")]
    public async Task<IActionResult> UpdateProgress(string groupId, [FromQuery] double progress)
    {
        var current = await _userSvc.GetCurrentUserAsync();
        var group = await _db.WorkerGroups.Find(g => g.Id == groupId && g.CompanyId == current.CompanyId).FirstOrDefaultAsync();
        if (group == null) return NotFound(new { detail = "الكروب غير موجود" });

        var isGroupSupervisor = group.SupervisorId == current.Id;
        if (current.Role != UserRole.GeneralManager && current.Role != UserRole.ProjectSupervisor && !isGroupSupervisor)
            return Forbid();

        var updates = new List<UpdateDefinition<WorkerGroup>>
        {
            Builders<WorkerGroup>.Update.Set(g => g.Progress, progress),
            Builders<WorkerGroup>.Update.Set(g => g.UpdatedAt, DateTime.UtcNow)
        };
        if (progress >= 100)
        {
            updates.Add(Builders<WorkerGroup>.Update.Set(g => g.Status, "completed"));
            updates.Add(Builders<WorkerGroup>.Update.Set(g => g.ActualEndDate, DateTime.UtcNow.ToString("yyyy-MM-dd")));
        }
        await _db.WorkerGroups.UpdateOneAsync(g => g.Id == groupId, Builders<WorkerGroup>.Update.Combine(updates));
        await _activity.LogActivityAsync(group.ProjectId, current.Id, current.CompanyId, "update_group_progress", $"تم تحديث نسبة إنجاز الكروب إلى {progress}%");
        return Ok(new { message = "تم تحديث نسبة الإنجاز بنجاح", progress });
    }
}
