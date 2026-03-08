using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using MongoDB.Driver;
using SaasApi.DTOs;
using SaasApi.Infrastructure;
using SaasApi.Models;

namespace SaasApi.Controllers;

[ApiController]
[Route("api/super-admin")]
public class SuperAdminController : ControllerBase
{
    private readonly MongoDbContext _db;
    private readonly AppSettings _settings;

    public SuperAdminController(MongoDbContext db, AppSettings settings)
    {
        _db = db; _settings = settings;
    }

    private IActionResult CheckSuperAdmin()
    {
        if (!Request.Headers.TryGetValue("X-Super-Admin-Key", out var key) || key != _settings.SuperAdminKey)
            return Unauthorized(new { detail = "غير مصرح" });
        return Ok();
    }

    // Activation Codes
    [HttpGet("activation-codes")]
    public async Task<IActionResult> GetActivationCodes()
    {
        var check = CheckSuperAdmin(); if (check is not OkResult) return check;
        var codes = await _db.ActivationCodes.Find(_ => true).ToListAsync();
        return Ok(codes);
    }

    [HttpPost("activation-codes")]
    public async Task<IActionResult> CreateActivationCode([FromBody] ActivationCodeCreateDto dto)
    {
        var check = CheckSuperAdmin(); if (check is not OkResult) return check;
        var code = new ActivationCode { Code = dto.Code, SubscriptionType = dto.SubscriptionType, DurationDays = dto.DurationDays };
        await _db.ActivationCodes.InsertOneAsync(code);
        return Ok(code);
    }

    [HttpDelete("activation-codes/{code}")]
    public async Task<IActionResult> DeleteActivationCode(string code)
    {
        var check = CheckSuperAdmin(); if (check is not OkResult) return check;
        await _db.ActivationCodes.DeleteOneAsync(c => c.Code == code);
        return Ok(new { message = "تم الحذف بنجاح" });
    }

    // Companies management
    [HttpGet("companies")]
    public async Task<IActionResult> GetAllCompanies()
    {
        var check = CheckSuperAdmin(); if (check is not OkResult) return check;
        var companies = await _db.Companies.Find(_ => true).ToListAsync();
        return Ok(companies);
    }

    [HttpPut("companies/{companyId}/subscription")]
    public async Task<IActionResult> UpdateCompanySubscription(string companyId, [FromBody] UpdateSubscriptionDto dto)
    {
        var check = CheckSuperAdmin(); if (check is not OkResult) return check;

        var updates = new List<UpdateDefinition<Company>>
        {
            Builders<Company>.Update.Set(c => c.SubscriptionStatus, dto.SubscriptionStatus)
        };
        if (dto.SubscriptionType != null) updates.Add(Builders<Company>.Update.Set(c => c.SubscriptionType, dto.SubscriptionType));
        if (dto.DurationDays.HasValue) updates.Add(Builders<Company>.Update.Set(c => c.SubscriptionEnd, DateTime.UtcNow.AddDays(dto.DurationDays.Value)));

        await _db.Companies.UpdateOneAsync(c => c.Id == companyId, Builders<Company>.Update.Combine(updates));
        return Ok(new { message = "تم تحديث الاشتراك" });
    }

    [HttpDelete("companies/{companyId}")]
    public async Task<IActionResult> DeleteCompany(string companyId)
    {
        var check = CheckSuperAdmin(); if (check is not OkResult) return check;
        await _db.Companies.DeleteOneAsync(c => c.Id == companyId);
        await _db.Users.DeleteManyAsync(u => u.CompanyId == companyId);
        await _db.Projects.DeleteManyAsync(p => p.CompanyId == companyId);
        await _db.Workers.DeleteManyAsync(w => w.CompanyId == companyId);
        return Ok(new { message = "تم حذف الشركة وجميع بياناتها" });
    }

    // Super admin login
    [HttpPost("login")]
    public async Task<IActionResult> SuperAdminLogin([FromBody] LoginRequest req, [FromServices] JwtService jwt, [FromServices] PasswordService pwd)
    {
        if (req.Email != _settings.SuperAdminEmail || req.Password != _settings.SuperAdminKey)
            return Unauthorized(new { detail = "بيانات الدخول غير صحيحة" });

        var token = jwt.CreateToken("super-admin");
        return Ok(new { access_token = token, token_type = "bearer", role = "super_admin" });
    }

    [HttpGet("stats")]
    public async Task<IActionResult> GetStats()
    {
        var check = CheckSuperAdmin(); if (check is not OkResult) return check;
        var totalCompanies = await _db.Companies.CountDocumentsAsync(_ => true);
        var activeCompanies = await _db.Companies.CountDocumentsAsync(c => c.SubscriptionStatus == "active");
        var totalUsers = await _db.Users.CountDocumentsAsync(_ => true);
        var totalProjects = await _db.Projects.CountDocumentsAsync(_ => true);
        return Ok(new { total_companies = totalCompanies, active_companies = activeCompanies, total_users = totalUsers, total_projects = totalProjects });
    }
}

[ApiController]
[Route("api/health")]
public class HealthController : ControllerBase
{
    private readonly MongoDbContext _db;

    public HealthController(MongoDbContext db) { _db = db; }

    [HttpGet("")]
    public async Task<IActionResult> Health()
    {
        try
        {
            await _db.Companies.CountDocumentsAsync(Builders<Company>.Filter.Empty);
            return Ok(new { status = "healthy", message = "Database connected", timestamp = DateTime.UtcNow });
        }
        catch (Exception ex)
        {
            return StatusCode(503, new { status = "unhealthy", message = ex.Message });
        }
    }
}
