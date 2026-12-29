using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using SocialMediaApp.Api.DTOs;
using SocialMediaApp.Api.Models;
using SocialMediaApp.Api.Services;

namespace SocialMediaApp.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AuthController : ControllerBase
{
    private readonly UserManager<User> _userManager;
    private readonly TokenService _tokenService;
    private readonly IConfiguration _config;
    private readonly ILogger<AuthController> _logger;

    public AuthController(
        UserManager<User> userManager,
        TokenService tokenService,
        IConfiguration config,
        ILogger<AuthController> logger)
    {
        _userManager = userManager;
        _tokenService = tokenService;
        _config = config;
        _logger = logger;
    }

    [HttpPost("register")]
    public async Task<IActionResult> Register(RegisterDto dto)
    {
        var user = new User
        {
            UserName = dto.Email,
            Email = dto.Email,
            DisplayName = dto.DisplayName
        };

        var result = await _userManager.CreateAsync(user, dto.Password);
        if (!result.Succeeded)
            return BadRequest(result.Errors.Select(e => e.Description));

        return Ok(new AuthResponseDto
        {
            Token = _tokenService.CreateToken(user),
            UserId = user.Id,
            DisplayName = user.DisplayName,
            Email = user.Email!
        });
    }

    [HttpPost("login")]
    public async Task<IActionResult> Login(LoginDto dto)
    {
        var user = await _userManager.FindByEmailAsync(dto.Email);
        if (user == null || !await _userManager.CheckPasswordAsync(user, dto.Password))
            return Unauthorized("Invalid email or password.");

        return Ok(new AuthResponseDto
        {
            Token = _tokenService.CreateToken(user),
            UserId = user.Id,
            DisplayName = user.DisplayName,
            Email = user.Email!
        });
    }

    // Always answers the same, so nobody can find out which emails exist
    [HttpPost("forgot-password")]
    public async Task<IActionResult> ForgotPassword(ForgotPasswordDto dto)
    {
        var user = await _userManager.FindByEmailAsync(dto.Email);
        if (user != null)
        {
            var token = await _userManager.GeneratePasswordResetTokenAsync(user);
            var clientUrl = _config["Cors:AllowedOrigins:0"] ?? "http://localhost:5173";
            var link = $"{clientUrl}/reset-password?email={Uri.EscapeDataString(dto.Email)}&token={Uri.EscapeDataString(token)}";

            // For now the link is printed in this terminal instead of emailed
            _logger.LogWarning("PASSWORD RESET LINK for {Email}: {Link}", dto.Email, link);
        }

        return Ok(new { message = "If that email exists, a reset link was created." });
    }

    [HttpPost("reset-password")]
    public async Task<IActionResult> ResetPassword(ResetPasswordDto dto)
    {
        var user = await _userManager.FindByEmailAsync(dto.Email);
        if (user == null)
            return BadRequest(new[] { "Invalid or expired reset link." });

        var result = await _userManager.ResetPasswordAsync(user, dto.Token, dto.NewPassword);
        if (!result.Succeeded)
            return BadRequest(new[] { "Invalid or expired reset link." });

        return Ok(new { message = "Password changed. You can log in now." });
    }
}