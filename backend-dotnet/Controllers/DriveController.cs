using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using MongoDB.Driver;
using SaasApi.Infrastructure;
using SaasApi.Models;

namespace SaasApi.Controllers;

[ApiController]
[Route("api/drive")]
public class DriveController : ControllerBase
{
    private readonly MongoDbContext _db;
    private readonly CurrentUserService _userSvc;

    public DriveController(MongoDbContext db, CurrentUserService userSvc)
    {
        _db = db;
        _userSvc = userSvc;
    }

    [HttpGet("settings")]
    [Authorize]
    public async Task<IActionResult> GetSettings()
    {
        var current = await _userSvc.GetCurrentUserAsync();
        var collection = _db.GetCollection<Dictionary<string, object>>("drive_simple_settings");
        var filter = Builders<Dictionary<string, object>>.Filter.Eq("company_id", current.CompanyId);
        var settings = await collection.Find(filter).FirstOrDefaultAsync();

        if (settings == null)
            return Ok(new { folder_url = "", folder_id = "", connected = false });

        return Ok(new
        {
            folder_url = settings.GetValueOrDefault("folder_url", ""),
            folder_id = settings.GetValueOrDefault("folder_id", ""),
            connected = true,
            connected_at = settings.GetValueOrDefault("connected_at", null)
        });
    }

    [HttpPost("settings")]
    [Authorize]
    public async Task<IActionResult> SaveSettings([FromBody] DriveSettingsInput data)
    {
        var current = await _userSvc.GetCurrentUserAsync();
        if (current.Role != UserRole.GeneralManager) return Forbid();

        var collection = _db.GetCollection<Dictionary<string, object>>("drive_simple_settings");
        var filter = Builders<Dictionary<string, object>>.Filter.Eq("company_id", current.CompanyId);
        
        var update = Builders<Dictionary<string, object>>.Update
            .Set("company_id", current.CompanyId)
            .Set("folder_url", data.FolderUrl)
            .Set("folder_id", data.FolderId)
            .Set("connected_by", current.Id)
            .Set("connected_at", DateTime.UtcNow);

        await collection.UpdateOneAsync(filter, update, new UpdateOptions { IsUpsert = true });
        return Ok(new { message = "تم ربط Google Drive بنجاح" });
    }

    [HttpDelete("settings")]
    [Authorize]
    public async Task<IActionResult> DeleteSettings()
    {
        var current = await _userSvc.GetCurrentUserAsync();
        if (current.Role != UserRole.GeneralManager) return Forbid();

        var collection = _db.GetCollection<Dictionary<string, object>>("drive_simple_settings");
        var filter = Builders<Dictionary<string, object>>.Filter.Eq("company_id", current.CompanyId);
        await collection.DeleteOneAsync(filter);

        return Ok(new { message = "تم إلغاء الربط" });
    }

    [HttpGet("status")]
    [Authorize]
    public async Task<IActionResult> GetStatus()
    {
        var current = await _userSvc.GetCurrentUserAsync();
        var settingsCol = _db.GetCollection<Dictionary<string, object>>("drive_simple_settings");
        var filter = Builders<Dictionary<string, object>>.Filter.Eq("company_id", current.CompanyId);
        var simple = await settingsCol.Find(filter).FirstOrDefaultAsync();

        if (simple != null)
        {
            return Ok(new
            {
                connected = true,
                folder_url = simple.GetValueOrDefault("folder_url", ""),
                folder_id = simple.GetValueOrDefault("folder_id", ""),
                connected_at = simple.GetValueOrDefault("connected_at", null)
            });
        }
        return Ok(new { connected = false });
    }
}

public class DriveSettingsInput
{
    [System.Text.Json.Serialization.JsonPropertyName("folder_url")]
    public string FolderUrl { get; set; } = "";

    [System.Text.Json.Serialization.JsonPropertyName("folder_id")]
    public string FolderId { get; set; } = "";
}
