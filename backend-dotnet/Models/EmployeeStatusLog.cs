using System.Text.Json.Serialization;
using MongoDB.Bson;
using MongoDB.Bson.Serialization.Attributes;

namespace SaasApi.Models;

[BsonIgnoreExtraElements]
public class EmployeeStatusLog
{
    [BsonId]
    [BsonRepresentation(BsonType.ObjectId)]
    [BsonIgnoreIfDefault]
    [JsonIgnore]
    public string? MongoId { get; set; }

    [BsonElement("id")]
    [JsonPropertyName("id")]
    public string Id { get; set; } = Guid.NewGuid().ToString();

    [BsonElement("worker_id")]
    [JsonPropertyName("worker_id")]
    public string WorkerId { get; set; } = "";

    [BsonElement("company_id")]
    [JsonPropertyName("company_id")]
    public string CompanyId { get; set; } = "";

    [BsonElement("status")]
    [JsonPropertyName("status")]
    public string Status { get; set; } = ""; // "active", "suspended", "stopped"

    [BsonElement("action_date")]
    [JsonPropertyName("action_date")]
    public DateTime ActionDate { get; set; }

    [BsonElement("effective_date")]
    [JsonPropertyName("effective_date")]
    public DateTime EffectiveDate { get; set; }

    [BsonElement("notes")]
    [JsonPropertyName("notes")]
    public string? Notes { get; set; }

    [BsonElement("created_by")]
    [JsonPropertyName("created_by")]
    public string? CreatedBy { get; set; }

    [BsonElement("created_at")]
    [JsonPropertyName("created_at")]
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
