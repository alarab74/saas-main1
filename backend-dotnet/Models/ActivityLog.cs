using System.Text.Json.Serialization;
using MongoDB.Bson.Serialization.Attributes;

namespace SaasApi.Models;

[BsonIgnoreExtraElements]
public class ActivityLog
{
    [BsonId]
    [BsonRepresentation(MongoDB.Bson.BsonType.ObjectId)]
    [BsonIgnoreIfDefault]
    [JsonIgnore]
    public string? MongoId { get; set; }

    [BsonElement("id")]
    [JsonPropertyName("id")]
    public string Id { get; set; } = Guid.NewGuid().ToString();

    [BsonElement("project_id")]
    [JsonPropertyName("project_id")]
    public string? ProjectId { get; set; }

    [BsonElement("user_id")]
    [JsonPropertyName("user_id")]
    public string UserId { get; set; } = "";

    [BsonElement("company_id")]
    [JsonPropertyName("company_id")]
    public string CompanyId { get; set; } = "";

    [BsonElement("action")]
    [JsonPropertyName("action")]
    public string Action { get; set; } = "";

    [BsonElement("description")]
    [JsonPropertyName("description")]
    public string Description { get; set; } = "";

    [BsonElement("created_at")]
    [JsonPropertyName("created_at")]
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

[BsonIgnoreExtraElements]
public class EmployeeActivityLog
{
    [BsonId]
    [BsonRepresentation(MongoDB.Bson.BsonType.ObjectId)]
    [BsonIgnoreIfDefault]
    [JsonIgnore]
    public string? MongoId { get; set; }

    [BsonElement("id")]
    [JsonPropertyName("id")]
    public string Id { get; set; } = Guid.NewGuid().ToString();

    [BsonElement("company_id")]
    [JsonPropertyName("company_id")]
    public string CompanyId { get; set; } = "";

    [BsonElement("user_id")]
    [JsonPropertyName("user_id")]
    public string UserId { get; set; } = "";

    [BsonElement("user_name")]
    [JsonPropertyName("user_name")]
    public string UserName { get; set; } = "";

    [BsonElement("user_role")]
    [JsonPropertyName("user_role")]
    public string UserRole { get; set; } = "";

    [BsonElement("action")]
    [JsonPropertyName("action")]
    public string Action { get; set; } = "";

    [BsonElement("target_type")]
    [JsonPropertyName("target_type")]
    public string TargetType { get; set; } = "";

    [BsonElement("target_id")]
    [JsonPropertyName("target_id")]
    public string TargetId { get; set; } = "";

    [BsonElement("target_name")]
    [JsonPropertyName("target_name")]
    public string TargetName { get; set; } = "";

    [BsonElement("details")]
    [JsonPropertyName("details")]
    public Dictionary<string, object?>? Details { get; set; }

    [BsonElement("created_at")]
    [JsonPropertyName("created_at")]
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

[BsonIgnoreExtraElements]
public class AuditLog
{
    [BsonId]
    [BsonRepresentation(MongoDB.Bson.BsonType.ObjectId)]
    [BsonIgnoreIfDefault]
    [JsonIgnore]
    public string? MongoId { get; set; }

    [BsonElement("id")]
    [JsonPropertyName("id")]
    public string Id { get; set; } = Guid.NewGuid().ToString();

    [BsonElement("company_id")]
    [JsonPropertyName("company_id")]
    public string? CompanyId { get; set; }

    [BsonElement("user_id")]
    [JsonPropertyName("user_id")]
    public string? UserId { get; set; }

    [BsonElement("action")]
    [JsonPropertyName("action")]
    public string Action { get; set; } = "";

    [BsonElement("resource_type")]
    [JsonPropertyName("resource_type")]
    public string? ResourceType { get; set; }

    [BsonElement("resource_id")]
    [JsonPropertyName("resource_id")]
    public string? ResourceId { get; set; }

    [BsonElement("ip_address")]
    [JsonPropertyName("ip_address")]
    public string? IpAddress { get; set; }

    [BsonElement("user_agent")]
    [JsonPropertyName("user_agent")]
    public string? UserAgent { get; set; }

    [BsonElement("method")]
    [JsonPropertyName("method")]
    public string? Method { get; set; }

    [BsonElement("path")]
    [JsonPropertyName("path")]
    public string? Path { get; set; }

    [BsonElement("status_code")]
    [JsonPropertyName("status_code")]
    public int? StatusCode { get; set; }

    [BsonElement("created_at")]
    [JsonPropertyName("created_at")]
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
