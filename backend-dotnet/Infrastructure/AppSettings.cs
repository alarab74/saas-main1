namespace SaasApi.Infrastructure;

public class AppSettings
{
    public string MongoUrl { get; set; } = "mongodb://localhost:27017";
    public string DbName { get; set; } = "saas_db";
    public string SecretKey { get; set; } = "dev-secret-key-12345";
    public string Algorithm { get; set; } = "HS256";
    public int AccessTokenExpireMinutes { get; set; } = 10080; // 7 days
    public string SuperAdminEmail { get; set; } = "";
    public string SuperAdminKey { get; set; } = "";
    public string Environment { get; set; } = "development";
    public bool Debug { get; set; } = false;
    public string CorsOrigins { get; set; } = "*";
    public string ResendApiKey { get; set; } = "";
    public string GoogleClientId { get; set; } = "";
    public string GoogleClientSecret { get; set; } = "";
    public string GoogleDriveRedirectUri { get; set; } = "";
    public string FrontendUrl { get; set; } = "";
    public int RateLimitRequests { get; set; } = 100;
    public int RateLimitWindowSeconds { get; set; } = 60;
    public int DefaultPageSize { get; set; } = 50;
    public int MaxPageSize { get; set; } = 500;
    public bool AuditLogEnabled { get; set; } = true;
    public int AuditLogRetentionDays { get; set; } = 90;

    public bool IsProduction => Environment == "production";
    public bool IsDevelopment => Environment == "development";

    public List<string> CorsOriginsList =>
        CorsOrigins == "*" ? new List<string> { "*" } :
        CorsOrigins.Split(',').Select(o => o.Trim()).ToList();
}
