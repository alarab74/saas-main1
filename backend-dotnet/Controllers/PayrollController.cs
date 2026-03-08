using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using MongoDB.Driver;
using SaasApi.DTOs;
using SaasApi.Infrastructure;
using SaasApi.Models;

namespace SaasApi.Controllers;

[ApiController]
[Route("api/payroll")]
[Authorize]
public class PayrollController : ControllerBase
{
    private readonly MongoDbContext _db;
    private readonly CurrentUserService _userSvc;

    public PayrollController(MongoDbContext db, CurrentUserService userSvc)
    {
        _db = db;
        _userSvc = userSvc;
    }

    [HttpGet("report")]
    public async Task<IActionResult> GetPayrollReport([FromQuery] DateTime startDate, [FromQuery] DateTime endDate)
    {
        var current = await _userSvc.GetCurrentUserAsync();
        
        // Ensure time component doesn't mess up calculations. Use Dates only.
        var start = startDate.Date;
        var end = endDate.Date;
        
        // 1. Get all workers for the company
        var workers = await _db.Workers.Find(w => w.CompanyId == current.CompanyId).ToListAsync();
        
        // 2. Get all status logs for this company
        var logs = await _db.EmployeeStatusLogs
            .Find(l => l.CompanyId == current.CompanyId)
            .SortBy(l => l.EffectiveDate)
            .ToListAsync();
            
        // 3. Get all projects for this company to map names
        var projects = await _db.Projects.Find(p => p.CompanyId == current.CompanyId).ToListAsync();
        var projectDict = projects.ToDictionary(p => p.Id, p => p.Name);
            
        var dailyWageReports = new List<object>();
        var contractReports = new List<object>();
        
        foreach(var worker in workers)
        {
           var projectName = projectDict.ContainsKey(worker.ProjectId ?? "") ? projectDict[worker.ProjectId ?? ""] : "غير محدد";

           if (worker.EmployeeType == "contract") {
                // Contract logic
                var pay = CalculateContractPay(worker, start, end);
                contractReports.Add(new {
                    worker_id = worker.Id,
                    worker_name = worker.Name,
                    role = worker.Role,
                    project_id = worker.ProjectId,
                    project_name = projectName,
                    employee_type = "contract",
                    monthly_salary = worker.MonthlySalary,
                    total_pay_amount = pay,
                    notes = pay > 0 && pay < worker.MonthlySalary ? "Pro-rata calculation based on contract dates." : "Full calculation."
                });
           }
           else {
               // Daily wage logic
               var workerLogs = logs.Where(l => l.WorkerId == worker.Id).ToList();
               var (totalDays, payAmount, intervals) = CalculateDailyWagePay(worker, workerLogs, start, end);
               dailyWageReports.Add(new {
                    worker_id = worker.Id,
                    worker_name = worker.Name,
                    role = worker.Role,
                    project_id = worker.ProjectId,
                    project_name = projectName,
                    employee_type = "daily_wage",
                    daily_rate = worker.DailyRate,
                    total_active_days = totalDays,
                    total_pay_amount = payAmount,
                    breakdown_intervals = intervals,
                    notes = "Excludes suspended/stopped days based on 'next-day' effective rule."
               });
           }
        }
        
        return Ok(new {
            start_date = start.ToString("yyyy-MM-dd"),
            end_date = end.ToString("yyyy-MM-dd"),
            daily_wage_workers = dailyWageReports,
            contract_workers = contractReports
        });
    }

    private double CalculateContractPay(Worker worker, DateTime start, DateTime end)
    {
        // Simple pro-rata based on days in the targeted month/date range
        if (worker.MonthlySalary <= 0) return 0;
        
        DateTime contractStart = DateTime.MinValue;
        if (!string.IsNullOrEmpty(worker.ContractStartDate) && DateTime.TryParse(worker.ContractStartDate, out var cs)) {
            contractStart = cs.Date;
        }

        DateTime contractEnd = DateTime.MaxValue;
        if (!string.IsNullOrEmpty(worker.ContractEndDate) && DateTime.TryParse(worker.ContractEndDate, out var ce)) {
            contractEnd = ce.Date;
        }
            
        // Find intersection of (start, end) and (contractStart, contractEnd)
        var actualStart = start > contractStart ? start : contractStart;
        var actualEnd = end < contractEnd ? end : contractEnd;
        
        if (actualStart > actualEnd) return 0; // Not active in this period at all

        // Calculate days
        var totalDaysInPeriod = (end - start).Days + 1;
        if (totalDaysInPeriod <= 0) return 0;
        
        var activeDays = (actualEnd - actualStart).Days + 1;
        
        if (activeDays >= totalDaysInPeriod) {
            return worker.MonthlySalary; // Full month
        } else {
            return (worker.MonthlySalary / totalDaysInPeriod) * activeDays;
        }
    }

    private (int totalDays, double payAmount, List<object> intervals) CalculateDailyWagePay(Worker worker, List<EmployeeStatusLog> logs, DateTime start, DateTime end)
    {
        int totalDays = 0;
        var intervals = new List<object>();
        
        // Handle pre-existing workers logically when no logs exist
        if (!logs.Any()) {
            if (worker.WageActive) {
                DateTime joined = start;
                if (!string.IsNullOrEmpty(worker.JoinedDate) && DateTime.TryParse(worker.JoinedDate, out var jd)) {
                    joined = jd.Date;
                }

                var actStart = start > joined ? start : joined;
                if (actStart <= end) {
                    var days = (end - actStart).Days + 1;
                    totalDays = days;
                    intervals.Add(new { from = actStart.ToString("yyyy-MM-dd"), to = end.ToString("yyyy-MM-dd"), days = days });
                }
            }
            return (totalDays, totalDays * worker.DailyRate, intervals);
        }
        
        // Evaluate active periods
        for (int i = 0; i < logs.Count; i++)
        {
            if (logs[i].Status == "active")
            {
                var periodStart = logs[i].EffectiveDate.Date;
                
                // End of this active period is either the day BEFORE the next log's effective date, 
                // or if it's the last log, it's just 'end' limit.
                var periodEnd = end;
                if (i + 1 < logs.Count) {
                    periodEnd = logs[i + 1].EffectiveDate.Date.AddDays(-1);
                    if (periodEnd > end) periodEnd = end;
                }
                
                var actualStart = start > periodStart ? start : periodStart;
                var actualEnd = end < periodEnd ? end : periodEnd;
                
                if (actualStart <= actualEnd)
                {
                    var days = (actualEnd - actualStart).Days + 1;
                    totalDays += days;
                    intervals.Add(new {
                        from = actualStart.ToString("yyyy-MM-dd"),
                        to = actualEnd.ToString("yyyy-MM-dd"),
                        days = days
                    });
                }
            }
        }
        
        return (totalDays, totalDays * worker.DailyRate, intervals);
    }

    [HttpPost("record-expenses")]
    public async Task<IActionResult> RecordPayrollExpenses([FromBody] PayrollProcessDto dto)
    {
        var current = await _userSvc.GetCurrentUserAsync();
        
        if (!DateTime.TryParse(dto.StartDate, out var startDate) || !DateTime.TryParse(dto.EndDate, out var endDate))
        {
            return BadRequest(new { message = "Invalid date format." });
        }

        var start = startDate.Date;
        var end = endDate.Date;
        
        var workers = await _db.Workers.Find(w => w.CompanyId == current.CompanyId).ToListAsync();
        var logs = await _db.EmployeeStatusLogs
            .Find(l => l.CompanyId == current.CompanyId)
            .SortBy(l => l.EffectiveDate)
            .ToListAsync();
            
        var projects = await _db.Projects.Find(p => p.CompanyId == current.CompanyId).ToListAsync();
        
        // Map project ID to total payroll cost
        var projectCosts = new Dictionary<string, double>();
        
        foreach(var worker in workers)
        {
           var projectId = worker.ProjectId ?? string.Empty;
           if (!projectCosts.ContainsKey(projectId)) {
               projectCosts[projectId] = 0;
           }

           if (worker.EmployeeType == "contract") {
                var pay = CalculateContractPay(worker, start, end);
                projectCosts[projectId] += pay;
           }
           else {
               var workerLogs = logs.Where(l => l.WorkerId == worker.Id).ToList();
               var (_, payAmount, _) = CalculateDailyWagePay(worker, workerLogs, start, end);
               projectCosts[projectId] += payAmount;
           }
        }
        
        // For each project, create an expense and update the project spent amount
        foreach (var kvp in projectCosts)
        {
            var pId = kvp.Key;
            var amount = kvp.Value;
            
            if (amount <= 0 || string.IsNullOrEmpty(pId)) continue;
            
            var expense = new Expense
            {
                ProjectId = pId,
                CompanyId = current.CompanyId,
                Category = "labor",
                Amount = amount,
                Description = $"تسوية أجور ورواتب للفترة من {start:yyyy-MM-dd} إلى {end:yyyy-MM-dd}",
                Date = DateTime.UtcNow.ToString("yyyy-MM-dd"), // Assuming recording date is today
                CreatedBy = current.Id
            };
            
            await _db.Expenses.InsertOneAsync(expense);
            
            var project = projects.FirstOrDefault(p => p.Id == pId);
            if (project != null)
            {
                await _db.Projects.UpdateOneAsync(
                    p => p.Id == pId,
                    Builders<Project>.Update.Set(p => p.Spent, project.Spent + amount)
                );
            }
        }

        return Ok(new { message = "تم تسجيل رواتب الفترة כמصروفات بنجاح في المالية" });
    }
}
