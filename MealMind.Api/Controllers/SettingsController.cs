using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;
using MealMind.Api.Models;
using MealMind.Api.Services;

namespace MealMind.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class SettingsController : ControllerBase
{
    private readonly ISettingsService _service;
    public SettingsController(ISettingsService service) => _service = service;

    private string CurrentUserId =>
        User.FindFirstValue(ClaimTypes.NameIdentifier)
        ?? throw new InvalidOperationException("User ID claim missing");

    [HttpGet("mine")]
    public async Task<IActionResult> GetMine() => Ok(await _service.GetOrCreateMineAsync(CurrentUserId));

    [HttpPut("mine")]
    public async Task<IActionResult> UpdateMine(UserSettings updated) => Ok(await _service.UpdateAsync(CurrentUserId, updated));
}