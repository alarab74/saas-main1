using Microsoft.AspNetCore.Mvc;
using MongoDB.Driver;
using SaasApi.Infrastructure;
using SaasApi.Models;

namespace SaasApi.Controllers;

[ApiController]
[Route("api/admin")]
public class AdminController : ControllerBase
{
    private readonly MongoDbContext _db;
    private readonly AppSettings _settings;
    private readonly JwtService _jwt;
    private readonly PasswordService _password;

    public AdminController(MongoDbContext db, AppSettings settings, JwtService jwt, PasswordService password)
    {
        _db = db; _settings = settings; _jwt = jwt; _password = password;
    }

    private IActionResult CheckKey(string? superKey)
    {
        if (superKey != _settings.SuperAdminKey)
            return Unauthorized(new { detail = "مفتاح غير صحيح" });
        return Ok();
    }

    // GET /api/admin/dashboard/summary?super_key=...
    [HttpGet("dashboard/summary")]
    public async Task<IActionResult> DashboardSummary([FromQuery] string? super_key)
    {
        var check = CheckKey(super_key); if (check is not OkResult) return check;

        var totalCompanies = await _db.Companies.CountDocumentsAsync(_ => true);
        var activeCompanies = await _db.Companies.CountDocumentsAsync(c => c.SubscriptionStatus == "active");
        var trialCompanies = await _db.Companies.CountDocumentsAsync(c => c.SubscriptionType == "trial");
        var suspendedCompanies = await _db.Companies.CountDocumentsAsync(c => c.SubscriptionStatus == "suspended");
        var expiredCompanies = await _db.Companies.CountDocumentsAsync(c => c.SubscriptionStatus == "expired");
        var totalUsers = await _db.Users.CountDocumentsAsync(_ => true);
        var totalProjects = await _db.Projects.CountDocumentsAsync(_ => true);
        var activeProjects = await _db.Projects.CountDocumentsAsync(p => p.Status == "active");
        var completedProjects = await _db.Projects.CountDocumentsAsync(p => p.Status == "completed");
        var delayedProjects = await _db.Projects.CountDocumentsAsync(p => p.Status == "delayed");

        return Ok(new
        {
            total_companies = totalCompanies,
            total_active_subscriptions = activeCompanies,
            trial_companies = trialCompanies,
            suspended_companies = suspendedCompanies,
            expired_companies = expiredCompanies,
            total_users = totalUsers,
            total_projects = totalProjects,
            active_projects = activeProjects,
            completed_projects = completedProjects,
            delayed_projects = delayedProjects,
            total_risks = 0,
            total_open_risks = 0,
            total_financial_exposure = 0,
            recent_logins_24h = 0
        });
    }

    // GET /api/admin/companies?super_key=...
    [HttpGet("companies")]
    public async Task<IActionResult> GetCompanies([FromQuery] string? super_key, [FromQuery] string? status, [FromQuery] string? search, [FromQuery] int limit = 100)
    {
        var check = CheckKey(super_key); if (check is not OkResult) return check;

        try
        {
            // استخدام BsonDocument لتجنب مشاكل BSON deserialization
            var rawCollection = _db.GetCollection<MongoDB.Bson.BsonDocument>("companies");

            var filterBuilder = Builders<MongoDB.Bson.BsonDocument>.Filter;
            var filter = filterBuilder.Empty;

            if (!string.IsNullOrEmpty(status) && status != "all")
                filter &= filterBuilder.Or(
                    filterBuilder.Eq("subscription_status", status),
                    filterBuilder.Eq("SubscriptionStatus", status)
                );

            if (!string.IsNullOrEmpty(search))
                filter &= filterBuilder.Or(
                    filterBuilder.Regex("company_name", new MongoDB.Bson.BsonRegularExpression(search, "i")),
                    filterBuilder.Regex("CompanyName", new MongoDB.Bson.BsonRegularExpression(search, "i"))
                );

            var docs = await rawCollection.Find(filter).Limit(limit).ToListAsync();
            var total = await rawCollection.CountDocumentsAsync(filter);

            var result = new List<object>();
            foreach (var doc in docs)
            {
                // إعطاء الأولوية لحقل id (UUID) ثم _id (ObjectId)
                string id = "";
                if (doc.Contains("id") && doc["id"].BsonType != MongoDB.Bson.BsonType.Null)
                    id = doc["id"].ToString() ?? "";
                else if (doc.Contains("Id") && doc["Id"].BsonType != MongoDB.Bson.BsonType.Null)
                    id = doc["Id"].ToString() ?? "";
                else if (doc.Contains("_id"))
                    id = doc["_id"].BsonType == MongoDB.Bson.BsonType.ObjectId
                        ? doc["_id"].AsObjectId.ToString()
                        : doc["_id"].ToString() ?? "";

                string GetStr(string key1, string key2, string def = "") {
                    if (doc.Contains(key1) && doc[key1].BsonType != MongoDB.Bson.BsonType.Null)
                        return doc[key1].ToString() ?? def;
                    if (doc.Contains(key2) && doc[key2].BsonType != MongoDB.Bson.BsonType.Null)
                        return doc[key2].ToString() ?? def;
                    return def;
                }

                string companyName = GetStr("company_name", "CompanyName");
                string supportCode = GetStr("support_code", "SupportCode", "-");
                string subStatus = GetStr("subscription_status", "SubscriptionStatus", "active");
                string subType = GetStr("subscription_type", "SubscriptionType", "trial");

                // دالة مساعدة لقراءة التاريخ سواء كان string أو BSON DateTime
                DateTime ParseBsonDate(MongoDB.Bson.BsonValue val, DateTime fallback) {
                    try {
                        if (val.BsonType == MongoDB.Bson.BsonType.DateTime)
                            return val.ToUniversalTime();
                        if (val.BsonType == MongoDB.Bson.BsonType.String) {
                            if (DateTime.TryParse(val.AsString, out var parsed))
                                return parsed.ToUniversalTime();
                        }
                    } catch { }
                    return fallback;
                }

                DateTime subEnd = DateTime.UtcNow.AddDays(7);
                if (doc.Contains("subscription_end") && doc["subscription_end"].BsonType != MongoDB.Bson.BsonType.Null)
                    subEnd = ParseBsonDate(doc["subscription_end"], subEnd);
                else if (doc.Contains("SubscriptionEnd") && doc["SubscriptionEnd"].BsonType != MongoDB.Bson.BsonType.Null)
                    subEnd = ParseBsonDate(doc["SubscriptionEnd"], subEnd);

                DateTime createdAt = DateTime.UtcNow;
                if (doc.Contains("created_at") && doc["created_at"].BsonType != MongoDB.Bson.BsonType.Null)
                    createdAt = ParseBsonDate(doc["created_at"], createdAt);
                else if (doc.Contains("CreatedAt") && doc["CreatedAt"].BsonType != MongoDB.Bson.BsonType.Null)
                    createdAt = ParseBsonDate(doc["CreatedAt"], createdAt);

                int daysRemaining = (int)(subEnd - DateTime.UtcNow).TotalDays;

                long userCount = 0, projectCount = 0;
                if (!string.IsNullOrEmpty(id))
                {
                    var uRaw = _db.GetCollection<MongoDB.Bson.BsonDocument>("users");
                    var pRaw = _db.GetCollection<MongoDB.Bson.BsonDocument>("projects");
                    userCount = await uRaw.CountDocumentsAsync(
                        Builders<MongoDB.Bson.BsonDocument>.Filter.Or(
                            Builders<MongoDB.Bson.BsonDocument>.Filter.Eq("company_id", id),
                            Builders<MongoDB.Bson.BsonDocument>.Filter.Eq("CompanyId", id)
                        ));
                    projectCount = await pRaw.CountDocumentsAsync(
                        Builders<MongoDB.Bson.BsonDocument>.Filter.Or(
                            Builders<MongoDB.Bson.BsonDocument>.Filter.Eq("company_id", id),
                            Builders<MongoDB.Bson.BsonDocument>.Filter.Eq("CompanyId", id)
                        ));
                }

                result.Add(new
                {
                    id,
                    company_name = companyName,
                    support_code = supportCode,
                    subscription_status = subStatus,
                    subscription_type = subType,
                    subscription_end = subEnd,
                    days_remaining = daysRemaining,
                    user_count = userCount,
                    project_count = projectCount,
                    risk_count = 0,
                    created_at = createdAt
                });
            }

            return Ok(new { companies = result, total = total });
        }
        catch (Exception ex)
        {
            return StatusCode(500, new { detail = ex.Message });
        }
    }

    // PUT /api/admin/company/{companyId}/status?super_key=...
    [HttpPut("company/{companyId}/status")]
    public async Task<IActionResult> UpdateCompanyStatus(string companyId, [FromQuery] string? super_key, [FromBody] UpdateStatusDto dto)
    {
        var check = CheckKey(super_key); if (check is not OkResult) return check;
        var raw = _db.GetCollection<MongoDB.Bson.BsonDocument>("companies");
        var filter = Builders<MongoDB.Bson.BsonDocument>.Filter.Or(
            Builders<MongoDB.Bson.BsonDocument>.Filter.Eq("id", companyId),
            Builders<MongoDB.Bson.BsonDocument>.Filter.Eq("Id", companyId)
        );
        var update = Builders<MongoDB.Bson.BsonDocument>.Update.Set("subscription_status", dto.Status);
        await raw.UpdateOneAsync(filter, update);
        return Ok(new { message = "تم تحديث الحالة" });
    }

    // PUT /api/admin/company/{companyId}/subscription?super_key=...
    [HttpPut("company/{companyId}/subscription")]
    public async Task<IActionResult> UpdateCompanySubscription(string companyId, [FromQuery] string? super_key, [FromBody] UpdateSubDto dto)
    {
        var check = CheckKey(super_key); if (check is not OkResult) return check;
        var raw = _db.GetCollection<MongoDB.Bson.BsonDocument>("companies");
        var filter = Builders<MongoDB.Bson.BsonDocument>.Filter.Or(
            Builders<MongoDB.Bson.BsonDocument>.Filter.Eq("id", companyId),
            Builders<MongoDB.Bson.BsonDocument>.Filter.Eq("Id", companyId)
        );
        var updates = new List<UpdateDefinition<MongoDB.Bson.BsonDocument>>();
        if (!string.IsNullOrEmpty(dto.PlanName))
            updates.Add(Builders<MongoDB.Bson.BsonDocument>.Update.Set("subscription_type", dto.PlanName));
        if (dto.DurationDays.HasValue)
            updates.Add(Builders<MongoDB.Bson.BsonDocument>.Update.Set("subscription_end", DateTime.UtcNow.AddDays(dto.DurationDays.Value)));
        if (!string.IsNullOrEmpty(dto.ExpirationDate) && DateTime.TryParse(dto.ExpirationDate, out var expDate))
            updates.Add(Builders<MongoDB.Bson.BsonDocument>.Update.Set("subscription_end", expDate.ToUniversalTime()));
        updates.Add(Builders<MongoDB.Bson.BsonDocument>.Update.Set("subscription_status", "active"));
        if (updates.Count > 0)
            await raw.UpdateOneAsync(filter, Builders<MongoDB.Bson.BsonDocument>.Update.Combine(updates));
        return Ok(new { message = "تم تحديث الاشتراك" });
    }

    // DELETE /api/admin/company/{companyId}?super_key=...&confirm=true
    [HttpDelete("company/{companyId}")]
    public async Task<IActionResult> DeleteCompany(string companyId, [FromQuery] string? super_key, [FromQuery] bool confirm = false)
    {
        var check = CheckKey(super_key); if (check is not OkResult) return check;
        if (!confirm) return BadRequest(new { detail = "يجب تأكيد الحذف" });
        var raw = _db.GetCollection<MongoDB.Bson.BsonDocument>("companies");
        var idFilter = Builders<MongoDB.Bson.BsonDocument>.Filter.Or(
            Builders<MongoDB.Bson.BsonDocument>.Filter.Eq("id", companyId),
            Builders<MongoDB.Bson.BsonDocument>.Filter.Eq("Id", companyId)
        );
        await raw.DeleteOneAsync(idFilter);
        // حذف users/projects المرتبطة
        var uRaw = _db.GetCollection<MongoDB.Bson.BsonDocument>("users");
        var pRaw = _db.GetCollection<MongoDB.Bson.BsonDocument>("projects");
        var wRaw = _db.GetCollection<MongoDB.Bson.BsonDocument>("workers");
        var cIdFilter = Builders<MongoDB.Bson.BsonDocument>.Filter.Or(
            Builders<MongoDB.Bson.BsonDocument>.Filter.Eq("company_id", companyId),
            Builders<MongoDB.Bson.BsonDocument>.Filter.Eq("CompanyId", companyId)
        );
        await uRaw.DeleteManyAsync(cIdFilter);
        await pRaw.DeleteManyAsync(cIdFilter);
        await wRaw.DeleteManyAsync(cIdFilter);
        return Ok(new { message = "تم حذف الشركة" });
    }

    // GET /api/admin/subscriptions?super_key=...
    [HttpGet("subscriptions")]
    public async Task<IActionResult> GetSubscriptions([FromQuery] string? super_key, [FromQuery] int limit = 100)
    {
        var check = CheckKey(super_key); if (check is not OkResult) return check;
        var companies = await _db.Companies.Find(_ => true).Limit(limit).ToListAsync();
        var subs = companies.Select(c => new
        {
            id = c.Id,
            company_name = c.CompanyName,
            plan_name = c.SubscriptionType,
            status = c.SubscriptionStatus,
            start_date = c.SubscriptionStart,
            end_date = c.SubscriptionEnd,
            days_remaining = (int)(c.SubscriptionEnd - DateTime.UtcNow).TotalDays
        }).ToList();
        return Ok(new { subscriptions = subs, total = subs.Count });
    }

    // GET /api/admin/subscriptions/plans?super_key=...
    [HttpGet("subscriptions/plans")]
    public IActionResult GetPlans([FromQuery] string? super_key)
    {
        var check = CheckKey(super_key); if (check is not OkResult) return check;
        var plans = new[] {
            new { id = "trial", name = "تجريبي", duration_days = 7 },
            new { id = "monthly", name = "شهري", duration_days = 30 },
            new { id = "yearly", name = "سنوي", duration_days = 365 }
        };
        return Ok(new { plans = plans });
    }

    // GET /api/admin/subscriptions/history?super_key=...
    [HttpGet("subscriptions/history")]
    public IActionResult GetHistory([FromQuery] string? super_key)
    {
        var check = CheckKey(super_key); if (check is not OkResult) return check;
        return Ok(new { history = new List<object>() });
    }

    // GET /api/admin/audit-logs?super_key=...
    [HttpGet("audit-logs")]
    public IActionResult GetAuditLogs([FromQuery] string? super_key)
    {
        var check = CheckKey(super_key); if (check is not OkResult) return check;
        return Ok(new { logs = new List<object>(), total = 0 });
    }

    // GET /api/admin/audit-logs/action-types?super_key=...
    [HttpGet("audit-logs/action-types")]
    public IActionResult GetActionTypes([FromQuery] string? super_key)
    {
        var check = CheckKey(super_key); if (check is not OkResult) return check;
        return Ok(new { action_types = new List<string>() });
    }
}

// DTOs
public class UpdateStatusDto
{
    [System.Text.Json.Serialization.JsonPropertyName("status")]
    public string Status { get; set; } = "";
}

public class UpdateSubDto
{
    [System.Text.Json.Serialization.JsonPropertyName("plan_name")]
    public string? PlanName { get; set; }

    [System.Text.Json.Serialization.JsonPropertyName("duration_days")]
    public int? DurationDays { get; set; }

    [System.Text.Json.Serialization.JsonPropertyName("expiration_date")]
    public string? ExpirationDate { get; set; }
}

// Additional Super Admin endpoints used by frontend
[ApiController]
[Route("api/super-admin")]
public class SuperAdminExtController : ControllerBase
{
    private readonly MongoDbContext _db;
    private readonly AppSettings _settings;
    private readonly JwtService _jwt;
    private readonly PasswordService _password;

    public SuperAdminExtController(MongoDbContext db, AppSettings settings, JwtService jwt, PasswordService password)
    {
        _db = db; _settings = settings; _jwt = jwt; _password = password;
    }

    private IActionResult CheckKey(string? superKey)
    {
        if (superKey != _settings.SuperAdminKey)
            return Unauthorized(new { detail = "مفتاح غير صحيح" });
        return Ok();
    }

    // POST /api/super-admin/companies?super_key=...
    [HttpPost("companies")]
    public async Task<IActionResult> CreateCompany([FromQuery] string? super_key, [FromBody] NewCompanyDto dto)
    {
        var check = CheckKey(super_key); if (check is not OkResult) return check;

        var existing = await _db.Users.Find(u => u.Email == dto.AdminEmail).FirstOrDefaultAsync();
        if (existing != null)
            return BadRequest(new { detail = "البريد الإلكتروني مستخدم بالفعل" });

        var company = new Company
        {
            CompanyName = dto.CompanyName,
            SubscriptionType = dto.SubscriptionType ?? "trial",
            SubscriptionEnd = DateTime.UtcNow.AddDays(dto.DurationDays ?? 7),
            SubscriptionStatus = "active"
        };
        await _db.Companies.InsertOneAsync(company);

        var user = new User
        {
            Email = dto.AdminEmail,
            FullName = dto.AdminFullName,
            Role = UserRole.GeneralManager,
            CompanyId = company.Id,
            Password = _password.Hash(dto.AdminPassword)
        };
        await _db.Users.InsertOneAsync(user);

        return Ok(new { company_id = company.Id, message = $"تم إنشاء الشركة: {company.CompanyName}" });
    }

    // POST /api/super-admin/support-access
    [HttpPost("support-access")]
    public async Task<IActionResult> SupportAccess([FromQuery] string? super_key, [FromBody] SupportAccessDto dto)
    {
        // قبول المفتاح من query parameter أو من الـ body
        var key = super_key ?? dto.SuperKey;
        var check = CheckKey(key); if (check is not OkResult) return check;

        // البحث بـ BsonDocument لتجنب مشاكل BSON mapping
        var uRaw = _db.GetCollection<MongoDB.Bson.BsonDocument>("users");
        var userFilter = Builders<MongoDB.Bson.BsonDocument>.Filter.Or(
            Builders<MongoDB.Bson.BsonDocument>.Filter.Eq("company_id", dto.CompanyId),
            Builders<MongoDB.Bson.BsonDocument>.Filter.Eq("CompanyId", dto.CompanyId)
        );
        var userDoc = await uRaw.Find(userFilter).FirstOrDefaultAsync();
        if (userDoc == null) return NotFound(new { detail = "لم يتم العثور على مستخدم للشركة" });

        // قراءة بيانات المستخدم
        string userId = "";
        if (userDoc.Contains("id") && userDoc["id"].BsonType != MongoDB.Bson.BsonType.Null)
            userId = userDoc["id"].ToString() ?? "";
        else if (userDoc.Contains("Id") && userDoc["Id"].BsonType != MongoDB.Bson.BsonType.Null)
            userId = userDoc["Id"].ToString() ?? "";

        string userEmail = userDoc.Contains("email") ? userDoc["email"].ToString() ?? "" :
                           (userDoc.Contains("Email") ? userDoc["Email"].ToString() ?? "" : "");
        string userFullName = userDoc.Contains("full_name") ? userDoc["full_name"].ToString() ?? "" :
                              (userDoc.Contains("FullName") ? userDoc["FullName"].ToString() ?? "" : "");
        string userRole = userDoc.Contains("role") ? userDoc["role"].ToString() ?? "" :
                          (userDoc.Contains("Role") ? userDoc["Role"].ToString() ?? "" : "");

        // قراءة اسم الشركة
        var cRaw = _db.GetCollection<MongoDB.Bson.BsonDocument>("companies");
        var compFilter = Builders<MongoDB.Bson.BsonDocument>.Filter.Or(
            Builders<MongoDB.Bson.BsonDocument>.Filter.Eq("id", dto.CompanyId),
            Builders<MongoDB.Bson.BsonDocument>.Filter.Eq("Id", dto.CompanyId)
        );
        var compDoc = await cRaw.Find(compFilter).FirstOrDefaultAsync();
        string companyName = "";
        if (compDoc != null)
            companyName = compDoc.Contains("company_name") ? compDoc["company_name"].ToString() ?? "" :
                          (compDoc.Contains("CompanyName") ? compDoc["CompanyName"].ToString() ?? "" : "");

        if (string.IsNullOrEmpty(userId)) return BadRequest(new { detail = "معرّف المستخدم غير صالح" });

        var token = _jwt.CreateToken(userId);
        return Ok(new
        {
            access_token = token,
            user = new { id = userId, email = userEmail, full_name = userFullName, role = userRole, company_id = dto.CompanyId },
            company_name = companyName
        });
    }

    // POST /api/super-admin/forgot-key
    [HttpPost("forgot-key")]
    public IActionResult ForgotKey()
    {
        // في بيئة التطوير، نعيد المفتاح مباشرة
        return Ok(new { verification_code = _settings.SuperAdminKey, message = "dev mode" });
    }

    // POST /api/super-admin/reset-key
    [HttpPost("reset-key")]
    public IActionResult ResetKey([FromBody] ResetKeyDto dto)
    {
        return Ok(new { message = "تم تغيير المفتاح (غير مدعوم في هذه النسخة)" });
    }
}

public class NewCompanyDto
{
    [System.Text.Json.Serialization.JsonPropertyName("company_name")]
    public string CompanyName { get; set; } = "";
    [System.Text.Json.Serialization.JsonPropertyName("admin_email")]
    public string AdminEmail { get; set; } = "";
    [System.Text.Json.Serialization.JsonPropertyName("admin_password")]
    public string AdminPassword { get; set; } = "";
    [System.Text.Json.Serialization.JsonPropertyName("admin_full_name")]
    public string AdminFullName { get; set; } = "";
    [System.Text.Json.Serialization.JsonPropertyName("subscription_type")]
    public string? SubscriptionType { get; set; }
    [System.Text.Json.Serialization.JsonPropertyName("duration_days")]
    public int? DurationDays { get; set; }
}

public class SupportAccessDto
{
    [System.Text.Json.Serialization.JsonPropertyName("super_key")]
    public string SuperKey { get; set; } = "";
    [System.Text.Json.Serialization.JsonPropertyName("company_id")]
    public string CompanyId { get; set; } = "";
}

public class ResetKeyDto
{
    public string VerificationCode { get; set; } = "";
    public string NewKey { get; set; } = "";
}
