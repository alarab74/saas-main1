using MongoDB.Driver;
using SaasApi.Models;

namespace SaasApi.Infrastructure;

public class MongoDbContext
{
    private readonly IMongoDatabase _database;

    public MongoDbContext(AppSettings settings)
    {
        var client = new MongoClient(settings.MongoUrl);
        _database = client.GetDatabase(settings.DbName);
    }

    public IMongoCollection<T> GetCollection<T>(string name) =>
        _database.GetCollection<T>(name);

    // Typed collections
    public IMongoCollection<Company> Companies => GetCollection<Company>("companies");
    public IMongoCollection<User> Users => GetCollection<User>("users");
    public IMongoCollection<Project> Projects => GetCollection<Project>("projects");
    public IMongoCollection<Worker> Workers => GetCollection<Worker>("workers");
    public IMongoCollection<WorkerGroup> WorkerGroups => GetCollection<WorkerGroup>("worker_groups");
    public IMongoCollection<Expense> Expenses => GetCollection<Expense>("expenses");
    public IMongoCollection<Invoice> Invoices => GetCollection<Invoice>("invoices");
    public IMongoCollection<Message> Messages => GetCollection<Message>("messages");
    public IMongoCollection<Notification> Notifications => GetCollection<Notification>("notifications");
    public IMongoCollection<Note> Notes => GetCollection<Note>("notes");
    public IMongoCollection<ActivityLog> ActivityLogs => GetCollection<ActivityLog>("activity_logs");
    public IMongoCollection<EmployeeActivityLog> EmployeeActivityLogs => GetCollection<EmployeeActivityLog>("employee_activity_logs");
    public IMongoCollection<EmployeeStatusLog> EmployeeStatusLogs => GetCollection<EmployeeStatusLog>("employee_status_logs");
    public IMongoCollection<AuditLog> AuditLogs => GetCollection<AuditLog>("audit_logs");
    public IMongoCollection<ActivationCode> ActivationCodes => GetCollection<ActivationCode>("activation_codes");
    public IMongoCollection<CompanySettings> CompanySettingsCollection => GetCollection<CompanySettings>("company_settings");
    public IMongoCollection<Risk> Risks => GetCollection<Risk>("risks");
    public IMongoCollection<RiskHistory> RiskHistories => GetCollection<RiskHistory>("risk_history");

    public async Task CreateIndexesAsync()
    {
        // Companies
        await Companies.Indexes.CreateManyAsync(new[]
        {
            new CreateIndexModel<Company>(Builders<Company>.IndexKeys.Ascending(x => x.Id), new CreateIndexOptions { Unique = true }),
            new CreateIndexModel<Company>(Builders<Company>.IndexKeys.Ascending(x => x.SupportCode), new CreateIndexOptions { Unique = true, Sparse = true }),
            new CreateIndexModel<Company>(Builders<Company>.IndexKeys.Ascending(x => x.SubscriptionStatus)),
            new CreateIndexModel<Company>(Builders<Company>.IndexKeys.Ascending(x => x.SubscriptionEnd)),
        });

        // Users
        await Users.Indexes.CreateManyAsync(new[]
        {
            new CreateIndexModel<User>(Builders<User>.IndexKeys.Ascending(x => x.Id), new CreateIndexOptions { Unique = true }),
            new CreateIndexModel<User>(Builders<User>.IndexKeys.Ascending(x => x.Email), new CreateIndexOptions { Unique = true }),
            new CreateIndexModel<User>(Builders<User>.IndexKeys.Ascending(x => x.CompanyId)),
            new CreateIndexModel<User>(Builders<User>.IndexKeys.Combine(
                Builders<User>.IndexKeys.Ascending(x => x.CompanyId),
                Builders<User>.IndexKeys.Ascending(x => x.Role))),
            new CreateIndexModel<User>(Builders<User>.IndexKeys.Combine(
                Builders<User>.IndexKeys.Ascending(x => x.CompanyId),
                Builders<User>.IndexKeys.Ascending(x => x.Status))),
        });

        // Projects
        await Projects.Indexes.CreateManyAsync(new[]
        {
            new CreateIndexModel<Project>(Builders<Project>.IndexKeys.Ascending(x => x.Id), new CreateIndexOptions { Unique = true }),
            new CreateIndexModel<Project>(Builders<Project>.IndexKeys.Ascending(x => x.CompanyId)),
            new CreateIndexModel<Project>(Builders<Project>.IndexKeys.Combine(
                Builders<Project>.IndexKeys.Ascending(x => x.CompanyId),
                Builders<Project>.IndexKeys.Ascending(x => x.Status))),
        });

        // Workers
        await Workers.Indexes.CreateManyAsync(new[]
        {
            new CreateIndexModel<Worker>(Builders<Worker>.IndexKeys.Ascending(x => x.Id), new CreateIndexOptions { Unique = true }),
            new CreateIndexModel<Worker>(Builders<Worker>.IndexKeys.Ascending(x => x.CompanyId)),
            new CreateIndexModel<Worker>(Builders<Worker>.IndexKeys.Combine(
                Builders<Worker>.IndexKeys.Ascending(x => x.CompanyId),
                Builders<Worker>.IndexKeys.Ascending(x => x.ProjectId))),
        });

        // EmployeeStatusLogs
        await EmployeeStatusLogs.Indexes.CreateManyAsync(new[]
        {
            new CreateIndexModel<EmployeeStatusLog>(Builders<EmployeeStatusLog>.IndexKeys.Ascending(x => x.Id), new CreateIndexOptions { Unique = true }),
            new CreateIndexModel<EmployeeStatusLog>(Builders<EmployeeStatusLog>.IndexKeys.Combine(
                Builders<EmployeeStatusLog>.IndexKeys.Ascending(x => x.CompanyId),
                Builders<EmployeeStatusLog>.IndexKeys.Ascending(x => x.WorkerId))),
            new CreateIndexModel<EmployeeStatusLog>(Builders<EmployeeStatusLog>.IndexKeys.Ascending(x => x.EffectiveDate))
        });

        // WorkerGroups
        await WorkerGroups.Indexes.CreateManyAsync(new[]
        {
            new CreateIndexModel<WorkerGroup>(Builders<WorkerGroup>.IndexKeys.Ascending(x => x.Id), new CreateIndexOptions { Unique = true }),
            new CreateIndexModel<WorkerGroup>(Builders<WorkerGroup>.IndexKeys.Ascending(x => x.CompanyId)),
        });

        // Expenses
        await Expenses.Indexes.CreateManyAsync(new[]
        {
            new CreateIndexModel<Expense>(Builders<Expense>.IndexKeys.Ascending(x => x.Id), new CreateIndexOptions { Unique = true }),
            new CreateIndexModel<Expense>(Builders<Expense>.IndexKeys.Ascending(x => x.CompanyId)),
            new CreateIndexModel<Expense>(Builders<Expense>.IndexKeys.Combine(
                Builders<Expense>.IndexKeys.Ascending(x => x.CompanyId),
                Builders<Expense>.IndexKeys.Ascending(x => x.ProjectId))),
        });

        // Invoices
        await Invoices.Indexes.CreateManyAsync(new[]
        {
            new CreateIndexModel<Invoice>(Builders<Invoice>.IndexKeys.Ascending(x => x.Id), new CreateIndexOptions { Unique = true }),
            new CreateIndexModel<Invoice>(Builders<Invoice>.IndexKeys.Ascending(x => x.CompanyId)),
        });

        // Messages
        await Messages.Indexes.CreateManyAsync(new[]
        {
            new CreateIndexModel<Message>(Builders<Message>.IndexKeys.Ascending(x => x.Id), new CreateIndexOptions { Unique = true }),
            new CreateIndexModel<Message>(Builders<Message>.IndexKeys.Ascending(x => x.CompanyId)),
            new CreateIndexModel<Message>(Builders<Message>.IndexKeys.Descending(x => x.CreatedAt)),
        });

        // Notifications
        await Notifications.Indexes.CreateManyAsync(new[]
        {
            new CreateIndexModel<Notification>(Builders<Notification>.IndexKeys.Ascending(x => x.Id), new CreateIndexOptions { Unique = true }),
            new CreateIndexModel<Notification>(Builders<Notification>.IndexKeys.Combine(
                Builders<Notification>.IndexKeys.Ascending(x => x.CompanyId),
                Builders<Notification>.IndexKeys.Ascending(x => x.UserId))),
            new CreateIndexModel<Notification>(Builders<Notification>.IndexKeys.Descending(x => x.CreatedAt)),
        });

        // ActivityLogs
        await ActivityLogs.Indexes.CreateManyAsync(new[]
        {
            new CreateIndexModel<ActivityLog>(Builders<ActivityLog>.IndexKeys.Ascending(x => x.Id), new CreateIndexOptions { Unique = true }),
            new CreateIndexModel<ActivityLog>(Builders<ActivityLog>.IndexKeys.Ascending(x => x.CompanyId)),
            new CreateIndexModel<ActivityLog>(Builders<ActivityLog>.IndexKeys.Descending(x => x.CreatedAt)),
        });

        // ActivationCodes
        await ActivationCodes.Indexes.CreateManyAsync(new[]
        {
            new CreateIndexModel<ActivationCode>(Builders<ActivationCode>.IndexKeys.Ascending(x => x.Id), new CreateIndexOptions { Unique = true }),
            new CreateIndexModel<ActivationCode>(Builders<ActivationCode>.IndexKeys.Ascending(x => x.Code), new CreateIndexOptions { Unique = true }),
            new CreateIndexModel<ActivationCode>(Builders<ActivationCode>.IndexKeys.Ascending(x => x.IsUsed)),
        });

        // Risks
        await Risks.Indexes.CreateManyAsync(new[]
        {
            new CreateIndexModel<Risk>(Builders<Risk>.IndexKeys.Ascending(x => x.Id), new CreateIndexOptions { Unique = true }),
            new CreateIndexModel<Risk>(Builders<Risk>.IndexKeys.Ascending(x => x.CompanyId)),
            new CreateIndexModel<Risk>(Builders<Risk>.IndexKeys.Combine(
                Builders<Risk>.IndexKeys.Ascending(x => x.CompanyId),
                Builders<Risk>.IndexKeys.Ascending(x => x.ProjectId))),
        });
    }
}
