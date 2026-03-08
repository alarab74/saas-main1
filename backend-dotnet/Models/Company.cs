using System.Text.Json.Serialization;
using MongoDB.Bson.Serialization.Attributes;
using MongoDB.Bson;

namespace SaasApi.Models;

public class Company
{
    [BsonId]
    [BsonRepresentation(BsonType.ObjectId)]
    [BsonIgnoreIfDefault]
    [JsonIgnore]
    public string? MongoId { get; set; }

    [BsonElement("id")]
    [JsonPropertyName("id")]
    public string Id { get; set; } = Guid.NewGuid().ToString();

    [BsonElement("company_name")]
    [JsonPropertyName("company_name")]
    public string CompanyName { get; set; } = "";

    [BsonElement("activation_code")]
    [JsonPropertyName("activation_code")]
    public string ActivationCode { get; set; } = "";

    [BsonElement("support_code")]
    [JsonPropertyName("support_code")]
    public string SupportCode { get; set; } = GenerateSupportCode();

    [BsonElement("subscription_status")]
    [JsonPropertyName("subscription_status")]
    public string SubscriptionStatus { get; set; } = "active";

    [BsonElement("subscription_type")]
    [JsonPropertyName("subscription_type")]
    public string SubscriptionType { get; set; } = "trial";

    [BsonElement("subscription_start")]
    [JsonPropertyName("subscription_start")]
    public DateTime SubscriptionStart { get; set; } = DateTime.UtcNow;

    [BsonElement("subscription_end")]
    [JsonPropertyName("subscription_end")]
    public DateTime SubscriptionEnd { get; set; } = DateTime.UtcNow.AddDays(7);

    [BsonElement("created_at")]
    [JsonPropertyName("created_at")]
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    private static string GenerateSupportCode()
    {
        const string chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
        var random = new Random();
        var code = new string(Enumerable.Repeat(chars, 6)
            .Select(s => s[random.Next(s.Length)]).ToArray());
        return "SC-" + code;
    }
}

[BsonIgnoreExtraElements]
public class ActivationCode
{
    [BsonId]
    [BsonRepresentation(BsonType.ObjectId)]
    [BsonIgnoreIfDefault]
    [JsonIgnore]
    public string? MongoId { get; set; }

    [BsonElement("id")]
    [JsonPropertyName("id")]
    public string Id { get; set; } = Guid.NewGuid().ToString();

    [BsonElement("code")]
    [JsonPropertyName("code")]
    public string Code { get; set; } = "";

    [BsonElement("subscription_type")]
    [JsonPropertyName("subscription_type")]
    public string SubscriptionType { get; set; } = "trial";

    [BsonElement("duration_days")]
    [JsonPropertyName("duration_days")]
    public int DurationDays { get; set; } = 7;

    [BsonElement("is_used")]
    [JsonPropertyName("is_used")]
    public bool IsUsed { get; set; } = false;

    [BsonElement("used_by_company_id")]
    [JsonPropertyName("used_by_company_id")]
    public string? UsedByCompanyId { get; set; }

    [BsonElement("created_at")]
    [JsonPropertyName("created_at")]
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    [BsonElement("used_at")]
    [JsonPropertyName("used_at")]
    public DateTime? UsedAt { get; set; }
}

[BsonIgnoreExtraElements]
public class CompanySettings
{
    [BsonId]
    [BsonRepresentation(BsonType.ObjectId)]
    [BsonIgnoreIfDefault]
    [JsonIgnore]
    public string? MongoId { get; set; }

    [BsonElement("id")]
    [JsonPropertyName("id")]
    public string Id { get; set; } = Guid.NewGuid().ToString();

    [BsonElement("company_id")]
    [JsonPropertyName("company_id")]
    public string CompanyId { get; set; } = "";

    [BsonElement("company_name")]
    [JsonPropertyName("company_name")]
    public string CompanyName { get; set; } = "شركتي";

    [BsonElement("company_logo")]
    [JsonPropertyName("company_logo")]
    public string? CompanyLogo { get; set; }

    [BsonElement("company_slogan")]
    [JsonPropertyName("company_slogan")]
    public string? CompanySlogan { get; set; }

    [BsonElement("updated_at")]
    [JsonPropertyName("updated_at")]
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
}
