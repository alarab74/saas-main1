using System.Text.Json.Serialization;
using MongoDB.Bson;
using MongoDB.Bson.Serialization.Attributes;

namespace SaasApi.Models;

[BsonIgnoreExtraElements]
public class Risk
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

    [BsonElement("title")]
    [JsonPropertyName("title")]
    public string Title { get; set; } = "";

    [BsonElement("description")]
    [JsonPropertyName("description")]
    public string? Description { get; set; }

    [BsonElement("category")]
    [JsonPropertyName("category")]
    public string Category { get; set; } = "operational";

    [BsonElement("probability")]
    [JsonPropertyName("probability")]
    public string Probability { get; set; } = "medium";

    [BsonElement("impact")]
    [JsonPropertyName("impact")]
    public string Impact { get; set; } = "medium";

    [BsonElement("status")]
    [JsonPropertyName("status")]
    public string Status { get; set; } = "open";

    [BsonElement("financial_impact")]
    [JsonPropertyName("financial_impact")]
    public double FinancialImpact { get; set; } = 0.0;

    [BsonElement("currency")]
    [JsonPropertyName("currency")]
    public string Currency { get; set; } = "USD";

    [BsonElement("mitigation_plan")]
    [JsonPropertyName("mitigation_plan")]
    public string? MitigationPlan { get; set; }

    [BsonElement("owner_id")]
    [JsonPropertyName("owner_id")]
    public string? OwnerId { get; set; }

    [BsonElement("due_date")]
    [JsonPropertyName("due_date")]
    public string? DueDate { get; set; }

    [BsonElement("created_by")]
    [JsonPropertyName("created_by")]
    public string CreatedBy { get; set; } = "";

    [BsonElement("created_at")]
    [JsonPropertyName("created_at")]
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    [BsonElement("updated_at")]
    [JsonPropertyName("updated_at")]
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
}

[BsonIgnoreExtraElements]
public class RiskHistory
{
    [BsonId]
    [BsonRepresentation(BsonType.ObjectId)]
    [BsonIgnoreIfDefault]
    [JsonIgnore]
    public string? MongoId { get; set; }

    [BsonElement("id")]
    [JsonPropertyName("id")]
    public string Id { get; set; } = Guid.NewGuid().ToString();

    [BsonElement("risk_id")]
    [JsonPropertyName("risk_id")]
    public string RiskId { get; set; } = "";

    [BsonElement("company_id")]
    [JsonPropertyName("company_id")]
    public string CompanyId { get; set; } = "";

    [BsonElement("action")]
    [JsonPropertyName("action")]
    public string Action { get; set; } = "";

    [BsonElement("previous_status")]
    [JsonPropertyName("previous_status")]
    public string? PreviousStatus { get; set; }

    [BsonElement("new_status")]
    [JsonPropertyName("new_status")]
    public string? NewStatus { get; set; }

    [BsonElement("changes")]
    [JsonPropertyName("changes")]
    public Dictionary<string, object?>? Changes { get; set; }

    [BsonElement("performed_by")]
    [JsonPropertyName("performed_by")]
    public string PerformedBy { get; set; } = "";

    [BsonElement("notes")]
    [JsonPropertyName("notes")]
    public string? Notes { get; set; }

    [BsonElement("created_at")]
    [JsonPropertyName("created_at")]
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
