using System.Text.Json.Serialization;
using MongoDB.Bson;
using MongoDB.Bson.Serialization.Attributes;

namespace SaasApi.Models;

[BsonIgnoreExtraElements]
public class Expense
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

    [BsonElement("category")]
    [JsonPropertyName("category")]
    public string Category { get; set; } = ""; // materials, labor, equipment, other

    [BsonElement("amount")]
    [JsonPropertyName("amount")]
    public double Amount { get; set; }

    [BsonElement("description")]
    [JsonPropertyName("description")]
    public string Description { get; set; } = "";

    [BsonElement("date")]
    [JsonPropertyName("date")]
    public string Date { get; set; } = "";

    [BsonElement("created_by")]
    [JsonPropertyName("created_by")]
    public string CreatedBy { get; set; } = "";

    [BsonElement("created_at")]
    [JsonPropertyName("created_at")]
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

[BsonIgnoreExtraElements]
public class Invoice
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

    [BsonElement("invoice_number")]
    [JsonPropertyName("invoice_number")]
    public string InvoiceNumber { get; set; } = "";

    [BsonElement("amount")]
    [JsonPropertyName("amount")]
    public double Amount { get; set; }

    [BsonElement("description")]
    [JsonPropertyName("description")]
    public string Description { get; set; } = "";

    [BsonElement("date")]
    [JsonPropertyName("date")]
    public string Date { get; set; } = "";

    [BsonElement("status")]
    [JsonPropertyName("status")]
    public string Status { get; set; } = "pending"; // pending, paid, overdue

    [BsonElement("image_base64")]
    [JsonPropertyName("image_base64")]
    public string? ImageBase64 { get; set; }

    [BsonElement("created_at")]
    [JsonPropertyName("created_at")]
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
