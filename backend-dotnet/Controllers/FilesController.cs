using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using MongoDB.Driver;
using SaasApi.Infrastructure;
using SaasApi.Models;

namespace SaasApi.Controllers;

[ApiController]
[Route("api/files")]
[Authorize]
public class FilesController : ControllerBase
{
    private readonly MongoDbContext _db;
    private readonly CurrentUserService _userSvc;

    public FilesController(MongoDbContext db, CurrentUserService userSvc)
    {
        _db = db;
        _userSvc = userSvc;
    }

    [HttpPost("upload")]
    [DisableRequestSizeLimit]
    public async Task<IActionResult> UploadFile([FromQuery] string project_id, [FromForm] IFormFile file)
    {
        var current = await _userSvc.GetCurrentUserAsync();
        if (file == null || file.Length == 0) return BadRequest(new { detail = "ملف غير صالح" });

        using var ms = new MemoryStream();
        await file.CopyToAsync(ms);
        var bytes = ms.ToArray();
        var base64Data = Convert.ToBase64String(bytes);

        var fileDoc = new Dictionary<string, object>
        {
            { "id", Guid.NewGuid().ToString() },
            { "project_id", project_id },
            { "company_id", current.CompanyId },
            { "filename", file.FileName },
            { "file_type", file.ContentType },
            { "file_size", bytes.Length },
            { "file_data", base64Data },
            { "uploaded_by", current.Id },
            { "created_at", DateTime.UtcNow.ToString("o") }
        };

        var collection = _db.GetCollection<Dictionary<string, object>>("project_files");
        await collection.InsertOneAsync(fileDoc);

        return Ok(new
        {
            id = fileDoc["id"],
            filename = fileDoc["filename"],
            message = "تم رفع الملف بنجاح"
        });
    }

    [HttpGet("{project_id}")]
    public async Task<IActionResult> GetProjectFiles(string project_id)
    {
        var current = await _userSvc.GetCurrentUserAsync();
        var collection = _db.GetCollection<Dictionary<string, object>>("project_files");
        var filter = Builders<Dictionary<string, object>>.Filter.Eq("project_id", project_id) &
                     Builders<Dictionary<string, object>>.Filter.Eq("company_id", current.CompanyId);

        // Exclude the heavy base64 data to speed up listing
        var projection = Builders<Dictionary<string, object>>.Projection.Exclude("_id").Exclude("file_data");
        var files = await collection.Find(filter).Project<Dictionary<string, object>>(projection).ToListAsync();

        return Ok(files);
    }

    [HttpGet("download/{file_id}")]
    public async Task<IActionResult> DownloadFile(string file_id)
    {
        var current = await _userSvc.GetCurrentUserAsync();
        var collection = _db.GetCollection<Dictionary<string, object>>("project_files");
        var filter = Builders<Dictionary<string, object>>.Filter.Eq("id", file_id) &
                     Builders<Dictionary<string, object>>.Filter.Eq("company_id", current.CompanyId);

        var projection = Builders<Dictionary<string, object>>.Projection.Exclude("_id");
        var fileDoc = await collection.Find(filter).Project<Dictionary<string, object>>(projection).FirstOrDefaultAsync();

        if (fileDoc == null) return NotFound(new { detail = "الملف غير موجود" });

        return Ok(new
        {
            filename = fileDoc["filename"],
            file_type = fileDoc["file_type"],
            file_data = fileDoc["file_data"]
        });
    }

    [HttpDelete("{file_id}")]
    public async Task<IActionResult> DeleteFile(string file_id)
    {
        var current = await _userSvc.GetCurrentUserAsync();
        var collection = _db.GetCollection<Dictionary<string, object>>("project_files");
        var filter = Builders<Dictionary<string, object>>.Filter.Eq("id", file_id) &
                     Builders<Dictionary<string, object>>.Filter.Eq("company_id", current.CompanyId);

        var result = await collection.DeleteOneAsync(filter);
        if (result.DeletedCount > 0)
        {
            return Ok(new { message = "تم حذف الملف بنجاح" });
        }
        return NotFound(new { detail = "الملف غير موجود" });
    }
}
