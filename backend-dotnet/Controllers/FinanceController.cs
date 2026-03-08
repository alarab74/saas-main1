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
public class FinanceController : ControllerBase
{
    private readonly MongoDbContext _db;
    private readonly CurrentUserService _userSvc;
    private readonly ActivityService _activity;

    public FinanceController(MongoDbContext db, CurrentUserService userSvc, ActivityService activity)
    {
        _db = db; _userSvc = userSvc; _activity = activity;
    }

    // EXPENSES
    [HttpGet("expenses")]
    public async Task<IActionResult> GetExpenses([FromQuery] string? projectId = null)
    {
        var current = await _userSvc.GetCurrentUserAsync();
        var filter = Builders<Expense>.Filter.Eq(e => e.CompanyId, current.CompanyId);
        if (!string.IsNullOrEmpty(projectId)) filter &= Builders<Expense>.Filter.Eq(e => e.ProjectId, projectId);
        return Ok(await _db.Expenses.Find(filter).ToListAsync());
    }

    [HttpPost("expenses")]
    public async Task<IActionResult> CreateExpense([FromBody] ExpenseCreateDto dto)
    {
        var current = await _userSvc.GetCurrentUserAsync();
        var expense = new Expense
        {
            ProjectId = dto.ProjectId, CompanyId = current.CompanyId, Category = dto.Category,
            Amount = dto.Amount, Description = dto.Description, Date = dto.Date, CreatedBy = current.Id
        };
        await _db.Expenses.InsertOneAsync(expense);

        // Update project spent
        var project = await _db.Projects.Find(p => p.Id == dto.ProjectId && p.CompanyId == current.CompanyId).FirstOrDefaultAsync();
        if (project != null)
            await _db.Projects.UpdateOneAsync(p => p.Id == dto.ProjectId,
                Builders<Project>.Update.Set(p => p.Spent, project.Spent + expense.Amount));

        await _activity.LogActivityAsync(expense.ProjectId, current.Id, current.CompanyId, "add_expense", $"تم إضافة مصروف: {expense.Amount}");
        return Ok(expense);
    }

    [HttpDelete("expenses/{expenseId}")]
    public async Task<IActionResult> DeleteExpense(string expenseId)
    {
        var current = await _userSvc.GetCurrentUserAsync();
        var expense = await _db.Expenses.Find(e => e.Id == expenseId && e.CompanyId == current.CompanyId).FirstOrDefaultAsync();
        if (expense != null)
        {
            await _db.Expenses.DeleteOneAsync(e => e.Id == expenseId && e.CompanyId == current.CompanyId);
            var project = await _db.Projects.Find(p => p.Id == expense.ProjectId).FirstOrDefaultAsync();
            if (project != null)
                await _db.Projects.UpdateOneAsync(p => p.Id == expense.ProjectId,
                    Builders<Project>.Update.Set(p => p.Spent, Math.Max(0, project.Spent - expense.Amount)));
            await _activity.LogActivityAsync(expense.ProjectId, current.Id, current.CompanyId, "delete_expense", "تم حذف مصروف");
        }
        return Ok(new { message = "تم الحذف بنجاح" });
    }

    // INVOICES
    [HttpGet("invoices")]
    public async Task<IActionResult> GetInvoices([FromQuery] string? projectId = null)
    {
        var current = await _userSvc.GetCurrentUserAsync();
        var filter = Builders<Invoice>.Filter.Eq(i => i.CompanyId, current.CompanyId);
        if (!string.IsNullOrEmpty(projectId)) filter &= Builders<Invoice>.Filter.Eq(i => i.ProjectId, projectId);
        return Ok(await _db.Invoices.Find(filter).ToListAsync());
    }

    [HttpPost("invoices")]
    public async Task<IActionResult> CreateInvoice([FromBody] InvoiceCreateDto dto)
    {
        var current = await _userSvc.GetCurrentUserAsync();
        var invoice = new Invoice
        {
            ProjectId = dto.ProjectId, CompanyId = current.CompanyId, InvoiceNumber = dto.InvoiceNumber,
            Amount = dto.Amount, Description = dto.Description, Date = dto.Date, ImageBase64 = dto.ImageBase64
        };
        await _db.Invoices.InsertOneAsync(invoice);
        await _activity.LogActivityAsync(invoice.ProjectId, current.Id, current.CompanyId, "add_invoice", $"تم إضافة فاتورة: {invoice.InvoiceNumber}");
        return Ok(invoice);
    }

    [HttpPut("invoices/{invoiceId}/status")]
    public async Task<IActionResult> UpdateInvoiceStatus(string invoiceId, [FromQuery] string status)
    {
        var current = await _userSvc.GetCurrentUserAsync();
        await _db.Invoices.UpdateOneAsync(i => i.Id == invoiceId && i.CompanyId == current.CompanyId,
            Builders<Invoice>.Update.Set(i => i.Status, status));
        return Ok(new { message = "تم التحديث بنجاح" });
    }

    [HttpDelete("invoices/{invoiceId}")]
    public async Task<IActionResult> DeleteInvoice(string invoiceId)
    {
        var current = await _userSvc.GetCurrentUserAsync();
        var invoice = await _db.Invoices.Find(i => i.Id == invoiceId && i.CompanyId == current.CompanyId).FirstOrDefaultAsync();
        if (invoice != null)
        {
            await _db.Invoices.DeleteOneAsync(i => i.Id == invoiceId && i.CompanyId == current.CompanyId);
            await _activity.LogActivityAsync(invoice.ProjectId, current.Id, current.CompanyId, "delete_invoice", "تم حذف الفاتورة");
        }
        return Ok(new { message = "تم الحذف بنجاح" });
    }

    // WORKER WAGES
    [HttpGet("worker-wages")]
    public async Task<IActionResult> GetWorkerWages([FromQuery] string? projectId = null)
    {
        var current = await _userSvc.GetCurrentUserAsync();

        // جلب العمال الفعالين في الاحتساب
        var workerFilter = Builders<Worker>.Filter.Eq(w => w.CompanyId, current.CompanyId)
            & Builders<Worker>.Filter.Eq(w => w.WageActive, true);
        if (!string.IsNullOrEmpty(projectId))
            workerFilter &= Builders<Worker>.Filter.Eq(w => w.ProjectId, projectId);

        var workers = await _db.Workers.Find(workerFilter).ToListAsync();
        var projects = await _db.Projects.Find(p => p.CompanyId == current.CompanyId).ToListAsync();

        var today = DateTime.UtcNow.Date;
        var result = workers.Select(w =>
        {
            var joinedDate = DateTime.TryParse(w.JoinedDate, out var jd) ? jd.Date : today;
            var daysWorked = Math.Max(0, (today - joinedDate).Days + 1);
            var totalWage = daysWorked * w.DailyRate;
            var project = projects.FirstOrDefault(p => p.Id == w.ProjectId);

            return new
            {
                worker_id = w.Id,
                worker_name = w.Name,
                role = w.Role,
                project_id = w.ProjectId,
                project_name = project?.Name ?? "غير محدد",
                daily_rate = w.DailyRate,
                joined_date = w.JoinedDate,
                days_worked = daysWorked,
                total_wage = totalWage,
                wage_active = w.WageActive,
                status = w.Status
            };
        }).OrderBy(w => w.project_name).ThenBy(w => w.worker_name).ToList();

        var grandTotal = result.Sum(r => r.total_wage);

        return Ok(new { wages = result, total_wages = grandTotal });
    }
}
