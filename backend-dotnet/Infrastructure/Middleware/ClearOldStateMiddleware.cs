using Microsoft.AspNetCore.Http;

namespace SaasApi.Infrastructure.Middleware;

public class ClearOldStateMiddleware
{
    private readonly RequestDelegate _next;

    public ClearOldStateMiddleware(RequestDelegate next)
    {
        _next = next;
    }

    public async Task InvokeAsync(HttpContext context)
    {
        var legacyCookies = new[] { "csrftoken", "sessionid" };

        foreach (var cookieName in legacyCookies)
        {
            if (context.Request.Cookies.ContainsKey(cookieName))
            {
                context.Response.Cookies.Delete(cookieName, new CookieOptions
                {
                    Path = "/",
                    Secure = true, 
                    SameSite = SameSiteMode.Lax
                });
            }
        }

        context.Response.Headers["Cache-Control"] = "no-cache, no-store, must-revalidate";
        context.Response.Headers["Pragma"] = "no-cache";
        context.Response.Headers["Expires"] = "-1";

        await _next(context);
    }
}
