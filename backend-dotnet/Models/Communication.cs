using System.Text.Json.Serialization;
using MongoDB.Bson;
using MongoDB.Bson.Serialization.Attributes;

namespace SaasApi.Models;

[BsonIgnoreExtraElements]
public class Message
{
    [BsonId]
    [BsonRepresentation(BsonType.ObjectId)]
    [BsonIgnoreIfDefault]
    [JsonIgnore]
    public string? MongoId { get; set; }

    [BsonElement("id")]
    [JsonPropertyName("id")]
    public string Id { get; set; } = Guid.NewGuid().ToString();

    [BsonElement("sender_id")]
    [JsonPropertyName("sender_id")]
    public string SenderId { get; set; } = "";

    [BsonElement("receiver_id")]
    [JsonPropertyName("receiver_id")]
    public string ReceiverId { get; set; } = "";

    [BsonElement("company_id")]
    [JsonPropertyName("company_id")]
    public string CompanyId { get; set; } = "";

    [BsonElement("subject")]
    [JsonPropertyName("subject")]
    public string Subject { get; set; } = "";

    [BsonElement("content")]
    [JsonPropertyName("content")]
    public string Content { get; set; } = "";

    [BsonElement("read")]
    [JsonPropertyName("read")]
    public bool Read { get; set; } = false;

    [BsonElement("created_at")]
    [JsonPropertyName("created_at")]
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

[BsonIgnoreExtraElements]
public class Notification
{
    [BsonId]
    [BsonRepresentation(BsonType.ObjectId)]
    [BsonIgnoreIfDefault]
    [JsonIgnore]
    public string? MongoId { get; set; }

    [BsonElement("id")]
    [JsonPropertyName("id")]
    public string Id { get; set; } = Guid.NewGuid().ToString();

    [BsonElement("user_id")]
    [JsonPropertyName("user_id")]
    public string UserId { get; set; } = "";

    [BsonElement("company_id")]
    [JsonPropertyName("company_id")]
    public string CompanyId { get; set; } = "";

    [BsonElement("title")]
    [JsonPropertyName("title")]
    public string Title { get; set; } = "";

    [BsonElement("message")]
    [JsonPropertyName("message")]
    public string MessageText { get; set; } = "";

    [BsonElement("type")]
    [JsonPropertyName("type")]
    public string Type { get; set; } = "info";

    [BsonElement("read")]
    [JsonPropertyName("read")]
    public bool Read { get; set; } = false;

    [BsonElement("created_at")]
    [JsonPropertyName("created_at")]
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

[BsonIgnoreExtraElements]
public class Note
{
    [BsonId]
    [BsonRepresentation(BsonType.ObjectId)]
    [BsonIgnoreIfDefault]
    [JsonIgnore]
    public string? MongoId { get; set; }

    [BsonElement("id")]
    [JsonPropertyName("id")]
    public string Id { get; set; } = Guid.NewGuid().ToString();

    [BsonElement("user_id")]
    [JsonPropertyName("user_id")]
    public string UserId { get; set; } = "";

    [BsonElement("company_id")]
    [JsonPropertyName("company_id")]
    public string CompanyId { get; set; } = "";

    [BsonElement("project_id")]
    [JsonPropertyName("project_id")]
    public string? ProjectId { get; set; }

    [BsonElement("title")]
    [JsonPropertyName("title")]
    public string Title { get; set; } = "";

    [BsonElement("content")]
    [JsonPropertyName("content")]
    public string Content { get; set; } = "";

    [BsonElement("created_at")]
    [JsonPropertyName("created_at")]
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    [BsonElement("updated_at")]
    [JsonPropertyName("updated_at")]
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
}
