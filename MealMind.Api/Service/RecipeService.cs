using Microsoft.EntityFrameworkCore;
using MealMind.Api.Data;
using MealMind.Api.Models;
using MealMind.Api.Service;

namespace MealMind.Api.Services;

public enum RecipeOpResult { Success, NotFound, Forbidden }

public interface IRecipeService
{
    Task<IEnumerable<Recipe>> GetAllAsync();
    Task<Recipe?> GetByIdAsync(int id);
    Task<Recipe> CreateAsync(Recipe recipe, string userId);
    Task<RecipeOpResult> UpdateAsync(int id, Recipe updated, string userId);
    Task<RecipeOpResult> DeleteAsync(int id, string userId);
    Task<Recipe> CreateFromAiAsync(string userPrompt, string userId);
    Task<Recipe> CreateFromImagesAsync(List<IFormFile> images, string userId);
    Task<Recipe> CreateFromUrlAsync(string url, string userId);
}

public class RecipeService : IRecipeService
{
    private readonly MealMindDBContext _context;
    private readonly IAiClient _aiClient;

    public RecipeService(MealMindDBContext context, IAiClient aiClient)
    {
        _context = context;
        _aiClient = aiClient;
    }

    public async Task<IEnumerable<Recipe>> GetAllAsync() =>
        await _context.Recipes.ToListAsync();

    public async Task<Recipe?> GetByIdAsync(int id) =>
        await _context.Recipes.FindAsync(id);

    public async Task<Recipe> CreateAsync(Recipe recipe, string userId)
    {
        recipe.UserId = userId;
        await EnsureRequiredFieldsAsync(recipe);
        _context.Recipes.Add(recipe);
        await _context.SaveChangesAsync();
        return recipe;
    }

    public async Task<RecipeOpResult> UpdateAsync(int id, Recipe updated, string userId)
    {
        var existing = await _context.Recipes.FindAsync(id);
        if (existing is null) return RecipeOpResult.NotFound;
        if (existing.UserId != userId) return RecipeOpResult.Forbidden;

        existing.Name = updated.Name;
        existing.Nutrition = updated.Nutrition;
        existing.Steps = updated.Steps;
        existing.ImageUrl = updated.ImageUrl;
        existing.Portions = updated.Portions;
        existing.Ingredients = updated.Ingredients;
        await _context.SaveChangesAsync();
        return RecipeOpResult.Success;
    }

    public async Task<RecipeOpResult> DeleteAsync(int id, string userId)
    {
        var existing = await _context.Recipes.FindAsync(id);
        if (existing is null) return RecipeOpResult.NotFound;
        if (existing.UserId != userId) return RecipeOpResult.Forbidden;

        _context.Recipes.Remove(existing);
        await _context.SaveChangesAsync();
        return RecipeOpResult.Success;
    }

    public async Task<Recipe> CreateFromAiAsync(string userPrompt, string userId)
    {
        var schemaExample = new
        {
            name = "string",
            portions = 0,
            ingredients = new[] { new { name = "string", quantity = 0.0, unit = "string" } },
            steps = new[] { "string" },
            nutrition = new { calories = 0, proteinGrams = 0, carbsGrams = 0, fatGrams = 0 }
        };
        var schemaJson = System.Text.Json.JsonSerializer.Serialize(schemaExample);

        var systemPrompt =
            $"Create a recipe based on: \"{userPrompt}\". " +
            $"Respond ONLY with JSON matching this exact shape: {schemaJson}";

        var json = await _aiClient.GetJsonCompletionAsync(systemPrompt);
        var draft = System.Text.Json.JsonSerializer.Deserialize<AiRecipeDraft>(json,
            new System.Text.Json.JsonSerializerOptions { PropertyNameCaseInsensitive = true })
            ?? throw new InvalidOperationException("AI returned invalid recipe data");

        var recipe = new Recipe
        {
            Name = draft.Name,
            Portions = draft.Portions,
            Ingredients = draft.Ingredients,
            Steps = draft.Steps,
            Nutrition = draft.Nutrition,
            UserId = userId
        };

        await EnsureRequiredFieldsAsync(recipe);
        _context.Recipes.Add(recipe);
        await _context.SaveChangesAsync();
        return recipe;
    }

    public async Task<Recipe> CreateFromImagesAsync(List<IFormFile> images, string userId)
    {
        var imageData = new List<(byte[], string)>();
        foreach (var image in images)
        {
            using var ms = new MemoryStream();
            await image.CopyToAsync(ms);
            imageData.Add((ms.ToArray(), image.ContentType));
        }

        var schemaExample = new
        {
            name = "string",
            portions = 0,
            ingredients = new[] { new { name = "string", quantity = 0.0, unit = "string" } },
            steps = new[] { "string" },
            nutrition = new { calories = 0, proteinGrams = 0, carbsGrams = 0, fatGrams = 0 }
        };
        var schemaJson = System.Text.Json.JsonSerializer.Serialize(schemaExample);

        var imageWord = images.Count > 1 ? "images" : "image";
        var prompt =
            $"This {imageWord} shows a recipe" + (images.Count > 1 ? " — together they cover one recipe (e.g. multiple pages or angles)." : ".") +
            " Read it carefully and transcribe it faithfully — do not invent ingredients or steps that aren't shown or implied. " +
            $"Respond ONLY with JSON matching this exact shape: {schemaJson}";

        var json = await _aiClient.GetJsonCompletionFromImagesAsync(prompt, imageData);
        var draft = System.Text.Json.JsonSerializer.Deserialize<AiRecipeDraft>(json,
            new System.Text.Json.JsonSerializerOptions { PropertyNameCaseInsensitive = true })
            ?? throw new InvalidOperationException("AI returned invalid recipe data");

        var recipe = new Recipe
        {
            Name = draft.Name,
            Portions = draft.Portions,
            Ingredients = draft.Ingredients,
            Steps = draft.Steps,
            Nutrition = draft.Nutrition,
            UserId = userId
        };

        await EnsureRequiredFieldsAsync(recipe);
        _context.Recipes.Add(recipe);
        await _context.SaveChangesAsync();
        return recipe;
    }

    private async Task EnsureRequiredFieldsAsync(Recipe recipe)
    {
        var missingCalories = recipe.Nutrition is null || recipe.Nutrition.Calories <= 0;
        var missingProtein = recipe.Nutrition is null || recipe.Nutrition.ProteinGrams <= 0;
        var missingTime = recipe.CookingTimeMinutes is null || recipe.CookingTimeMinutes <= 0;
        var missingDietaryTags = !recipe.IsVegetarian && !recipe.IsVegan && recipe.Allergens.Count == 0;

        if (!missingCalories && !missingProtein && !missingTime && !missingDietaryTags) return;

        var ingredientList = string.Join(", ", recipe.Ingredients.Select(i => $"{i.Quantity} {i.Unit} {i.Name}"));
        var stepsList = string.Join(" ", recipe.Steps);

        var schemaExample = new
        {
            calories = 0,
            proteinGrams = 0,
            cookingTimeMinutes = 0,
            isVegetarian = false,
            isVegan = false,
            allergens = new[] { "string" }
        };
        var schemaJson = System.Text.Json.JsonSerializer.Serialize(schemaExample);

        var prompt =
            $"Analyze this recipe: \"{recipe.Name}\". " +
            $"Ingredients: {ingredientList}. Steps: {stepsList}. " +
            "Estimate reasonable nutrition/time values if asked for, and determine: is it vegetarian (no meat/fish)? Is it vegan (no animal products at all)? " +
            "Which of these common allergens does it clearly contain, if any: nuts, gluten, dairy, shellfish, eggs, soy? List only ones clearly present. " +
            $"Respond ONLY with JSON matching this exact shape: {schemaJson}";

        var json = await _aiClient.GetJsonCompletionAsync(prompt);
        var estimate = System.Text.Json.JsonSerializer.Deserialize<FullEstimate>(json,
            new System.Text.Json.JsonSerializerOptions { PropertyNameCaseInsensitive = true });

        if (estimate is null) return;

        recipe.Nutrition ??= new NutritionInfo();
        if (missingCalories) recipe.Nutrition.Calories = estimate.Calories;
        if (missingProtein) recipe.Nutrition.ProteinGrams = estimate.ProteinGrams;
        if (missingTime) recipe.CookingTimeMinutes = estimate.CookingTimeMinutes;
        if (missingDietaryTags)
        {
            recipe.IsVegetarian = estimate.IsVegetarian;
            recipe.IsVegan = estimate.IsVegan;
            recipe.Allergens = estimate.Allergens;
        }
    }

    private class FullEstimate
    {
        public int Calories { get; set; }
        public double ProteinGrams { get; set; }
        public int CookingTimeMinutes { get; set; }
        public bool IsVegetarian { get; set; }
        public bool IsVegan { get; set; }
        public List<string> Allergens { get; set; } = new();
    }

    public async Task<Recipe> CreateFromUrlAsync(string url, string userId)
    {
        string html;
        try
        {
            using var client = new HttpClient();
            client.Timeout = TimeSpan.FromSeconds(15);
            client.DefaultRequestHeaders.Add("User-Agent", "Mozilla/5.0 (compatible; MealMindBot/1.0)");
            html = await client.GetStringAsync(url);
        }
        catch (Exception)
        {
            throw new InvalidOperationException("Couldn't fetch that page. The site may be blocking automated requests.");
        }

        var text = System.Text.RegularExpressions.Regex.Replace(html, "<script.*?</script>", "", System.Text.RegularExpressions.RegexOptions.Singleline);
        text = System.Text.RegularExpressions.Regex.Replace(text, "<style.*?</style>", "", System.Text.RegularExpressions.RegexOptions.Singleline);
        text = System.Text.RegularExpressions.Regex.Replace(text, "<[^>]+>", " ");
        text = System.Net.WebUtility.HtmlDecode(text);
        text = System.Text.RegularExpressions.Regex.Replace(text, @"\s+", " ").Trim();

        if (text.Length < 50)
            throw new InvalidOperationException("Couldn't find readable content on that page.");

        // Cap length — most recipe pages don't need more than this, and it keeps the AI call fast/cheap
        if (text.Length > 8000) text = text.Substring(0, 8000);

        var schemaExample = new
        {
            name = "string",
            portions = 0,
            ingredients = new[] { new { name = "string", quantity = 0.0, unit = "string" } },
            steps = new[] { "string" },
            nutrition = new { calories = 0, proteinGrams = 0, carbsGrams = 0, fatGrams = 0 }
        };
        var schemaJson = System.Text.Json.JsonSerializer.Serialize(schemaExample);

        var prompt =
            "The following text was extracted from a recipe webpage (may include navigation/ads mixed in — ignore anything that isn't part of the actual recipe). " +
            "Read it carefully and transcribe the recipe faithfully — do not invent ingredients or steps that aren't shown or implied. " +
            $"Page text: {text}. " +
            $"Respond ONLY with JSON matching this exact shape: {schemaJson}";

        var json = await _aiClient.GetJsonCompletionAsync(prompt);
        var draft = System.Text.Json.JsonSerializer.Deserialize<AiRecipeDraft>(json,
            new System.Text.Json.JsonSerializerOptions { PropertyNameCaseInsensitive = true })
            ?? throw new InvalidOperationException("AI returned invalid recipe data");

        var recipe = new Recipe
        {
            Name = draft.Name,
            Portions = draft.Portions,
            Ingredients = draft.Ingredients,
            Steps = draft.Steps,
            Nutrition = draft.Nutrition,
            UserId = userId
        };

        await EnsureRequiredFieldsAsync(recipe);
        _context.Recipes.Add(recipe);
        await _context.SaveChangesAsync();
        return recipe;
    }
}