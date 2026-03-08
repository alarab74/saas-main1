using System.Text.Json.Serialization;
using MongoDB.Bson;
using MongoDB.Bson.Serialization.Attributes;

namespace SaasApi.Models;

[BsonIgnoreExtraElements]
public class Worker
{
    [BsonId]
    [BsonRepresentation(BsonType.ObjectId)]
    [BsonIgnoreIfDefault]
    [JsonIgnore]
    public string? MongoId { get; set; }

    [BsonElement("id")]
    [JsonPropertyName("id")]
    public string Id { get; set; } = Guid.NewGuid().ToString();

    [BsonElement("project_id")]
    [JsonPropertyName("project_id")]
    public string ProjectId { get; set; } = "";

    [BsonElement("company_id")]
    [JsonPropertyName("company_id")]
    public string CompanyId { get; set; } = "";

    [BsonElement("name")]
    [JsonPropertyName("name")]
    public string Name { get; set; } = "";

    [BsonElement("role")]
    [JsonPropertyName("role")]
    public string Role { get; set; } = "";

    [BsonElement("employee_type")]
    [JsonPropertyName("employee_type")]
    public string EmployeeType { get; set; } = "daily_wage"; // "daily_wage" or "contract"

    [BsonElement("daily_rate")]
    [JsonPropertyName("daily_rate")]
    public double DailyRate { get; set; }

    [BsonElement("monthly_salary")]
    [JsonPropertyName("monthly_salary")]
    public double MonthlySalary { get; set; } = 0;

    [BsonElement("contract_start_date")]
    [JsonPropertyName("contract_start_date")]
    public string? ContractStartDate { get; set; }

    [BsonElement("contract_end_date")]
    [JsonPropertyName("contract_end_date")]
    public string? ContractEndDate { get; set; }

    [BsonElement("joined_date")]
    [JsonPropertyName("joined_date")]
    public string JoinedDate { get; set; } = "";

    [BsonElement("status")]
    [JsonPropertyName("status")]
    public string Status { get; set; } = "active";

    [BsonElement("phone")]
    [JsonPropertyName("phone")]
    public string? Phone { get; set; }

    [BsonElement("address")]
    [JsonPropertyName("address")]
    public string? Address { get; set; }

    [BsonElement("birth_date")]
    [JsonPropertyName("birth_date")]
    public string? BirthDate { get; set; }

    [BsonElement("nationality")]
    [JsonPropertyName("nationality")]
    public string? Nationality { get; set; }

    [BsonElement("id_number")]
    [JsonPropertyName("id_number")]
    public string? IdNumber { get; set; }

    [BsonElement("skill_level")]
    [JsonPropertyName("skill_level")]
    public string? SkillLevel { get; set; } = "normal";

    [BsonElement("documents_folder_id")]
    [JsonPropertyName("documents_folder_id")]
    public string? DocumentsFolderId { get; set; }

    [BsonElement("documents")]
    [JsonPropertyName("documents")]
    public List<Dictionary<string, object?>>? Documents { get; set; }

    [BsonElement("created_by")]
    [JsonPropertyName("created_by")]
    public string? CreatedBy { get; set; }

    [BsonElement("updated_by")]
    [JsonPropertyName("updated_by")]
    public string? UpdatedBy { get; set; }

    [BsonElement("created_at")]
    [JsonPropertyName("created_at")]
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    [BsonElement("updated_at")]
    [JsonPropertyName("updated_at")]
    public DateTime? UpdatedAt { get; set; }

    [BsonElement("wage_active")]
    [JsonPropertyName("wage_active")]
    public bool WageActive { get; set; } = true;

    [BsonElement("wage_deactivated_at")]
    [JsonPropertyName("wage_deactivated_at")]
    public DateTime? WageDeactivatedAt { get; set; }
}

[BsonIgnoreExtraElements]
public class WorkerGroup
{
    [BsonId]
    [BsonRepresentation(BsonType.ObjectId)]
    [BsonIgnoreIfDefault]
    [JsonIgnore]
    public string? MongoId { get; set; }

    [BsonElement("id")]
    [JsonPropertyName("id")]
    public string Id { get; set; } = Guid.NewGuid().ToString();

    [BsonElement("project_id")]
    [JsonPropertyName("project_id")]
    public string ProjectId { get; set; } = "";

    [BsonElement("company_id")]
    [JsonPropertyName("company_id")]
    public string CompanyId { get; set; } = "";

    [BsonElement("name")]
    [JsonPropertyName("name")]
    public string Name { get; set; } = "";

    [BsonElement("description")]
    [JsonPropertyName("description")]
    public string? Description { get; set; }

    [BsonElement("supervisor_id")]
    [JsonPropertyName("supervisor_id")]
    public string? SupervisorId { get; set; }

    [BsonElement("members")]
    [JsonPropertyName("members")]
    public List<string> Members { get; set; } = new();

    [BsonElement("progress")]
    [JsonPropertyName("progress")]
    public double Progress { get; set; } = 0;

    [BsonElement("start_date")]
    [JsonPropertyName("start_date")]
    public string? StartDate { get; set; }

    [BsonElement("estimated_end_date")]
    [JsonPropertyName("estimated_end_date")]
    public string? EstimatedEndDate { get; set; }

    [BsonElement("actual_end_date")]
    [JsonPropertyName("actual_end_date")]
    public string? ActualEndDate { get; set; }

    [BsonElement("status")]
    [JsonPropertyName("status")]
    public string Status { get; set; } = "active";

    [BsonElement("created_at")]
    [JsonPropertyName("created_at")]
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    [BsonElement("updated_at")]
    [JsonPropertyName("updated_at")]
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
}
