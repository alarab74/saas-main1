using System.Text.Json.Serialization;
using MongoDB.Bson.Serialization.Attributes;
using MongoDB.Bson;

namespace SaasApi.Models;

[BsonIgnoreExtraElements]
public class User
{
    [BsonId]
    [BsonRepresentation(BsonType.ObjectId)]
    [BsonIgnoreIfDefault]
    [JsonIgnore]
    public string? MongoId { get; set; }

    [BsonElement("id")]
    [JsonPropertyName("id")]
    public string Id { get; set; } = Guid.NewGuid().ToString();

    [BsonElement("email")]
    [JsonPropertyName("email")]
    public string Email { get; set; } = "";

    [BsonElement("full_name")]
    [JsonPropertyName("full_name")]
    public string FullName { get; set; } = "";

    [BsonElement("role")]
    [JsonPropertyName("role")]
    public string Role { get; set; } = "";

    [BsonElement("company_id")]
    [JsonPropertyName("company_id")]
    public string CompanyId { get; set; } = "";

    [BsonElement("status")]
    [JsonPropertyName("status")]
    public string Status { get; set; } = "active";

    [BsonElement("created_at")]
    [JsonPropertyName("created_at")]
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    [BsonElement("password")]
    [JsonIgnore]
    public string? Password { get; set; }
}

public static class UserRole
{
    public const string GeneralManager = "general_manager";
    public const string ProjectSupervisor = "project_supervisor";
    public const string WorkSupervisor = "work_supervisor";
    public const string Employee = "employee";
}
