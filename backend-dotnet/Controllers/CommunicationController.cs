using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using MongoDB.Driver;
using SaasApi.DTOs;
using SaasApi.Infrastructure;
using SaasApi.Models;

namespace SaasApi.Controllers;

[ApiController]
[Route("api")]
[Authorize]
public class CommunicationController : ControllerBase
{
    private readonly MongoDbContext _db;
    private readonly CurrentUserService _userSvc;
    private readonly ActivityService _activity;

    public CommunicationController(MongoDbContext db, CurrentUserService userSvc, ActivityService activity)
    {
        _db = db; _userSvc = userSvc; _activity = activity;
    }

    // MESSAGES
    [HttpGet("messages")]
    public async Task<IActionResult> GetMessages()
    {
        var current = await _userSvc.GetCurrentUserAsync();
        var filter = Builders<Message>.Filter.And(
            Builders<Message>.Filter.Eq(m => m.CompanyId, current.CompanyId),
            Builders<Message>.Filter.Or(
                Builders<Message>.Filter.Eq(m => m.SenderId, current.Id),
                Builders<Message>.Filter.Eq(m => m.ReceiverId, current.Id)
            )
        );
        var messages = await _db.Messages.Find(filter).SortByDescending(m => m.CreatedAt).ToListAsync();
        return Ok(messages);
    }

    [HttpPost("messages")]
    public async Task<IActionResult> SendMessage([FromBody] MessageCreateDto dto)
    {
        var current = await _userSvc.GetCurrentUserAsync();
        var message = new Message
        {
            SenderId = current.Id, ReceiverId = dto.ReceiverId,
            CompanyId = current.CompanyId, Subject = dto.Subject, Content = dto.Content
        };
        await _db.Messages.InsertOneAsync(message);
        await _activity.CreateNotificationAsync(message.ReceiverId, current.CompanyId, "رسالة جديدة", $"لديك رسالة جديدة من {current.FullName}");
        return Ok(message);
    }

    [HttpPut("messages/{messageId}/read")]
    public async Task<IActionResult> MarkMessageRead(string messageId)
    {
        var current = await _userSvc.GetCurrentUserAsync();
        await _db.Messages.UpdateOneAsync(m => m.Id == messageId && m.CompanyId == current.CompanyId,
            Builders<Message>.Update.Set(m => m.Read, true));
        return Ok(new { message = "تم تحديث الرسالة" });
    }

    // NOTIFICATIONS
    [HttpGet("notifications")]
    public async Task<IActionResult> GetNotifications()
    {
        var current = await _userSvc.GetCurrentUserAsync();
        var notifications = await _db.Notifications
            .Find(n => n.UserId == current.Id && n.CompanyId == current.CompanyId)
            .SortByDescending(n => n.CreatedAt).ToListAsync();
        return Ok(notifications);
    }

    [HttpPut("notifications/{notificationId}/read")]
    public async Task<IActionResult> MarkNotificationRead(string notificationId)
    {
        var current = await _userSvc.GetCurrentUserAsync();
        await _db.Notifications.UpdateOneAsync(n => n.Id == notificationId && n.CompanyId == current.CompanyId,
            Builders<Notification>.Update.Set(n => n.Read, true));
        return Ok(new { message = "تم تحديث الإشعار" });
    }

    [HttpPut("notifications/read-all")]
    public async Task<IActionResult> MarkAllNotificationsRead()
    {
        var current = await _userSvc.GetCurrentUserAsync();
        await _db.Notifications.UpdateManyAsync(n => n.UserId == current.Id && n.CompanyId == current.CompanyId,
            Builders<Notification>.Update.Set(n => n.Read, true));
        return Ok(new { message = "تم تحديث جميع الإشعارات" });
    }

    // NOTES
    [HttpGet("notes")]
    public async Task<IActionResult> GetNotes([FromQuery] string? projectId = null)
    {
        var current = await _userSvc.GetCurrentUserAsync();
        var filter = Builders<Note>.Filter.And(
            Builders<Note>.Filter.Eq(n => n.UserId, current.Id),
            Builders<Note>.Filter.Eq(n => n.CompanyId, current.CompanyId)
        );
        if (!string.IsNullOrEmpty(projectId)) filter &= Builders<Note>.Filter.Eq(n => n.ProjectId, projectId);
        var notes = await _db.Notes.Find(filter).SortByDescending(n => n.UpdatedAt).ToListAsync();
        return Ok(notes);
    }

    [HttpPost("notes")]
    public async Task<IActionResult> CreateNote([FromBody] NoteCreateDto dto)
    {
        var current = await _userSvc.GetCurrentUserAsync();
        var note = new Note { UserId = current.Id, CompanyId = current.CompanyId, ProjectId = dto.ProjectId, Title = dto.Title, Content = dto.Content };
        await _db.Notes.InsertOneAsync(note);
        return Ok(note);
    }

    [HttpPut("notes/{noteId}")]
    public async Task<IActionResult> UpdateNote(string noteId, [FromBody] NoteCreateDto dto)
    {
        var current = await _userSvc.GetCurrentUserAsync();
        await _db.Notes.UpdateOneAsync(n => n.Id == noteId && n.UserId == current.Id && n.CompanyId == current.CompanyId,
            Builders<Note>.Update.Set(n => n.Title, dto.Title).Set(n => n.Content, dto.Content).Set(n => n.UpdatedAt, DateTime.UtcNow));
        var note = await _db.Notes.Find(n => n.Id == noteId).FirstOrDefaultAsync();
        return Ok(note);
    }

    [HttpDelete("notes/{noteId}")]
    public async Task<IActionResult> DeleteNote(string noteId)
    {
        var current = await _userSvc.GetCurrentUserAsync();
        await _db.Notes.DeleteOneAsync(n => n.Id == noteId && n.UserId == current.Id && n.CompanyId == current.CompanyId);
        return Ok(new { message = "تم حذف الملاحظة بنجاح" });
    }
}
