using System.Text.Json;
using System.Text.Json.Serialization;
using MealMind.Api.Service;

namespace MealMind.Api.Services;

public class FridgeService : IFridgeService
{
    private readonly IAiClient _aiClient;
    public FridgeService(IAiClient aiClient) => _aiClient = aiClient;

    private class IngredientListResult
    {
        [JsonPropertyName("ingredients")]
        public List<string> Ingredients { get; set; } = new();
    }

    public async Task<List<string>> IdentifyIngredientsAsync(List<IFormFile> images)
    {
        var imageData = new List<(byte[], string)>();
        foreach (var image in images)
        {
            using var ms = new MemoryStream();
            await image.CopyToAsync(ms);
            imageData.Add((ms.ToArray(), image.ContentType));
        }

        var prompt =
            "This image shows the inside of a fridge or pantry. Identify every distinct food item or ingredient you can see. " +
            "Be specific but concise (e.g. \"carrots\", \"milk\", \"parmesan cheese\") — don't guess at brands or exact quantities. " +
            "Respond ONLY with JSON matching this exact shape: {\"ingredients\": [\"string\"]}";

        var json = await _aiClient.GetJsonCompletionFromImagesAsync(prompt, imageData);
        var result = JsonSerializer.Deserialize<IngredientListResult>(json,
            new JsonSerializerOptions { PropertyNameCaseInsensitive = true });

        return result?.Ingredients ?? new List<string>();
    }
}