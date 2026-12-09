using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using MealMind.Api.Services;

namespace MealMind.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class FridgeController : ControllerBase
{
    private readonly IFridgeService _fridgeService;
    public FridgeController(IFridgeService fridgeService) => _fridgeService = fridgeService;

    [HttpPost("identify")]
    public async Task<IActionResult> Identify(List<IFormFile> images)
    {
        if (images is null || images.Count == 0)
            return BadRequest(new { error = "No images provided." });

        var ingredients = await _fridgeService.IdentifyIngredientsAsync(images);
        return Ok(new { ingredients });
    }
}