using System.Text.Json.Serialization;
using MongoDB.Bson;
using MongoDB.Bson.Serialization.Attributes;

namespace SaasApi.Models;

[BsonIgnoreExtraElements]
public class Project
{
    [BsonId]
    [BsonRepresentation(BsonType.ObjectId)]
    [BsonIgnoreIfDefault]
    [JsonIgnore]
    public string? MongoId { get; set; }

    [BsonElement("id")]
    [JsonPropertyName("id")]
    public string Id { get; set; } = Guid.NewGuid().ToString();

    [BsonElement("name")]
    [JsonPropertyName("name")]
    public string Name { get; set; } = "";

    [BsonElement("description")]
    [JsonPropertyName("description")]
    public string? Description { get; set; }

    [BsonElement("start_date")]
    [JsonPropertyName("start_date")]
    public string StartDate { get; set; } = "";

    [BsonElement("end_date")]
    [JsonPropertyName("end_date")]
    public string? EndDate { get; set; }

    [BsonElement("budget")]
    [JsonPropertyName("budget")]
    public double Budget { get; set; }

    [BsonElement("spent")]
    [JsonPropertyName("spent")]
    public double Spent { get; set; } = 0.0;

    [BsonElement("progress")]
    [JsonPropertyName("progress")]
    public double Progress { get; set; } = 0.0;

    [BsonElement("status")]
    [JsonPropertyName("status")]
    public string Status { get; set; } = "active";

    [BsonElement("currency")]
    [JsonPropertyName("currency")]
    public string Currency { get; set; } = "IQD";

    [BsonElement("manager_id")]
    [JsonPropertyName("manager_id")]
    public string ManagerId { get; set; } = "";

    [BsonElement("company_id")]
    [JsonPropertyName("company_id")]
    public string CompanyId { get; set; } = "";

    [BsonElement("contract_status")]
    [JsonPropertyName("contract_status")]
    public string? ContractStatus { get; set; }

    [BsonElement("contract_type")]
    [JsonPropertyName("contract_type")]
    public string? ContractType { get; set; }

    [BsonElement("contract_number")]
    [JsonPropertyName("contract_number")]
    public string? ContractNumber { get; set; }

    [BsonElement("contract_date")]
    [JsonPropertyName("contract_date")]
    public string? ContractDate { get; set; }

    [BsonElement("created_at")]
    [JsonPropertyName("created_at")]
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

[BsonIgnoreExtraElements]
public class ProjectFile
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

    [BsonElement("filename")]
    [JsonPropertyName("filename")]
    public string Filename { get; set; } = "";

    [BsonElement("file_type")]
    [JsonPropertyName("file_type")]
    public string FileType { get; set; } = "";

    [BsonElement("file_size")]
    [JsonPropertyName("file_size")]
    public long FileSize { get; set; }

    [BsonElement("file_data")]
    [JsonPropertyName("file_data")]
    public string FileData { get; set; } = ""; // base64

    [BsonElement("uploaded_by")]
    [JsonPropertyName("uploaded_by")]
    public string UploadedBy { get; set; } = "";

    [BsonElement("created_at")]
    [JsonPropertyName("created_at")]
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
