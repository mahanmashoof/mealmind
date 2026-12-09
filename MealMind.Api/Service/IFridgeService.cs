namespace MealMind.Api.Services;

public interface IFridgeService
{
    Task<List<string>> IdentifyIngredientsAsync(List<IFormFile> images);
}