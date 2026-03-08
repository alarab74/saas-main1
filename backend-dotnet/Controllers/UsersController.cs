using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using MongoDB.Driver;
using SaasApi.DTOs;
using SaasApi.Infrastructure;
using SaasApi.Models;

namespace SaasApi.Controllers;

[ApiController]
[Route("api/users")]
[Authorize]
public class UsersController : ControllerBase
{
    private readonly MongoDbContext _db;
    private readonly CurrentUserService _userSvc;
    private readonly PasswordService _password;
    private readonly ActivityService _activity;

    public UsersController(MongoDbContext db, CurrentUserService userSvc, PasswordService password, ActivityService activity)
    {
        _db = db;
        _userSvc = userSvc;
        _password = password;
        _activity = activity;
    }

    [HttpGet("")]
    public async Task<IActionResult> GetUsers()
    {
        var current = await _userSvc.GetCurrentUserAsync();
        if (current.Role != UserRole.GeneralManager)
            return Forbid();

        var users = await _db.Users
            .Find(u => u.CompanyId == current.CompanyId)
            .ToListAsync();
        users.ForEach(u => u.Password = null);
        return Ok(users);
    }

    [HttpGet("list")]
    public async Task<IActionResult> GetUsersList()
    {
        var current = await _userSvc.GetCurrentUserAsync();
        var users = await _db.Users
            .Find(u => u.CompanyId == current.CompanyId)
            .ToListAsync();
        users.ForEach(u => u.Password = null);
        return Ok(users);
    }

    [HttpPut("{userId}/role")]
    public async Task<IActionResult> UpdateRole(string userId, [FromQuery] string role)
    {
        var current = await _userSvc.GetCurrentUserAsync();
        if (current.Role != UserRole.GeneralManager) return Forbid();

        await _db.Users.UpdateOneAsync(
            u => u.Id == userId && u.CompanyId == current.CompanyId,
            Builders<User>.Update.Set(u => u.Role, role));

        await _activity.LogActivityAsync(null, current.Id, current.CompanyId, "update_user_role", $"تم تحديث صلاحيات المستخدم {userId}");
        return Ok(new { message = "تم تحديث الصلاحيات بنجاح" });
    }

    [HttpPut("{userId}/suspend")]
    public async Task<IActionResult> SuspendUser(string userId)
    {
        var current = await _userSvc.GetCurrentUserAsync();
        if (current.Role != UserRole.GeneralManager) return Forbid();
        if (userId == current.Id) return BadRequest(new { detail = "لا يمكنك تعليق حسابك الخاص" });

        // استخدام BsonDocument لتجنب مشاكل mapping
        var rawUsers = _db.GetCollection<MongoDB.Bson.BsonDocument>("users");
        var filter = Builders<MongoDB.Bson.BsonDocument>.Filter.Or(
            Builders<MongoDB.Bson.BsonDocument>.Filter.Eq("id", userId),
            Builders<MongoDB.Bson.BsonDocument>.Filter.Eq("Id", userId)
        );
        var userDoc = await rawUsers.Find(filter).FirstOrDefaultAsync();
        if (userDoc == null) return NotFound(new { detail = "المستخدم غير موجود" });

        // قراءة status الحالي من أي حقل محتمل
        var currentStatus = "";
        if (userDoc.Contains("status") && userDoc["status"].BsonType != MongoDB.Bson.BsonType.Null)
            currentStatus = userDoc["status"].AsString ?? "";
        else if (userDoc.Contains("Status") && userDoc["Status"].BsonType != MongoDB.Bson.BsonType.Null)
            currentStatus = userDoc["Status"].AsString ?? "";

        // toggle: إذا كان نشطاً → علّق، وإذا كان معلقاً أو غير محدد → فعّل
        var newStatus = currentStatus == "suspended" ? "active" : "suspended";

        // تحديث بشكل مباشر
        var updateFilter = Builders<MongoDB.Bson.BsonDocument>.Filter.Or(
            Builders<MongoDB.Bson.BsonDocument>.Filter.Eq("id", userId),
            Builders<MongoDB.Bson.BsonDocument>.Filter.Eq("Id", userId)
        );
        await rawUsers.UpdateOneAsync(updateFilter,
            Builders<MongoDB.Bson.BsonDocument>.Update
                .Set("status", newStatus)
                .Set("Status", newStatus));  // تحديث كلا الحقلين للتوافق

        var userName = userDoc.Contains("full_name") ? userDoc["full_name"].ToString() :
                       (userDoc.Contains("FullName") ? userDoc["FullName"].ToString() : userId);
        await _activity.LogActivityAsync(null, current.Id, current.CompanyId, "suspend_user",
            $"{(newStatus == "suspended" ? "تعليق" : "تفعيل")} المستخدم {userName}");
        return Ok(new { message = "تم تحديث حالة المستخدم بنجاح", status = newStatus });
    }

    [HttpDelete("{userId}")]
    public async Task<IActionResult> DeleteUser(string userId)
    {
        var current = await _userSvc.GetCurrentUserAsync();
        if (current.Role != UserRole.GeneralManager) return Forbid();
        if (userId == current.Id) return BadRequest(new { detail = "لا يمكنك حذف حسابك الخاص" });

        var user = await _db.Users.Find(u => u.Id == userId && u.CompanyId == current.CompanyId).FirstOrDefaultAsync();
        if (user == null) return NotFound(new { detail = "المستخدم غير موجود" });

        await _db.Users.DeleteOneAsync(u => u.Id == userId && u.CompanyId == current.CompanyId);
        await _activity.LogActivityAsync(null, current.Id, current.CompanyId, "delete_user", $"تم حذف المستخدم {user.FullName}");
        return Ok(new { message = "تم حذف المستخدم بنجاح" });
    }

    [HttpPut("{userId}")]
    public async Task<IActionResult> UpdateUser(string userId, [FromBody] UpdateUserDto dto)
    {
        var current = await _userSvc.GetCurrentUserAsync();
        if (current.Role != UserRole.GeneralManager) return Forbid();

        var user = await _db.Users.Find(u => u.Id == userId && u.CompanyId == current.CompanyId).FirstOrDefaultAsync();
        if (user == null) return NotFound(new { detail = "المستخدم غير موجود" });

        var updates = new List<UpdateDefinition<User>>();
        if (!string.IsNullOrEmpty(dto.FullName))
            updates.Add(Builders<User>.Update.Set(u => u.FullName, dto.FullName));
        if (!string.IsNullOrEmpty(dto.Role))
            updates.Add(Builders<User>.Update.Set(u => u.Role, dto.Role));

        if (updates.Count > 0)
            await _db.Users.UpdateOneAsync(
                u => u.Id == userId && u.CompanyId == current.CompanyId,
                Builders<User>.Update.Combine(updates));

        await _activity.LogActivityAsync(null, current.Id, current.CompanyId, "update_user", $"تم تعديل بيانات المستخدم {user.FullName}");
        return Ok(new { message = "تم تعديل المستخدم بنجاح" });
    }

    [HttpPut("{userId}/change-password")]
    public async Task<IActionResult> ChangePassword(string userId, [FromBody] ChangePasswordRequest req)
    {
        var current = await _userSvc.GetCurrentUserAsync();
        if (current.Role != UserRole.GeneralManager) return Forbid();
        if (userId == current.Id) return BadRequest(new { detail = "لتغيير كلمة مرورك، استخدم إعدادات الحساب" });

        var user = await _db.Users.Find(u => u.Id == userId && u.CompanyId == current.CompanyId).FirstOrDefaultAsync();
        if (user == null) return NotFound(new { detail = "المستخدم غير موجود" });
        if (req.NewPassword.Length < 6) return BadRequest(new { detail = "كلمة المرور يجب أن تكون 6 أحرف على الأقل" });

        await _db.Users.UpdateOneAsync(
            u => u.Id == userId && u.CompanyId == current.CompanyId,
            Builders<User>.Update.Set(u => u.Password, _password.Hash(req.NewPassword)));

        await _activity.LogActivityAsync(null, current.Id, current.CompanyId, "change_password", $"تم تغيير كلمة مرور المستخدم {user.FullName}");
        return Ok(new { message = "تم تغيير كلمة المرور بنجاح" });
    }
}
