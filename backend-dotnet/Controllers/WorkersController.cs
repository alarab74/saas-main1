using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using MongoDB.Driver;
using SaasApi.DTOs;
using SaasApi.Infrastructure;
using SaasApi.Models;

namespace SaasApi.Controllers;

[ApiController]
[Route("api/workers")]
[Authorize]
public class WorkersController : ControllerBase
{
    private readonly MongoDbContext _db;
    private readonly CurrentUserService _userSvc;
    private readonly ActivityService _activity;

    public WorkersController(MongoDbContext db, CurrentUserService userSvc, ActivityService activity)
    {
        _db = db; _userSvc = userSvc; _activity = activity;
    }

    [HttpGet("")]
    public async Task<IActionResult> GetWorkers([FromQuery] string? projectId = null)
    {
        var current = await _userSvc.GetCurrentUserAsync();
        var filter = Builders<Worker>.Filter.Eq(w => w.CompanyId, current.CompanyId);
        if (!string.IsNullOrEmpty(projectId))
            filter &= Builders<Worker>.Filter.Eq(w => w.ProjectId, projectId);

        var workers = await _db.Workers.Find(filter).ToListAsync();
        return Ok(workers);
    }

    [HttpGet("{workerId}")]
    public async Task<IActionResult> GetWorker(string workerId)
    {
        var current = await _userSvc.GetCurrentUserAsync();
        var worker = await _db.Workers.Find(w => w.Id == workerId && w.CompanyId == current.CompanyId).FirstOrDefaultAsync();
        if (worker == null) return NotFound(new { detail = "العامل غير موجود" });
        return Ok(worker);
    }

    [HttpPost("")]
    public async Task<IActionResult> CreateWorker([FromBody] WorkerCreateDto dto)
    {
        var current = await _userSvc.GetCurrentUserAsync();
        var worker = new Worker
        {
            ProjectId = dto.ProjectId, CompanyId = current.CompanyId, Name = dto.Name,
            Role = dto.Role, DailyRate = dto.DailyRate, JoinedDate = dto.JoinedDate,
            Status = dto.Status ?? "active", Phone = dto.Phone, Address = dto.Address,
            BirthDate = dto.BirthDate, Nationality = dto.Nationality, IdNumber = dto.IdNumber,
            SkillLevel = dto.SkillLevel ?? "normal", CreatedBy = current.Id,
            WageActive = dto.WageActive ?? true,
            EmployeeType = dto.EmployeeType ?? "daily_wage",
            MonthlySalary = dto.MonthlySalary ?? 0,
            ContractStartDate = dto.ContractStartDate,
            ContractEndDate = dto.ContractEndDate
        };
        await _db.Workers.InsertOneAsync(worker);

        if (worker.EmployeeType == "daily_wage")
        {
            var log = new EmployeeStatusLog
            {
                WorkerId = worker.Id,
                CompanyId = worker.CompanyId,
                Status = worker.WageActive ? "active" : "stopped",
                ActionDate = DateTime.UtcNow.Date,
                EffectiveDate = DateTime.UtcNow.Date.AddDays(1),
                Notes = "Initial creation",
                CreatedBy = current.Id
            };
            await _db.EmployeeStatusLogs.InsertOneAsync(log);
        }

        await _activity.LogActivityAsync(worker.ProjectId, current.Id, current.CompanyId, "add_worker", $"تم إضافة عامل جديد: {worker.Name}");
        await _activity.LogEmployeeActivityAsync(current.CompanyId, current, "add", "worker", worker.Id, worker.Name,
            new Dictionary<string, object?> { ["project_id"] = worker.ProjectId, ["role"] = worker.Role });
        return Ok(worker);
    }

    [HttpPut("{workerId}")]
    public async Task<IActionResult> UpdateWorker(string workerId, [FromBody] WorkerUpdateDto dto)
    {
        var current = await _userSvc.GetCurrentUserAsync();
        var worker = await _db.Workers.Find(w => w.Id == workerId && w.CompanyId == current.CompanyId).FirstOrDefaultAsync();
        if (worker == null) return NotFound(new { detail = "العامل غير موجود" });

        var updates = new List<UpdateDefinition<Worker>>();
        bool projectChanged = false;
        if (dto.ProjectId != null) {
            updates.Add(Builders<Worker>.Update.Set(w => w.ProjectId, dto.ProjectId));
            if (dto.ProjectId != worker.ProjectId) {
                projectChanged = true;
            }
        }
        if (dto.Name != null) updates.Add(Builders<Worker>.Update.Set(w => w.Name, dto.Name));
        if (dto.Role != null) updates.Add(Builders<Worker>.Update.Set(w => w.Role, dto.Role));
        if (dto.DailyRate.HasValue) updates.Add(Builders<Worker>.Update.Set(w => w.DailyRate, dto.DailyRate.Value));
        if (dto.JoinedDate != null) updates.Add(Builders<Worker>.Update.Set(w => w.JoinedDate, dto.JoinedDate));
        if (dto.Status != null) updates.Add(Builders<Worker>.Update.Set(w => w.Status, dto.Status));
        if (dto.Phone != null) updates.Add(Builders<Worker>.Update.Set(w => w.Phone, dto.Phone));
        if (dto.Address != null) updates.Add(Builders<Worker>.Update.Set(w => w.Address, dto.Address));
        if (dto.BirthDate != null) updates.Add(Builders<Worker>.Update.Set(w => w.BirthDate, dto.BirthDate));
        if (dto.Nationality != null) updates.Add(Builders<Worker>.Update.Set(w => w.Nationality, dto.Nationality));
        if (dto.IdNumber != null) updates.Add(Builders<Worker>.Update.Set(w => w.IdNumber, dto.IdNumber));
        if (dto.SkillLevel != null) updates.Add(Builders<Worker>.Update.Set(w => w.SkillLevel, dto.SkillLevel));
        if (dto.EmployeeType != null) updates.Add(Builders<Worker>.Update.Set(w => w.EmployeeType, dto.EmployeeType));
        if (dto.MonthlySalary.HasValue) updates.Add(Builders<Worker>.Update.Set(w => w.MonthlySalary, dto.MonthlySalary.Value));
        if (dto.ContractStartDate != null) updates.Add(Builders<Worker>.Update.Set(w => w.ContractStartDate, dto.ContractStartDate));
        if (dto.ContractEndDate != null) updates.Add(Builders<Worker>.Update.Set(w => w.ContractEndDate, dto.ContractEndDate));

        bool wageChanged = false;
        bool newWageActiveState = false;

        if (dto.WageActive.HasValue && dto.WageActive.Value != worker.WageActive)
        {
            wageChanged = true;
            newWageActiveState = dto.WageActive.Value;
            updates.Add(Builders<Worker>.Update.Set(w => w.WageActive, dto.WageActive.Value));
            if (!dto.WageActive.Value)
                updates.Add(Builders<Worker>.Update.Set(w => w.WageDeactivatedAt, DateTime.UtcNow));
            else
                updates.Add(Builders<Worker>.Update.Set(w => w.WageDeactivatedAt, (DateTime?)null));
        }
        updates.Add(Builders<Worker>.Update.Set(w => w.UpdatedAt, DateTime.UtcNow));
        updates.Add(Builders<Worker>.Update.Set(w => w.UpdatedBy, current.Id));

        if (updates.Any())
            await _db.Workers.UpdateOneAsync(w => w.Id == workerId && w.CompanyId == current.CompanyId,
                Builders<Worker>.Update.Combine(updates));

        if (projectChanged)
        {
            await _db.WorkerGroups.UpdateManyAsync(
                g => g.CompanyId == current.CompanyId && g.Members.Contains(workerId),
                Builders<WorkerGroup>.Update.Pull(g => g.Members, workerId));
        }

        if (wageChanged && worker.EmployeeType == "daily_wage")
        {
            var log = new EmployeeStatusLog
            {
                WorkerId = worker.Id,
                CompanyId = worker.CompanyId,
                Status = newWageActiveState ? "active" : "suspended",
                ActionDate = DateTime.UtcNow.Date,
                EffectiveDate = DateTime.UtcNow.Date.AddDays(1),
                Notes = "Wage status updated via UI",
                CreatedBy = current.Id
            };
            await _db.EmployeeStatusLogs.InsertOneAsync(log);
        }

        await _activity.LogActivityAsync(worker.ProjectId, current.Id, current.CompanyId, "update_worker", $"تم تحديث بيانات العامل: {worker.Name}");
        return Ok(new { message = "تم التحديث بنجاح" });
    }

    [HttpPatch("{workerId}/toggle-wage")]
    public async Task<IActionResult> ToggleWorkerWage(string workerId)
    {
        var current = await _userSvc.GetCurrentUserAsync();
        var worker = await _db.Workers.Find(w => w.Id == workerId && w.CompanyId == current.CompanyId).FirstOrDefaultAsync();
        if (worker == null) return NotFound(new { detail = "العامل غير موجود" });

        var newState = !worker.WageActive;
        var updateDef = Builders<Worker>.Update
            .Set(w => w.WageActive, newState)
            .Set(w => w.WageDeactivatedAt, newState ? (DateTime?)null : DateTime.UtcNow)
            .Set(w => w.UpdatedAt, DateTime.UtcNow);

        await _db.Workers.UpdateOneAsync(w => w.Id == workerId && w.CompanyId == current.CompanyId, updateDef);

        if (worker.EmployeeType == "daily_wage")
        {
            var log = new EmployeeStatusLog
            {
                WorkerId = worker.Id,
                CompanyId = worker.CompanyId,
                Status = newState ? "active" : "suspended",
                ActionDate = DateTime.UtcNow.Date,
                EffectiveDate = DateTime.UtcNow.Date.AddDays(1),
                Notes = "Wage toggled",
                CreatedBy = current.Id
            };
            await _db.EmployeeStatusLogs.InsertOneAsync(log);
        }
        await _activity.LogActivityAsync(worker.ProjectId, current.Id, current.CompanyId, "toggle_wage",
            $"{(newState ? "تفعيل" : "إيقاف")} احتساب أجر العامل: {worker.Name}");

        return Ok(new { wage_active = newState, message = newState ? "تم تفعيل احتساب الأجر" : "تم إيقاف احتساب الأجر" });
    }

    [HttpDelete("{workerId}")]
    public async Task<IActionResult> DeleteWorker(string workerId)
    {
        var current = await _userSvc.GetCurrentUserAsync();
        var worker = await _db.Workers.Find(w => w.Id == workerId && w.CompanyId == current.CompanyId).FirstOrDefaultAsync();
        if (worker != null)
        {
            await _db.Workers.DeleteOneAsync(w => w.Id == workerId && w.CompanyId == current.CompanyId);
            // Remove from all groups
            await _db.WorkerGroups.UpdateManyAsync(
                g => g.CompanyId == current.CompanyId,
                Builders<WorkerGroup>.Update.Pull(g => g.Members, workerId));
            
            // Log a 'stopped' status just in case we ever keep historical reporting
            if (worker.EmployeeType == "daily_wage")
            {
                var log = new EmployeeStatusLog
                {
                    WorkerId = worker.Id,
                    CompanyId = worker.CompanyId,
                    Status = "stopped",
                    ActionDate = DateTime.UtcNow.Date,
                    EffectiveDate = DateTime.UtcNow.Date.AddDays(1),
                    Notes = "Worker deleted",
                    CreatedBy = current.Id
                };
                await _db.EmployeeStatusLogs.InsertOneAsync(log);
            }

            await _activity.LogActivityAsync(worker.ProjectId, current.Id, current.CompanyId, "delete_worker", $"تم حذف العامل: {worker.Name}");
        }
        return Ok(new { message = "تم الحذف بنجاح" });
    }

    [HttpPost("{workerId}/upload-document")]
    public async Task<IActionResult> UploadDocument(string workerId, IFormFile file, [FromQuery] string documentType = "other")
    {
        var current = await _userSvc.GetCurrentUserAsync();
        var worker = await _db.Workers.Find(w => w.Id == workerId && w.CompanyId == current.CompanyId).FirstOrDefaultAsync();
        if (worker == null) return NotFound(new { detail = "العامل غير موجود" });

        using var ms = new MemoryStream();
        await file.CopyToAsync(ms);
        var fileData = Convert.ToBase64String(ms.ToArray());

        var doc = new Dictionary<string, object?>
        {
            ["id"] = Guid.NewGuid().ToString(),
            ["name"] = file.FileName,
            ["type"] = documentType,
            ["file_type"] = file.ContentType,
            ["file_size"] = ms.Length,
            ["file_data"] = fileData,
            ["uploaded_at"] = DateTime.UtcNow.ToString("O"),
            ["uploaded_by"] = current.Id
        };

        await _db.Workers.UpdateOneAsync(
            w => w.Id == workerId && w.CompanyId == current.CompanyId,
            Builders<Worker>.Update.Push(w => w.Documents, doc!));

        return Ok(new { message = "تم رفع الوثيقة بنجاح", document = new { id = doc["id"], name = doc["name"], type = doc["type"], file_type = doc["file_type"], uploaded_at = doc["uploaded_at"] } });
    }

    [HttpGet("{workerId}/documents")]
    public async Task<IActionResult> GetDocuments(string workerId)
    {
        var current = await _userSvc.GetCurrentUserAsync();
        var worker = await _db.Workers.Find(w => w.Id == workerId && w.CompanyId == current.CompanyId).FirstOrDefaultAsync();
        if (worker == null) return NotFound(new { detail = "العامل غير موجود" });

        var docs = (worker.Documents ?? new()).Select(d => new
        {
            id = d.GetValueOrDefault("id"),
            name = d.GetValueOrDefault("name"),
            type = d.GetValueOrDefault("type"),
            file_type = d.GetValueOrDefault("file_type"),
            file_size = d.GetValueOrDefault("file_size"),
            uploaded_at = d.GetValueOrDefault("uploaded_at"),
            link = d.GetValueOrDefault("link")
        });
        return Ok(docs);
    }

    [HttpGet("{workerId}/documents/{documentId}/download")]
    public async Task<IActionResult> DownloadDocument(string workerId, string documentId)
    {
        var current = await _userSvc.GetCurrentUserAsync();
        var worker = await _db.Workers.Find(w => w.Id == workerId && w.CompanyId == current.CompanyId).FirstOrDefaultAsync();
        if (worker == null) return NotFound(new { detail = "العامل غير موجود" });

        var doc = (worker.Documents ?? new()).FirstOrDefault(d => d.GetValueOrDefault("id")?.ToString() == documentId);
        if (doc == null) return NotFound(new { detail = "الوثيقة غير موجودة" });

        return Ok(new { filename = doc.GetValueOrDefault("name"), file_type = doc.GetValueOrDefault("file_type"), file_data = doc.GetValueOrDefault("file_data") });
    }

    [HttpDelete("{workerId}/documents/{documentId}/remove")]
    public async Task<IActionResult> RemoveDocument(string workerId, string documentId)
    {
        var current = await _userSvc.GetCurrentUserAsync();
        var worker = await _db.Workers.Find(w => w.Id == workerId && w.CompanyId == current.CompanyId).FirstOrDefaultAsync();
        if (worker == null) return NotFound(new { detail = "العامل غير موجود" });

        var updatedDocs = (worker.Documents ?? new()).Where(d => d.GetValueOrDefault("id")?.ToString() != documentId).ToList();
        await _db.Workers.UpdateOneAsync(
            w => w.Id == workerId && w.CompanyId == current.CompanyId,
            Builders<Worker>.Update.Set(w => w.Documents, updatedDocs));

        return Ok(new { message = "تم حذف الوثيقة بنجاح" });
    }
}
