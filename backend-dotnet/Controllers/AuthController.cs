using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using MongoDB.Driver;
using SaasApi.DTOs;
using SaasApi.Infrastructure;
using SaasApi.Models;

namespace SaasApi.Controllers;

[ApiController]
[Route("api/auth")]
public class AuthController : ControllerBase
{
    private readonly MongoDbContext _db;
    private readonly JwtService _jwt;
    private readonly PasswordService _password;

    public AuthController(MongoDbContext db, JwtService jwt, PasswordService password)
    {
        _db = db;
        _jwt = jwt;
        _password = password;
    }

    [HttpPost("register-with-code")]
    public async Task<IActionResult> RegisterWithCode([FromBody] RegisterWithCodeRequest req)
    {
        var code = await _db.ActivationCodes
            .Find(c => c.Code == req.ActivationCode)
            .FirstOrDefaultAsync();

        if (code == null)
            return BadRequest(new { detail = "كود التفعيل غير صحيح" });

        if (code.IsUsed)
            return BadRequest(new { detail = "كود التفعيل مستخدم بالفعل" });

        var existing = await _db.Users.Find(u => u.Email == req.Email).FirstOrDefaultAsync();
        if (existing != null)
            return BadRequest(new { detail = "البريد الإلكتروني مستخدم بالفعل" });

        var company = new Company
        {
            CompanyName = req.CompanyName,
            ActivationCode = req.ActivationCode,
            SubscriptionType = code.SubscriptionType,
            SubscriptionEnd = DateTime.UtcNow.AddDays(code.DurationDays)
        };
        await _db.Companies.InsertOneAsync(company);

        var user = new User
        {
            Email = req.Email,
            FullName = req.FullName,
            Role = UserRole.GeneralManager,
            CompanyId = company.Id,
            Password = _password.Hash(req.Password)
        };
        await _db.Users.InsertOneAsync(user);

        await _db.ActivationCodes.UpdateOneAsync(
            c => c.Code == req.ActivationCode,
            Builders<ActivationCode>.Update
                .Set(c => c.IsUsed, true)
                .Set(c => c.UsedByCompanyId, company.Id)
                .Set(c => c.UsedAt, DateTime.UtcNow)
        );

        var token = _jwt.CreateToken(user.Id);
        var userResponse = new User { Id = user.Id, Email = user.Email, FullName = user.FullName, Role = user.Role, CompanyId = user.CompanyId, Status = user.Status, CreatedAt = user.CreatedAt };
        return Ok(new { access_token = token, token_type = "bearer", user = userResponse });
    }

    [HttpPost("register")]
    [Authorize]
    public async Task<IActionResult> Register([FromBody] UserCreateRequest req, [FromServices] CurrentUserService userSvc)
    {
        var current = await userSvc.GetCurrentUserAsync();
        if (current.Role != UserRole.GeneralManager)
            return Forbid();

        var existing = await _db.Users.Find(u => u.Email == req.Email).FirstOrDefaultAsync();
        if (existing != null)
            return BadRequest(new { detail = "البريد الإلكتروني مستخدم بالفعل" });

        var user = new User
        {
            Email = req.Email,
            FullName = req.FullName,
            Role = req.Role,
            CompanyId = current.CompanyId,
            Password = _password.Hash(req.Password)
        };
        await _db.Users.InsertOneAsync(user);

        var userResponse = new User { Id = user.Id, Email = user.Email, FullName = user.FullName, Role = user.Role, CompanyId = user.CompanyId, Status = user.Status, CreatedAt = user.CreatedAt };
        return Ok(userResponse);
    }

    [HttpPost("login")]
    public async Task<IActionResult> Login([FromBody] LoginRequest req)
    {
        var userDoc = await _db.Users.Find(u => u.Email == req.Email).FirstOrDefaultAsync();
        if (userDoc == null || string.IsNullOrEmpty(userDoc.Password) || !_password.Verify(req.Password, userDoc.Password))
            return Unauthorized(new { detail = "البريد الإلكتروني أو كلمة المرور غير صحيحة" });

        var token = _jwt.CreateToken(userDoc.Id);
        var userResponse = new User { Id = userDoc.Id, Email = userDoc.Email, FullName = userDoc.FullName, Role = userDoc.Role, CompanyId = userDoc.CompanyId, Status = userDoc.Status, CreatedAt = userDoc.CreatedAt };
        return Ok(new { access_token = token, token_type = "bearer", user = userResponse });
    }

    [HttpGet("me")]
    [Authorize]
    public async Task<IActionResult> GetMe([FromServices] CurrentUserService userSvc)
    {
        var user = await userSvc.GetCurrentUserAsync();
        return Ok(user);
    }

    [HttpGet("subscription")]
    [Authorize]
    public async Task<IActionResult> GetSubscription([FromServices] CurrentUserService userSvc)
    {
        var user = await userSvc.GetCurrentUserAsync();
        var company = await _db.Companies.Find(c => c.Id == user.CompanyId).FirstOrDefaultAsync();
        if (company == null)
            return NotFound(new { detail = "الشركة غير موجودة" });

        var daysRemaining = (company.SubscriptionEnd - DateTime.UtcNow).Days;
        return Ok(new
        {
            company_name = company.CompanyName,
            subscription_status = company.SubscriptionStatus,
            subscription_type = company.SubscriptionType,
            subscription_end = company.SubscriptionEnd,
            days_remaining = daysRemaining
        });
    }
}
