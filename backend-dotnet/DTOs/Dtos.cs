using System.Text.Json.Serialization;
using SaasApi.Models;

namespace SaasApi.DTOs;

// Auth DTOs
public class LoginRequest
{
    [JsonPropertyName("email")] public string Email { get; set; } = "";
    [JsonPropertyName("password")] public string Password { get; set; } = "";
}

public class RegisterWithCodeRequest
{
    [JsonPropertyName("email")] public string Email { get; set; } = "";
    [JsonPropertyName("password")] public string Password { get; set; } = "";
    [JsonPropertyName("full_name")] public string FullName { get; set; } = "";
    [JsonPropertyName("company_name")] public string CompanyName { get; set; } = "";
    [JsonPropertyName("activation_code")] public string ActivationCode { get; set; } = "";
}

public class UserCreateRequest
{
    [JsonPropertyName("email")] public string Email { get; set; } = "";
    [JsonPropertyName("password")] public string Password { get; set; } = "";
    [JsonPropertyName("full_name")] public string FullName { get; set; } = "";
    [JsonPropertyName("role")] public string Role { get; set; } = "employee";
}

public record TokenResponse(string AccessToken, string TokenType, User User)
{
    public string TokenType { get; init; } = "bearer";
}

public class ChangePasswordRequest
{
    [System.Text.Json.Serialization.JsonPropertyName("new_password")]
    public string NewPassword { get; set; } = "";
}

public class UpdateUserDto
{
    [System.Text.Json.Serialization.JsonPropertyName("full_name")]
    public string? FullName { get; set; }
    [System.Text.Json.Serialization.JsonPropertyName("role")]
    public string? Role { get; set; }
}

// Worker DTOs
public record WorkerCreateDto(
    [property: JsonPropertyName("project_id")] string ProjectId,
    [property: JsonPropertyName("name")] string Name,
    [property: JsonPropertyName("role")] string Role,
    [property: JsonPropertyName("daily_rate")] double DailyRate,
    [property: JsonPropertyName("joined_date")] string JoinedDate,
    [property: JsonPropertyName("status")] string? Status,
    [property: JsonPropertyName("phone")] string? Phone,
    [property: JsonPropertyName("address")] string? Address,
    [property: JsonPropertyName("birth_date")] string? BirthDate,
    [property: JsonPropertyName("nationality")] string? Nationality,
    [property: JsonPropertyName("id_number")] string? IdNumber,
    [property: JsonPropertyName("skill_level")] string? SkillLevel,
    [property: JsonPropertyName("wage_active")] bool? WageActive,
    [property: JsonPropertyName("employee_type")] string? EmployeeType,
    [property: JsonPropertyName("monthly_salary")] double? MonthlySalary,
    [property: JsonPropertyName("contract_start_date")] string? ContractStartDate,
    [property: JsonPropertyName("contract_end_date")] string? ContractEndDate);

public record WorkerUpdateDto(
    [property: JsonPropertyName("project_id")] string? ProjectId,
    [property: JsonPropertyName("name")] string? Name,
    [property: JsonPropertyName("role")] string? Role,
    [property: JsonPropertyName("daily_rate")] double? DailyRate,
    [property: JsonPropertyName("joined_date")] string? JoinedDate,
    [property: JsonPropertyName("status")] string? Status,
    [property: JsonPropertyName("phone")] string? Phone,
    [property: JsonPropertyName("address")] string? Address,
    [property: JsonPropertyName("birth_date")] string? BirthDate,
    [property: JsonPropertyName("nationality")] string? Nationality,
    [property: JsonPropertyName("id_number")] string? IdNumber,
    [property: JsonPropertyName("skill_level")] string? SkillLevel,
    [property: JsonPropertyName("wage_active")] bool? WageActive,
    [property: JsonPropertyName("employee_type")] string? EmployeeType,
    [property: JsonPropertyName("monthly_salary")] double? MonthlySalary,
    [property: JsonPropertyName("contract_start_date")] string? ContractStartDate,
    [property: JsonPropertyName("contract_end_date")] string? ContractEndDate);

// WorkerGroup DTOs
public record WorkerGroupCreateDto(
    [property: JsonPropertyName("project_id")] string ProjectId,
    [property: JsonPropertyName("name")] string Name,
    [property: JsonPropertyName("description")] string? Description,
    [property: JsonPropertyName("supervisor_id")] string? SupervisorId,
    [property: JsonPropertyName("members")] List<string>? Members,
    [property: JsonPropertyName("start_date")] string? StartDate,
    [property: JsonPropertyName("estimated_end_date")] string? EstimatedEndDate);

public record WorkerGroupUpdateDto(
    [property: JsonPropertyName("name")] string? Name,
    [property: JsonPropertyName("description")] string? Description,
    [property: JsonPropertyName("supervisor_id")] string? SupervisorId,
    [property: JsonPropertyName("status")] string? Status,
    [property: JsonPropertyName("start_date")] string? StartDate,
    [property: JsonPropertyName("estimated_end_date")] string? EstimatedEndDate,
    [property: JsonPropertyName("actual_end_date")] string? ActualEndDate);

// Project DTOs
public record ProjectCreateDto(
    [property: JsonPropertyName("name")] string Name,
    [property: JsonPropertyName("description")] string? Description,
    [property: JsonPropertyName("start_date")] string StartDate,
    [property: JsonPropertyName("end_date")] string? EndDate,
    [property: JsonPropertyName("budget")] double Budget,
    [property: JsonPropertyName("manager_id")] string ManagerId,
    [property: JsonPropertyName("currency")] string? Currency,
    [property: JsonPropertyName("status")] string? Status,
    [property: JsonPropertyName("contract_status")] string? ContractStatus,
    [property: JsonPropertyName("contract_type")] string? ContractType,
    [property: JsonPropertyName("contract_number")] string? ContractNumber,
    [property: JsonPropertyName("contract_date")] string? ContractDate);

public record ProjectUpdateDto(
    [property: JsonPropertyName("name")] string? Name,
    [property: JsonPropertyName("description")] string? Description,
    [property: JsonPropertyName("start_date")] string? StartDate,
    [property: JsonPropertyName("end_date")] string? EndDate,
    [property: JsonPropertyName("budget")] double? Budget,
    [property: JsonPropertyName("manager_id")] string? ManagerId,
    [property: JsonPropertyName("currency")] string? Currency,
    [property: JsonPropertyName("status")] string? Status,
    [property: JsonPropertyName("contract_status")] string? ContractStatus,
    [property: JsonPropertyName("contract_type")] string? ContractType,
    [property: JsonPropertyName("contract_number")] string? ContractNumber,
    [property: JsonPropertyName("contract_date")] string? ContractDate);

// Finance DTOs
public record ExpenseCreateDto(
    [property: JsonPropertyName("project_id")] string ProjectId,
    [property: JsonPropertyName("category")] string Category,
    [property: JsonPropertyName("amount")] double Amount,
    [property: JsonPropertyName("description")] string Description,
    [property: JsonPropertyName("date")] string Date);

public record InvoiceCreateDto(
    [property: JsonPropertyName("project_id")] string ProjectId,
    [property: JsonPropertyName("invoice_number")] string InvoiceNumber,
    [property: JsonPropertyName("amount")] double Amount,
    [property: JsonPropertyName("description")] string Description,
    [property: JsonPropertyName("date")] string Date,
    [property: JsonPropertyName("image_base64")] string? ImageBase64);

// Communication DTOs
public record MessageCreateDto(
    string ReceiverId,
    string Subject,
    string Content);

public record NoteCreateDto(
    string? ProjectId,
    string Title,
    string Content);

// Company DTOs
public record CompanySettingsUpdateDto(
    [property: JsonPropertyName("company_name")] string? CompanyName,
    [property: JsonPropertyName("company_logo")] string? CompanyLogo,
    [property: JsonPropertyName("company_slogan")] string? CompanySlogan);

// Risk DTOs
public record RiskCreateDto(
    [property: JsonPropertyName("project_id")] string ProjectId,
    [property: JsonPropertyName("title")] string Title,
    [property: JsonPropertyName("description")] string? Description,
    [property: JsonPropertyName("category")] string? Category,
    [property: JsonPropertyName("probability")] string? Probability,
    [property: JsonPropertyName("impact")] string? Impact,
    [property: JsonPropertyName("financial_impact")] double? FinancialImpact,
    [property: JsonPropertyName("currency")] string? Currency,
    [property: JsonPropertyName("mitigation_plan")] string? MitigationPlan,
    [property: JsonPropertyName("owner_id")] string? OwnerId,
    [property: JsonPropertyName("due_date")] string? DueDate);

public record RiskUpdateDto(
    string? Title,
    string? Description,
    string? Category,
    string? Probability,
    string? Impact,
    string? Status,
    double? FinancialImpact,
    string? Currency,
    string? MitigationPlan,
    string? OwnerId,
    string? DueDate);

// Admin DTOs
public record ActivationCodeCreateDto(
    string Code,
    string SubscriptionType,
    int DurationDays);

public record UpdateSubscriptionDto(
    string SubscriptionStatus,
    string? SubscriptionType,
    int? DurationDays);

// Payroll DTOs
public record PayrollProcessDto(
    string StartDate,
    string EndDate);
